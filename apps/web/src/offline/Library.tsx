import { catalogUi } from "../catalog-strings.ts";
import { useState, useEffect } from "react";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import { keyOf } from "../../../../packages/core/src/catalog.ts";
import { writePackageFiles } from "../../../../packages/package-io/write-zip.ts";
import {
  readSaved,
  listSaved,
  removeVersion,
  saveVersion,
  type Saved,
} from "./store.ts";
import { appScope, requireShell, progressKey } from "./shell.ts";
import { isWithdrawn, refreshWithdrawals } from "./withdrawals.ts";
import { formatBytes } from "./formatBytes.ts";
import { requestPersistence } from "./persistence.ts";
const problem = (e: unknown) =>
  e instanceof Error
    ? e.name === "QuotaExceededError"
      ? catalogUi.quotaFull
      : e.message
    : catalogUi.storageUnavailable;
export function CopyLink({ hash }: { hash: string }) {
  const [message, set] = useState("");
  async function copy() {
    const link = new URL(hash, appScope()).href;
    try {
      await navigator.clipboard.writeText(link);
      set(catalogUi.copied);
    } catch {
      set(link);
    }
  }
  return (
    <p className="buttons copy-link">
      <button onClick={copy}>{catalogUi.copy}</button>
      <span role="status">{message}</span>
    </p>
  );
}
export function SaveOffline({
  entry,
  online,
}: {
  entry: Entry;
  online: boolean;
}) {
  const [message, set] = useState(""),
    [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    set(catalogUi.saving);
    try {
      await requireShell();
      await refreshWithdrawals();
      if (isWithdrawn(entry)) throw Error(catalogUi.withdrawn);
      await saveVersion(entry, appScope(), caches);
      await requestPersistence();
      set(catalogUi.saved);
    } catch (e) {
      set(catalogUi.saveFailed + " " + problem(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sheet">
      <h2>{catalogUi.offlineAccess}</h2>
      <p>
        {catalogUi.lastReview} {entry.reviewedAt ?? catalogUi.noReview}
      </p>
      <p>{catalogUi.staleNotice}</p>
      <div className="buttons">
        <button disabled={busy || !online} onClick={save}>
          {catalogUi.save}
        </button>
        <a href="#/library">{catalogUi.openLibrary}</a>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
interface Row extends Saved {
  intact: boolean;
}
export function Library({ entries }: { entries: Entry[] }) {
  const [kept, setKept] = useState(false);
  useEffect(() => {
    let live = true;
    async function check() {
      try {
        const persisted = await navigator.storage?.persisted?.();
        if (live) setKept(persisted === true);
      } catch {
        if (live) setKept(false);
      }
    }
    void check();
    return () => {
      live = false;
    };
  }, []);
  const [rows, setRows] = useState<Row[] | null>(null),
    [usage, setUsage] = useState(catalogUi.checkingStorage),
    [message, set] = useState(""),
    [refresh, reload] = useState(0);
  useEffect(() => {
    let live = true;
    async function load() {
      const scope = appScope();
      const saved = await listSaved(scope, caches);
      const results: Row[] = [];
      for (const s of saved) {
        if (!live) return;
        try {
          await readSaved(s.entry, scope, caches);
          results.push({ ...s, intact: true });
        } catch {
          results.push({ ...s, intact: false });
        }
      }
      if (live) setRows(results);
      const estimate = await navigator.storage?.estimate?.();
      if (live)
        setUsage(
          estimate?.quota
            ? `${formatBytes(estimate.usage ?? 0)} used of ${formatBytes(estimate.quota, Math.floor)} available to this site.`
            : catalogUi.noEstimate,
        );
    }
    load().catch((e) => {
      if (live) setUsage(problem(e));
    });
    return () => {
      live = false;
    };
  }, [refresh]);
  async function remove(entry: Entry) {
    try {
      await removeVersion(entry, appScope(), caches);
      for (const w of entry.manifest.workflows)
        localStorage.removeItem(progressKey(entry.digest, w.id));
      set(catalogUi.removed);
    } catch (e) {
      set(problem(e));
    } finally {
      reload((v) => v + 1);
    }
  }
  async function download(entry: Entry) {
    try {
      const blob = await writePackageFiles(
        await readSaved(entry, appScope(), caches),
      );
      const url = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = url;
      link.download =
        entry.manifest.device.id + "-" + entry.manifest.packageVersion + ".zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      set(catalogUi.exported);
    } catch (e) {
      set(problem(e));
    }
  }
  return (
    <>
      <h1>{catalogUi.libraryTitle}</h1>
      <p>{catalogUi.staleNotice}</p>
      <p>{usage}</p>
      {!!rows?.length && <p>
        {kept
          ? "Saved guides: kept by the browser."
          : "Saved guides may be removed by the browser if space runs low or the site isn't used for a while."}
      </p>}
      <p role="status">{message}</p>
      {rows?.length === 0 && <p>{catalogUi.emptyLibrary}</p>}
      {rows?.map(({ entry, bytes, intact }) => {
        const current = entries.find(
          (e) =>
            keyOf(e.manifest) === keyOf(entry.manifest) &&
            e.digest === entry.digest,
        );
        const withdrawn = isWithdrawn(current ?? entry);
        const { model, variant } = entry.manifest.device;
        return (
          <article key={entry.digest} className="sheet">
            <h2 className="model">{model}</h2>
            <p>
              {variant} · v{entry.manifest.packageVersion} ·{" "}
              {formatBytes(bytes)}
            </p>
            <p>
              {withdrawn
                ? "Withdrawn"
                : !intact
                  ? catalogUi.damaged
                  : !current
                    ? catalogUi.staleVersion
                    : catalogUi.verified}
            </p>
            <p>
              {catalogUi.lastReview}{" "}
              {current?.reviewedAt ?? entry.reviewedAt ?? catalogUi.noReview}
            </p>
            <div className="buttons">
              {intact && current && !withdrawn && (
                <a href={"#/device/" + keyOf(current.manifest)}>
                  {catalogUi.openSaved}
                </a>
              )}
              <button disabled={!intact} onClick={() => download(entry)}>
                {catalogUi.exportPackage}
              </button>
              <button onClick={() => remove(entry)}>
                {catalogUi.removeVersion}
              </button>
            </div>
          </article>
        );
      })}
    </>
  );
}
