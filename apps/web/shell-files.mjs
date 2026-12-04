import { readFile, readdir } from "node:fs/promises";

// Both the integrity manifest and the transfer budget use this exact file set.
export async function shellFiles(dist, chunks) {
  const files = new Set(["index.html", "manifest.webmanifest"]);
  for (const file of (await readdir(new URL("icons/", dist))).sort())
    files.add("icons/" + file);
  function collect(key) {
    const chunk = chunks[key];
    if (files.has(chunk.file)) return;
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
    for (const dependency of chunk.imports ?? []) collect(dependency);
  }
  collect("index.html");
  return [...files];
}

export async function viteManifest(dist) {
  return JSON.parse(await readFile(new URL(".vite/manifest.json", dist), "utf8"));
}
