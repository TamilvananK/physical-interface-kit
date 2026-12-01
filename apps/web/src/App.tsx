import { lazy, Suspense, useEffect, useState } from "react";
import type { PID } from "../../../packages/schema/types.ts";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "./generated/catalog.json";
import reviewIndex from "../../../registry/reviews/index.json";
import { Panel, Sources } from "./Panel.tsx";
import { Guide } from "./Guide.tsx";
import { ui } from "./strings.ts";
import "./style.css";

const entries = index as Entry[];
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
      {manifest.device.category === "demo" ? ui.demo : reviewLabel}
    </div>
  );
}

function Catalog() {
  return (
    <>
      <h1>{ui.catalog}</h1>
      <p className="intro">{ui.intro}</p>
      {entries.map(({ manifest: m, base, digest }) => (
        <article key={route(m)} className="catalog-card">
          <img
            src={base + m.panels[0]!.asset}
            alt={m.panels[0]!.alt[m.device.defaultLocale]}
          />
          <div className="catalog-data">
            <p className="kicker">{m.device.manufacturer}</p>
            <h2>{m.device.model}</h2>
            <p>
              {m.device.variant} · v{m.packageVersion}
            </p>
            <DeviceStatus manifest={m} digest={digest} />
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
      ))}
    </>
  );
}
function Detail({ entry }: { entry: Entry }) {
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
            {m.workflows.map((w) => (
              <a
                className="guide-link"
                key={w.id}
                href={route(m) + "/guide/" + w.id}
              >
                {w.title[m.device.defaultLocale]}{" "}
                <span aria-hidden="true">→</span>
              </a>
            ))}
          </section>
          <section className="sheet">
            <h2>{ui.sources}</h2>
            <Sources m={m} ids={m.sources.map((s) => s.id)} />
            <p>{ui.credit}</p>
            <a href={base + "device.json"}>{ui.package}</a>
            <p>
              <a href={"#/editor/" + m.device.id + "/" + m.packageVersion}>
                {ui.editCopy}
              </a>
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const change = () => setHash(window.location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const home = ["", "#", "#/"].includes(hash);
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
  useEffect(() => {
    document.title =
      (home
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
  }, [hash, entry, home, detail, w, editor]);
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
            <a href="#/editor">{ui.editor}</a>
          </nav>
        </div>
      </header>
      <main className="wrap" id="main" tabIndex={-1}>
        {entry && (detail || w) && (
          <DeviceStatus manifest={entry.manifest} digest={entry.digest} />
        )}
        {!home && (
          <a className="back" href={w && entry ? route(entry.manifest) : "#/"}>
            ← {w ? ui.back : ui.catalog}
          </a>
        )}
        {home ? (
          <Catalog />
        ) : editor ? (
          <Suspense fallback={<p role="status">{ui.loadingEditor}</p>}>
            <Editor key={hash} {...(seed ? { seed } : {})} />
          </Suspense>
        ) : detail ? (
          <Detail entry={entry} />
        ) : w && entry ? (
          <Guide key={hash} m={entry.manifest} w={w} base={entry.base} />
        ) : (
          <>
            <h1>{ui.unavailable}</h1>
            <p>{ui.recovery}</p>
            <a href="#/">{ui.recover}</a>
          </>
        )}
      </main>
    </>
  );
}
