import { cp, mkdtemp, writeFile, rm, appendFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { loadCatalog } from "./registry.ts";
let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "pik-registry-"));
  await cp("registry", root, { recursive: true });
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
it("rejects changed evidence even when the manifest still validates", async () => {
  await appendFile(
    join(root, "devices/demo.example.practice-panel/0.1.0/ATTRIBUTION.md"),
    "Changed attribution.",
  );
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST" })],
  });
});
it("rejects a package that has no catalog-controlled demo pin", async () => {
  await writeFile(join(root, "demo-digests.json"), "{}");
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST" })],
  });
});
