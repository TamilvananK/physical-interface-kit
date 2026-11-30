import { createHash } from "node:crypto";
import { lstat, open, readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import sharp from "sharp";
import { validate } from "../core/src/validate.ts";
import type { Issue, Code } from "../core/src/issues.ts";
import type { PID } from "../schema/types.ts";

export class PackageError extends Error {
  issues: Issue[];
  constructor(issues: Issue[]) {
    super(
      issues.map((e) => e.code + " " + e.path + " " + e.message).join("\n"),
    );
    this.issues = issues;
  }
}
export function fail(code: Code, path: string, message: string): never {
  throw new PackageError([{ code, path, message }]);
}
async function directory(path: string) {
  const stat = await lstat(path).catch(() => null);
  if (!stat?.isDirectory())
    fail("E_ASSET", path, "Expected a local directory. Links are excluded.");
}
async function bytes(path: string, limit: number, field: string) {
  const stat = await lstat(path).catch(() => null);
  if (!stat?.isFile())
    fail("E_ASSET", field, "Supply a regular file at the declared path.");
  if (stat.size > limit) fail("E_LIMIT", field, "File exceeds the byte limit.");
  const handle = await open(path, "r");
  try {
    const buffer = Buffer.alloc(stat.size + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(
        buffer,
        offset,
        buffer.length - offset,
      );
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset !== stat.size)
      fail("E_ASSET", field, "File changed during validation.");
    return buffer.subarray(0, offset);
  } finally {
    await handle.close();
  }
}
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return (
      "{" +
      Object.keys(record)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(record[k]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value);
}
export async function readPackage(root: string) {
  await directory(root);
  const raw = await bytes(join(root, "device.json"), 1024 ** 2, "/device.json");
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch {
    fail("E_SCHEMA", "/device.json", "Supply valid UTF-8 JSON.");
  }
  const issues = validate(data);
  if (issues.length) throw new PackageError(issues);
  const manifest = data as PID;
  const files = new Map<string, Buffer>();
  files.set("device.json", Buffer.from(canonical(manifest)));
  files.set(
    "ATTRIBUTION.md",
    await bytes(join(root, "ATTRIBUTION.md"), 1024 ** 2, "/ATTRIBUTION.md"),
  );
  await directory(join(root, "assets"));
  let total = raw.length + files.get("ATTRIBUTION.md")!.length;
  for (const [i, p] of manifest.panels.entries()) {
    const field = "/panels/" + i + "/asset";
    const cached = files.get(p.asset);
    const asset =
      cached ?? (await bytes(join(root, p.asset), 8 * 1024 ** 2, field));
    if (!cached) total += asset.length;
    if (total > 25 * 1024 ** 2)
      fail("E_LIMIT", field, "Package exceeds 25 MiB.");
    const extension = extname(p.asset).slice(1);
    const format = extension === "jpg" ? "jpeg" : extension;
    const signatureMatches =
      format === "png"
        ? asset.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))
        : format === "jpeg"
          ? asset[0] === 255 && asset[1] === 216 && asset[2] === 255
          : asset.toString("ascii", 0, 4) === "RIFF" &&
            asset.toString("ascii", 8, 12) === "WEBP";
    if (!signatureMatches)
      fail("E_ASSET", field, "Raster signature does not match its filename.");
    try {
      const image = sharp(asset, {
        limitInputPixels: 4096 ** 2,
        failOn: "warning",
      });
      const meta = await image.metadata();
      if (
        meta.format !== format ||
        meta.width !== p.width ||
        meta.height !== p.height ||
        (meta.pages ?? 1) !== 1 ||
        (meta.orientation ?? 1) !== 1
      )
        throw new Error("image mismatch");
      await image.stats();
    } catch {
      fail(
        "E_ASSET",
        field,
        "Supply a single matching raster with the declared format, orientation and dimensions.",
      );
    }
    files.set(p.asset, asset);
  }
  for (const path of await readdir(root))
    if (!["device.json", "assets", "ATTRIBUTION.md"].includes(path))
      fail("E_ASSET", path, "Unexpected package entry.");
  for (const path of await readdir(join(root, "assets")))
    if (!files.has("assets/" + path))
      fail("E_ASSET", path, "Unreferenced asset.");
  const hashes = [...files.keys()]
    .sort()
    .map((path) => [
      path,
      createHash("sha256").update(files.get(path)!).digest("hex"),
    ]);
  const digest = createHash("sha256")
    .update(JSON.stringify(hashes))
    .digest("hex");
  return { manifest, files, digest };
}
