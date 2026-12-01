import { imageSize } from "image-size";
import { fail } from "./shared.ts";
export const MiB = 1024 ** 2;
const formatTypes: Record<string, string> = {
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  webp: "webp",
};
export async function inspectRaster(
  blob: Blob,
  path: string,
  willReencode = false,
) {
  if (blob.size > 8 * MiB)
    fail("E_LIMIT", path, "Choose an image of at most 8 MiB.");
  return inspectRasterBytes(
    new Uint8Array(await blob.arrayBuffer()),
    path,
    path,
    blob.type,
    willReencode,
  );
}
export function inspectRasterBytes(
  data: Uint8Array,
  filename: string,
  path: string,
  mime = "",
  willReencode = false,
) {
  if (data.length > 8 * MiB)
    fail("E_LIMIT", path, "Choose an image of at most 8 MiB.");
  const suffix = filename.split(".").pop()?.toLowerCase() ?? "";
  const format = Object.hasOwn(formatTypes, suffix)
    ? formatTypes[suffix]
    : undefined;
  if (!format || (mime && mime !== "image/" + format))
    fail("E_ASSET", path, "Use a PNG, JPEG or WebP with a matching file type.");
  const ascii = (start: number, n: number) =>
    String.fromCharCode(...data.subarray(start, start + n));
  const signature =
    format === "png"
      ? [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => data[i] === b)
      : format === "jpeg"
        ? data[0] === 255 && data[1] === 216 && data[2] === 255
        : ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
  if (!signature)
    fail(
      "E_ASSET",
      path,
      "Choose a raster whose signature matches its extension.",
    );
  let size;
  try {
    size = imageSize(data);
  } catch {
    fail("E_ASSET", path, "Choose a complete raster with readable dimensions.");
  }
  if (!size.width || !size.height || size.width > 4096 || size.height > 4096)
    fail(
      "E_LIMIT",
      path,
      "Use an image between 1 and 4096 pixels on each side.",
    );
  // Walk chunk boundaries before decoding. Restrict animated containers to a single static image.
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const metadata = () =>
    fail(
      "E_ASSET",
      path,
      "Import this image separately in the editor to strip its metadata before packaging.",
    );
  if (format === "jpeg" && !willReencode) {
    // APP1 contains EXIF/XMP. Also exclude Photoshop/IPTC, multi-picture metadata and comments.
    for (let i = 2; i + 4 <= data.length;) {
      if (data[i++] !== 255) fail("E_ASSET", path, "Invalid JPEG marker.");
      while (data[i] === 255) i++;
      const marker = data[i++];
      if (marker === 0xda || marker === 0xd9) break;
      if (
        marker === 0xe1 ||
        marker === 0xed ||
        marker === 0xfe ||
        (marker === 0xe2 && ascii(i + 2, 4) === "MPF\0")
      )
        metadata();
      if (i + 2 > data.length)
        fail("E_ASSET", path, "Incomplete JPEG segment.");
      const length = view.getUint16(i);
      if (length < 2 || i + length > data.length)
        fail("E_ASSET", path, "Invalid JPEG segment length.");
      i += length;
    }
  }
  if (format !== "jpeg") {
    for (let i = format === "png" ? 8 : 12; i + 8 <= data.length;) {
      const png = format === "png";
      const kind = ascii(png ? i + 4 : i, 4);
      const length = view.getUint32(png ? i : i + 4, !png);
      if (
        !willReencode &&
        ["eXIf", "EXIF", "XMP ", "tEXt", "iTXt", "zTXt"].includes(kind)
      )
        metadata();
      if (kind === "acTL" || kind === "ANIM" || kind === "ANMF")
        fail("E_ASSET", path, "Select a single still image.");
      i += png ? 12 + length : 8 + length + (length % 2);
      if (i > data.length)
        fail("E_ASSET", path, "The image contains a truncated chunk.");
    }
  }
  return { width: size.width, height: size.height, type: "image/" + format };
}
export async function verifyPixels(
  blob: Blob,
  width: number,
  height: number,
  path: string,
) {
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      if (bitmap.width !== width || bitmap.height !== height) throw new Error();
    } finally {
      bitmap.close();
    }
  } catch {
    fail(
      "E_ASSET",
      path,
      "Replace the image with a decodable still raster matching the declared dimensions.",
    );
  }
}
// The authoring path always creates new pixels and a new container without source EXIF.
export async function importImage(file: File) {
  await inspectRaster(file, file.name, true);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    fail("E_ASSET", file.name, "Choose a complete, decodable image.");
  }
  try {
    if (bitmap.width > 4096 || bitmap.height > 4096)
      fail("E_LIMIT", file.name, "Reduce the image dimensions.");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx)
      fail("E_ASSET", file.name, "This browser cannot re-encode the image.");
    ctx.drawImage(bitmap, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (v) => (v ? resolve(v) : reject(new Error("Image encoding failed."))),
        "image/png",
      ),
    );
    if (blob.size > 8 * MiB)
      fail(
        "E_LIMIT",
        file.name,
        "Reduce the image size; the sanitized PNG exceeds 8 MiB.",
      );
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    bitmap.close();
  }
}
