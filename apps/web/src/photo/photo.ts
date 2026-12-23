import { useEffect, useRef, useState } from "react";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import type { Rect } from "../../../../packages/core/src/geometry.ts";
import type { PhotoPositions } from "../../../../packages/core/src/photo-positions.ts";
import type { Found } from "../../../../packages/core/src/pointing.ts";
import index from "../../../../registry/photo-positions.json";

const positions = index as unknown as Readonly<Record<string, PhotoPositions>>;
/** Only devices whose positions were checked against real pictures have any. */
export const positionsFor = ({ digest }: Pick<Entry, "digest">): PhotoPositions | undefined =>
  positions[digest];

export interface PanelPhoto {
  url: string;
  width: number;
  height: number;
  /** True for the tilted drawing that anyone can try. */
  sample: boolean;
  found: Found;
}

/** Holds one photo in memory for as long as the page shows it, and then lets go of it. */
export function usePanelPhoto() {
  const [photo, setPhoto] = useState<PanelPhoto | null>(null);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );
  return [photo, setPhoto] as const;
}

/**
 * Opens and closes the photo dialog. Browsers report a closed dialog a frame late, so each opening has its own number.
 * As the dialog's key, it keeps a late report from closing a dialog that was opened again in the meantime.
 */
export function useFinder() {
  const [opening, setOpening] = useState(0), last = useRef(0);
  return [opening, () => setOpening(++last.current), () => setOpening(0)] as const;
}

/** Opens a picture the right way up, or fails if the browser can't read it. */
export const openPicture = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This picture can't be opened."));
    image.src = src;
  });

/** The part of a photo worth showing, in photo pixels: these controls and a little of what's round them. */
export function areaRound({ found, width, height }: PanelPhoto, ids: string[] = []): Rect {
  const span = (names: string[]) => {
    const corners = names.flatMap((id) => found.marks[id]?.corners ?? []);
    const xs = corners.map((c) => c.x), ys = corners.map((c) => c.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  };
  const whole = span(Object.keys(found.marks));
  const placed = ids.filter((id) => found.marks[id]), part = placed.length ? span(placed) : whole;
  // One small button would fill the picture and lose its surroundings, so show at least half the panel.
  const w = part === whole ? whole.w * 1.15 : Math.max(part.w * 1.4, whole.w / 2);
  const h = part === whole ? whole.h * 1.3 : Math.max(part.h * 1.8, whole.h / 2);
  const x = part.x + part.w / 2, y = part.y + part.h / 2;
  const left = Math.max(0, x - w / 2), top = Math.max(0, y - h / 2);
  return {
    x: left, y: top,
    w: Math.min(width, x + w / 2) - left, h: Math.min(height, y + h / 2) - top,
  };
}
