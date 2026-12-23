import { openPicture } from "./photo.ts";

/** How wide the far edge looks next to the near one, how much height the tilt hides, and the turn. */
const FAR = 0.78, SHORTER = 0.85, TURN = -0.07;

/**
 * The package's drawing, as a camera held low and a little crooked would see it.
 * Anyone can try the four taps on it without owning the device.
 */
export async function tiltedDrawing(src: string): Promise<Blob> {
  const drawing = await openPicture(src);
  const { naturalWidth: w, naturalHeight: h } = drawing;
  const rows = Math.round(h * SHORTER);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * 1.12);
  canvas.height = rows + Math.round(w * 0.12);
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser can't draw the sample.");
  pen.fillStyle = "#8f8a7e";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.translate(canvas.width / 2, canvas.height / 2);
  pen.rotate(TURN);
  const width = (row: number) => FAR + ((1 - FAR) * row) / rows;
  // Things look smaller in proportion to their distance, so far rows cover more of the drawing.
  const from = (row: number) => (h * (1 / FAR - 1 / width(row))) / (1 / FAR - 1);
  for (let row = 0; row < rows; row++) {
    const across = w * width(row + 0.5);
    // Each strip overlaps the next one, or the turn would leave hairlines between them.
    pen.drawImage(
      drawing,
      0, from(row), w, from(row + 1) - from(row),
      -across / 2, row - rows / 2, across, 2,
    );
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("This browser can't save the sample."))),
      "image/jpeg",
      0.92,
    ),
  );
}
