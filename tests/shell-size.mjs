import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const output = "apps/web/dist";
const manifest = JSON.parse(
  await readFile(join(output, ".vite/manifest.json"), "utf8"),
);
const files = new Set(["index.html"]);
function collect(key) {
  const chunk = manifest[key];
  if (files.has(chunk.file)) return;
  files.add(chunk.file);
  for (const css of chunk.css ?? []) files.add(css);
  for (const dependency of chunk.imports ?? []) collect(dependency);
}
collect("index.html");
let bytes = 0;
for (const name of files)
  bytes += gzipSync(await readFile(join(output, name))).length;
console.log(
  "Initial shell: " +
    bytes +
    " bytes gzip (" +
    (bytes / 1024).toFixed(2) +
    " KiB; limit 250 KiB).",
);
if (bytes > 250 * 1024)
  throw new Error("Initial shell exceeds the Milestone B budget.");
