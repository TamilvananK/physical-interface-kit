import assert from "node:assert/strict";
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import sharp from "sharp";
import type { PhotoPositions } from "../../packages/core/src/photo-positions.ts";
import index from "../../registry/photo-positions.json" with { type: "json" };
import lg from "../../registry/devices/lg.t65sksf4z/0.1.1/device.json" with { type: "json" };
import voltas from "../../registry/devices/voltas.183inv-can/0.1.1/device.json" with { type: "json" };

interface Point { x: number; y: number }
interface Rect extends Point { w: number; h: number }
/** A picture of a panel, and where the middle of each control really is in it. */
interface Photo { buffer: Buffer; width: number; height: number; at: Record<string, Point> }

const recordFor = (name: string) =>
  Object.values(index as unknown as Record<string, PhotoPositions>).find((record) => record.package === name)!;
const washer = recordFor("lg.t65sksf4z/0.1.1"), remote = recordFor("voltas.183inv-can/0.1.1");
// A fingertip doesn't land exactly on the middle.
const SLIPS = [{ x: 3, y: -2 }, { x: -3, y: 2 }, { x: 2, y: 3 }, { x: -2, y: -3 }];
const OPEN = "Can't find it? Use a photo";
const controlsOn = (m: typeof lg | typeof voltas, guide: string, step: number) =>
  m.workflows.find((w) => w.id === guide)!.steps[step - 1]!.controlIds;

/** Tilts a flat panel away from the camera and takes its picture. The browser says where each middle went. */
async function photograph(
  browser: Browser,
  size: { width: number; height: number },
  panel: { width: number; height: number; image?: string; tilt: string },
  controls: Record<string, Rect>,
): Promise<Photo> {
  const page = await browser.newPage({ viewport: size });
  try {
    const spots = Object.entries(controls).map(([id, { x, y, w, h }]) =>
      `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><b data-id="${id}"></b></i>`);
    await page.setContent(
      `<style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #8d8578; overflow: hidden }
        #panel { position: relative; flex: none; background: #2b2f33; transform: ${panel.tilt} }
        #panel img { position: absolute; inset: 0; width: 100%; height: 100% }
        i { position: absolute; ${panel.image ? "" : "background: #e9e6dd; border-radius: 9px" } }
        b { position: absolute; left: 50%; top: 50% }
      </style>
      <div id="panel" style="width:${panel.width}px;height:${panel.height}px">
        ${panel.image ? `<img src="${panel.image}" alt="">` : ""}${spots.join("")}
      </div>`,
      { waitUntil: "load" },
    );
    const at = await page.evaluate(() =>
      Object.fromEntries([...document.querySelectorAll<HTMLElement>("b")].map((b) => {
        const { x, y } = b.getBoundingClientRect();
        return [b.dataset["id"]!, { x, y }];
      })),
    );
    return { buffer: await page.screenshot(), ...size, at };
  } finally {
    await page.close();
  }
}

/** Phones store an upright photo on its side, with a note to turn it. */
const sideways = (buffer: Buffer) =>
  sharp(buffer).rotate(270).withMetadata({ orientation: 6 }).jpeg({ quality: 90 }).toBuffer();

async function startGuide(page: Page, address: string, model: string, variant: string, step: number) {
  await page.goto(address);
  await page.getByLabel("Model on label").fill(model);
  await page.getByLabel("Variant on label").fill(variant);
  await page.getByRole("checkbox", { name: /confirm the model/ }).check();
  await page.getByRole("button", { name: "Start guide" }).click();
  for (let done = 1; done < step; done++)
    await page.getByRole("button", { name: "Yes, I see this" }).click();
  await expect(page.getByText("Step " + step + " of")).toBeVisible();
}

/** Every box in the picture has to hold the real middle of its own control. */
async function checkBoxes(picture: Locator, photo: Photo, ids: string[], expected: string[]) {
  const boxes = await picture.evaluate((region, { at, width, height }) => {
    const img = region.querySelector("img")!.getBoundingClientRect();
    const outlines = [...region.querySelectorAll<SVGPolygonElement>("polygon + polygon")];
    return [...region.querySelectorAll<HTMLElement>(".spot.marked")].map((spot) => {
      const box = spot.getBoundingClientRect(), n = Number(spot.textContent), real = at[n - 1]!;
      const x = img.x + (real.x / width) * img.width, y = img.y + (real.y / height) * img.height;
      // The drawn outline follows the tilt. The box round it is upright, and takes the presses.
      const outline = outlines.find((drawn) => {
        const edge = drawn.getBoundingClientRect();
        return Math.abs(edge.x - box.x) < 3 && Math.abs(edge.y - box.y) < 3;
      });
      return {
        n,
        holdsItsButton: x > box.left && x < box.right && y > box.top && y < box.bottom &&
          outline?.isPointInFill(new DOMPoint(real.x, real.y)) === true,
      };
    });
  }, { at: ids.map((id) => photo.at[id]!), width: photo.width, height: photo.height });
  assert.deepEqual(boxes, expected.map((id) => ({ n: ids.indexOf(id) + 1, holdsItsButton: true })));
}

export async function photoSmoke(browser: Browser, origin: string) {
  // The washer is a plain mock-up of the measured positions, three times their size.
  const washerPhoto = await photograph(
    browser, { width: 1200, height: 900 },
    { width: 1050, height: 420, tilt: "perspective(1500px) rotateX(38deg) rotateY(-9deg) rotateZ(3deg)" },
    Object.fromEntries([
      ...Object.entries(washer.controls!),
      ["the word Rinse", { centre: washer.anchors[0]!.at!, size: [0, 0] }] as const,
    ].map(([id, { centre, size }]) => [id, {
      x: (centre[0]! - size[0]! / 2 - 695) * 3, y: (centre[1]! - size[1]! / 2 - 860) * 3, w: size[0]! * 3, h: size[1]! * 3,
    }])),
  );
  const { width, height, asset } = voltas.panels[0]!;
  const scale = 1000 / height;
  const remotePhoto = await photograph(
    browser, { width: 900, height: 1200 },
    {
      width: width * scale, height: 1000, tilt: "perspective(1600px) rotateX(-24deg) rotateY(18deg) rotateZ(-6deg)",
      image: origin + "catalog/" + remote.package + "/" + asset,
    },
    Object.fromEntries(voltas.controls.map(({ id, bounds }) => [id, {
      x: bounds.x * width * scale, y: bounds.y * 1000, w: bounds.w * width * scale, h: bounds.h * 1000,
    }])),
  );

  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
  try {
    const page = await context.newPage();
    const faults: string[] = [];
    page.on("pageerror", (error) => faults.push(error.message));
    page.on("request", (r) => {
      if (r.method() !== "GET" || !(r.url().startsWith(origin) || r.url().startsWith("blob:" + new URL(origin).origin + "/")))
        faults.push(r.method() + " " + r.url());
    });
    const audit = async () => {
      for (const colorScheme of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      }
    };
    const stored = () => page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      const files = await Promise.all((await caches.keys()).map(async (name) =>
        (await (await caches.open(name)).keys()).map((r) => r.url)));
      return JSON.stringify([{ ...localStorage }, { ...sessionStorage }, await indexedDB.databases(), files.flat().sort()]);
    });
    const dialog = page.getByRole("dialog", { name: "Find buttons on your photo" });
    const stage = dialog.getByRole("application", { name: "Your photo" });
    const answer = page.getByRole("button", { name: "Yes, I see this" });
    const heading = page.getByRole("heading", { level: 1 });
    async function tapAll(photo: Photo, spots: Point[], secondTry = false) {
      for (const [i, spot] of spots.entries()) {
        await expect(dialog.getByText("Tap " + (i + 1) + " of 4")).toBeVisible();
        // Move the photo first, as a person would. On a second try, the app has already done it.
        if (!secondTry) await stage.evaluate((view, { x, y }) => {
          const picture = view.firstElementChild as HTMLElement;
          view.scrollTo(x * picture.offsetWidth - view.clientWidth / 2, y * picture.offsetHeight - view.clientHeight / 2);
        }, { x: spot.x / photo.width, y: spot.y / photo.height });
        const box = (await stage.locator(".photo-target").boundingBox())!, view = (await stage.boundingBox())!;
        const x = box.x + (spot.x / photo.width) * box.width, y = box.y + (spot.y / photo.height) * box.height;
        assert(x > view.x + 20 && x < view.x + view.width - 20 && y > view.y + 20 && y < view.y + view.height - 20,
          "Spot " + (i + 1) + " is in view");
        await page.touchscreen.tap(x + SLIPS[i]!.x, y + SLIPS[i]!.y);
      }
    }
    /** The photo mustn't push the answers off a phone screen, or the marks out of its own box. */
    async function checkFits(step: number, steps: number) {
      await expect(page.getByText("Step " + step + " of " + steps)).toBeInViewport({ ratio: 1 });
      await expect(heading).toBeInViewport({ ratio: 1 });
      for (const mark of await page.locator(".spot.marked").all()) await expect(mark).toBeInViewport({ ratio: 1 });
      await expect(answer).toBeInViewport({ ratio: 1 });
    }

    // The washer, on the step about Water Level, Process and Program.
    await startGuide(page, origin + "#/device/" + washer.package + "/guide/identify", "T65SKSF4Z", "6.5 kg", 2);
    const before = await stored();
    await page.getByRole("button", { name: OPEN }).tap();
    await expect(dialog.getByLabel("Take a photo")).toHaveAttribute("capture", "environment");
    await expect(dialog.getByText("Take a photo", { exact: true })).toBeInViewport({ ratio: 1 });
    await audit();
    await dialog.getByLabel("Choose a photo").setInputFiles({
      name: "washer.jpg", mimeType: "image/jpeg", buffer: await sideways(washerPhoto.buffer),
    });
    await expect(dialog.getByText("Tap the word Rinse.")).toBeInViewport({ ratio: 1 });
    // The photo has been turned the right way up.
    expect(await stage.locator("img").evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]))
      .toEqual([washerPhoto.width, washerPhoto.height]);
    await expect(dialog.getByRole("button", { name: "Use another photo" })).toBeInViewport({ ratio: 1 });
    await audit();
    // Moving the photo with a finger isn't a tap.
    const finger = await context.newCDPSession(page), view = (await stage.boundingBox())!;
    const moved = () => stage.evaluate((el) => el.scrollLeft), start = await moved();
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
      finger.send("Input.dispatchTouchEvent", {
        type, touchPoints: x === undefined ? [] : [{ x, y: view.y + view.height / 2 }],
      });
    await touch("touchStart", view.x + 200);
    for (let x = 190; x >= 100; x -= 10) await touch("touchMove", view.x + x);
    // Hold still before letting go. Otherwise the photo glides on, and the next tap only stops it.
    await page.waitForTimeout(200);
    await touch("touchMove", view.x + 99);
    await touch("touchEnd");
    await expect.poll(moved).toBeGreaterThan(start + 40);
    await expect(dialog.locator(".pin")).toHaveCount(0);
    await tapAll(washerPhoto, washer.anchors.map(({ control, tap }) => washerPhoto.at[tap] ?? washerPhoto.at[control]!));
    await expect(dialog.getByRole("heading", { name: "Do the boxes fit?" })).toBeFocused();
    const ids = lg.controls.map((c) => c.id);
    await checkBoxes(dialog.getByRole("region", { name: "Your photo" }), washerPhoto, ids, ids);
    for (const mark of await dialog.locator(".spot.marked").all()) await expect(mark).toBeInViewport({ ratio: 1 });
    const use = dialog.getByRole("button", { name: "Yes, they fit" });
    await expect(use).toBeInViewport({ ratio: 1 });
    await audit();
    await use.tap();
    await expect(dialog).toHaveCount(0);
    await expect(heading).toBeFocused();
    // The photo answers nothing and is kept nowhere.
    await expect(page.getByText("Step 2 of 4")).toBeVisible();
    assert.equal(await stored(), before);
    const picture = page.getByRole("region", { name: "Your photo" });
    for (let step = 2; step <= 4; step++) {
      await checkFits(step, 4);
      await checkBoxes(picture, washerPhoto, ids, ids.filter((id) => controlsOn(lg, "identify", step).includes(id)));
      if (step === 2) await audit();
      await answer.tap();
    }
    await expect(heading).toHaveText("Guide complete");

    /** This photo shows the remote small, so the app has to enlarge it and ask again. */
    async function tapRemote() {
      const spots = remote.anchors.map(({ control }) => remotePhoto.at[control]!);
      await tapAll(remotePhoto, spots);
      await expect(dialog.getByRole("alert")).toContainText("The buttons are small on this photo");
      await tapAll(remotePhoto, spots, true);
    }
    // The remote, whose LCD is too far from the four taps to place.
    await startGuide(page, origin + "#/device/" + remote.package + "/guide/find-buttons", "183INV CAN", "PUS000EF036U", 2);
    await page.getByRole("button", { name: OPEN }).tap();
    await dialog.getByLabel("Choose a photo").setInputFiles({
      name: "remote.png", mimeType: "image/png", buffer: remotePhoto.buffer,
    });
    await tapRemote();
    const buttons = voltas.controls.map((c) => c.id), placed = buttons.filter((id) => id !== "lcd");
    await expect(dialog.getByText("No box for LCD:")).toBeVisible();
    await checkBoxes(dialog.getByRole("region", { name: "Your photo" }), remotePhoto, buttons, placed);
    for (const mark of await dialog.locator(".spot.marked").all()) await expect(mark).toBeInViewport({ ratio: 1 });
    await use.tap();
    for (let step = 2; step <= 6; step++) {
      await checkFits(step, 6);
      await checkBoxes(picture, remotePhoto, buttons,
        buttons.filter((id) => controlsOn(voltas, "find-buttons", step).includes(id)));
      if (step < 6) await answer.tap();
    }
    await page.getByRole("button", { name: "Show the drawing" }).tap();
    await expect(page.getByRole("region", { name: "Panel illustration" })).toBeVisible();

    // On the device page, pressing a button on the photo names it. The LCD isn't on it, but can still be picked.
    await page.goto(origin + "#/device/" + remote.package);
    await page.getByRole("button", { name: "Find buttons on a photo" }).tap();
    await dialog.getByLabel("Choose a photo").setInputFiles({
      name: "remote.png", mimeType: "image/png", buffer: remotePhoto.buffer,
    });
    await tapRemote();
    await use.tap();
    await expect(picture).toBeFocused();
    await picture.getByRole("button", { name: "Control " + (buttons.indexOf("saver") + 1) + ", SAVER" }).tap();
    await expect(page.locator(".meaning strong").first()).toHaveText("SAVER");
    await checkBoxes(picture, remotePhoto, buttons, ["saver"]);
    await page.getByRole("button", { name: "Enlarge diagram" }).tap();
    await expect(picture.locator(".spot.marked")).toBeInViewport({ ratio: 1 });
    await page.locator("summary", { hasText: "All controls" }).tap();
    await page.locator(".control-list").getByRole("button", { name: /^1\s*LCD/ }).tap();
    expect((await picture.locator("img").boundingBox())!.width).toBeGreaterThan(300);
    assert.deepEqual(faults, []);
  } finally {
    await context.close();
  }
  await sampleByKeyboard(browser, origin);
}

/** The sample is drawn by the app itself, so swap in a drawing with dots and see where they end up. */
async function sampleByKeyboard(browser: Browser, origin: string) {
  const { width, height, asset } = lg.panels[0]!, ids = lg.controls.map((c) => c.id);
  const dots = lg.controls.map(({ bounds }, i) =>
    `<circle cx="${(bounds.x + bounds.w / 2) * width}" cy="${(bounds.y + bounds.h / 2) * height}" r="9" fill="hsl(${(360 * i) / ids.length} 100% 50%)"/>`);
  const drawing = await sharp(Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fff"/>${dots.join("")}</svg>`,
  )).png().toBuffer();
  // A service worker would answer for the drawing before the swap could.
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    await page.route("**/" + washer.package + "/" + asset, (route) => route.fulfill({ contentType: "image/png", body: drawing }));
    await startGuide(page, origin + "#/device/" + washer.package + "/guide/identify", "T65SKSF4Z", "6.5 kg", 2);
    async function keyTo(target: Locator, key: string) {
      for (let count = 0; count < 20; count++) {
        if (await target.evaluate((el) => el === document.activeElement)) return page.keyboard.press(key);
        await page.keyboard.press("Tab");
      }
      throw new Error("Tab order did not reach " + String(target));
    }
    const dialog = page.getByRole("dialog", { name: "Find buttons on your photo" });
    const open = page.getByRole("button", { name: OPEN });
    await open.focus();
    await page.keyboard.press("Enter");
    // Escape closes it and goes back to the button.
    await expect(dialog.getByRole("heading", { name: "Find buttons on your photo" })).toBeFocused();
    await expect(dialog.getByText("Take a photo", { exact: true })).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
    await page.keyboard.press("Enter");
    await keyTo(dialog.getByRole("button", { name: "Try it with a sample" }), "Enter");
    await expect(dialog.getByText("This is a tilted copy of this kit's drawing, not a real photo.")).toBeVisible();
    const stage = dialog.getByRole("application", { name: "Sample drawing" });
    const photo = await stage.locator("img").evaluate((img: HTMLImageElement, count) => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const pen = canvas.getContext("2d")!;
      pen.drawImage(img, 0, 0);
      const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
      const sums = Array.from({ length: count }, () => ({ x: 0, y: 0, n: 0 }));
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
        const high = Math.max(r, g, b), range = high - Math.min(r, g, b);
        if (range < 150) continue;
        const turn = high === r ? ((g - b) / range + 6) % 6 : high === g ? (b - r) / range + 2 : (r - g) / range + 4;
        const sum = sums[Math.round((turn / 6) * count) % count]!, pixel = i / 4;
        sum.x += pixel % canvas.width;
        sum.y += Math.floor(pixel / canvas.width);
        sum.n++;
      }
      return { width: canvas.width, height: canvas.height, spots: sums.map(({ x, y, n }) => ({ x: x / n, y: y / n })) };
    }, ids.length);
    const at = Object.fromEntries(ids.map((id, i) => [id, photo.spots[i]!]));
    await keyTo(stage, "Shift");
    let cross = { x: photo.width / 2, y: photo.height / 2 };
    for (const { control } of washer.anchors) {
      const size = (await stage.locator(".photo-target").boundingBox())!.width / photo.width;
      const go = async (distance: number, back: string, on: string) => {
        const steps = Math.round((distance * size) / 2), key = steps < 0 ? back : on;
        for (let n = 0; n < Math.floor(Math.abs(steps) / 5); n++) await page.keyboard.press(key);
        for (let n = 0; n < Math.abs(steps) % 5; n++) await page.keyboard.press("Shift+" + key);
      };
      const next = at[control]!;
      await go(next.x - cross.x, "ArrowLeft", "ArrowRight");
      await go(next.y - cross.y, "ArrowUp", "ArrowDown");
      await expect(stage.locator(".cross")).toBeInViewport();
      await page.keyboard.press("Enter");
      cross = {
        x: cross.x + (Math.round(((next.x - cross.x) * size) / 2) * 2) / size,
        y: cross.y + (Math.round(((next.y - cross.y) * size) / 2) * 2) / size,
      };
    }
    await expect(dialog.getByRole("heading", { name: "Do the boxes fit?" })).toBeFocused();
    const real = { buffer: drawing, width: photo.width, height: photo.height, at };
    await checkBoxes(dialog.getByRole("region", { name: "Sample drawing" }), real, ids, ids);
    await keyTo(dialog.getByRole("button", { name: "Yes, they fit" }), "Enter");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page.getByText("Step 2 of 4")).toBeVisible();
    const picture = page.getByRole("region", { name: "Sample drawing" });
    await expect(picture.locator("xpath=..").getByText("Sample drawing, not your device.")).toBeVisible();
    await checkBoxes(picture, real, ids, ids.filter((id) => controlsOn(lg, "identify", 2).includes(id)));
  } finally {
    await context.close();
  }
  console.log("Point-and-find: tilted photos, touch, keyboard, sample and storage checks passed.");
}
