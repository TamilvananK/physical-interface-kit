import { expect, it } from "vitest";
import { fitImage, project, startsClose } from "../src/geometry.ts";
it.each([
  [300, 600, 0, 225, 300, 150],
  [1200, 400, 200, 0, 800, 400],
  [2400, 1200, 0, 0, 2400, 1200],
])("fits at %i by %i", (vw, vh, x, y, w, h) => {
  expect(fitImage(1200, 600, vw, vh)).toEqual({ x, y, w, h });
});
it("projects through resize, zoom and pan", () => {
  const image = fitImage(1200, 600, 600, 600, 2, 20, -10);
  expect(project({ x: 0.25, y: 0.5, w: 0.2, h: 0.1 }, image)).toEqual({
    x: 20,
    y: 290,
    w: 240,
    h: 60,
  });
});

const row = (y: number) => ({ x: 0.2, y, w: 0.2, h: 0.04 });
it.each([
  ["a tall panel with one row marked", 680, 1480, [row(0.84), row(0.84)], true],
  ["a tall panel with marks at both ends", 680, 1480, [row(0.1), row(0.84)], false],
  ["a wide panel", 1200, 470, [row(0.6)], false],
  ["a tall panel with nothing marked", 680, 1480, [], false],
])("decides whether to start close for %s", (_, width, height, marks, close) => {
  expect(startsClose({ width, height }, marks)).toBe(close);
});
