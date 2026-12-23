// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import manifest from "../../../registry/devices/lg.t65sksf4z/0.1.1/device.json";
import { App } from "./App.tsx";

const washer = "#/device/lg.t65sksf4z/";
const [IDENTIFY, NORMAL] = manifest.workflows.map((w) => w.title.en) as [string, string];

function open(hash: string, withdrawn: unknown = []) {
  vi.stubGlobal("fetch", async () => Response.json(withdrawn));
  window.history.replaceState(null, "", hash);
  render(<App />);
}
const card = () => within(screen.getByRole("heading", { name: "Available guides" }).closest("section")!);
const guides = () => card().getAllByRole("link").map((a) => a.textContent).slice(0, 2);
const toPrint = () => screen.getByLabelText<HTMLSelectElement>("Guide to print").value;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "#/");
});

it("opens the device page with the sticker's guide first, and still asks for the label", async () => {
  open(washer + "0.1.1?guide=select-normal");
  expect(screen.getByRole("heading", { name: "T65SKSF4Z", level: 1 })).toBeTruthy();
  expect(guides()).toEqual([NORMAL, IDENTIFY]);
  expect(toPrint()).toBe("select-normal");
  await userEvent.click(card().getByRole("link", { name: NORMAL }));
  expect(window.location.hash).toBe(washer + "0.1.1/guide/select-normal");
  expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Start guide" })).disabled).toBe(true);
  expect(screen.getByLabelText<HTMLInputElement>("Model on label").value).toBe("");
});

it("follows a second sticker on the page that is already open", async () => {
  open(washer + "0.1.1?guide=select-normal");
  act(() => { window.location.hash = washer + "0.1.1?guide=identify"; });
  await waitFor(() => expect(guides()).toEqual([IDENTIFY, NORMAL]));
  expect(toPrint()).toBe("identify");
});

it.each(["?guide=no-such-guide", "?guide=", "?", ""])("opens the plain device page for %j", (query) => {
  open(washer + "0.1.1" + query);
  expect(guides()).toEqual([IDENTIFY, NORMAL]);
  expect(toPrint()).toBe("identify");
});

it.each([
  { query: "?guide=select-normal", kept: "?guide=select-normal" },
  { query: "?guide=no-such-guide", kept: "" },
])("leads from a replaced version to the newer one ($query)", ({ query, kept }) => {
  open(washer + "0.1.0" + query);
  expect(screen.getByRole("link", { name: "Open newer version 0.1.1" }).getAttribute("href")).toBe(washer + "0.1.1" + kept);
});

it("offers the current version when the sticker's version is gone", () => {
  open(washer + "0.0.9?guide=select-normal");
  expect(screen.getByRole("heading", { name: "Panel or guide unavailable" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open T65SKSF4Z, version 0.1.1" }).getAttribute("href"))
    .toBe(washer + "0.1.1?guide=select-normal");
});

// Keep this last: a withdrawal stays known for as long as the page is open.
it("warns about a withdrawn version and prints no sticker for it", async () => {
  open(washer + "0.1.0?guide=select-normal", [{ deviceId: "lg.t65sksf4z", packageVersion: "0.1.0" }]);
  expect((await screen.findByRole("alert")).textContent).toMatch(/^Withdrawn version\./);
  expect(card().queryByRole("link", { name: NORMAL })).toBeNull();
  expect(document.querySelector(".print-sheet")!.textContent).toContain("Do not use this guide");
  expect(document.querySelector(".sticker")).toBeNull();
  expect(screen.queryByText(/QR code/)).toBeNull();
});
