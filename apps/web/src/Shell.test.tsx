// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "./App.tsx";

// Stands in for an editor chunk that cannot be fetched, for example offline before its first use.
vi.mock("./editor/Editor.tsx", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

beforeEach(() => {
  vi.stubGlobal("fetch", async () => Response.json([]));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});
function open(hash: string) {
  window.history.replaceState(null, "", hash);
  return render(<App />);
}

it("keeps the rest of the app usable when the editor cannot load", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  open("#/editor");
  expect(await screen.findByRole("heading", { name: "This part didn't load" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Reload the page" })).toBeTruthy();
  // The error belongs to the editor. Going back to the catalog clears it.
  window.location.hash = "#/";
  expect(await screen.findByRole("searchbox", { name: "Search catalog" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "This part didn't load" })).toBeNull();
});

it.each([["#/", "Panel catalog"], ["#/library", "Library"]])("marks the current page in the menu for %s", (hash, name) => {
  open(hash);
  const links = within(screen.getByRole("navigation")).getAllByRole("link");
  expect(links.filter(a => a.getAttribute("aria-current") === "page").map(a => a.textContent)).toEqual([name]);
});

it("links the source code, policies and a way to report a problem from every page", () => {
  open("#/library");
  const footer = within(screen.getByRole("contentinfo"));
  const repo = "https://github.com/TamilvananK/physical-interface-kit";
  expect(footer.getAllByRole("link").map(a => [a.textContent, a.getAttribute("href")])).toEqual([
    ["Report a problem", repo + "/issues/new/choose"],
    ["Source code", repo],
    ["Privacy", repo + "/blob/main/docs/privacy.md"],
    ["Accessibility", repo + "/blob/main/docs/accessibility.md"],
  ]);
});

it("names each appliance in plain words and lists its guides on the card", () => {
  open("#/");
  const card = within(screen.getByRole("heading", { name: "T65SKSF4Z" }).closest("article")!);
  expect(card.getByText("LG washer")).toBeTruthy();
  expect(within(card.getByRole("list", { name: "Guides" })).getAllByRole("listitem").map(li => li.textContent))
    .toEqual(["Identify controls without pressing them", "Check Normal and water level before Start"]);
});

it("offers the current version when a link names a version that is not in the catalog", () => {
  open("#/device/voltas.183inv-can/8.0.0/guide/find-buttons");
  expect(screen.getByRole("heading", { name: "Panel or guide unavailable" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open 183INV CAN, version 0.1.1" }).getAttribute("href"))
    .toBe("#/device/voltas.183inv-can/0.1.1");
  expect(window.location.hash).toBe("#/device/voltas.183inv-can/8.0.0/guide/find-buttons");
});

it("offers no other device for an unknown device ID", () => {
  open("#/device/voltas.unknown/1.0.0");
  expect(screen.getByRole("heading", { name: "Panel or guide unavailable" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /^Open .* version/ })).toBeNull();
});
