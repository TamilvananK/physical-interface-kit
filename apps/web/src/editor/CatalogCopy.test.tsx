// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { webcrypto } from "node:crypto";
import { Blob as NodeBlob } from "node:buffer";
import { IDBFactory } from "fake-indexeddb";
import sharp from "sharp";
import { App } from "../App.tsx";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import { readPackage } from "../../../../packages/package-io/read.ts";
import {
  canonical,
  packageDigest,
} from "../../../../packages/package-io/shared.ts";

const registry = vi.hoisted(() => ({
  entries: [] as Entry[],
  reviews: {} as Record<string, { status: string }>,
}));
vi.mock("../generated/catalog.json", () => ({ default: registry.entries }));
vi.mock("../../../../registry/reviews/index.json", () => ({
  default: registry.reviews,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});
it("drops a catalog review when opening the package for editing", async () => {
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:local-preview";
      }
      static revokeObjectURL() {}
    },
  );
  vi.stubGlobal("createImageBitmap", async (blob: Blob) => {
    const { info } = await sharp(Buffer.from(await blob.arrayBuffer()))
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { width: info.width, height: info.height, close() {} };
  });
  // A synthetic review exists only in this test's catalog module.
  const { manifest, files } = await readPackage(
    "registry/devices/demo.example.practice-panel/0.1.0",
  );
  manifest.device.category = "printer";
  manifest.workflows[0]!.risk = "routine-low-risk";
  files.set("device.json", Buffer.from(canonical(manifest)));
  const digest = await packageDigest(files),
    base = "catalog/test/";
  registry.entries.push({ manifest, base, digest, status: "demo" });
  registry.reviews[digest] = { status: "source-reviewed" };
  vi.stubGlobal("fetch", async (url: string) => {
    const bytes = files.get(url.slice(base.length));
    if (!bytes || !url.startsWith(base)) throw new Error("Unexpected request.");
    return new Response(new Uint8Array(bytes));
  });
  window.history.replaceState(
    null,
    "",
    "#/device/" + manifest.device.id + "/" + manifest.packageVersion,
  );
  render(<App />);
  expect(screen.getByText("Source-reviewed")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: "Edit a local copy" }));
  await screen.findByText("Catalog copy opened as a local draft.");
  expect(screen.getByText("Draft · Unreviewed")).toBeTruthy();
  expect(screen.queryByText("Source-reviewed")).toBeNull();
  fireEvent.change(screen.getByLabelText("Exact model"), {
    target: { value: "Local revision" },
  });
  expect(screen.getByText("Draft · Unreviewed · Unsaved changes")).toBeTruthy();
});
