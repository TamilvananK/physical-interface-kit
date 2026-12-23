import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import type {
  PID,
  Control,
  Panel as PanelData,
  Localized,
} from "../../../packages/schema/types.ts";
import { project } from "../../../packages/core/src/geometry.ts";
import { ui } from "./strings.ts";
import { Disclosure } from "./Disclosure.tsx";

type Base = string | ReadonlyMap<string, string>;

export function Sources({ m, ids }: { m: PID; ids: string[] }) {
  return (
    <ul className="sources">
      {m.sources
        .filter((s) => ids.includes(s.id))
        .map((s) => {
          // One manual can be cited for several pages, so the link includes the location.
          const citation = (
            <>
              <strong>{s.title}</strong> <span>{s.locator}</span>
            </>
          );
          return (
            <li key={s.id}>
              {s.url ? (
                <a href={s.url} rel="noopener noreferrer">
                  {citation}
                </a>
              ) : (
                citation
              )}
              <small>{s.license}</small>
            </li>
          );
        })}
    </ul>
  );
}

function place(c: Control): CSSProperties {
  const r = project(c.bounds, { x: 0, y: 0, w: 100, h: 100 });
  return {
    left: r.x + "%",
    top: r.y + "%",
    width: r.w + "%",
    height: r.h + "%",
  };
}

function Diagram({
  m,
  p,
  base,
  zoom,
  view,
  children,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  zoom: boolean;
  view?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div
      className={"viewport" + (zoom ? " close-up" : "")}
      ref={view}
      tabIndex={zoom ? 0 : undefined}
      role="region"
      aria-label={ui.figure}
    >
      <div
        className="diagram"
        style={{ "--ratio": p.width / p.height } as CSSProperties}
      >
        <img
          src={typeof base === "string" ? base + p.asset : base.get(p.asset)}
          alt={p.alt[m.device.defaultLocale]}
          width={p.width}
          height={p.height}
        />
        {children}
      </div>
    </div>
  );
}

export function ZoomButton({ zoom, set }: { zoom: boolean; set: (v: boolean) => void }) {
  return (
    <button className="quiet" onClick={() => set(!zoom)}>
      {zoom ? ui.resetZoom : ui.zoom}
    </button>
  );
}

/** Numbers match the diagram and the printed sheet. */
export function ControlList({
  m,
  p,
  only,
  label,
}: {
  m: PID;
  p: PanelData;
  only?: string[];
  label?: string | undefined;
}) {
  const t = (v: Localized) => v[m.device.defaultLocale];
  return (
    <ul className="control-list plain" aria-label={label}>
      {m.controls
        .filter((c) => c.panelId === p.id)
        .map(
          (c, i) =>
            (!only || only.includes(c.id)) && (
              <li key={c.id}>
                <b>{i + 1}</b>
                <span>
                  <strong>{t(c.label)}</strong> <small>{t(c.location)}</small>
                </span>
              </li>
            ),
        )}
    </ul>
  );
}

/** One guide step: the diagram with only this step's controls marked, and where to find them. */
export function StepPanel({
  m,
  p,
  base,
  focus,
  showAll,
  zoom,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  focus: string[];
  showAll: boolean;
  zoom: boolean;
}) {
  const controls = m.controls.filter((c) => c.panelId === p.id);
  const view = useRef<HTMLDivElement>(null);
  const marks = focus.join(" ");
  // A close-up shows part of the diagram. Centre it on this step's controls.
  useEffect(() => {
    const box = view.current,
      found = [...(box?.querySelectorAll<HTMLElement>(".marked") ?? [])];
    if (!zoom || !box || !found.length) return;
    const middle = (from: number[], to: number[]) =>
      (Math.min(...from) + Math.max(...to)) / 2;
    box.scrollLeft =
      middle(found.map((s) => s.offsetLeft), found.map((s) => s.offsetLeft + s.offsetWidth)) -
      box.clientWidth / 2;
    box.scrollTop =
      middle(found.map((s) => s.offsetTop), found.map((s) => s.offsetTop + s.offsetHeight)) -
      box.clientHeight / 2;
  }, [zoom, marks]);
  return (
    <section
      className={"panel-section step-panel" + (p.height > p.width ? " tall" : "")}
      aria-label={p.label[m.device.defaultLocale]}
    >
      <Diagram m={m} p={p} base={base} zoom={zoom} view={view}>
        {controls.map((c, i) => {
          const marked = focus.includes(c.id);
          return (
            (marked || showAll) && (
              <div
                key={c.id}
                aria-hidden="true"
                className={"spot" + (marked ? " marked" : "")}
                style={place(c)}
              >
                <span>{i + 1}</span>
              </div>
            )
          );
        })}
      </Diagram>
      <ControlList m={m} p={p} only={focus} label={ui.where} />
    </section>
  );
}

export function Panel({
  m,
  p,
  base,
  collapseDirectory = false,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  collapseDirectory?: boolean;
}) {
  const controls = m.controls.filter((c) => c.panelId === p.id);
  const [selected, select] = useState(controls[0]?.id);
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
        <ZoomButton zoom={zoom} set={setZoom} />
      </div>
      <Diagram m={m} p={p} base={base} zoom={zoom}>
        {controls.map((c, i) => (
          <button
            type="button"
            key={c.id}
            className={"spot" + (selected === c.id ? " marked" : "")}
            aria-pressed={selected === c.id}
            aria-label={ui.control + " " + (i + 1) + ", " + t(c.label)}
            onClick={() => select(c.id)}
            style={place(c)}
          >
            <span>{i + 1}</span>
          </button>
        ))}
      </Diagram>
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
