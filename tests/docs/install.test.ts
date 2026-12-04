// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import sharp from "sharp";

const root = "apps/web/install";
it("declares separate browser theme colours and uses the manifest default in light mode", () => {
  const html = new DOMParser().parseFromString(readFileSync("apps/web/index.html", "utf8"), "text/html");
  const tags = Array.from(html.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  expect(tags.map(tag => [tag.getAttribute("media"), tag.content])).toEqual([
    ["(prefers-color-scheme: light)", "%VITE_THEME_COLOR%"],
    ["(prefers-color-scheme: dark)", "#18221f"],
  ]);
});
it("describes a standalone app with a local launch URL and local icons", async () => {
  const source = readFileSync(join(root, "manifest.webmanifest"), "utf8");
  const manifest = JSON.parse(source);
  expect(manifest).toMatchObject({
    name: "Physical Interface Kit", short_name: "Panel Kit", lang: "en",
    start_url: "./", scope: "./", display: "standalone",
    background_color: "#f8f8f3", theme_color: "#f8f8f3",
  });
  expect(manifest.description.trim()).not.toBe("");
  expect(manifest.id).toMatch(/^[\w.-]+$/);
  expect(source).not.toMatch(/(?:\/\/|\b(?:data|blob|https?):)/i);
  const icons: {src: string; sizes: string; purpose: string; type: string}[] = manifest.icons;
  expect(icons.map((icon) => [icon.sizes, icon.purpose])).toEqual(
    expect.arrayContaining([["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]]),
  );
  expect(icons.filter((icon) => icon.purpose === "maskable")).toHaveLength(1);
  for (const icon of icons) {
    expect(icon.type).toBe("image/png");
    expect(icon.src).toMatch(/^\.\/icons\/[\w-]+\.png$/);
    const { width, height } = await sharp(join(root, icon.src)).metadata();
    expect(icon.sizes).toBe(width + "x" + height);
  }
  for (const [file, size] of [["apple-touch-icon.png", 180], ["favicon-32.png", 32]] as const) {
    expect(await sharp(join(root, "icons", file)).metadata()).toMatchObject({width: size, height: size});
  }
  expect(readFileSync(join(root, "icons/favicon.svg"), "utf8")).toContain("<svg");
});
