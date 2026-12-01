// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { App } from "./App.tsx";
import catalog from "./generated/catalog.json";

// Non-demo entries exist only in this renderer test. Keep the actual registry fictional.
vi.mock("./generated/catalog.json", async (importOriginal) => {
  const { default: entries } = await importOriginal<{
    default: typeof catalog;
  }>();
  const demo = entries[0]!;
  const samples = ["unreviewed", "reviewed"].map((name) => ({
    ...demo,
    digest: name,
    manifest: {
      ...demo.manifest,
      device: { ...demo.manifest.device, id: name, category: "printer" },
    },
  }));
  return { default: [demo, ...samples] };
});
vi.mock("../../../registry/reviews/index.json", () => ({
  default: { reviewed: { status: "source-reviewed" } },
}));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("labels each catalog card by category and digest-bound registry status", () => {
  render(<App />);
  const [demo, unreviewed, reviewed] = screen.getAllByRole("article");
  expect(within(demo!).getByText(/fictional device/)).toBeTruthy();
  expect(within(unreviewed!).getByText("Unreviewed")).toBeTruthy();
  expect(within(reviewed!).getByText("Source-reviewed")).toBeTruthy();
  expect(screen.getAllByText(/fictional device/)).toHaveLength(1);
});

it.each(["detail", "guide", "unavailable"])(
  "scopes the status to the resolved %s page",
  (page) => {
    const m = catalog[1]!.manifest;
    const base = "#/device/" + m.device.id + "/" + m.packageVersion;
    const path =
      page === "guide"
        ? "/guide/" + m.workflows[0]!.id
        : page === "unavailable"
          ? "/guide/missing"
          : "";
    window.history.replaceState(null, "", base + path);
    render(<App />);
    expect(screen.queryByText(/fictional device/)).toBeNull();
    if (page === "unavailable")
      expect(screen.queryByText("Unreviewed")).toBeNull();
    else expect(screen.getByText("Unreviewed")).toBeTruthy();
    if (page === "detail") {
      expect(
        screen
          .getByRole("link", { name: "Package attribution and rights" })
          .getAttribute("href"),
      ).toBe(catalog[1]!.base + "ATTRIBUTION.md");
      expect(screen.queryByText("Artwork and guide · CC BY 4.0")).toBeNull();
    }
    if (page === "guide") {
      expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
      expect(
        screen.getByRole("link", { name: "Return to panel catalog" }),
      ).toBeTruthy();
    }
  },
);
