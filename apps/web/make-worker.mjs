import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
const dist = process.argv[2]
  ? pathToFileURL(resolve(process.argv[2]) + sep)
  : new URL("dist/", import.meta.url);
const manifest = JSON.parse(
  await readFile(new URL(".vite/manifest.json", dist), "utf8"),
);
const catalog = JSON.parse(
  await readFile(
    new URL("src/generated/catalog.json", import.meta.url),
    "utf8",
  ),
);
const shell = new Set(["index.html"]);
function collect(key) {
  const chunk = manifest[key];
  if (shell.has(chunk.file)) return;
  shell.add(chunk.file);
  for (const css of chunk.css ?? []) shell.add(css);
  for (const dep of chunk.imports ?? []) collect(dep);
}
collect("index.html");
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
const integrity = Object.fromEntries(
  await Promise.all(
    [...shell].map(async (path) => {
      const hash = createHash("sha256")
        .update(await readFile(new URL(path, dist)))
        .digest("base64");
      return [path, "sha256-" + hash];
    }),
  ),
);
const revision = createHash("sha256")
  .update(source)
  .update(JSON.stringify({ integrity, assets, packages }))
  .digest("hex");
await writeFile(
  new URL("sw.js", dist),
  "const build=" +
    JSON.stringify({
      revision,
      shell: [...shell],
      integrity,
      assets,
      packages,
    }) +
    ";\n" +
    source,
);
