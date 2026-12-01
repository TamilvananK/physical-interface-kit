import { it, expect } from "vitest";
import sharp from "sharp";
import { inspectRaster } from "./raster.ts";
const original =
  "registry/devices/demo.example.practice-panel/0.1.0/assets/front.png";
it.each(["png", "jpeg", "webp"] as const)(
  "accepts a static %s matching its extension and dimensions",
  async (format) => {
    const bytes = await sharp(original).toFormat(format).toBuffer();
    expect(
      await inspectRaster(
        new Blob([new Uint8Array(bytes)], { type: "image/" + format }),
        "assets/panel." + format,
      ),
    ).toMatchObject({ width: 1200, height: 600 });
  },
);
it("rejects packaged EXIF while allowing the local image re-encoder to read it", async () => {
  const bytes = await sharp(original)
    .withMetadata({ orientation: 1 })
    .jpeg()
    .toBuffer();
  const blob = new Blob([new Uint8Array(bytes)], { type: "image/jpeg" });
  await expect(inspectRaster(blob, "assets/front.jpg")).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_ASSET" })],
  });
  expect(await inspectRaster(blob, "front.jpg", true)).toMatchObject({
    width: 1200,
    height: 600,
  });
});
it("rejects out-of-range header dimensions before pixel decoding", async () => {
  const bytes = await sharp({
    create: { width: 4097, height: 1, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  await expect(
    inspectRaster(new Blob([new Uint8Array(bytes)]), "assets/big.png"),
  ).rejects.toMatchObject({
    issues: [expect.objectContaining({ code: "E_LIMIT" })],
  });
});
