import { catalogUi } from "../catalog-strings.ts";
import { useEffect, useState, type ReactNode } from "react";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import { appScope } from "./shell.ts";
import { readSaved } from "./store.ts";

// Recheck evictable storage before rendering a public panel without connectivity.
export function SavedPanel({
  entry,
  online,
  children,
  fallback,
}: {
  entry: Entry;
  online: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [status, setStatus] = useState<"checking" | "ready" | "missing">(
    "checking",
  );
  useEffect(() => {
    let live = true;
    if (online) setStatus("checking");
    else
      (async () => {
        try {
          await readSaved(entry, appScope(), caches);
          if (live) setStatus("ready");
        } catch {
          if (live) setStatus("missing");
        }
      })();
    return () => {
      live = false;
    };
  }, [online, entry]);
  if (online || status === "ready") return children;
  if (status === "checking")
    return <p role="status">{catalogUi.checkingFiles}</p>;
  return fallback ?? (
    <section className="sheet">
      <h1>{catalogUi.panelUnavailable}</h1>
      <p>{catalogUi.recoverOffline}</p>
      <a href="#/library">{catalogUi.openLibrary}</a>
    </section>
  );
}
