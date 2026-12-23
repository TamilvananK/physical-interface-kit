import assert from "node:assert/strict";
import { expect, type Browser } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import jsQR from "jsqr";
import sharp from "sharp";
import lg from "../../registry/devices/lg.t65sksf4z/0.1.1/device.json" with { type: "json" };
import voltas from "../../registry/devices/voltas.183inv-can/0.1.1/device.json" with { type: "json" };

const LIVE = "https://tamilvanank.github.io/physical-interface-kit/";
const MM = 96 / 25.4;

/** The address in a picture of a QR code. Only black on white counts, because many phones can't read the reverse. */
async function read(picture: Buffer) {
  const { data, info } = await sharp(picture).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height, { inversionAttempts: "dontInvert" })?.data;
}

/** Prints each reviewed guide, reads the sticker's code and follows it on a phone. */
export async function stickerSmoke(browser: Browser, origin: string) {
  // A4 between its margins, in print detail: at one pixel per CSS pixel a square of the code would be 2 pixels wide.
  const paper = await browser.newContext({ viewport: { width: Math.round(186 * MM), height: 1032 }, deviceScaleFactor: 4 });
  const phone = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, colorScheme: "dark" });
  try {
    const page = await paper.newPage(), scanned = await phone.newPage();
    const heading = scanned.getByRole("heading", { level: 1 });
    for (const m of [lg, voltas]) {
      for (const w of m.workflows) {
        const version = m.device.id + "/" + m.packageVersion;
        const address = origin + "#/device/" + version + "?guide=" + w.id;
        await page.goto(origin + "#/device/" + version);
        if (m.workflows.length > 1) await page.getByLabel("Guide to print").selectOption(w.id);
        await page.emulateMedia({ media: "print" });
        const sticker = page.locator(".print-sheet .sticker");
        await expect(sticker).toHaveCount(1);
        expect(await read(await sticker.screenshot()), "The printed code for " + version + " " + w.id).toBe(address);
        expect((await sticker.locator(".qr").boundingBox())!.width / MM).toBeGreaterThanOrEqual(25.9);
        // The live address is longer than the test server's. The text has to stay inside the cut line with it.
        await sticker.locator(".address").evaluate((el, live) => { el.textContent = live; }, address.replace(origin, LIVE));
        const height = (await sticker.boundingBox())!.height / MM;
        expect(height, "A sticker as low as its code").toBeLessThanOrEqual(28);
        const pdf = await page.pdf({ format: "A4", printBackground: true });
        assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1, "One printed page for " + version + " " + w.id);
        await page.emulateMedia({ media: "screen" });

        await scanned.goto(address);
        await expect(heading).toHaveText(m.device.model);
        await expect(heading).toBeFocused();
        const first = scanned.locator("a.guide-link").first();
        await expect(first).toHaveText(w.title.en);
        await expect(first).toBeInViewport({ ratio: 1 });
        if (m === voltas) {
          // With a keyboard, the printed guide comes right after "What was checked".
          await scanned.keyboard.press("Tab");
          await scanned.keyboard.press("Tab");
          await expect(first).toBeFocused();
          await scanned.keyboard.press("Enter");
        } else await first.tap();
        await expect(heading).toHaveText(w.title.en);
        await expect(scanned.getByRole("button", { name: "Start guide" })).toBeDisabled();
        await scanned.goBack();
        await expect(first).toHaveText(w.title.en);
      }
    }
    // The same code on screen, for a second phone. It stays black on white in dark mode.
    const summary = scanned.locator("summary", { hasText: "Show the QR code" });
    const code = scanned.getByRole("img", { name: "QR code that opens this guide" });
    await expect(code).toBeHidden();
    await summary.focus();
    await summary.press("Enter");
    await expect(code).toBeVisible();
    for (const colorScheme of ["dark", "light"] as const) {
      await scanned.emulateMedia({ colorScheme });
      expect(await read(await code.screenshot())).toBe(scanned.url());
      expect((await new AxeBuilder({ page: scanned }).analyze()).violations).toEqual([]);
    }
  } finally {
    await Promise.all([paper.close(), phone.close()]);
  }
}
