// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import Editor from "./Editor.tsx";
import { inspectRaster } from "../../../../packages/package-io/raster.ts";
import { loadDraft, saveDraft } from "./drafts.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("authors three regions and two steps, saves, exports and imports into a fresh editor", async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("crypto", webcrypto);
  const urls = new Map<string, Blob>();
  let seq = 0;
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL(b: Blob) {
        const key = "blob:local/" + ++seq;
        urls.set(key, b);
        return key;
      }
      static revokeObjectURL(key: string) {
        urls.delete(key);
      }
    },
  );
  // jsdom has no native canvas or pixel decoder. Decode/encode real bytes with sharp for this integration test.
  let painted: Buffer | undefined;
  vi.stubGlobal("createImageBitmap", async (blob: Blob) => {
    const bytes = Buffer.from(await blob.arrayBuffer());
    const { info } = await sharp(bytes)
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { width: info.width, height: info.height, bytes, close() {} };
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        drawImage: (image: { bytes: Buffer }) => {
          painted = image.bytes;
        },
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) => {
    void sharp(painted)
      .png()
      .toBuffer()
      .then((buf) =>
        cb(new Blob([new Uint8Array(buf)], { type: "image/png" })),
      );
  });
  let download: Blob | undefined;
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    download = urls.get(this.href);
  });
  const fetchSpy = vi.fn(() => {
    throw new Error("Unexpected network request");
  });
  vi.stubGlobal("fetch", fetchSpy);
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const fill = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name, { exact: true }), {
      target: { value },
    });
  render(<Editor />);
  for (const [label, value] of Object.entries({
    "Device ID": "demo.test.paper",
    Manufacturer: "Fictional test studio",
    "Exact model": "Paper panel",
    "Region or variant": "Study 1",
    "Source title": "Original fixture",
    "Page, section or observation note": "Front illustration",
    "Source rights or license": "CC-BY-4.0",
    "Package attribution": "Physical Interface Kit contributors · CC BY 4.0",
  }))
    fill(label, value);
  click("Panel and controls");
  const original = await readFile(
    "registry/devices/demo.example.practice-panel/0.1.0/assets/front.png",
  );
  const photo = await sharp(original).withMetadata().jpeg().toBuffer();
  fireEvent.change(screen.getByLabelText("Add panel image"), {
    target: {
      files: [new NodeFile([photo], "drawing.jpg", { type: "image/jpeg" })],
    },
  });
  await screen.findByText("Sanitized panel image ready.");
  fill("Panel alternative text", "Practice control locations.");
  fill("Image license", "CC-BY-4.0");
  for (const [i, label] of ["Locator", "Signal", "Plate label"].entries()) {
    click("Add control");
    fill("Control label", label);
    fill("Accessible description", "Diagram feature " + (i + 1));
    fill("Physical location", "Row " + (i + 1));
    fill("Top", String(i * 0.2));
    fill("Left", String(0.1 + i * 0.1));
  }
  click("Workflows");
  click("Add workflow");
  fill("Workflow title", "Inspect the plate");
  for (const label of ["Locator", "Signal"]) {
    click("Add step");
    fill("Instruction", "Find " + label);
    fill("Expected observation", label + " identified");
  }
  const ref = within(screen.getByRole("group", { name: "Step controls" }));
  fireEvent.click(ref.getByLabelText("control-2"));
  click("Validate package");
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toMatch(
      /Valid package · SHA-256 [0-9a-f]{64}/,
    ),
  );
  const digest = screen.getByRole("status").textContent!.slice(-64);
  fireEvent.click(screen.getByText("Local drafts and packages"));
  click("Save local draft");
  await screen.findByText("Draft saved in this browser.");
  const draft = await loadDraft("demo.test.paper");
  expect(draft.content.manifest.controls.length).toBe(3);
  const png = draft.content.assets.get("assets/panel-1.png")!;
  expect(await inspectRaster(png, "assets/panel-1.png")).toMatchObject({
    width: 1200,
    height: 600,
  });
  expect(
    (await sharp(Buffer.from(await png.arrayBuffer())).metadata()).exif,
  ).toBeUndefined();
  await expect(saveDraft({ ...draft, revision: 0 })).rejects.toThrow(
    "changed in another tab",
  );
  click("Export ZIP");
  await screen.findByText("Validated ZIP exported.");
  expect(download).toBeTruthy();
  cleanup();
  vi.stubGlobal("indexedDB", new IDBFactory());
  render(<Editor />);
  fireEvent.click(screen.getByText("Local drafts and packages"));
  fireEvent.change(screen.getByLabelText("Import package ZIP"), {
    target: { files: [new Blob(["incomplete"])] },
  });
  const summary = await screen.findByRole("region", {
    name: "Validation summary",
  });
  expect(summary.textContent).toContain("E_ASSET /");
  expect(summary.textContent).toContain("Choose a complete ZIP file.");
  fireEvent.change(screen.getByLabelText("Import package ZIP"), {
    target: { files: [download] },
  });
  await screen.findByText("Package imported · Unreviewed · SHA-256 " + digest);
  expect(screen.getByText("Imported package · Unreviewed")).toBeTruthy();
  expect(
    await screen.findAllByRole("button", { name: /^Control [123], / }),
  ).toHaveLength(3);
  fill("Preview view", "workflow-1");
  fireEvent.click(screen.getByRole("checkbox"));
  click("Start guide");
  for (const label of ["Locator", "Signal"]) {
    expect(screen.getByRole("heading", { name: "Find " + label })).toBeTruthy();
    click("I see this observation");
  }
  expect(screen.getByRole("heading", { name: "Guide complete" })).toBeTruthy();
  click("Identity and sources");
  fill("Exact model", "Revised");
  expect(screen.getByText("Draft · Unreviewed · Unsaved changes")).toBeTruthy();
  expect(fetchSpy).not.toHaveBeenCalled();
}, 20000);
