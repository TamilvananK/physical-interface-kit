import { expect, it } from "vitest";
import {
  BlobWriter,
  Uint8ArrayReader,
  ZipWriter,
} from "@zip.js/zip.js/lib/zip-core-native.js";
import sharp from "sharp";
import { readPackage } from "./read.ts";
import { importZip, exportZip } from "./archive.ts";
const root = "registry/devices/demo.example.practice-panel/0.1.0";
const fixture = await readPackage(root);
const encoder = new TextEncoder();
async function zip(
  files: Map<string, Uint8Array>,
  digest = fixture.digest,
  level = 0,
) {
  const writer = new ZipWriter(new BlobWriter(), {
    useWebWorkers: false,
    level,
  });
  for (const [name, data] of files)
    await writer.add(name, new Uint8ArrayReader(data));
  return writer.close(encoder.encode("pid-sha256=" + digest));
}
async function verify(blob: Blob) {
  await sharp(Buffer.from(await blob.arrayBuffer())).stats();
}
const error = (code: string) => ({
  issues: expect.arrayContaining([expect.objectContaining({ code })]),
});
it.each([
  "../front.png",
  "/front.png",
  "C:/front.png",
  "assets\\front.png",
  "extra.txt",
  "assets/unused.png",
])("rejects unexpected entry %s", async (name) => {
  const files = new Map(fixture.files);
  files.set(name, Buffer.from([1]));
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_ASSET"),
  );
});
it("rejects duplicate entries before a name can overwrite existing bytes", async () => {
  const files = new Map(fixture.files);
  files.set("assets/fronx.png", files.get("assets/front.png")!);
  const raw = Buffer.from(await (await zip(files)).arrayBuffer());
  const marker = Buffer.from("assets/fronx.png");
  for (
    let at = raw.indexOf(marker);
    at >= 0;
    at = raw.indexOf(marker, at + marker.length)
  )
    raw.write("assets/front.png", at);
  await expect(importZip(new Blob([raw]), verify)).rejects.toMatchObject({
    issues: expect.any(Array),
  });
});
it("rejects a wrong raster signature", async () => {
  const files = new Map(fixture.files);
  files.set("assets/front.png", Buffer.from("plain text"));
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_ASSET"),
  );
});
it("limits compressed input and entry size", async () => {
  await expect(
    importZip(new Blob([new Uint8Array(27 * 1024 ** 2)]), verify),
  ).rejects.toMatchObject(error("E_LIMIT"));
  const files = new Map(fixture.files);
  files.set("device.json", Buffer.alloc(1024 ** 2 + 1));
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_LIMIT"),
  );
});
it("rejects malformed archives, missing assets, spoofed review fields and tampered digest", async () => {
  await expect(importZip(new Blob(["invalid"]), verify)).rejects.toMatchObject(
    error("E_ASSET"),
  );
  const files = new Map(fixture.files);
  files.delete("assets/front.png");
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_ASSET"),
  );
  files.set(
    "device.json",
    Buffer.from(
      JSON.stringify({ ...fixture.manifest, status: "device-tested" }),
    ),
  );
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_SCHEMA"),
  );
  await expect(
    importZip(await zip(fixture.files, "0".repeat(64)), verify),
  ).rejects.toMatchObject(error("E_REVIEW_DIGEST"));
});
it("round trips the independent CLI package, original attribution, pixels and digest as unreviewed", async () => {
  const original = await importZip(await zip(fixture.files), verify);
  const result = await importZip(await exportZip(original, verify), verify);
  expect(result.status).toBe("unreviewed");
  expect(result.digest).toBe(fixture.digest);
  expect(result.manifest).toEqual(fixture.manifest);
  expect(result.attribution).toBe(
    fixture.files.get("ATTRIBUTION.md")!.toString(),
  );
  expect(
    Buffer.from(await result.assets.get("assets/front.png")!.arrayBuffer()),
  ).toEqual(fixture.files.get("assets/front.png"));
});
it("recognizes a regular deflated directory package without a checksum claim", async () => {
  const writer = new ZipWriter(new BlobWriter(), {
    useWebWorkers: false,
    level: 6,
  });
  for (const [name, data] of fixture.files)
    await writer.add(name, new Uint8ArrayReader(data));
  expect((await importZip(await writer.close(), verify)).digest).toBe(
    fixture.digest,
  );
});
it("rejects symbolic links, excess entries and cumulative expanded bytes", async () => {
  const writer = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  await writer.add(
    "device.json",
    new Uint8ArrayReader(encoder.encode("target")),
    { unixMode: 0o120777 },
  );
  await expect(importZip(await writer.close(), verify)).rejects.toMatchObject(
    error("E_ASSET"),
  );
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < 101; i++)
    files.set("assets/file-" + i + ".png", Uint8Array.of(i));
  await expect(importZip(await zip(files), verify)).rejects.toMatchObject(
    error("E_LIMIT"),
  );
  files.clear();
  const part = new Uint8Array(7 * 1024 ** 2);
  for (let i = 0; i < 4; i++) files.set("assets/part-" + i + ".png", part);
  const compressed = await zip(files, fixture.digest, 6);
  expect(compressed.size).toBeLessThan(1024 ** 2);
  await expect(importZip(compressed, verify)).rejects.toMatchObject(
    error("E_LIMIT"),
  );
});
