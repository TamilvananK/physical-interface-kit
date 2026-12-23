import {
  cp,
  mkdtemp,
  readFile,
  writeFile,
  rm,
  appendFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { loadCatalog } from "./registry.ts";
import { readPackage } from "../package-io/read.ts";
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
    join(root, "devices/demo.example.practice-panel/0.1.1/ATTRIBUTION.md"),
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

const identity = "demo.example.practice-panel/0.1.1";
it("rejects a safe stop with dangling evidence before admitting the package", async () => {
  const path = join(root, "devices", identity, "device.json");
  const m = JSON.parse(await readFile(path, "utf8"));
  m.workflows[0].safeStop = {
    text: { en: "Stop here." },
    sourceRefs: ["missing"],
  };
  await writeFile(path, JSON.stringify(m));
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [
      expect.objectContaining({
        code: "E_SOURCE",
        path: "/workflows/0/safeStop/sourceRefs/0",
      }),
    ],
  });
});
it("rejects duplicate logical versions under different directories", async () => {
  await cp(
    join(root, "devices", identity),
    join(root, "devices/zz-copy/0.1.0"),
    { recursive: true },
  );
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_DUPLICATE" })],
  });
});
it("requires an independent review for a non-demo package", async () => {
  const path = join(root, "devices", identity, "device.json");
  const m = JSON.parse(await readFile(path, "utf8"));
  m.device.category = "printer";
  m.workflows[0].risk = "routine-low-risk";
  await writeFile(path, JSON.stringify(m));
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST" })],
  });
});
it("marks only the exact revoked version and serves its withdrawal feed", async () => {
  const value = [
    { deviceId: "demo.example.practice-panel", packageVersion: "0.1.1" },
  ];
  await writeFile(join(root, "withdrawals.json"), JSON.stringify(value));
  const result = await loadCatalog(root);
  expect(result.catalog.map((e) => e.status)).toEqual([
    "withdrawn",
    "demo",
    "device-tested",
    "device-tested",
    "device-tested",
    "device-tested",
  ]);
  expect(
    JSON.parse(result.files.get("registry/withdrawals.json")!.toString()),
  ).toEqual(value);
});

it("binds the owner's device-tested reviews to the LG and Voltas digests", async () => {
  const result = await loadCatalog(root);
  for (const model of ["T65SKSF4Z", "183INV CAN"]) {
    // 0.1.1 was confirmed on 2026-12-08, but the owner checked the devices on 2026-12-06.
    for (const version of ["0.1.0", "0.1.1"]) {
      const entry = result.catalog.find(
        ({ manifest }) => manifest.device.model === model && manifest.packageVersion === version,
      );
      expect(entry).toMatchObject({ status: "device-tested", reviewedAt: "2026-12-06" });
    }
  }
  await appendFile(
    join(root, "devices", "lg.t65sksf4z/0.1.0", "ATTRIBUTION.md"),
    "Changed panel credit.",
  );
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST" })],
  });
});

it("lists the LG washer only as a pinned contributor preview without a review", async () => {
  const key = "lg.t65sksf4z/0.1.0";
  const path = join(root, "reviews", "index.json");
  const reviews = JSON.parse(await readFile(path, "utf8"));
  const { digest } = await readPackage(join(root, "devices", key));
  delete reviews[digest];
  await writeFile(path, JSON.stringify(reviews));
  const result = await loadCatalog(root);
  const entry = result.catalog.find(
    (entry) => entry.digest === digest,
  );
  expect(entry).toMatchObject({
    status: "unreviewed",
    aliases: expect.arrayContaining(["LG 6.5 kg top load"]),
  });
  expect(entry?.reviewedAt).toBeUndefined();
  await appendFile(
    join(root, "devices", key, "ATTRIBUTION.md"),
    "Changed panel credit.",
  );
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST" })],
  });
});

it.each(["lg.t65sksf4z", "voltas.183inv-can"])("rejects %s 0.1.1 with only its previous edition reviewed", async id => {
  const key = id + "/0.1.1";
  const { digest } = await readPackage(join(root, "devices", key));
  const path = join(root, "reviews", "index.json");
  const reviews = JSON.parse(await readFile(path, "utf8"));
  delete reviews[digest];
  await writeFile(path, JSON.stringify(reviews));
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST", path: key })],
  });
});

it.each(["2026-12-09", "last week", 20261206])("rejects a review whose device check is dated %s", async checkedOn => {
  const { digest } = await readPackage(join(root, "devices", "lg.t65sksf4z/0.1.1"));
  const path = join(root, "reviews", "index.json");
  const reviews = JSON.parse(await readFile(path, "utf8"));
  expect(reviews[digest]).toMatchObject({ checkedOn: "2026-12-06", date: "2026-12-08" });
  reviews[digest].checkedOn = checkedOn;
  await writeFile(path, JSON.stringify(reviews));
  await expect(loadCatalog(root)).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_REVIEW_DIGEST", path: "lg.t65sksf4z/0.1.1" })],
  });
});
