import { describe, expect, it } from "vitest";
import type { Corners } from "../../../../packages/core/src/pointing.ts";
import { areaRound, type PanelPhoto } from "./photo.ts";

const box = (x: number, y: number, w: number, h: number) => ({
  centre: { x: x + w / 2, y: y + h / 2 },
  corners: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] as Corners,
});
/** A row of buttons 600 wide and 100 high, from 200, 400, in a photo of 1000 by 800. */
const photo: PanelPhoto = {
  url: "blob:photo", width: 1000, height: 800, sample: false,
  found: { marks: { left: box(200, 400, 60, 100), right: box(740, 400, 60, 100) }, missing: ["lcd"] },
};

describe("the part of a photo to show", () => {
  it("holds every control, with a little of what's round them", () => {
    const { x, y, w, h } = areaRound(photo);
    expect(x).toBeLessThan(200);
    expect(y).toBeLessThan(400);
    expect(x + w).toBeGreaterThan(800);
    expect(y + h).toBeGreaterThan(500);
  });

  it("keeps half the panel in view round one small button", () => {
    const { x, w } = areaRound(photo, ["left"]);
    expect(w).toBe(300);
    expect(x + w / 2).toBe(230);
  });

  it("shows the whole panel for a control that isn't on the photo", () => {
    expect(areaRound(photo, ["lcd"])).toEqual(areaRound(photo));
    expect(areaRound(photo, [])).toEqual(areaRound(photo));
  });

  it("stops at the edges of the photo", () => {
    const close = { ...photo, width: 820, height: 510 };
    const { x, y, w, h } = areaRound(close);
    expect(x + w).toBe(820);
    expect(y + h).toBe(510);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
  });
});
