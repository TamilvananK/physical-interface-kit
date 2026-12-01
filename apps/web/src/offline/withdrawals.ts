import { catalogUi } from "../catalog-strings.ts";
import {
  keyOf,
  parseWithdrawals,
} from "../../../../packages/core/src/catalog.ts";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import { appScope } from "./shell.ts";
import { limited, readSaved, listSaved, removeVersion } from "./store.ts";
const known = new Set<string>();
const prefix = () => "pik-withdrawn:" + appScope() + ":";
export function isWithdrawn(entry: Entry) {
  const id = keyOf(entry.manifest);
  if (entry.status === "withdrawn" || known.has(id)) return true;
  try {
    return localStorage.getItem(prefix() + id) === "1";
  } catch {
    return false;
  }
}
export async function refreshWithdrawals() {
  const response = await fetch(
    new URL("registry/withdrawals.json", appScope()).href,
    {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  const bytes = await limited(response, 1024 ** 2);
  const keys = parseWithdrawals(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
  );
  const changed = keys.some((key) => !known.has(key));
  for (const key of keys) known.add(key);
  if (changed) window.dispatchEvent(new Event("pik-withdrawals"));
  try {
    for (const key of keys) localStorage.setItem(prefix() + key, "1");
  } catch (error) {
    // If the tombstone cannot survive reload, remove the affected offline copy.
    if (globalThis.caches) {
      for (const { entry } of await listSaved(appScope(), caches)) {
        if (known.has(keyOf(entry.manifest)))
          await removeVersion(entry, appScope(), caches);
      }
    }
    throw error;
  }
}
export async function allowSession(entry: Entry) {
  if (navigator.onLine) {
    try {
      await refreshWithdrawals();
    } catch {
      throw Error(catalogUi.retryWithdrawal);
    }
  } else {
    // Fail closed if this browser cannot read its previously learned withdrawals.
    localStorage.getItem(prefix() + keyOf(entry.manifest));
    if (!globalThis.caches) throw Error(catalogUi.offlineStorageUnavailable);
    await readSaved(entry, appScope(), caches);
  }
  if (isWithdrawn(entry)) throw Error(catalogUi.cannotStartWithdrawn);
}
