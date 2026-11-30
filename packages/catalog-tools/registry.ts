import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { readPackage, fail } from "../package-io/read.ts";
import type { PID } from "../schema/types.ts";

export interface Entry {
  manifest: PID;
  digest: string;
  status: "demo";
  base: string;
}

export async function loadCatalog(root = "registry") {
  const registry = join(root, "devices");
  const pins: Record<string, string> = JSON.parse(
    await readFile(join(root, "demo-digests.json"), "utf8"),
  );
  const catalog: Entry[] = [];
  const files = new Map<string, Buffer>();
  for (const device of await readdir(registry, { withFileTypes: true })) {
    if (!device.isDirectory())
      fail("E_ASSET", device.name, "Expected a regular device directory.");
    for (const version of await readdir(join(registry, device.name), {
      withFileTypes: true,
    })) {
      const key = device.name + "/" + version.name;
      if (!version.isDirectory())
        fail("E_ASSET", key, "Expected a regular version directory.");
      const pkg = await readPackage(join(registry, key));
      if (
        pkg.manifest.device.id !== device.name ||
        pkg.manifest.packageVersion !== version.name
      )
        fail("E_REF", key, "Directory must match the exact package identity.");
      if (pkg.manifest.device.category !== "demo" || pins[key] !== pkg.digest)
        fail(
          "E_REVIEW_DIGEST",
          key,
          "Only digest-pinned fictional demos can enter the A catalog.",
        );
      const base = "catalog/" + key + "/";
      catalog.push({
        manifest: pkg.manifest,
        digest: pkg.digest,
        status: "demo",
        base,
      });
      for (const [name, data] of pkg.files) files.set(base + name, data);
    }
  }
  if (!catalog.length) fail("E_REF", "/registry", "Supply at least one demo.");
  return {
    catalog: catalog.sort((a, b) => a.base.localeCompare(b.base, "en")),
    files,
  };
}
