import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { Localized, Panel, PID } from "../../../../packages/schema/types.ts";
import { layoutFor, type PhotoPositions } from "../../../../packages/core/src/photo-positions.ts";
import { findOnPhoto, type Point, type Tap } from "../../../../packages/core/src/pointing.ts";
import { Diagram, drawingOf, Spots, type Base } from "../Diagram.tsx";
import { photoUi } from "../strings.ts";
import { openPicture, type PanelPhoto } from "./photo.ts";
import { tiltedDrawing } from "./sample.ts";

type Picture = Omit<PanelPhoto, "found">;
const ZOOMS = [1, 2, 4];
const CENTRE = { x: 0.5, y: 0.5 };
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
const within = (n: number, least: number, most: number) => Math.min(most, Math.max(least, n));

/**
 * Asks for a photo and four taps on it, then shows where every control should be.
 * The photo only ever exists in this page's memory. Nothing here answers a guide step.
 */
export function PhotoFinder({
  m,
  p,
  base,
  positions,
  onUse,
  onClose,
}: {
  m: PID;
  p: Panel;
  base: Base;
  positions: PhotoPositions;
  onUse: (photo: PanelPhoto) => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null),
    target = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null), prompt = useRef<HTMLHeadingElement>(null);
  const titleId = useId(), helpId = useId();
  const [picture, setPicture] = useState<Picture | null>(null);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [found, setFound] = useState<PanelPhoto | null>(null);
  const [problem, setProblem] = useState(""), [opening, setOpening] = useState(false);
  const [zoom, setZoom] = useState(2);
  // Places on the photo are shares of its width and height, so that they hold at any size.
  const [cross, setCross] = useState<Point>(CENTRE);
  const middle = useRef<Point>(CENTRE), firstTry = useRef<Point[]>([]);
  // Set when the page takes the photo over. Until then, this dialog has to let go of it.
  const handedOver = useRef(false), latest = useRef(0);
  const t = (v: Localized) => v[m.device.defaultLocale] ?? "";

  useEffect(() => {
    box.current?.showModal();
    return () => {
      latest.current++;
    };
  }, []);
  useEffect(
    () => () => {
      if (picture && !handedOver.current) URL.revokeObjectURL(picture.url);
    },
    [picture],
  );
  const showing = found ? "check" : picture ? picture.url : "choose";
  useEffect(() => {
    (showing === "choose" ? title : prompt).current?.focus({ preventScroll: true });
  }, [showing]);
  const show = ({ x, y }: Point) => {
    const view = stage.current, photo = target.current;
    if (!view || !photo) return;
    view.scrollLeft = x * photo.offsetWidth - view.clientWidth / 2;
    view.scrollTop = y * photo.offsetHeight - view.clientHeight / 2;
  };
  // Keep the same part of the photo in view when its size changes.
  useLayoutEffect(() => show(middle.current), [zoom, picture, found]);
  // On a second try, bring each spot to the middle.
  useLayoutEffect(() => {
    const spot = firstTry.current[taps.length];
    if (!spot) return;
    show(spot);
    setCross(spot);
  }, [taps]);

  async function open(source: Blob | Promise<Blob>, sample: boolean) {
    const turn = ++latest.current;
    let url = "";
    setProblem("");
    setOpening(true);
    try {
      url = URL.createObjectURL(await source);
      const { naturalWidth: width, naturalHeight: height } = await openPicture(url);
      if (!width || !height || turn !== latest.current) throw new Error("No picture.");
      middle.current = CENTRE;
      firstTry.current = [];
      setCross(CENTRE);
      setZoom(window.innerWidth < 600 ? 2 : 1);
      setPicture({ url, width, height, sample });
      setTaps([]);
      setFound(null);
    } catch {
      if (url) URL.revokeObjectURL(url);
      if (turn === latest.current) setProblem(sample ? photoUi.sampleFailed : photoUi.unreadable);
    }
    if (turn === latest.current) setOpening(false);
  }
  function resize(next: number) {
    if (stage.current && target.current) {
      middle.current = {
        x: (stage.current.scrollLeft + stage.current.clientWidth / 2) / target.current.offsetWidth,
        y: (stage.current.scrollTop + stage.current.clientHeight / 2) / target.current.offsetHeight,
      };
    }
    setZoom(next);
  }
  function again(message = "") {
    setTaps([]);
    setFound(null);
    setProblem(message);
  }
  /** Marks one spot, given as a share of the photo's width and height. */
  function mark(x: number, y: number) {
    if (!picture || !target.current || x < 0 || y < 0 || x > 1 || y > 1) return;
    const scale = target.current.getBoundingClientRect().width / picture.width;
    const next = [...taps, { x: x * picture.width, y: y * picture.height, scale }];
    setProblem("");
    if (next.length < 4) return setTaps(next);
    const result = findOnPhoto(layoutFor(positions, m, picture.sample ? "drawing" : "photo"), next, picture);
    if (!("refused" in result)) {
      setTaps(next);
      setFound({ ...picture, found: result });
    } else if (result.refused === "small") {
      // The tap made on the smallest photo decides. A little extra, so the next try doesn't fail by a pixel.
      const smallest = Math.min(...next.map((tap) => tap.scale));
      const needed = zoom * (smallest / scale) * result.enlarge * 1.1;
      const enough = ZOOMS.find((size) => size >= needed);
      if (enough) firstTry.current = next.map((tap) => ({ x: tap.x / picture.width, y: tap.y / picture.height }));
      if (enough && enough > zoom) resize(enough);
      again(enough ? photoUi.small : photoUi.tooSmall);
    } else again(photoUi.refused[result.refused]);
  }
  function click(e: MouseEvent) {
    const photo = target.current!.getBoundingClientRect();
    mark((e.clientX - photo.left) / photo.width, (e.clientY - photo.top) / photo.height);
  }
  function press(e: KeyboardEvent) {
    const arrow = ARROWS[e.key];
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) mark(cross.x, cross.y);
    } else if (arrow && target.current && stage.current) {
      e.preventDefault();
      const step = e.shiftKey ? 2 : 10, photo = target.current.getBoundingClientRect(), view = stage.current;
      const next = {
        x: within(cross.x + (arrow[0] * step) / photo.width, 0, 1),
        y: within(cross.y + (arrow[1] * step) / photo.height, 0, 1),
      };
      setCross(next);
      // Bring the cross back into view when it reaches the edge.
      const left = next.x * target.current.offsetWidth, top = next.y * target.current.offsetHeight;
      if (left < view.scrollLeft + 20 || left > view.scrollLeft + view.clientWidth - 20)
        view.scrollLeft = left - view.clientWidth / 2;
      if (top < view.scrollTop + 20 || top > view.scrollTop + view.clientHeight - 20)
        view.scrollTop = top - view.clientHeight / 2;
    }
  }

  const controls = m.controls.filter((c) => c.panelId === p.id), all = controls.map((c) => c.id);
  const next = positions.anchors[taps.length] ?? positions.anchors[0]!;
  const aim = controls.find((c) => c.id === next.control)!;
  const file = (label: string, camera: boolean) => (
    <label className={"file primary" + (camera ? " camera" : "")}>
      {label}
      <input
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        onChange={(e) => {
          const [photo] = e.target.files ?? [];
          e.target.value = "";
          if (photo) void open(photo, false);
        }}
      />
    </label>
  );
  return (
    <dialog ref={box} className="photo-finder" aria-labelledby={titleId} onClose={onClose}>
      <div className="plate-head">
        <h2 ref={title} id={titleId} tabIndex={-1}>{photoUi.title}</h2>
        <button className="quiet" onClick={() => box.current?.close()}>{photoUi.close}</button>
      </div>
      {!picture ? (
        <>
          <p>{photoUi.advice}</p>
          {opening && <p role="status">{photoUi.opening}</p>}
          {problem && <p role="alert">{problem}</p>}
          <div className="buttons">
            {file(photoUi.take, true)}
            {file(photoUi.choose, false)}
            <button onClick={() => void open(tiltedDrawing(drawingOf(p, base)!), true)}>{photoUi.sample}</button>
          </div>
        </>
      ) : found ? (
        <>
          <h3 ref={prompt} tabIndex={-1}>{photoUi.check}</h3>
          <p>{photoUi.checkHelp}</p>
          <Diagram m={m} p={p} base={base} zoom={false} photo={found} marked={all}>
            <Spots controls={controls} marked={all} showAll photo={found} />
          </Diagram>
          {found.found.missing.length > 0 && (
            <p>
              {photoUi.unplaced(
                controls.filter((c) => !found.found.marks[c.id]).map((c) => t(c.label)).join(", "),
              )}
            </p>
          )}
          <div className="buttons">
            <button
              className="primary"
              onClick={() => {
                handedOver.current = true;
                onUse(found);
              }}
            >
              {photoUi.accept}
            </button>
            <button onClick={() => again()}>{photoUi.retry}</button>
          </div>
        </>
      ) : (
        <>
          <div aria-live="polite">
            <h3 ref={prompt} tabIndex={-1}>{photoUi.tap(taps.length + 1)}</h3>
            <p className="aim">
              <strong>{photoUi.aim(picture.sample ? photoUi.middleOf(t(aim.label)) : next.tap)}</strong>{" "}
              {t(aim.location)}
            </p>
          </div>
          {problem && <p role="alert">{problem}</p>}
          <div
            ref={stage}
            className="photo-stage"
            role="application"
            aria-label={picture.sample ? photoUi.sampleName : photoUi.photo}
            aria-describedby={helpId}
            tabIndex={0}
            onClick={click}
            onKeyDown={press}
          >
            <div ref={target} className="photo-target" style={{ width: zoom * 100 + "%" }}>
              <img
                src={picture.url}
                alt={picture.sample ? photoUi.sampleAlt : photoUi.photoAlt}
                width={picture.width}
                height={picture.height}
              />
              {taps.map((tap, i) => (
                <span
                  key={i}
                  className="pin"
                  style={{ left: (100 * tap.x) / picture.width + "%", top: (100 * tap.y) / picture.height + "%" }}
                >
                  <b>{i + 1}</b>
                </span>
              ))}
              <span className="cross" style={{ left: 100 * cross.x + "%", top: 100 * cross.y + "%" }} />
            </div>
          </div>
          <div className="buttons">
            <button disabled={!taps.length} onClick={() => setTaps(taps.slice(0, -1))}>{photoUi.undo}</button>
            <button disabled={zoom === ZOOMS.at(-1)} onClick={() => resize(zoom * 2)}>{photoUi.closer}</button>
            <button disabled={zoom === 1} onClick={() => resize(zoom / 2)}>{photoUi.wider}</button>
            <button
              onClick={() => {
                setPicture(null);
                again();
              }}
            >
              {photoUi.another}
            </button>
          </div>
          <p id={helpId} className="photo-help">
            {picture.sample && photoUi.sampleNote} {photoUi.move} <span className="keys">{photoUi.keys}</span>
          </p>
        </>
      )}
    </dialog>
  );
}
