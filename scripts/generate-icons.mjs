import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const directory = new URL("../apps/web/install/icons/", import.meta.url);
const svg = await readFile(new URL("favicon.svg", directory));
const paper = "#f8f8f3";
for (const [file, size, inset] of [
  ["favicon-32.png", 32, 0],
  ["apple-touch-icon.png", 180, 0],
  ["panel-192.png", 192, 0],
  ["panel-512.png", 512, 0],
  // Keep the whole panel inside the central circle of radius 0.4 × 512.
  ["panel-maskable-512.png", 512, 72],
]) {
  const inner = size - 2 * inset;
  const drawing = sharp(svg, { density: 576 }).resize(inner, inner).removeAlpha();
  if (inset) drawing.extend({ top: inset, bottom: inset, left: inset, right: inset, background: paper });
  const png = await drawing.png({ compressionLevel: 9 }).toBuffer();
  // For these opaque RGB files the three critical chunk types suffice.
  const chunks = [png.subarray(0, 8)];
  for (let start = 8; start < png.length;) {
    const end = start + 12 + png.readUInt32BE(start);
    if (["IHDR", "IDAT", "IEND"].includes(png.toString("ascii", start + 4, start + 8)))
      chunks.push(png.subarray(start, end));
    start = end;
  }
  await writeFile(new URL(file, directory), Buffer.concat(chunks));
}
