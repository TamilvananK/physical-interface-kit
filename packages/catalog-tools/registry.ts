import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { readPackage, fail } from "../package-io/read.ts";
import type { PID } from "../schema/types.ts";

import { keyOf, parseWithdrawals } from "../core/src/catalog.ts";
import { photoPositionProblem, type PhotoPositions } from "../core/src/photo-positions.ts";
export interface Entry {
  manifest: PID;
  digest: string;
  status:
    "demo" | "unreviewed" | "source-reviewed" | "device-tested" | "withdrawn";
  aliases?: string[];
  reviewedAt?: string;
  base: string;
}

function isDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

export async function loadCatalog(root = "registry") {
  const registry = join(root, "devices");
  const pins: Record<string, string> = JSON.parse(
    await readFile(join(root, "demo-digests.json"), "utf8"),
  );
  const previews: Record<string, string> = JSON.parse(
    await readFile(join(root, "contributor-previews.json"), "utf8"),
  );
  const catalog: Entry[] = [];
  const files = new Map<string, Buffer>();
  const duplicate = new Set<string>();
  const feed = await readFile(join(root, "withdrawals.json"));
  const withdrawn = new Set(
    parseWithdrawals(JSON.parse(feed.toString("utf8"))),
  );
  files.set("registry/withdrawals.json", feed);
  const reviews = JSON.parse(
    await readFile(join(root, "reviews/index.json"), "utf8"),
  );
  const aliases = JSON.parse(
    await readFile(join(root, "aliases.json"), "utf8"),
  );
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
      const id = keyOf(pkg.manifest);
      if (duplicate.has(id))
        fail("E_DUPLICATE", id, "Duplicate device ID and version.");
      duplicate.add(id);
      if (
        pkg.manifest.device.id !== device.name ||
        pkg.manifest.packageVersion !== version.name
      )
        fail("E_REF", key, "Directory must match the exact package identity.");
      const demo = pkg.manifest.device.category === "demo";
      const review = reviews[pkg.digest];
      const approved =
        review &&
        ["source-reviewed", "device-tested"].includes(review.status) &&
        ["reviewer", "scope", "evidence", "date"].every(
          (field) => typeof review[field] === "string" && review[field].trim(),
        ) &&
        isDate(review.date) &&
        (review.checkedOn === undefined ||
          (isDate(review.checkedOn) && review.checkedOn <= review.date));
      const preview =
        !demo && review === undefined && previews[key] === pkg.digest;
      if (demo ? pins[key] !== pkg.digest : !approved && !preview)
        fail(
          "E_REVIEW_DIGEST",
          key,
          "Supply the matching demo or contributor-preview pin, or an independent review for this digest.",
        );
      const base = "catalog/" + key + "/";
      const names: unknown = aliases[key] ?? [];
      if (
        !Array.isArray(names) ||
        names.some((s) => typeof s !== "string" || !s.trim())
      )
        fail("E_SCHEMA", key, "Supply text aliases.");
      catalog.push({
        manifest: pkg.manifest,
        digest: pkg.digest,
        status: withdrawn.has(key)
          ? "withdrawn"
          : demo
            ? "demo"
            : preview
              ? "unreviewed"
              : review.status,
        aliases: names,
        ...(approved && !demo ? { reviewedAt: review.checkedOn ?? review.date } : {}),
        base,
      });
      for (const [name, data] of pkg.files) files.set(base + name, data);
    }
  }
  if (!catalog.length) fail("E_REF", "/registry", "Supply at least one demo.");
  const positions: Record<string, PhotoPositions> = JSON.parse(
    await readFile(join(root, "photo-positions.json"), "utf8"),
  );
  for (const [digest, record] of Object.entries(positions)) {
    const problem = photoPositionProblem(
      record,
      catalog.find((entry) => entry.digest === digest)?.manifest,
    );
    if (problem) fail("E_REF", "photo-positions.json", record.package + ": " + problem);
  }
  return {
    catalog: catalog.sort(
      (a, b) =>
        a.manifest.device.id.localeCompare(b.manifest.device.id, "en") ||
        a.base.localeCompare(b.base, "en"),
    ),
    files,
  };
}
