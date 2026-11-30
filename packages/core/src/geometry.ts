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
