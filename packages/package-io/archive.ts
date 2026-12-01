import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter,
  Uint8ArrayReader,
} from "@zip.js/zip.js/lib/zip-core-native.js";
import { validate } from "../core/src/validate.ts";
import type { PID } from "../schema/types.ts";
import { canonical, fail, packageDigest, PackageError } from "./shared.ts";
import { inspectRaster, verifyPixels, MiB } from "./raster.ts";
export interface DevicePackage {
  manifest: PID;
  attribution: string;
  assets: Map<string, Blob>;
}
const encoder = new TextEncoder();
const text = (data: Uint8Array, path: string) => {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      data,
    );
  } catch {
    fail("E_SCHEMA", path, "Supply UTF-8 text.");
  }
};
const assetPath = /^assets\/[a-z0-9][a-z0-9_-]*\.(png|jpe?g|webp)$/;
const MAX_TOTAL = 25 * MiB;
type PixelCheck = typeof verifyPixels;

// Preflight the standard end record before the library reads the directory.
// This exchange format needs neither split disks nor ZIP64 directory sizes.
async function checkDirectoryBudget(blob: Blob) {
  const tail = new Uint8Array(
    await blob.slice(Math.max(0, blob.size - 65557)).arrayBuffer(),
  );
  const view = new DataView(tail.buffer);
  for (let i = tail.length - 22; i >= 0; i--) {
    if (
      view.getUint32(i, true) !== 0x06054b50 ||
      i + 22 + view.getUint16(i + 20, true) !== tail.length
    )
      continue;
    const count = view.getUint16(i + 10, true),
      size = view.getUint32(i + 12, true),
      offset = view.getUint32(i + 16, true);
    if (count > 100 || size > MiB)
      fail(
        "E_LIMIT",
        "/",
        "Use at most 100 entries and 1 MiB of directory metadata.",
      );
    if (
      view.getUint32(i + 4, true) !== 0 ||
      view.getUint16(i + 8, true) !== count ||
      offset + size !== blob.size - tail.length + i
    )
      fail(
        "E_ASSET",
        "/",
        "Use a complete single-disk ZIP with a standard directory.",
      );
    return;
  }
  fail("E_ASSET", "/", "Choose a complete ZIP file.");
}

async function packageFiles(pkg: DevicePackage, verify: PixelCheck) {
  const issues = validate(pkg.manifest);
  if (issues.length) throw new PackageError(issues);
  const json = encoder.encode(canonical(pkg.manifest));
  const attribution = encoder.encode(pkg.attribution);
  if (json.length > MiB || attribution.length > MiB)
    fail("E_LIMIT", "/", "Limit each text file to 1 MiB.");
  if (!pkg.attribution.trim())
    fail(
      "E_SOURCE",
      "/ATTRIBUTION.md",
      "Add an attribution and rights declaration.",
    );
  const files = new Map<string, Uint8Array>([
    ["device.json", json],
    ["ATTRIBUTION.md", attribution],
  ]);
  let total = json.length + attribution.length;
  for (const [i, p] of pkg.manifest.panels.entries()) {
    const field = "/panels/" + i + "/asset";
    const blob = pkg.assets.get(p.asset);
    if (!blob) fail("E_ASSET", field, "Import the declared panel image.");
    if (!files.has(p.asset)) total += blob.size;
    if (total > MAX_TOTAL)
      fail("E_LIMIT", field, "Keep package content within 25 MiB.");
    const meta = await inspectRaster(blob, p.asset);
    if (meta.width !== p.width || meta.height !== p.height)
      fail("E_ASSET", field, "Match the panel dimensions to its image.");
    if (!files.has(p.asset)) {
      await verify(blob, p.width, p.height, field);
      files.set(p.asset, new Uint8Array(await blob.arrayBuffer()));
    }
  }
  for (const path of pkg.assets.keys())
    if (!files.has(path))
      fail("E_ASSET", path, "Remove the unreferenced file.");
  return files;
}
export async function validatePackage(
  pkg: DevicePackage,
  verify: PixelCheck = verifyPixels,
) {
  return packageDigest(await packageFiles(pkg, verify));
}
export async function exportZip(
  pkg: DevicePackage,
  verify: PixelCheck = verifyPixels,
) {
  const files = await packageFiles(pkg, verify);
  const digest = await packageDigest(files);
  const writer = new ZipWriter(new BlobWriter("application/zip"), {
    useWebWorkers: false,
    level: 0,
    dataDescriptor: false,
  });
  for (const name of [...files.keys()].sort())
    await writer.add(name, new Uint8ArrayReader(files.get(name)!));
  return writer.close(Uint8Array.from(encoder.encode("pid-sha256=" + digest)));
}
export async function importZip(blob: Blob, verify: PixelCheck = verifyPixels) {
  if (blob.size > 26 * MiB)
    fail("E_LIMIT", "/", "Select a ZIP of at most 26 MiB.");
  await checkDirectoryBudget(blob);
  const reader = new ZipReader(new BlobReader(blob), {
    strictness: "strict",
    checkSignature: true,
    checkOverlappingEntry: true,
    useWebWorkers: false,
  });
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  let expanded = 0;
  const ranges: { start: number; end: number }[] = [];
  try {
    for await (const e of reader.getEntriesGenerator()) {
      const name = e.filename;
      if (files.size >= 100)
        fail("E_LIMIT", "/", "Limit the archive to 100 entries.");
      if (files.has(name))
        fail("E_DUPLICATE", name, "Use each package path once.");
      const allowed =
        name === "device.json" ||
        name === "ATTRIBUTION.md" ||
        (assetPath.test(name) && !/\s/.test(name));
      const mode = (e.externalFileAttributes >>> 16) & 0xf000;
      if (
        !allowed ||
        name.length > 128 ||
        text(e.rawFilename, name) !== name ||
        e.symlink ||
        e.directory ||
        e.encrypted ||
        (mode && mode !== 0x8000) ||
        e.externalFileAttributes & 0x400 ||
        e.zip64 ||
        ![0, 8].includes(e.compressionMethod)
      )
        fail(
          "E_ASSET",
          name,
          "Use only regular package files, stored or deflated, with relative ASCII names.",
        );
      const limit = name.startsWith("assets/") ? 8 * MiB : MiB;
      if (
        e.uncompressedSize > limit ||
        expanded + e.uncompressedSize > MAX_TOTAL
      )
        fail("E_LIMIT", name, "Reduce the expanded file or package size.");
      // Never allocate from an unchecked directory size or retain a chunk beyond either budget.
      const bytes = new Uint8Array(e.uncompressedSize);
      let offset = 0;
      await e.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            if (
              offset + chunk.length > bytes.length ||
              expanded + chunk.length > MAX_TOTAL
            )
              fail(
                "E_LIMIT",
                name,
                "Expanded data exceeds its limit or declared size.",
              );
            bytes.set(chunk, offset);
            offset += chunk.length;
            expanded += chunk.length;
          },
        }),
      );
      if (offset !== bytes.length)
        fail("E_ASSET", name, "Replace the truncated ZIP entry.");
      const local = e.localDirectory;
      if (!local || e.warnings?.length)
        fail(
          "E_ASSET",
          name,
          "Supply an entry with consistent local metadata.",
        );
      const desc = local.dataDescriptor;
      const suffix = desc
        ? (desc.signature ? 4 : 0) + (desc.zip64 ? 20 : 12)
        : 0;
      ranges.push({
        start: e.offset,
        end: local.dataOffset + e.compressedSize + suffix,
      });
      files.set(name, bytes);
    }
    if (reader.warnings?.length)
      fail(
        "E_ASSET",
        "/",
        "Supply an unambiguous ZIP with valid entry metadata.",
      );
    let end = 0;
    for (const range of ranges.sort((a, b) => a.start - b.start)) {
      if (range.start !== end)
        fail("E_ASSET", "/", "Remove overlapping or unlisted ZIP data.");
      end = range.end;
    }
    if (end !== reader.directoryOffset)
      fail("E_ASSET", "/", "Remove unlisted data before the ZIP directory.");
    const raw = files.get("device.json"),
      credit = files.get("ATTRIBUTION.md");
    if (!raw || !credit)
      fail("E_ASSET", "/", "Include device.json and ATTRIBUTION.md.");
    let manifest: unknown;
    try {
      manifest = JSON.parse(text(raw, "/device.json"));
    } catch {
      fail("E_SCHEMA", "/device.json", "Supply valid UTF-8 JSON.");
    }
    const assets = new Map<string, Blob>();
    for (const [path, data] of files)
      if (path.startsWith("assets/")) assets.set(path, new Blob([data]));
    const pkg = {
      manifest: manifest as PID,
      assets,
      attribution: text(credit, "/ATTRIBUTION.md"),
    };
    const digest = await validatePackage(pkg, verify);
    const comment = text(reader.comment, "/zip-comment");
    if (comment && comment !== "pid-sha256=" + digest)
      fail(
        "E_REVIEW_DIGEST",
        "/zip-comment",
        "Content differs from the package checksum. Use an intact export.",
      );
    return { ...pkg, digest, status: "unreviewed" as const };
  } catch (error) {
    if (error instanceof PackageError) throw error;
    fail(
      "E_ASSET",
      "/",
      "Cannot read this ZIP. Use a complete, unencrypted PID package.",
    );
  } finally {
    await reader.close();
  }
}
