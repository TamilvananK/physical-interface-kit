import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { PID, Control, Panel as PanelData } from "../../../packages/schema/types.ts";
import { project, type Rect } from "../../../packages/core/src/geometry.ts";
import { photoUi, ui } from "./strings.ts";
import { areaRound, type PanelPhoto } from "./photo/photo.ts";

export type Base = string | ReadonlyMap<string, string>;
export const drawingOf = (p: PanelData, base: Base) =>
  typeof base === "string" ? base + p.asset : base.get(p.asset);

const percent = ({ x, y, w, h }: Rect): CSSProperties => ({
  left: x + "%",
  top: y + "%",
  width: w + "%",
  height: h + "%",
});
/** Where a control is on the drawing or, when there is one, on the photo. */
export function place(c: Control, photo?: PanelPhoto | null): CSSProperties | undefined {
  if (!photo) return percent(project(c.bounds, { x: 0, y: 0, w: 100, h: 100 }));
  const mark = photo.found.marks[c.id];
  if (!mark) return undefined;
  const xs = mark.corners.map((p) => (100 * p.x) / photo.width),
    ys = mark.corners.map((p) => (100 * p.y) / photo.height);
  const x = Math.min(...xs), y = Math.min(...ys);
  return percent({ x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y });
}

/** A tilted panel turns a control's rectangle into a slanted one, which a plain border can't follow. */
function Outlines({ photo, ids }: { photo: PanelPhoto; ids: string[] }) {
  return (
    <svg className="outlines" viewBox={"0 0 " + photo.width + " " + photo.height} aria-hidden="true">
      {ids.map((id) => {
        const points = photo.found.marks[id]?.corners.map(({ x, y }) => x + "," + y).join(" ");
        return points && (
          <g key={id}>
            <polygon points={points} />
            <polygon points={points} />
          </g>
        );
      })}
    </svg>
  );
}

/** The panel's picture, with marks over it. The picture is the drawing or the person's own photo. */
export function Diagram({
  m,
  p,
  base,
  zoom,
  photo,
  marked,
  view,
  children,
}: {
  m: PID;
  p: PanelData;
  base: Base;
  zoom: boolean;
  photo?: PanelPhoto | null;
  marked: string[];
  view?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const own = useRef<HTMLDivElement>(null);
  const box = view ?? own;
  // A photo shows much more than the panel, so only the part round the controls is in view.
  const area = photo && areaRound(photo, zoom ? marked : []);
  const x = photo && area && (area.x + area.w / 2) / photo.width,
    y = photo && area && (area.y + area.h / 2) / photo.height;
  useEffect(() => {
    const picture = box.current?.firstElementChild as HTMLElement | null | undefined;
    if (!box.current || !picture || x == null || y == null) return;
    const centre = () => {
      box.current?.scrollTo?.({
        left: x * picture.offsetWidth - box.current.clientWidth / 2,
        top: y * picture.offsetHeight - box.current.clientHeight / 2,
      });
    };
    centre();
    window.addEventListener("resize", centre);
    return () => window.removeEventListener("resize", centre);
  }, [box, x, y, photo, zoom]);
  const { width, height } = photo ?? p;
  const picture = (
    <div
      className={"viewport" + (photo ? (zoom ? " photo" : " photo whole") : zoom ? " close-up" : "")}
      ref={box}
      tabIndex={photo || zoom ? 0 : undefined}
      role="region"
      aria-label={photo ? (photo.sample ? photoUi.sampleName : photoUi.photo) : ui.figure}
      style={area ? { aspectRatio: Math.min(2.5, area.w / area.h) } : undefined}
    >
      <div
        className="diagram"
        style={{
          "--ratio": width / height,
          // How wide the whole photo is when this area fills the box's width, or its height.
          ...(area && { "--across": width / area.w, "--down": width / area.h }),
        } as CSSProperties}
      >
        <img
          src={photo?.url ?? drawingOf(p, base)}
          alt={
            photo
              ? photo.sample ? photoUi.sampleAlt : photoUi.photoAlt
              : p.alt[m.device.defaultLocale]
          }
          width={width}
          height={height}
        />
        {photo && <Outlines photo={photo} ids={marked} />}
        {children}
      </div>
    </div>
  );
  return photo ? (
    <div className="photo-frame">
      {picture}
      <p className="photo-note">{photo.sample ? photoUi.roughSample : photoUi.rough}</p>
    </div>
  ) : (
    picture
  );
}

/** Numbered marks that only point at controls. The words beside the picture say the same. */
export function Spots({
  controls,
  marked,
  showAll,
  photo,
}: {
  controls: Control[];
  marked: string[];
  showAll: boolean;
  photo?: PanelPhoto | null;
}) {
  return controls.map((c, i) => {
    const mark = marked.includes(c.id), style = place(c, photo);
    return (
      style && (mark || showAll) && (
        <div key={c.id} aria-hidden="true" className={"spot" + (mark ? " marked" : "")} style={style}>
          <span>{i + 1}</span>
        </div>
      )
    );
  });
}
