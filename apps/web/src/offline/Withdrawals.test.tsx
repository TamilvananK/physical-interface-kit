// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { App } from "../App.tsx";
import sample from "../../../../registry/devices/demo.example.practice-panel-x/0.1.1/device.json";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});
it("rejects a changed suffix and checks withdrawals again when the user starts", async () => {
  const id = sample.device.id,
    version = sample.packageVersion;
  window.history.replaceState(
    null,
    "",
    "#/device/" + id + "/" + version + "/guide/" + sample.workflows[0]!.id,
  );
  let body: unknown = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(new URL(url).pathname).toBe("/registry/withdrawals.json");
    expect(init.cache).toBe("no-store");
    return Response.json(body);
  });
  render(<App />);
  fireEvent.change(screen.getByLabelText("Model on label"), {
    target: { value: "Practice Panel" },
  });
  fireEvent.change(screen.getByLabelText("Variant on label"), {
    target: { value: sample.device.variant },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  const start = screen.getByRole<HTMLButtonElement>("button", {
    name: "Start guide",
  });
  expect(start.disabled).toBe(true);
  expect(screen.getByText(/These labels do not match/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Model on label"), {
    target: { value: sample.device.model },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  body = {};
  fireEvent.click(start);
  await screen.findByText(
    "Withdrawal check unavailable. Reconnect and try again.",
  );
  body = [{ deviceId: id, packageVersion: version }];
  fireEvent.click(start);
  await screen.findByText(/Withdrawn version\./);
  expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
  expect(
    screen.queryByRole("button", { name: "I see this observation" }),
  ).toBeNull();
  expect(
    localStorage.getItem(
      "pik-withdrawn:" +
        new URL("./", document.baseURI).href +
        ":" +
        id +
        "/" +
        version,
    ),
  ).toBe("1");
});
it("recovers an unknown public version without replacing the link", async () => {
  vi.stubGlobal("fetch", async () => Response.json([]));
  const hash = "#/device/voltas.183inv-can/8.0.0/guide/find-buttons";
  window.history.replaceState(null, "", hash);
  render(<App />);
  expect(
    screen.getByRole("heading", { name: "Panel or guide unavailable" }),
  ).toBeTruthy();
  expect(window.location.hash).toBe(hash);
  expect(
    screen
      .getByRole("link", { name: "Contribute a missing model" })
      .getAttribute("href"),
  ).toBe("#/contribute");
  fireEvent.click(
    screen.getByRole("link", { name: "Return to panel catalog" }),
  );
  const search = await screen.findByRole("searchbox");
  fireEvent.change(search, { target: { value: "VOLTAS 1.5 ton inverter AC" } });
  const card = screen.getByRole("article");
  expect(
    within(card).getByRole("heading", { name: "183INV CAN" }),
  ).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "washer" },
  });
  expect(screen.queryByRole("article")).toBeNull();
  expect(screen.getByText(/No matching panels/)).toBeTruthy();
});

it("updates the LG catalog card when the feed withdraws 0.1.1 and offers no upgrade from 0.1.0", async () => {
  const deviceId = "lg.t65sksf4z";
  const route = "#/device/" + deviceId + "/";
  const feed: { deviceId: string; packageVersion: string }[] = [];
  vi.stubGlobal("fetch", async () => Response.json(feed));
  render(<App />);
  const inspect = () => within(screen.getByRole("heading", { name: "T65SKSF4Z" }).closest("article")!)
    .getByRole("link", { name: /Inspect panel/ });
  expect(inspect().getAttribute("href")).toBe(route + "0.1.1");
  feed.push({ deviceId, packageVersion: "0.1.1" });
  fireEvent(window, new Event("focus"));
  await waitFor(() => expect(inspect().getAttribute("href")).toBe(route + "0.1.0"));
  fireEvent.click(inspect());
  await screen.findByText("Checked by TamilvananK on 2026-12-06.");
  expect(screen.queryByRole("link", { name: /Open newer version/ })).toBeNull();
  window.location.hash = route + "0.1.1";
  await screen.findByRole("alert");
  expect(screen.queryByRole("link", { name: /Open newer version/ })).toBeNull();
});
