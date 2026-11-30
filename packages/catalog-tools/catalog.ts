import { mkdir, writeFile } from "node:fs/promises";
import { loadCatalog } from "./registry.ts";

const { catalog } = await loadCatalog();
if (process.argv.includes("--emit")) {
  await mkdir("apps/web/src/generated", { recursive: true });
  await writeFile(
    "apps/web/src/generated/catalog.json",
    JSON.stringify(catalog),
  );
}
console.log("Validated " + catalog.length + " catalog package(s).");
