import { catalogUi } from "../catalog-strings.ts";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import {
  canonical,
  packageDigest,
} from "../../../../packages/package-io/shared.ts";

interface Bucket {
  match(url: string): Promise<Response | undefined>;
  put(url: string, data: Response): Promise<void>;
  delete(url: string): Promise<boolean>;
}
interface Storage {
  keys(): Promise<string[]>;
  open(name: string): Promise<Bucket>;
  delete(name: string): Promise<boolean>;
}
export interface Saved {
  entry: Entry;
  bytes: number;
  savedAt: string;
}
const MiB = 1024 ** 2;
const prefix = (scope: string) => "pik-package:" + scope + ":";
const marker = (scope: string) => new URL(".offline-ready", scope).href;
function nameOf(entry: Entry, scope: string) {
  if (!/^[a-f0-9]{64}$/.test(entry.digest)) throw Error(catalogUi.invalidPin);
  return prefix(scope) + entry.digest;
}
function paths(entry: Entry) {
  if (
    !/^catalog\/(?:[a-z0-9.-]+\/)+$/.test(entry.base) ||
    entry.base.split("/").includes("..")
  )
    throw Error(catalogUi.invalidCatalogPath);
  const assets = entry.manifest.panels.map((p) => p.asset);
  if (
    assets.some(
      (a) => !/^assets\/[a-z0-9][a-z0-9_-]*\.(png|webp|jpe?g)$/.test(a),
    )
  )
    throw Error(catalogUi.invalidPanelPath);
  return ["device.json", "ATTRIBUTION.md", ...new Set(assets)];
}
export async function limited(response: Response | undefined, limit: number) {
  if (!response?.ok || !response.body) throw Error(catalogUi.missingFile);
  const reader = response.body.getReader(),
    chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) {
        await reader.cancel();
        throw Error(catalogUi.downloadLimit);
      }
      chunks.push(new Uint8Array(value));
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return bytes;
}
async function verified(entry: Entry, scope: string, bucket: Bucket) {
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  let size = 0;
  for (const path of paths(entry)) {
    const bytes = await limited(
      await bucket.match(new URL(entry.base + path, scope).href),
      Math.min(path.startsWith("assets/") ? 8 * MiB : MiB, 25 * MiB - size),
    );
    size += bytes.length;
    files.set(path, bytes);
  }
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const normalized = canonical(
    JSON.parse(decoder.decode(files.get("device.json"))),
  );
  if (normalized !== canonical(entry.manifest))
    throw Error(catalogUi.changedManifest);
  files.set("device.json", new TextEncoder().encode(normalized));
  if ((await packageDigest(files)) !== entry.digest)
    throw Error(catalogUi.integrity);
  return { files, size };
}
function mediaType(path: string) {
  if (path.endsWith(".json")) return "application/json";
  if (path.endsWith(".md")) return "text/plain; charset=utf-8";
  return "image/" + (path.match(/\.jpe?g$/) ? "jpeg" : path.split(".").at(-1));
}
async function exclusive<T>(
  key: string,
  operation: () => Promise<T>,
): Promise<T> {
  if (typeof window !== "undefined" && !navigator.locks)
    throw Error(catalogUi.storageCoordination);
  return globalThis.navigator?.locks
    ? await navigator.locks.request(key, operation)
    : operation();
}
export async function readSaved(entry: Entry, scope: string, storage: Storage) {
  const key = nameOf(entry, scope);
  if (!(await storage.keys()).includes(key)) throw Error(catalogUi.saveFirst);
  const cache = await storage.open(key);
  if (!(await cache.match(marker(scope)))) throw Error(catalogUi.incomplete);
  return (await verified(entry, scope, cache)).files;
}
export async function saveVersion(
  entry: Entry,
  scope: string,
  storage: Storage,
  download = (url: string) =>
    fetch(url, {
      cache: "no-store",
      redirect: "error",
      credentials: "same-origin",
      signal: AbortSignal.timeout(30000),
    }),
) {
  const key = nameOf(entry, scope);
  return exclusive(key, async () => {
    const cache = await storage.open(key);
    if (await cache.match(marker(scope))) {
      try {
        await verified(entry, scope, cache);
        return;
      } catch {
        await cache.delete(marker(scope));
      }
    }
    try {
      let remaining = 25 * MiB;
      for (const path of paths(entry)) {
        const url = new URL(entry.base + path, scope).href;
        const bytes = await limited(
          await download(url),
          Math.min(path.startsWith("assets/") ? 8 * MiB : MiB, remaining),
        );
        remaining -= bytes.length;
        await cache.put(
          url,
          new Response(bytes, {
            headers: {
              "Content-Type": mediaType(path),
              "X-Content-Type-Options": "nosniff",
            },
          }),
        );
      }
      const { size } = await verified(entry, scope, cache);
      const saved: Saved = {
        entry,
        bytes: size,
        savedAt: new Date().toISOString(),
      };
      await cache.put(marker(scope), Response.json(saved));
    } catch (error) {
      await storage.delete(key);
      throw error;
    }
  });
}
export async function listSaved(
  scope: string,
  storage: Storage,
): Promise<Saved[]> {
  const saved: Saved[] = [];
  for (const key of await storage.keys()) {
    if (!key.startsWith(prefix(scope))) continue;
    await exclusive(key, async () => {
      const row = await (await storage.open(key)).match(marker(scope));
      if (!row) {
        await storage.delete(key);
        return;
      }
      const value: Saved = await row.json();
      if (nameOf(value.entry, scope) === key) saved.push(value);
    });
  }
  return saved;
}
export async function removeVersion(
  entry: Entry,
  scope: string,
  storage: Storage,
) {
  const key = nameOf(entry, scope);
  await exclusive(key, async () => {
    await storage.delete(key);
  });
}
