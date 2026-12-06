// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App.tsx";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "#/");
});

it.each([
  { model: "T65SKSF4Z", route: "#/device/lg.t65sksf4z/0.1.0", summary: /Checked on the real washer/ },
  { model: "183INV CAN", route: "#/device/voltas.183inv-can/0.1.0", summary: /finding buttons only/ },
])("opens the owner-reviewed $model guides with reviewer, date and limits", async ({ model, route, summary }) => {
  vi.stubGlobal("fetch", async () => Response.json([]));
  window.history.replaceState(null, "", "#/");
  render(<App />);
  const card = within(screen.getByRole("heading", { name: model }).closest("article")!);
  expect(card.getByText("Device-tested")).toBeTruthy();
  expect(card.getByText(summary)).toBeTruthy();
  expect(card.queryByText("Guides locked until checked")).toBeNull();
  cleanup();
  window.history.replaceState(null, "", route);
  render(<App />);
  expect(await screen.findByRole("heading", { name: model, level: 1 })).toBeTruthy();
  expect(screen.getByText("Checked by TamilvananK on 2026-12-06.")).toBeTruthy();
  expect(screen.getAllByText(summary).length).toBeGreaterThan(0);
  expect(screen.queryByRole("heading", { name: "Guides locked until checked" })).toBeNull();
  expect(screen.getAllByRole("link").some(a => a.getAttribute("href")?.startsWith(route + "/guide/"))).toBe(true);
});
