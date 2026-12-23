// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App.tsx";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "#/");
});

it.each([
  { model: "T65SKSF4Z", route: "#/device/lg.t65sksf4z/0.1.1", summary: /Checked on the real washer/ },
  { model: "183INV CAN", route: "#/device/voltas.183inv-can/0.1.1", summary: /finding buttons only/ },
])("opens the owner-reviewed $model guides with reviewer, date and limits", async ({ model, route, summary }) => {
  vi.stubGlobal("fetch", async () => Response.json([]));
  window.history.replaceState(null, "", "#/");
  render(<App />);
  const card = within(screen.getByRole("heading", { name: model }).closest("article")!);
  expect(card.getByText("Device-tested")).toBeTruthy();
  expect(card.getByText(summary)).toBeTruthy();
  expect(card.queryByText("Guides locked until checked")).toBeNull();
  const inspect = card.getByRole("link", { name: /Inspect panel/ });
  expect(inspect.getAttribute("href")).toBe(route);
  await userEvent.click(inspect);
  expect(await screen.findByRole("heading", { name: model, level: 1 })).toBeTruthy();
  expect(screen.getByText("Checked by TamilvananK on 2026-12-06.")).toBeTruthy();
  expect(screen.getByText("Confirmed for version 0.1.1 on 2026-12-08.")).toBeTruthy();
  expect(screen.getByText(/^Last review:/).textContent).toBe("Last review: 2026-12-06");
  expect(screen.getAllByText(summary).length).toBeGreaterThan(0);
  expect(screen.queryByRole("heading", { name: "Guides locked until checked" })).toBeNull();
  expect(screen.getAllByRole("link").some(a => a.getAttribute("href")?.startsWith(route + "/guide/"))).toBe(true);
});

it.each(["lg.t65sksf4z", "voltas.183inv-can"])("links the reviewed %s 0.1.0 page to the newer version by keyboard", async id => {
  const device = "#/device/" + id + "/";
  window.history.replaceState(null, "", device + "0.1.0");
  vi.stubGlobal("fetch", async () => Response.json([]));
  const user = userEvent.setup();
  render(<App />);
  expect(screen.getByText("Checked by TamilvananK on 2026-12-06.")).toBeTruthy();
  expect(screen.queryByText(/Confirmed for version/)).toBeNull();
  expect(screen.getAllByRole("link").some(a => a.getAttribute("href")?.startsWith(device + "0.1.0/guide/"))).toBe(true);
  const link = screen.getByRole("link", { name: "Open newer version 0.1.1" });
  expect(link.getAttribute("href")).toBe(device + "0.1.1");
  await user.tab();
  expect(document.activeElement).toBe(link);
  await user.keyboard("{Enter}");
  expect(await screen.findByText("Confirmed for version 0.1.1 on 2026-12-08.")).toBeTruthy();
  expect(window.location.hash).toBe(device + "0.1.1");
  expect(screen.queryByRole("link", { name: /Open newer version/ })).toBeNull();
});
