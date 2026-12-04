import { useState } from "react";
import type {
  PID,
  Panel as PanelData,
  Localized,
} from "../../../packages/schema/types.ts";
import { project } from "../../../packages/core/src/geometry.ts";
import { ui } from "./strings.ts";
import { Disclosure } from "./Disclosure.tsx";

export function Sources({ m, ids }: { m: PID; ids: string[] }) {
  return (
    <ul className="sources">
      {m.sources
        .filter((s) => ids.includes(s.id))
        .map((s) => (
          <li key={s.id}>
            <strong>
              {s.url ? (
                <a href={s.url} rel="noopener noreferrer">
                  {s.title}
                </a>
              ) : (
                s.title
              )}
            </strong>
            <span>
              {s.locator} · {s.license}
            </span>
          </li>
        ))}
    </ul>
  );
}
export function Panel({
  m,
  p,
  base,
  focus,
  collapseDirectory = false,
}: {
  m: PID;
  p: PanelData;
  base: string | ReadonlyMap<string, string>;
  focus?: string[];
  collapseDirectory?: boolean;
}) {
  const controls = m.controls.filter((c) => c.panelId === p.id);
  const [selected, select] = useState(
    controls.find((c) => focus?.includes(c.id))?.id ?? controls[0]?.id,
  );
  const [zoom, setZoom] = useState(false);
  const t = (v: Localized) => v[m.device.defaultLocale];
  const current = controls.find((c) => c.id === selected);
  const directory = (
    <ul className="control-list">
      {controls.map((c, i) => (
        <li key={c.id}>
          <button aria-pressed={selected === c.id} onClick={() => select(c.id)}>
            <b>{i + 1}</b>
            <span><strong>{t(c.label)}</strong><small>{t(c.location)}</small></span>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="panel-section" aria-label={t(p.label)}>
      <div className="plate-head">
        <h2>{t(p.label)}</h2>
        <button
          className="quiet"
          aria-pressed={zoom}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? ui.resetZoom : ui.zoom}
        </button>
      </div>
      <div
        className="viewport"
        tabIndex={zoom ? 0 : undefined}
        role="region"
        aria-label={ui.figure}
      >
        <div className={"diagram" + (zoom ? " enlarged" : "")}>
          <img
            src={typeof base === "string" ? base + p.asset : base.get(p.asset)}
            alt={t(p.alt)}
            width={p.width}
            height={p.height}
          />
          {controls.map((c, i) => {
            const r = project(c.bounds, { x: 0, y: 0, w: 100, h: 100 });
            const marked = focus ? focus.includes(c.id) : selected === c.id;
            return (
              <button
                type="button"
                key={c.id}
                className={"spot" + (marked ? " marked" : "")}
                aria-pressed={selected === c.id}
                aria-label={ui.control + " " + (i + 1) + ", " + t(c.label)}
                onClick={() => select(c.id)}
                style={{
                  left: r.x + "%",
                  top: r.y + "%",
                  width: r.w + "%",
                  height: r.h + "%",
                }}
              >
                <span>{i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>
      {collapseDirectory
        ? <Disclosure title={ui.controls}>{directory}</Disclosure>
        : <><h3>{ui.controls}</h3>{directory}</>}
      {current && (
        <div className="meaning" aria-live="polite">
          <strong>{t(current.label)}</strong>
          <p>{t(current.description)}</p>
          <Sources m={m} ids={current.sourceIds} />
        </div>
      )}
    </section>
  );
}
