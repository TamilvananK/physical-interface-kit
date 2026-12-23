import { useEffect, useRef, useState } from "react";
import type { PID, Panel as PanelData, Localized } from "../../../packages/schema/types.ts";
import type { PhotoPositions } from "../../../packages/core/src/photo-positions.ts";
import { photoUi, ui } from "./strings.ts";
import { Disclosure } from "./Disclosure.tsx";
import { Diagram, place, Spots, type Base } from "./Diagram.tsx";
import { usePanelPhoto, type PanelPhoto } from "./photo/photo.ts";
import { PhotoFinder } from "./photo/PhotoFinder.tsx";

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

export function ZoomButton({ zoom, set }: { zoom: boolean; set: (v: boolean) => void }) {
  return (
    <button className="quiet" onClick={() => set(!zoom)}>
      {zoom ? ui.resetZoom : ui.zoom}
    </button>
  );
}

/** Once there is a photo: go back to the drawing, or take another one. */
export function PhotoChoice({ photo, onPhoto, set, replace }: {
  photo: PanelPhoto; onPhoto: boolean; set: (v: boolean) => void; replace: () => void;
}) {
  return (
    <>
      <button className="quiet" onClick={() => set(!onPhoto)}>
        {onPhoto ? photoUi.showDrawing : photo.sample ? photoUi.showSample : photoUi.showPhoto}
      </button>
      <button className="quiet" onClick={replace}>{photoUi.another}</button>
    </>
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

/** One guide step: the picture with only this step's controls marked, and where to find them. */
export function StepPanel({
  m,
  p,
  base,
  focus,
  showAll,
  zoom,
  photo,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  focus: string[];
  showAll: boolean;
  zoom: boolean;
  photo?: PanelPhoto | null;
}) {
  const controls = m.controls.filter((c) => c.panelId === p.id);
  const view = useRef<HTMLDivElement>(null);
  const marks = focus.join(" ");
  // A close-up shows part of the diagram. Centre it on this step's controls.
  useEffect(() => {
    const box = view.current,
      found = [...(box?.querySelectorAll<HTMLElement>(".marked") ?? [])];
    if (!zoom || photo || !box || !found.length) return;
    const middle = (from: number[], to: number[]) =>
      (Math.min(...from) + Math.max(...to)) / 2;
    box.scrollLeft =
      middle(found.map((s) => s.offsetLeft), found.map((s) => s.offsetLeft + s.offsetWidth)) -
      box.clientWidth / 2;
    box.scrollTop =
      middle(found.map((s) => s.offsetTop), found.map((s) => s.offsetTop + s.offsetHeight)) -
      box.clientHeight / 2;
  }, [zoom, marks, photo]);
  return (
    <section
      className={"panel-section step-panel" + (p.height > p.width ? " tall" : "")}
      aria-label={p.label[m.device.defaultLocale]}
    >
      <Diagram m={m} p={p} base={base} zoom={zoom} view={view} photo={photo ?? null} marked={focus}>
        <Spots controls={controls} marked={focus} showAll={showAll} photo={photo ?? null} />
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
  positions,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  collapseDirectory?: boolean;
  /** Offers to find the controls on a photo, when this panel has checked positions. */
  positions?: PhotoPositions | undefined;
}) {
  const controls = m.controls.filter((c) => c.panelId === p.id);
  const [selected, select] = useState(controls[0]?.id);
  const [zoom, setZoom] = useState(false);
  const [photo, setPhoto] = usePanelPhoto();
  const [finding, setFinding] = useState(false), [onPhoto, setOnPhoto] = useState(true);
  const shown = onPhoto ? photo : null;
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (photo) view.current?.focus();
  }, [photo]);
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
        <div className="buttons">
          <ZoomButton zoom={zoom} set={setZoom} />
          {photo ? (
            <PhotoChoice photo={photo} onPhoto={onPhoto} set={setOnPhoto} replace={() => setFinding(true)} />
          ) : (
            positions?.panelId === p.id && (
              <button className="quiet" onClick={() => setFinding(true)}>{photoUi.openPanel}</button>
            )
          )}
        </div>
      </div>
      {finding && positions && (
        <PhotoFinder
          m={m}
          p={p}
          base={base}
          positions={positions}
          onUse={(found) => {
            setPhoto(found);
            setOnPhoto(true);
            setFinding(false);
          }}
          onClose={() => setFinding(false)}
        />
      )}
      <Diagram m={m} p={p} base={base} zoom={zoom} photo={shown} view={view} marked={selected ? [selected] : []}>
        {controls.map((c, i) => {
          const style = place(c, shown);
          return (
            style && (
              <button
                type="button"
                key={c.id}
                className={"spot" + (selected === c.id ? " marked" : "")}
                aria-pressed={selected === c.id}
                aria-label={ui.control + " " + (i + 1) + ", " + t(c.label)}
                onClick={() => select(c.id)}
                style={style}
              >
                <span>{i + 1}</span>
              </button>
            )
          );
        })}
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
