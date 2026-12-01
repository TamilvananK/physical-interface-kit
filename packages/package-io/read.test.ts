import { afterEach, beforeEach, expect, it } from "vitest";
import { cp, mkdtemp, readFile, rm, writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { readPackage } from "./read.ts";
const fixture = "registry/devices/demo.example.practice-panel/0.1.0";
let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "pik-fixture-"));
  await cp(fixture, dir, { recursive: true });
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
it("rejects embedded image metadata on the registry directory path", async () => {
  const path = join(dir, "assets/front.png");
  const bytes = await sharp(await readFile(path))
    .withMetadata()
    .png()
    .toBuffer();
  expect((await sharp(bytes).metadata()).exif).toBeDefined();
  await writeFile(path, bytes);
  await expect(readPackage(dir).then(() => undefined)).rejects.toMatchObject({
    issues: [
      expect.objectContaining({ code: "E_ASSET", path: "/panels/0/asset" }),
    ],
  });
});
it("rejects a missing image", async () => {
  await unlink(join(dir, "assets/front.png"));
  await expect(readPackage(dir)).rejects.toMatchObject({
    issues: [
      { code: "E_ASSET", path: "/panels/0/asset", message: expect.any(String) },
    ],
  });
});
it.each([
  "bad signature",
  "wrong dimensions",
  "oversized manifest",
  "oversized image",
  "bad json",
  "unexpected file",
])("rejects %s", async (reason) => {
  const path = join(dir, "device.json");
  const manifest = JSON.parse(await readFile(path, "utf8"));
  if (reason === "bad signature")
    await writeFile(join(dir, "assets/front.png"), "not a raster");
  if (reason === "wrong dimensions") {
    manifest.panels[0].width--;
    await writeFile(path, JSON.stringify(manifest));
  }
  if (reason === "oversized manifest")
    await writeFile(path, Buffer.alloc(1024 * 1024 + 1));
  if (reason === "oversized image")
    await writeFile(
      join(dir, "assets/front.png"),
      Buffer.alloc(8 * 1024 * 1024 + 1),
    );
  if (reason === "bad json") await writeFile(path, "{");
  if (reason === "unexpected file")
    await writeFile(join(dir, "unknown.txt"), "unexpected");
  const code = reason.startsWith("oversized")
    ? "E_LIMIT"
    : reason === "bad json"
      ? "E_SCHEMA"
      : "E_ASSET";
  await expect(readPackage(dir)).rejects.toMatchObject({
    issues: expect.arrayContaining([expect.objectContaining({ code })]),
  });
});
it("computes a stable digest across manifest formatting", async () => {
  const pkg = await readPackage(dir);
  await writeFile(join(dir, "device.json"), JSON.stringify(pkg.manifest));
  expect((await readPackage(dir)).digest).toBe(pkg.digest);
});

it.each([Buffer.from("  "), Buffer.from([255])])(
  "rejects missing or unreadable rights text",
  async (value) => {
    await writeFile(join(dir, "ATTRIBUTION.md"), value);
    await expect(readPackage(dir)).rejects.toMatchObject({
      issues: [
        expect.objectContaining({ code: "E_SOURCE", path: "/ATTRIBUTION.md" }),
      ],
    });
  },
);
