// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
// These files cover the locked contributor-preview path, so they run without the owner reviews.
vi.mock("../../../registry/reviews/index.json", () => ({ default: {} }));
import index from "./generated/catalog.json";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import { PrintSheet } from "./PrintSheet.tsx";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("prints the selected flow with identity and the unreviewed warning on paper", () => {
  const entry = (index as Entry[]).find(
    (e) => e.manifest.device.model === "T65SKSF4Z",
  )!;
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  render(<PrintSheet entry={entry} guide={undefined} />);
  const workflow = entry.manifest.workflows[1]!;
  fireEvent.change(screen.getByLabelText("Guide to print"), {
    target: { value: workflow.id },
  });
  fireEvent.click(screen.getByText("Print sheet"));
  expect(print).toHaveBeenCalledOnce();
  const sheet = document.querySelector(".print-sheet")!;
  for (const selector of ["thead", "tfoot"]) {
    const text = sheet.querySelector(selector)!.textContent;
    for (const value of [
      "T65SKSF4Z",
      entry.manifest.device.variant,
      entry.digest.slice(0, 12),
      "Unreviewed",
      entry.manifest.packageVersion,
    ])
      expect(text).toContain(value);
  }
  expect(sheet.textContent).toContain(
    "UNREVIEWED — not checked against the device",
  );
  expect(sheet.textContent).toContain(
    workflow.steps[0]!.expectedObservation.en,
  );
  expect(sheet.textContent).not.toContain(
    entry.manifest.workflows[0]!.steps[0]!.instruction.en,
  );
  // The folder that hosts the app must not decide how long the header is: the sheet has to stay on one page.
  expect(sheet.querySelector("thead strong")!.textContent).toMatch(/ · lg\.t65sksf4z\/0\.1\.\d+$/);
  // Nobody has checked this guide, so nothing should lead people to it.
  expect(sheet.querySelector(".sticker")).toBeNull();
  expect(screen.queryByText(/QR code/)).toBeNull();
});
