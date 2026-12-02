import { catalogUi } from "./catalog-strings.ts";
import { lazy, Suspense, useEffect, useState } from "react";
import type { PID } from "../../../packages/schema/types.ts";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "./generated/catalog.json";
import reviewIndex from "../../../registry/reviews/index.json";
import { Panel, Sources } from "./Panel.tsx";
import { Guide } from "./Guide.tsx";
import { ui } from "./strings.ts";
import "./style.css";

import { searchCatalog } from "../../../packages/core/src/catalog.ts";
import { SaveOffline, Library, CopyLink } from "./offline/Library.tsx";
import { isWithdrawn, refreshWithdrawals } from "./offline/withdrawals.ts";
import { SavedPanel } from "./offline/SavedPanel.tsx";
import { UpdateBanner, GuideActivityContext, type GuideActivity } from "./offline/UpdateBanner.tsx";
const entries = index as Entry[];
const categories = [...new Set(entries.map(({ manifest }) => manifest.device.category))].sort();
const Editor = lazy(() => import("./editor/Editor.tsx"));
const reviews: Readonly<Record<string, { status: string }>> = reviewIndex;
const route = (m: PID) => "#/device/" + m.device.id + "/" + m.packageVersion;

function DeviceStatus({
  manifest,
  digest,
}: Pick<Entry, "manifest" | "digest">) {
  const status = reviews[digest]?.status;
  const reviewLabel =
    status === "source-reviewed" ||
    status === "device-tested" ||
    status === "withdrawn"
      ? ui.reviewStatus[status]
      : ui.reviewStatus.unreviewed;
  return (
    <div className="notice">
      <span aria-hidden="true">◇</span>
      {manifest.device.category === "demo" ? (
        ui.demo
      ) : (
        <>
          <strong>{reviewLabel}</strong>
          {reviewLabel === ui.reviewStatus.unreviewed && ui.unreviewedWarning}
        </>
      )}
    </div>
  );
}

function Thumbnail({ entry }: { entry: Entry }) {
  const [missing, setMissing] = useState(false);
  const panel = entry.manifest.panels[0]!;
  return missing ? (
    <p className="thumbnail-missing">{catalogUi.thumbnailUnavailable}</p>
  ) : (
    <img
      src={entry.base + panel.asset}
      alt={panel.alt[entry.manifest.device.defaultLocale]}
      onError={() => setMissing(true)}
    />
  );
}
function Catalog({ unknown }: { unknown: boolean }) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("");
  const matches = searchCatalog(entries, query, category);

  return (
    <>
      <h1>{ui.catalog}</h1>
      <p className="intro">{ui.intro}</p>
      {unknown && <p role="status">{catalogUi.unknownLabel}</p>}
      <div className="catalog-filters">
        <label>
          {catalogUi.search}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={catalogUi.searchHint}
          />
        </label>
        <label>
          {catalogUi.category}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{catalogUi.allCategories}</option>
            {categories.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!matches.length && <p role="status">{catalogUi.noResults}</p>}
      <p>
        <a href="#/contribute">{catalogUi.contributeMissing}</a>
      </p>
      {matches.map((entry) => {
        const { manifest: m, digest } = entry;
        return (
          <article key={route(m)} className="catalog-card">
            <Thumbnail key={String(navigator.onLine)} entry={entry} />
            <div className="catalog-data">
              <p className="kicker">{m.device.manufacturer}</p>
              <h2>{m.device.model}</h2>
              <p>
                {m.device.variant} · v{m.packageVersion}
              </p>
              <DeviceStatus manifest={m} digest={digest} />
              {isWithdrawn(entry) && <p>{catalogUi.withdrawnCard}</p>}
              <p className="facts">
                {ui.counts(
                  m.panels.length,
                  m.controls.length,
                  m.workflows.length,
                )}
              </p>
              <a className="primary" href={route(m)}>
                {ui.open} <span aria-hidden="true">→</span>
              </a>
            </div>
          </article>
        );
      })}
    </>
  );
}
function Detail({
  entry,
  online,
  blocked,
}: {
  entry: Entry;
  online: boolean;
  blocked: boolean;
}) {
  const { manifest: m, base } = entry;
  return (
    <>
      <p className="kicker">{ui.details}</p>
      <h1>{m.device.model}</h1>
      <p className="identity">
        {m.device.manufacturer} · {m.device.variant} · v{m.packageVersion}
      </p>
      <div className="columns detail">
        <div>
          {m.panels.map((p) => (
            <Panel key={p.id} p={p} m={m} base={base} />
          ))}
        </div>
        <aside>
          <section className="sheet">
            <h2>{ui.guides}</h2>
            <p>{catalogUi.compareLabel}</p>
            <p>
              <a href="#/identify">{catalogUi.unknownModel}</a>
            </p>
            {blocked ? (
              <p>{catalogUi.noSessions}</p>
            ) : (
              m.workflows.map((w) => (
                <a
                  className="guide-link"
                  key={w.id}
                  href={route(m) + "/guide/" + w.id}
                >
                  {w.title[m.device.defaultLocale]}{" "}
                  <span aria-hidden="true">→</span>
                </a>
              ))
            )}
          </section>
          {!blocked && <SaveOffline entry={entry} online={online} />}
          <CopyLink hash={route(m)} />
          <section className="sheet">
            <h2>{ui.sources}</h2>
            <Sources m={m} ids={m.sources.map((s) => s.id)} />
            <p>
              <a href={base + "ATTRIBUTION.md"}>{ui.credit}</a>
            </p>
            <a href={base + "device.json"}>{ui.package}</a>
            <p>
              <a href={"#/editor/" + m.device.id + "/" + m.packageVersion}>
                {entry.status === "unreviewed" ? ui.previewLink : ui.editCopy}
              </a>
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
export function App() {
  const [activity, setActivity] = useState<GuideActivity>(null);
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const change = () => setHash(window.location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const home = ["", "#", "#/", "#/identify"].includes(hash);
  const library = hash === "#/library",
    contribute = hash === "#/contribute";
  const [online, setOnline] = useState(navigator.onLine);
  const [feedError, setFeedError] = useState("");
  const [, invalidate] = useState(0);
  useEffect(() => {
    let live = true;
    async function check() {
      setOnline(navigator.onLine);
      if (!navigator.onLine || hash.startsWith("#/editor")) return;
      try {
        await refreshWithdrawals();
        if (live) {
          setFeedError("");
          invalidate((i) => i + 1);
        }
      } catch {
        if (live) setFeedError(catalogUi.feedUnavailable);
      }
    }
    const storage = () => invalidate((i) => i + 1);
    check();
    for (const event of ["online", "offline", "focus"])
      window.addEventListener(event, check);
    window.addEventListener("storage", storage);
    window.addEventListener("pik-withdrawals", storage);
    return () => {
      live = false;
      for (const event of ["online", "offline", "focus"])
        window.removeEventListener(event, check);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pik-withdrawals", storage);
    };
  }, [hash]);
  const seed = entries.find(
    (e) =>
      hash ===
      "#/editor/" + e.manifest.device.id + "/" + e.manifest.packageVersion,
  );
  const editor = hash === "#/editor" || Boolean(seed);
  const entry = entries.find(
    (e) =>
      hash === route(e.manifest) ||
      hash.startsWith(route(e.manifest) + "/guide/"),
  );
  const w = entry?.manifest.workflows.find(
    (w) => hash === route(entry.manifest) + "/guide/" + w.id,
  );
  const detail = entry && hash === route(entry.manifest);
  const withdrawn = entry && isWithdrawn(entry);
  const review = entry && reviews[entry.digest]?.status;
  const blocked = Boolean(
    withdrawn ||
    review === "withdrawn" ||
    (entry &&
      entry.manifest.device.category !== "demo" &&
      !["source-reviewed", "device-tested"].includes(review ?? "")),
  );
  useEffect(() => {
    document.title =
      (library
        ? catalogUi.libraryTitle
        : contribute
          ? catalogUi.contributeTitle
          : home
            ? ui.catalog
            : w
              ? w.title[entry!.manifest.device.defaultLocale]
              : editor
                ? ui.editorTitle
                : detail
                  ? entry!.manifest.device.model
                  : ui.unavailable) +
      " · " +
      ui.name;
    const heading = document.querySelector<HTMLElement>("h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [hash, entry, home, detail, w, editor, library, contribute]);
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        {ui.skip}
      </a>
      <header>
        <div className="wrap mast">
          <a className="brand" href="#/">
            <span aria-hidden="true" className="mark">
              <i />
              <i />
              <i />
            </span>
            {ui.name}
          </a>
          <nav aria-label={ui.catalog}>
            <a href="#/">{ui.catalog}</a>
            <a href="#/library">{catalogUi.library}</a>
            <a href="#/editor">{ui.editor}</a>
          </nav>
        </div>
      </header>
      <GuideActivityContext.Provider value={setActivity}>
      <main className="wrap" id="main" tabIndex={-1}>
        <UpdateBanner activity={activity} />
        {!online && (
          <p className="notice">
            {catalogUi.offline} {catalogUi.staleNotice} {catalogUi.savedOnly}
          </p>
        )}
        {online && !editor && feedError && <p role="status">{feedError}</p>}
        {withdrawn && (detail || w) && (
          <p role="alert">{catalogUi.withdrawnVersion}</p>
        )}
        {entry && (detail || w) && (
          <DeviceStatus manifest={entry.manifest} digest={entry.digest} />
        )}
        {!home && (
          <a className="back" href={w && entry ? route(entry.manifest) : "#/"}>
            ← {w ? ui.back : ui.catalog}
          </a>
        )}
        {home ? (
          <Catalog unknown={hash === "#/identify"} />
        ) : library ? (
          <Library entries={entries} />
        ) : contribute ? (
          <>
            <h1>{catalogUi.contributeTitle}</h1>
            <p>{catalogUi.contributeHelp}</p>
            <a href="#/editor">{catalogUi.createDraft}</a>
          </>
        ) : editor ? (
          <Suspense fallback={<p role="status">{ui.loadingEditor}</p>}>
            <Editor key={hash} {...(seed ? { seed } : {})} />
          </Suspense>
        ) : detail ? (
          <SavedPanel key={entry.digest} entry={entry} online={online}>
            <Detail entry={entry} online={online} blocked={blocked} />
          </SavedPanel>
        ) : w && entry && !blocked ? (
          <SavedPanel key={entry.digest} entry={entry} online={online}>
            <Guide
              key={hash}
              entry={entry}
              m={entry.manifest}
              w={w}
              base={entry.base}
            />
            <CopyLink key={"link" + hash} hash={hash} />
          </SavedPanel>
        ) : (
          <>
            <h1>{ui.unavailable}</h1>
            <p>{ui.recovery}</p>
            <a href="#/">{ui.recover}</a>
            <p>
              <a href="#/contribute">{catalogUi.contributeMissing}</a>
            </p>
          </>
        )}
      </main>
      </GuideActivityContext.Provider>
    </>
  );
}
