import type { PID } from "../../schema/types.ts";
import { keyOf } from "./catalog.ts";
import type { Rect } from "./geometry.ts";
import { clockwise, type Anchor, type Layout, type Point } from "./pointing.ts";

/**
 * Where the buttons really are, for finding them on a photo. A package's drawing is only
 * approximate, so this is kept beside the packages, bound to one digest like a review.
 */
export interface PhotoPositions {
  package: string;
  panelId: string;
  /** Where the numbers came from and what they were checked against. */
  source: string;
  /** Four controls to tap, clockwise from the top left, and exactly what to tap. */
  anchors: { control: string; tap: string; at?: [number, number] }[];
  /** Measured on a picture of the real panel. Left out when the drawing is close enough. */
  controls?: Record<string, { centre: [number, number]; size: [number, number] }>;
}

export function layoutFor(
  positions: PhotoPositions,
  m: PID,
  picture: "photo" | "drawing",
): Layout {
  const panel = m.panels.find((p) => p.id === positions.panelId);
  if (!panel) throw new Error("No panel " + positions.panelId + ".");
  const measured = picture === "photo" ? positions.controls : undefined;
  const controls: Record<string, Rect> = {};
  for (const { id, panelId, bounds } of m.controls) {
    if (panelId !== panel.id) continue;
    const real = measured?.[id];
    if (real) {
      const [x, y] = real.centre, [w, h] = real.size;
      controls[id] = { x: x - w / 2, y: y - h / 2, w, h };
    } else if (!measured) {
      controls[id] = {
        x: bounds.x * panel.width,
        y: bounds.y * panel.height,
        w: bounds.w * panel.width,
        h: bounds.h * panel.height,
      };
    }
  }
  const anchors = positions.anchors.map(({ control, at }): Anchor =>
    measured && at ? { control, at: { x: at[0], y: at[1] } } : { control },
  );
  return { anchors: anchors as unknown as Layout["anchors"], controls };
}

const text = (value: unknown) => typeof value === "string" && value.trim() !== "";
const pair = (value: unknown, least = -Infinity) =>
  Array.isArray(value) && value.length === 2 &&
  value.every((n) => Number.isFinite(n) && n > least);

/** Says what is wrong with one record, or nothing when the app can use it. */
export function photoPositionProblem(
  record: PhotoPositions,
  m: PID | undefined,
): string | undefined {
  if (!m) return "There is no package with this digest.";
  if (record.package !== keyOf(m)) return "The name should be " + keyOf(m) + ".";
  if (!text(record.source)) return "Say what the source of these positions is.";
  const ids = m.controls.filter((c) => c.panelId === record.panelId).map((c) => c.id);
  const anchors = Array.isArray(record.anchors) ? record.anchors : [];
  const unknown = anchors.find(({ control }) => !ids.includes(control));
  if (unknown) return "The panel has no control " + unknown.control + ".";
  if (anchors.length !== 4 || new Set(anchors.map((a) => a.control)).size !== 4)
    return "Name four different controls to tap.";
  if (anchors.some(({ tap }) => !text(tap))) return "Say exactly what to tap for each control.";
  if (record.controls) {
    const bad = ids.find((id) => {
      const real = record.controls![id];
      return !real || !pair(real.centre) || !pair(real.size, 0);
    });
    if (bad) return "Give " + bad + " a centre and a size.";
  }
  if (anchors.some(({ at }) => at !== undefined && (!record.controls || !pair(at))))
    return "Only measured positions can have an exact spot to tap.";
  for (const picture of ["photo", "drawing"] as const) {
    const { anchors: order, controls } = layoutFor(record, m, picture);
    const spots = order.map(({ control, at }): Point => {
      const { x, y, w, h } = controls[control]!;
      return at ?? { x: x + w / 2, y: y + h / 2 };
    });
    if (!clockwise(spots)) return "List the four controls clockwise from the top left.";
  }
  return undefined;
}
