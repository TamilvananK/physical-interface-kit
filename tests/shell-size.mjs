import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { shellFiles, viteManifest } from "../apps/web/shell-files.mjs";

const output = new URL("../apps/web/dist/", import.meta.url);
const files = await shellFiles(output, await viteManifest(output));
let bytes = 0;
for (const name of files)
  bytes += gzipSync(await readFile(new URL(name, output))).length;
console.log(
  "Initial shell: " +
    bytes +
    " bytes gzip (" +
    (bytes / 1024).toFixed(2) +
    " KiB; limit 250 KiB).",
);
if (bytes > 250 * 1024)
  throw new Error("Initial shell exceeds the Milestone B budget.");
