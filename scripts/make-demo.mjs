// Makes docs/demo.gif: real screens of the washer's guide in the built app, at phone size, with captions beside them.
// Run `npm run build` first, then `node scripts/make-demo.mjs`.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { preview } from "vite";

const phone = { width: 375, height: 667 }, scale = 1.5;
const server = await preview({ root: "apps/web", preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
const browser = await chromium.launch();
try {
  const app = await browser.newPage({ viewport: phone, deviceScaleFactor: scale, hasTouch: true, serviceWorkers: "block" });
  const button = (name) => app.getByRole("button", { name, exact: true });
  const shots = [];
  /** One picture of the phone. With `tap`, a second one shows the finger on that button, then it is pressed. */
  async function show(title, text, seconds, tap) {
    // The guide scrolls to each new step. Wait until the page has been still for a moment.
    await app.evaluate(async () => {
      await document.fonts.ready;
      for (let still = 0, at = NaN; still < 6; still = scrollY === at ? still + 1 : 0, at = scrollY)
        await new Promise((done) => setTimeout(done, 100));
    });
    const screen = await app.screenshot({ caret: "hide", animations: "disabled" });
    shots.push({ screen, title, text, delay: seconds * 1000 });
    if (!tap) return;
    const { x, y, width, height } = await button(tap).boundingBox();
    shots.push({ screen, title, text, delay: 600, finger: { x: x + width / 2, y: y + height / 2 } });
    await button(tap).tap();
  }
  await app.goto(`http://127.0.0.1:${server.httpServer.address().port}/#/device/lg.t65sksf4z/0.1.1/guide/identify`);
  const model = app.getByLabel("Model on label"), confirm = app.getByRole("checkbox", { name: /confirm the model/ });
  const fromLabel = () => app.evaluate(() => {
    document.activeElement?.blur();
    const label = [...document.querySelectorAll("label")].find((el) => el.textContent.includes("Model on label"));
    scrollTo(0, scrollY + label.getBoundingClientRect().top - 24);
  });
  await model.fill("T65SKSF4");
  await app.getByLabel("Variant on label").fill("6.5 kg");
  await confirm.check();
  await fromLabel();
  await show("First, the exact model", "The last letter is missing, so the guide won't start.", 3.2);
  await model.fill("T65SKSF4Z");
  await confirm.check();
  await fromLabel();
  await show("Now the label matches", "Every letter and digit counts.", 1.8, "Start guide");
  await show("Look where it points", "The drawing marks only what this step is about.", 3, "Yes, I see this");
  await show("Compare with your washer", "Each step says what you should see.", 3, "No, it looks different");
  await app.getByRole("heading", { name: /Stopped/ }).waitFor();
  await show("Different? It stops.", "It doesn't guess what to do next.", 3.8);
  // The first picture is all that some readers see, so it asks the question.
  shots.unshift({ ...shots[3], title: "Which button is it?", text: "A guide for the LG T65SKSF4Z washer.", delay: 2400 });

  const page = await browser.newPage({ viewport: { width: 800, height: phone.height }, deviceScaleFactor: scale });
  const titles = [...new Set(shots.map((shot) => shot.title))], frames = [];
  for (const { screen, title, text, finger } of shots) {
    await page.setContent(`<style>
      body { margin: 0; height: 100vh; display: flex; background: #e5eee5; color: #193532; font: 21px/1.45 "Segoe UI", system-ui, sans-serif }
      #phone { position: relative; flex: none; width: ${phone.width}px } img { display: block; width: 100% }
      #finger { position: absolute; width: 54px; height: 54px; margin: -27px; border-radius: 50%; background: #1b4fb355; border: 3px solid #1b4fb3; box-sizing: border-box }
      main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 0 44px }
      h1 { margin: 0 0 14px; font: 400 40px/1.15 Georgia, serif } p { margin: 0 }
      #where { display: flex; gap: 6px; margin-top: 40px } i { flex: 1; height: 5px; border-radius: 3px; background: #b5c8bb } i.on { background: #205e4d }
    </style>
    <div id="phone"><img src="data:image/png;base64,${screen.toString("base64")}" alt="">${finger ? `<div id="finger" style="left:${finger.x}px;top:${finger.y}px"></div>` : ""}</div>
    <main><h1>${title}</h1><p>${text}</p><div id="where">${titles.map((_, i) => `<i class="${i <= titles.indexOf(title) ? "on" : ""}"></i>`).join("")}</div></main>`, { waitUntil: "load" });
    frames.push(await page.screenshot());
  }
  const { size, pages } = await sharp(frames, { join: { animated: true } })
    .gif({ delay: shots.map((shot) => shot.delay), loop: 0, colours: 96, dither: 0, effort: 10 }).toFile("docs/demo.gif");
  console.log(`docs/demo.gif: ${pages ?? frames.length} pictures, ${Math.round(size / 1024)} KiB`);
} finally {
  await browser.close();
  await server.close();
}
