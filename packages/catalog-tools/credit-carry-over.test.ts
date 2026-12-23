import { join } from "node:path";
import { expect, it } from "vitest";
import { readPackage } from "../package-io/read.ts";

it.each([
  {
    id: "lg.t65sksf4z",
    line: 3,
    original: "The owner must compare every marked region and observation with the physical panel before review.",
    replacement: "The owner compared every marked region and observation with the physical panel on 2026-12-06.",
    credit: "The owner device-tested this guide on the real washer on 2026-12-06 (package 0.1.0). Package 0.1.1 changes only these two credit lines. The setup workflow ends before Start/Pause.",
  },
  {
    id: "voltas.183inv-can",
    line: 5,
    original: "Button outlines, spacing and lettering are approximate and await comparison with the owner’s remote.",
    replacement: "Button outlines, spacing and lettering are approximate. The owner compared the labels and positions of all 18 controls with the remote on 2026-12-06.",
    credit: "This guide covers visual identification only. The owner device-tested it on the real remote on 2026-12-06 (package 0.1.0). Package 0.1.1 changes only these two credit lines. No manual supports a Cool-mode workflow for this remote.",
  },
])("$id 0.1.1 changes only the version and credit lines $line and 7", async ({ id, line, original, replacement, credit }) => {
  const device = join("registry/devices", id);
  const previous = await readPackage(join(device, "0.1.0"));
  const next = await readPackage(join(device, "0.1.1"));
  const { packageVersion: oldVersion, ...oldManifest } = previous.manifest;
  const { packageVersion: newVersion, ...newManifest } = next.manifest;
  expect(oldVersion).toBe("0.1.0");
  expect(newVersion).toBe("0.1.1");
  expect(newManifest).toEqual(oldManifest);

  const expectedLines = previous.files.get("ATTRIBUTION.md")!.toString("utf8").split("\n");
  expect(expectedLines[line - 1]).toContain(original);
  expectedLines[line - 1] = expectedLines[line - 1]!.replace(original, replacement);
  expect(expectedLines[6]).not.toBe(credit);
  expectedLines[6] = credit;
  expect(next.files.get("ATTRIBUTION.md")!.toString("utf8").split("\n")).toEqual(expectedLines);

  expect([...next.files.keys()].sort()).toEqual([...previous.files.keys()].sort());
  for (const [path, bytes] of previous.files) {
    if (path.startsWith("assets/")) expect(next.files.get(path)!.equals(bytes), path).toBe(true);
  }
});
