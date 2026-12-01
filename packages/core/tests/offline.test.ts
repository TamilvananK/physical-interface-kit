import { memoryCache as memory } from "../../../tests/memory-cache.ts";
import { expect, it } from "vitest";
import {
  saveVersion,
  readSaved,
  removeVersion,
  listSaved,
} from "../../../apps/web/src/offline/store.ts";
import { writePackageFiles } from "../../package-io/write-zip.ts";
import { importZip } from "../../package-io/archive.ts";
import sharp from "sharp";
import { readPackage } from "../../package-io/read.ts";
const pkg = await readPackage(
  "registry/devices/demo.example.practice-panel/0.1.0",
);
const entry = {
  manifest: pkg.manifest,
  digest: pkg.digest,
  status: "demo" as const,
  base: "catalog/test/",
};
const scope = "https://example.invalid/test/";
const download = async (url: string) =>
  new Response(new Uint8Array(pkg.files.get(url.split(entry.base)[1]!)!));
it("publishes only verified stored bytes and deletes the version", async () => {
  const cache = memory();
  await saveVersion(entry, scope, cache, download);
  expect((await listSaved(scope, cache)).length).toBe(1);
  expect(
    JSON.parse(
      new TextDecoder().decode(
        (await readSaved(entry, scope, cache)).get("device.json"),
      ),
    ),
  ).toEqual(pkg.manifest);
  const exported = await writePackageFiles(
    await readSaved(entry, scope, cache),
  );
  const imported = await importZip(exported, async (image) => {
    await sharp(Buffer.from(await image.arrayBuffer())).stats();
  });
  expect(imported.digest).toBe(entry.digest);
  expect(imported.manifest).toEqual(pkg.manifest);
  await removeVersion(entry, scope, cache);
  expect(await listSaved(scope, cache)).toEqual([]);
});
it.each(["interruption", "corruption", "quota"])(
  "leaves no ready package after %s",
  async (mode) => {
    const cache = memory();
    let i = 0;
    const open = cache.open;
    if (mode === "quota")
      cache.open = async (name) => ({
        ...(await open(name)),
        put: async () => {
          throw new DOMException("full", "QuotaExceededError");
        },
      });
    await expect(
      saveVersion(entry, scope, cache, async (url) => {
        if (++i === 2 && mode === "interruption")
          throw new Error("Interrupted");
        if (i === 2 && mode === "corruption")
          return new Response("changed attribution");
        return download(url);
      }),
    ).rejects.toThrow();
    expect(await listSaved(scope, cache)).toEqual([]);
  },
);

it("checks the bytes read back from cache before committing readiness", async () => {
  const cache = memory(),
    open = cache.open;
  cache.open = async (key) => {
    const bucket = await open(key);
    return {
      ...bucket,
      put: (url, response) =>
        bucket.put(
          url,
          url.endsWith(".png") ? new Response("bad write") : response,
        ),
    };
  };
  await expect(saveVersion(entry, scope, cache, download)).rejects.toThrow(
    "digest verification",
  );
  expect(await cache.keys()).toEqual([]);
});
it("rechecks readiness after an asset is evicted and can repair it online", async () => {
  const cache = memory();
  await saveVersion(entry, scope, cache, download);
  const [key] = await cache.keys(),
    bucket = await cache.open(key!);
  await bucket.delete(
    new URL(entry.base + entry.manifest.panels[0]!.asset, scope).href,
  );
  await expect(readSaved(entry, scope, cache)).rejects.toThrow("required file");
  await saveVersion(entry, scope, cache, download);
  expect(
    (await readSaved(entry, scope, cache)).get(entry.manifest.panels[0]!.asset),
  ).toEqual(new Uint8Array(pkg.files.get(entry.manifest.panels[0]!.asset)!));
  await expect(
    readSaved({ ...entry, digest: "a".repeat(64) }, scope, cache),
  ).rejects.toThrow();
});
it("cleans a download abandoned before its ready marker, preserving other app scopes", async () => {
  const cache = memory();
  await saveVersion(entry, scope, cache, download);
  const [name] = await cache.keys();
  await (await cache.open(name!)).delete(new URL(".offline-ready", scope).href);
  await saveVersion(entry, scope + "other/", cache, download);
  expect(await listSaved(scope, cache)).toEqual([]);
  expect(await cache.keys()).not.toContain(name);
  expect(await listSaved(scope + "other/", cache)).toHaveLength(1);
});
