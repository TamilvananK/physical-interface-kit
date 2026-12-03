import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { expect, type Locator } from "@playwright/test";
import type { PID } from "../../packages/schema/types.ts";

type Box = { x: number; y: number; width: number; height: number };
function overlaps(a: Box, b: Box, tolerance = 0) {
  return (
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > tolerance &&
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > tolerance
  );
}

export async function checkPrintBadges(sheet: Locator, version: string) {
  const manifest: PID = JSON.parse(
    await readFile("registry/devices/" + version + "/device.json", "utf8"),
  );
  for (const [index, panel] of manifest.panels.entries()) {
    const printed = sheet.locator(".print-panel").nth(index);
    const image = printed.locator("img");
    await image.evaluate((el: HTMLImageElement) => el.decode());
    const frame = await image.boundingBox();
    assert(frame);
    const controls = manifest.controls.filter((c) => c.panelId === panel.id);
    const regions = controls.map(({ bounds }) => ({
      x: frame.x + bounds.x * frame.width,
      y: frame.y + bounds.y * frame.height,
      width: bounds.w * frame.width,
      height: bounds.h * frame.height,
    }));
    const badges = printed.locator(".print-diagram b");
    await expect(badges).toHaveText(controls.map((_, i) => String(i + 1)));
    await expect(printed.locator("ol li strong")).toHaveText(
      controls.map((c) => c.label[manifest.device.defaultLocale]!),
    );
    const previous: Box[] = [];
    for (let i = 0; i < controls.length; i++) {
      const box = await badges.nth(i).boundingBox();
      assert(box);
      const corner = regions[i]!;
      assert(
        Math.abs(box.x + box.width / 2 - corner.x) < 0.5 &&
          Math.abs(box.y + box.height - corner.y) < 0.5,
        version + ": badge detached from control " + (i + 1),
      );
      assert(
        !previous.some((other) => overlaps(box, other)),
        version + ": badge overlap at " + (i + 1),
      );
      // Check the entire control area, including labels positioned off-centre.
      // An edge can touch a region; allow subpixel CSS layout rounding there.
      assert(
        !regions.some((region) => overlaps(box, region, 0.1)),
        version + ": badge covers a control at " + (i + 1),
      );
      previous.push(box);
    }
  }
}
