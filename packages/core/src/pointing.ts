import type { Rect } from "./geometry.ts";

export interface Point {
  x: number;
  y: number;
}
export interface Anchor {
  control: string;
  /** The exact spot to tap, when it isn't the middle of the control. */
  at?: Point;
}
export interface Layout {
  /** The four controls to tap, going clockwise from the top left. */
  anchors: readonly [Anchor, Anchor, Anchor, Anchor];
  /** Where each control sits on the flat panel. Any unit works. */
  controls: Readonly<Record<string, Rect>>;
}
/** A tap in photo pixels, and how many screen pixels one photo pixel filled at the time. */
export interface Tap extends Point {
  scale: number;
}
/** Clockwise from the control's own top left. A photo can be turned, so this may not be the photo's top left. */
export type Corners = readonly [Point, Point, Point, Point];
export interface Mark {
  centre: Point;
  corners: Corners;
}
export type Refused =
  | { refused: "close" | "order" | "steep" }
  /** How many times larger the photo has to be before a fingertip can hit its buttons. */
  | { refused: "small"; enlarge: number };
export interface Found {
  marks: Record<string, Mark>;
  /** Controls outside the photo, or too far from the four taps to place. */
  missing: string[];
}

/** Four points this near a line, in screen pixels, don't fix the angle of the photo. */
const LINE = 12;
/** A button seen three times narrower than it is wide has been photographed almost edge-on. */
const STEEP = 3;
/** A fingertip lands within a few pixels. Smaller buttons than this can be missed altogether. */
const SMALLEST = 26;
/** How far beyond the tapped area a control may sit, as a share of that area. */
const REACH = 0.25;
/** Space round a control, so that the box doesn't cover its edge. */
const MARGIN = 0.12;

type Matrix = readonly [number, number, number, number, number, number, number, number, number];

function multiply(m: Matrix, n: Matrix): Matrix {
  const cell = (row: 0 | 3 | 6, column: 0 | 1 | 2) =>
    m[row]! * n[column]! + m[row + 1]! * n[column + 3]! + m[row + 2]! * n[column + 6]!;
  return [
    cell(0, 0), cell(0, 1), cell(0, 2),
    cell(3, 0), cell(3, 1), cell(3, 2),
    cell(6, 0), cell(6, 1), cell(6, 2),
  ];
}
/** The inverse, apart from its overall size. Size cancels out when a point is projected. */
function invert([a, b, c, d, e, f, g, h, i]: Matrix): Matrix {
  return [
    e * i - f * h, c * h - b * i, b * f - c * e,
    f * g - d * i, a * i - c * g, c * d - a * f,
    d * h - e * g, b * g - a * h, a * e - b * d,
  ];
}
function transform([a, b, c, d, e, f, g, h, i]: Matrix, { x, y }: Point) {
  return [a * x + b * y + c, d * x + e * y + f, g * x + h * y + i] as const;
}
type Four = readonly [Point, Point, Point, Point];
/** Takes the corners of a standard square to these four points. */
function frame([p, q, r, s]: Four): Matrix {
  const columns: Matrix = [p.x, q.x, r.x, p.y, q.y, r.y, 1, 1, 1];
  // Weigh the first three points so that together they make the fourth.
  const [a, b, c] = transform(invert(columns), s);
  return multiply(columns, [a, 0, 0, 0, b, 0, 0, 0, c]);
}

const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
/** Twice the triangle's area. The sign says which way round its corners go. */
const turn = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const middle = ({ x, y, w, h }: Rect): Point => ({ x: x + w / 2, y: y + h / 2 });
/** The triangle at each corner: a corner, the next one, and the one after. */
const corners = (points: readonly Point[]) =>
  points.map((a, i) => [
    a, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!,
  ] as const);
/** True when the points go clockwise round a shape with no dents or crossings. */
export const clockwise = (points: readonly Point[]) =>
  corners(points).every(([a, b, c]) => turn(a, b, c) > 0);

/**
 * A flat panel looks different from every angle, but four known points settle the angle.
 * Given where four controls are in a photo, this works out where the others must be.
 */
export function findOnPhoto(
  layout: Layout,
  taps: readonly Tap[],
  photo: { width: number; height: number },
): Found | Refused {
  const [a, b, c, d] = taps;
  if (!a || !b || !c || !d || taps.length !== 4) throw new Error("Expected four taps.");
  const to: Four = [a, b, c, d];
  const place = (id: string) => {
    const bounds = layout.controls[id];
    if (!bounds) throw new Error("No position for " + id + ".");
    return bounds;
  };
  const spot = ({ control, at }: Anchor) => at ?? middle(place(control));
  const [p, q, r, s] = layout.anchors;
  const from: Four = [spot(p), spot(q), spot(r), spot(s)];
  const scale = Math.min(a.scale, b.scale, c.scale, d.scale);

  const flat = corners(to).some(([u, v, w]) =>
    (Math.abs(turn(u, v, w)) / Math.max(length(u, v), length(v, w), length(w, u), 1e-9)) * scale < LINE,
  );
  if (flat) return { refused: "close" };
  if (!clockwise(to)) return { refused: "order" };

  const view = multiply(frame(to), invert(frame(from)));
  const between = { x: (from[0].x + from[2].x) / 2, y: (from[0].y + from[2].y) / 2 };
  const [cx, cy, cw] = transform(view, between);
  // How the photo stretches the panel in each direction, at the middle of the taps.
  const [m0, m1, , m3, m4, , m6, m7] = view;
  const [e, f, g, h] = [
    m0 - (cx / cw) * m6, m1 - (cx / cw) * m7,
    m3 - (cy / cw) * m6, m4 - (cy / cw) * m7,
  ];
  if ((e * e + f * f + g * g + h * h) / Math.abs(e * h - f * g) > STEEP + 1 / STEEP)
    return { refused: "steep" };

  const across = from.map((point) => point.x), down = from.map((point) => point.y);
  const reach = (value: number, values: number[]) => {
    const low = Math.min(...values), high = Math.max(...values);
    return value >= low - (high - low) * REACH && value <= high + (high - low) * REACH;
  };
  const see = (point: Point): Point | undefined => {
    const [x, y, w] = transform(view, point);
    // Points level with the camera, or behind it, have no place in the picture.
    return w / cw > 0.2 ? { x: x / w, y: y / w } : undefined;
  };
  const outline = ({ x, y, w, h }: Rect, margin: number): Corners | undefined => {
    const m = margin * Math.min(w, h);
    const [tl, tr, br, bl] = [
      see({ x: x - m, y: y - m }), see({ x: x + w + m, y: y - m }),
      see({ x: x + w + m, y: y + h + m }), see({ x: x - m, y: y + h + m }),
    ];
    return tl && tr && br && bl && [tl, tr, br, bl];
  };

  const marks: Record<string, Mark> = {}, missing: string[] = [];
  let smallest = Infinity;
  for (const [id, bounds] of Object.entries(layout.controls)) {
    const flatCentre = middle(bounds);
    const centre = see(flatCentre), box = outline(bounds, MARGIN), edge = outline(bounds, 0);
    if (
      !centre || !box || !edge ||
      !reach(flatCentre.x, across) || !reach(flatCentre.y, down) ||
      centre.x < 0 || centre.y < 0 || centre.x > photo.width || centre.y > photo.height
    ) {
      missing.push(id);
      continue;
    }
    marks[id] = { centre, corners: box };
    // The four that were tapped are already in the right place, whatever their size.
    if (layout.anchors.some(({ control }) => control === id)) continue;
    const [tl, tr, br, bl] = edge;
    const short = Math.min(length(tl, tr) + length(bl, br), length(tl, bl) + length(tr, br)) / 2;
    smallest = Math.min(smallest, short * scale);
  }
  return smallest < SMALLEST
    ? { refused: "small", enlarge: SMALLEST / smallest }
    : { marks, missing };
}
