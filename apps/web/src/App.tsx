import { catalogUi } from "./catalog-strings.ts";
import { lazy, Suspense, useId, useEffect, useState } from "react";
import type { PID } from "../../../packages/schema/types.ts";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "./generated/catalog.json";
import { reviewRecord, reviewStatus } from "./reviewStatus.ts";
import { Panel, Sources } from "./Panel.tsx";
import { Disclosure, useNarrowScreen } from "./Disclosure.tsx";
import { Guide } from "./Guide.tsx";
import { PrintSheet } from "./PrintSheet.tsx";
import { RouteBoundary } from "./RouteBoundary.tsx";
import { positionsFor } from "./photo/photo.ts";
import { guideFirst, readHash, route } from "./links.ts";
import { ui } from "./strings.ts";
import "./style.css";

import { searchCatalog } from "../../../packages/core/src/catalog.ts";
import { SaveOffline, Library, CopyLink } from "./offline/Library.tsx";
import { isWithdrawn, refreshWithdrawals } from "./offline/withdrawals.ts";
import { SavedPanel } from "./offline/SavedPanel.tsx";
import { UpdateBanner, GuideActivityContext, type GuideActivity } from "./offline/UpdateBanner.tsx";
const entries = index as Entry[];
function compareVersions(a: Entry, b: Entry) {
  return a.manifest.packageVersion.localeCompare(b.manifest.packageVersion, "en", { numeric: true });
}
function latestPackages() {
  const latestByDevice = new Map<string, Entry>();
  for (const entry of entries) {
    if (isWithdrawn(entry) || reviewStatus(entry) === "withdrawn") continue;
    const { device } = entry.manifest;
    const latest = latestByDevice.get(device.id);
    if (!latest || compareVersions(entry, latest) > 0)
      latestByDevice.set(device.id, entry);
  }
  return latestByDevice;
}
const Editor = lazy(() => import("./editor/Editor.tsx"));
const repository = "https://github.com/TamilvananK/physical-interface-kit";
const capitalize = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const plainName = ({ device }: PID) => device.manufacturer + " " + catalogUi.kind[device.category];

function CurrentPage({ href, current, children }: { href: string; current: boolean; children: string }) {
  return <a href={href} aria-current={current ? "page" : undefined}>{children}</a>;
}

function ReviewNote({ entry }: { entry: Entry }) {
  const record = reviewRecord(entry);
  if (!record || isWithdrawn(entry)) return null;
  return (
    <>
      {record.summary && <p className="review-summary">{record.summary}</p>}
    </>
  );
}

function ReviewScope({ entry }: { entry: Entry }) {
  const record = reviewRecord(entry);
  if (!record || isWithdrawn(entry)) return null;
  return (
    <div className="review-scope">
      {record.reviewer && record.date && <p>
        <strong>{ui.reviewedBy(record.reviewer, record.checkedOn ?? record.date)}</strong>
        {record.checkedOn && <> <span>{ui.confirmedForVersion(entry.manifest.packageVersion, record.date)}</span></>}
      </p>}
      {record.scope && (
        <details className="review-details">
          <summary>{ui.reviewDetails}</summary>
          <p>{record.scope}</p>
        </details>
      )}
    </div>
  );
}

function DeviceStatus({ entry, compact = false, warningId }: {
  entry: Entry; compact?: boolean; warningId?: string;
}) {
  const status = reviewStatus(entry);
  const narrow = useNarrowScreen();
  const id = useId();
  if (status === "unreviewed" && compact && narrow) {
    return (
      <details className="notice compact-notice">
        <summary aria-describedby={warningId ?? id}><strong>Unreviewed</strong> · Contributor preview · Why?</summary>
        <p id={warningId ?? id}>{ui.unreviewedWarning}</p>
      </details>
    );
  }
  return (
    <div className="notice">
      {status === "demo" ? ui.demo : <div>
        <strong>{ui.reviewStatus[status]}</strong>
        {status === "unreviewed" && <p id={warningId}>{ui.unreviewedWarning}</p>}
        <ReviewNote entry={entry} />
      </div>}
    </div>
  );
}

function Thumbnail({ entry }: { entry: Entry }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!missing) return;
    // The preview server can go away briefly during a build switch.
    const retry = () => setMissing(false);
    window.addEventListener("pik-shell-update", retry);
    window.addEventListener("focus", retry);
    return () => {
      window.removeEventListener("pik-shell-update", retry);
      window.removeEventListener("focus", retry);
    };
  }, [missing]);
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
function CatalogGroup({ title, entries, practice = false }: {
  title: string; entries: Entry[]; practice?: boolean;
}) {
  const id = useId();
  if (!entries.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {practice && <p>{catalogUi.practiceHelp}</p>}
      <div className="catalog-grid">
        {entries.map(entry => {
          const m = entry.manifest;
          const locked = reviewStatus(entry) === "unreviewed";
          return (
            <article key={route(m)} className="catalog-card">
              <Thumbnail key={String(navigator.onLine)} entry={entry} />
              <div className="catalog-data">
                <p className="kicker">{plainName(m)}</p>
                <h3 className="model">{m.device.model}</h3>
                <p>{m.device.variant} · v{m.packageVersion}</p>
                <DeviceStatus entry={entry} compact />
                {locked && <p>{catalogUi.locked}</p>}
                <ul className="card-guides" aria-label={catalogUi.guides}>
                  {m.workflows.map(w => {
                    const title = w.title[m.device.defaultLocale];
                    return <li key={w.id}>{locked ? title : <a href={route(m) + "/guide/" + w.id}>{title}</a>}</li>;
                  })}
                </ul>
                <a className="primary" href={route(m)}>{ui.open}</a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LockedHelp({ entry, linkToPanel = false }: { entry: Entry; linkToPanel?: boolean }) {
  return <>
    <p>A reviewer still needs to check these steps on the actual device. The guides unlock when the owner or reviewer records that check in the registry.</p>
    <p>{linkToPanel && <a href={route(entry.manifest)}>Open the panel. </a>}
      You can read the controls, print a sheet marked UNREVIEWED, or save the panel offline.</p>
    <p>Contributor tool · <a href={"#/editor/" + entry.manifest.device.id + "/" + entry.manifest.packageVersion}>{ui.previewLink}</a></p>
  </>;
}

function Catalog({ unknown, currentEntries }: { unknown: boolean; currentEntries: Entry[] }) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("");
  const categories = [...new Set(currentEntries.map(({ manifest }) => manifest.device.category))].sort();
  const matches = searchCatalog(currentEntries, query, category).sort((a, b) =>
    a.manifest.device.manufacturer.localeCompare(b.manifest.device.manufacturer, "en") ||
    a.manifest.device.model.localeCompare(b.manifest.device.model, "en"),
  );

  return (
    <>
      <h1>{ui.catalogHeading}</h1>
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
                {capitalize(catalogUi.kind[x])}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!matches.length && <p role="status">{catalogUi.noResults}</p>}
      <CatalogGroup title={catalogUi.appliances} entries={matches.filter(e => e.manifest.device.category !== "demo")} />
      <CatalogGroup title={catalogUi.practice} entries={matches.filter(e => e.manifest.device.category === "demo")} practice />
      <p>
        <a href="#/contribute">{catalogUi.contributeMissing}</a>
      </p>
    </>
  );
}
function Detail({
  entry,
  latest,
  asked,
  online,
  blocked,
}: {
  entry: Entry;
  latest: Entry | undefined;
  /** The guide named by a scanned sticker, if this version has it. */
  asked: string | undefined;
  online: boolean;
  blocked: boolean;
}) {
  const { manifest: m, base } = entry;
  const guides = [...m.workflows].sort((a, b) => Number(b.id === asked) - Number(a.id === asked));
  return (
    <>
      <p className="kicker">{plainName(m)}</p>
      <h1 className="model" aria-describedby={reviewStatus(entry) === "unreviewed" ? "device-warning" : undefined}>{m.device.model}</h1>
      <p className="identity">
        {m.device.variant} · v{m.packageVersion}
      </p>
      {latest && compareVersions(latest, entry) > 0 && (
        <SavedPanel key={latest.digest} entry={latest} online={online}
          fallback={<p className="notice">{ui.reconnectForVersion(latest.manifest.packageVersion)}</p>}>
          <p className="notice">
            <a href={guideFirst(latest.manifest, asked)}>{ui.openNewerVersion(latest.manifest.packageVersion)}</a>
          </p>
        </SavedPanel>
      )}
      <section className="sheet guides-card">
        <h2>{ui.guides}</h2>
        <ReviewScope entry={entry} />
        {blocked ? (
          reviewStatus(entry) === "unreviewed" && !isWithdrawn(entry)
            ? <><strong>{catalogUi.locked}</strong><LockedHelp entry={entry} /></>
            : <p>{catalogUi.noSessions}</p>
        ) : guides.map(w => (
          <a key={w.id} className={w.id === asked ? "guide-link primary" : "guide-link"} href={route(m) + "/guide/" + w.id}>
            {w.title[m.device.defaultLocale]}
          </a>
        ))}
        <p>{catalogUi.compareLabel} <a href="#/identify">{catalogUi.unknownModel}</a></p>
      </section>
      <div className="columns detail">
        <div>
          {m.panels.map(p => <Panel key={p.id} p={p} m={m} base={base} collapseDirectory
            positions={blocked ? undefined : positionsFor(entry)} />)}
        </div>
        <div>
          <PrintSheet key={asked} entry={entry} guide={asked} />
          {!isWithdrawn(entry) && reviewStatus(entry) !== "withdrawn" && <SaveOffline entry={entry} online={online} />}
          <CopyLink hash={route(m)} />
          <section className="sheet details-card">
            <Disclosure title={ui.sources}>
              <Sources m={m} ids={m.sources.map(s => s.id)} />
            </Disclosure>
            <Disclosure title="Attribution">
              <p><a href={base + "ATTRIBUTION.md"}>{ui.credit}</a></p>
              <a href={base + "device.json"}>{ui.package}</a>
            </Disclosure>
            {!blocked && <p><a href={"#/editor/" + m.device.id + "/" + m.packageVersion}>{ui.editCopy}</a></p>}
          </section>
        </div>
      </div>
    </>
  );
}
export function App() {
  const latestByDevice = latestPackages();
  const [activity, setActivity] = useState<GuideActivity>(null);
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const change = () => setHash(window.location.hash);
    const keyboard = () => { document.documentElement.dataset.keyboard = "true"; };
    const pointer = () => { delete document.documentElement.dataset.keyboard; };
    window.addEventListener("keydown", keyboard, true);
    window.addEventListener("pointerdown", pointer, true);
    window.addEventListener("hashchange", change);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("pointerdown", pointer, true);
      pointer();
    };
  }, []);
  const { path, guide } = readHash(hash);
  const home = ["", "#", "#/", "#/identify"].includes(path);
  const library = path === "#/library",
    contribute = path === "#/contribute";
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
      path ===
      "#/editor/" + e.manifest.device.id + "/" + e.manifest.packageVersion,
  );
  const editor = path === "#/editor" || Boolean(seed);
  const entry = entries.find(
    (e) =>
      path === route(e.manifest) ||
      path.startsWith(route(e.manifest) + "/guide/"),
  );
  const w = entry?.manifest.workflows.find(
    (w) => path === route(entry.manifest) + "/guide/" + w.id,
  );
  const detail = entry && path === route(entry.manifest);
  // An old or mistyped version of a known device can still offer that device's current version.
  const replacement = latestByDevice.get(path.match(/^#\/device\/([^/]+)\//)?.[1] ?? "");
  const withdrawn = entry && isWithdrawn(entry);
  const review = entry && reviewStatus(entry);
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
    heading?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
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
          <nav aria-label={ui.menu}>
            <CurrentPage href="#/" current={home}>{ui.catalog}</CurrentPage>
            <CurrentPage href="#/library" current={library}>{catalogUi.library}</CurrentPage>
            <CurrentPage href="#/editor" current={editor}>{ui.editor}</CurrentPage>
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
          <DeviceStatus entry={entry} compact={!!detail} warningId="device-warning" />
        )}
        {!home && (
          <a className="back" href={w && entry ? route(entry.manifest) : "#/"}>
            ← {w ? ui.back : ui.catalog}
          </a>
        )}
        <RouteBoundary route={hash}>
        {home ? (
          <Catalog unknown={path === "#/identify"} currentEntries={[...latestByDevice.values()]} />
        ) : library ? (
          <Library entries={entries} />
        ) : contribute ? (
          <>
            <h1>{catalogUi.contributeTitle}</h1>
            <p className="intro">{catalogUi.contributeHelp}</p>
            <ol className="steps">
              {catalogUi.contributeSteps.map(step => <li key={step}>{step}</li>)}
            </ol>
            <p className="buttons">
              <a className="primary" href="#/editor">{catalogUi.createDraft}</a>
              <a href={repository + "/blob/main/docs/contributor-guide.md"}>{catalogUi.contributorGuide}</a>
            </p>
          </>
        ) : editor ? (
          <Suspense fallback={<p role="status">{ui.loadingEditor}</p>}>
            <Editor key={hash} {...(seed ? { seed } : {})} />
          </Suspense>
        ) : detail ? (
          <SavedPanel key={entry.digest} entry={entry} online={online}>
            <Detail entry={entry} latest={latestByDevice.get(entry.manifest.device.id)}
              asked={entry.manifest.workflows.find(w => w.id === guide)?.id} online={online} blocked={blocked} />
          </SavedPanel>
        ) : w && entry && blocked && !withdrawn && review === "unreviewed" ? (
          <>
            <h1 aria-describedby="device-warning">{catalogUi.locked}</h1>
            <LockedHelp entry={entry} linkToPanel />
          </>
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
            {replacement && (
              <p>
                <a href={guideFirst(replacement.manifest, guide)}>
                  {ui.openCurrent(replacement.manifest.device.model, replacement.manifest.packageVersion)}
                </a>
              </p>
            )}
            <a href="#/">{ui.recover}</a>
            <p>
              <a href="#/contribute">{catalogUi.contributeMissing}</a>
            </p>
          </>
        )}
        </RouteBoundary>
      </main>
      </GuideActivityContext.Provider>
      <footer>
        <div className="wrap">
          {ui.footer.map(([label, path]) => <a key={label} href={repository + path}>{label}</a>)}
        </div>
      </footer>
    </>
  );
}
