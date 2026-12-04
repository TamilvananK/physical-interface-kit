import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { shellFiles, viteManifest } from "./shell-files.mjs";
const dist = process.argv[2]
  ? pathToFileURL(resolve(process.argv[2]) + sep)
  : new URL("dist/", import.meta.url);
const manifest = await viteManifest(dist);
const catalog = JSON.parse(
  await readFile(
    new URL("src/generated/catalog.json", import.meta.url),
    "utf8",
  ),
);
const shell = await shellFiles(dist, manifest);
const assets = Object.values(manifest).flatMap((c) => [
  c.file,
  ...(c.css ?? []),
  ...(c.assets ?? []),
]);
const packages = Object.fromEntries(
  catalog.flatMap((e) =>
    [
      "device.json",
      "ATTRIBUTION.md",
      ...e.manifest.panels.map((p) => p.asset),
    ].map((p) => [e.base + p, e.digest]),
  ),
);
const source = await readFile(new URL("worker.js", import.meta.url), "utf8");
async function hashes(paths) {
  return Object.fromEntries(
    await Promise.all(paths.map(async (path) => {
      const hash = createHash("sha256")
        .update(await readFile(new URL(path, dist)))
        .digest("base64");
      return [path, "sha256-" + hash];
    })),
  );
}
const integrity = await hashes(shell);
const panelIntegrity = await hashes(catalog.flatMap(e =>
  e.manifest.panels.map(p => e.base + p.asset),
));
const revision = createHash("sha256")
  .update(source)
  .update(JSON.stringify({ integrity, assets, packages, panelIntegrity }))
  .digest("hex");
await writeFile(
  new URL("sw.js", dist),
  "const build=" +
    JSON.stringify({
      revision,
      shell,
      integrity,
      assets,
      packages,
      panelIntegrity,
    }) +
    ";\n" +
    source,
);
