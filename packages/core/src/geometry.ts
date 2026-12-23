export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export function fitImage(
  width: number,
  height: number,
  viewWidth: number,
  viewHeight: number,
  zoom = 1,
  panX = 0,
  panY = 0,
): Rect {
  const scale = Math.min(viewWidth / width, viewHeight / height) * zoom;
  const w = width * scale,
    h = height * scale;
  return {
    x: (viewWidth - w) / 2 + panX,
    y: (viewHeight - h) / 2 + panY,
    w,
    h,
  };
}
export function project(bounds: Rect, image: Rect): Rect {
  return {
    x: image.x + bounds.x * image.w,
    y: image.y + bounds.y * image.h,
    w: bounds.w * image.w,
    h: bounds.h * image.h,
  };
}
/** A whole remote is too small to read on a phone. Start close when a tall panel's marks sit together. */
export function startsClose(
  panel: { width: number; height: number },
  marks: Rect[],
) {
  const top = Math.min(...marks.map((r) => r.y)),
    bottom = Math.max(...marks.map((r) => r.y + r.h));
  return (
    marks.length > 0 && panel.height > panel.width && bottom - top < 0.25
  );
}
