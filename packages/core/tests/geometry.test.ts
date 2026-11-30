import { expect, it } from "vitest";
import { fitImage, project } from "../src/geometry.ts";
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
