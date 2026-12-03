// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import catalog from "./generated/catalog.json";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import { MismatchHelp } from "./MismatchHelp.tsx";
import { Guide } from "./Guide.tsx";
import { catalogUi } from "./catalog-strings.ts";
import { Blob as NodeBlob } from "node:buffer";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
});
function setup(hints: boolean) {
  const entry = structuredClone(
    (catalog as Entry[]).find((e) => e.status === "demo")!,
  );
  const m = entry.manifest,
    w = m.workflows[0]!,
    step = w.steps[0]!;
  if (!hints) {
    delete step.ifDifferent;
    delete w.safeStop;
  }
  render(<MismatchHelp m={m} w={w} step={step} number={1} entry={entry} />);
  return { entry, m, w, step };
}
it("shows the cited step and workflow help, and copies only the displayed diagnostic fields", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  const { entry, m, w, step } = setup(true);
  expect(screen.getByText(step.ifDifferent!.text.en!)).toBeTruthy();
  expect(screen.getByText(w.safeStop!.text.en!)).toBeTruthy();
  const note = document.querySelector("pre")!.textContent;
  expect(note.split("\n")).toEqual([
    "Package ID: " + m.device.id,
    "Version: " + m.packageVersion,
    "Digest: " + entry.digest.slice(0, 12),
    "Review status: demo",
    "Workflow ID: " + w.id,
    "Step: 1",
    "Expected observation: " + step.expectedObservation.en,
    "App build: development",
  ]);
  fireEvent.click(screen.getByText("Copy what happened"));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(note));
});
it("falls back to generic stop help and a text download when clipboard is unavailable", async () => {
  vi.stubGlobal("Blob", NodeBlob);
  setup(false);
  expect(screen.getByText(catalogUi.genericStop)).toBeTruthy();
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  fireEvent.click(screen.getByText("Copy what happened"));
  await waitFor(() => expect(click).toHaveBeenCalledOnce());
  expect(click.mock.instances[0]).toHaveProperty("download", "guide-stop.txt");
});
it("stops a local preview at the differing step and labels the local digest unreviewed", async () => {
  const m = (catalog as Entry[]).find((e) => e.status === "demo")!.manifest;
  const w = m.workflows[0]!;
  const digest = vi.fn(async () => "a".repeat(64));
  render(<Guide m={m} w={w} base="" previewDigest={digest} />);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Start guide"));
  fireEvent.click(await screen.findByText("I see this observation"));
  fireEvent.click(screen.getByText("My observation differs"));
  expect(await screen.findByText("Stopped on a mismatch")).toBeTruthy();
  expect(screen.getByText(w.steps[1]!.ifDifferent!.text.en!)).toBeTruthy();
  await screen.findByText("Copy what happened");
  const note = document.querySelector("pre")!.textContent;
  expect(note).toContain("Digest: aaaaaaaaaaaa\nReview status: unreviewed");
  expect(note).toContain(
    "Step: 2\nExpected observation: " + w.steps[1]!.expectedObservation.en,
  );
  expect(screen.queryByText("I see this observation")).toBeNull();
});
