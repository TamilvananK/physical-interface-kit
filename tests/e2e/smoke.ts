import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect, type Locator } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { preview } from "vite";
import { offlineSmoke, stoppedOriginSmoke } from "./offline.ts";
import { editorSmoke } from "./editor.ts";
import { updateSmoke } from "./update.ts";
import { installSmoke } from "./install.ts";
import { checkPrintBadges } from "./print.ts";
import { phoneSmoke } from "./phone.ts";
import { photoSmoke } from "./photo.ts";
import { stickerSmoke } from "./sticker.ts";
import sample from "../../registry/devices/demo.example.practice-panel/0.1.1/device.json" with { type: "json" };

let interruptImage = false,
  withdrawFixture = false;
const server = await preview({
  plugins: [
    {
      name: "offline-test-network",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (
            interruptImage &&
            req.url?.endsWith("/" + sample.panels[0]!.asset)
          ) {
            res.writeHead(200, {
              "Content-Type": "image/png",
              "Content-Length": 100,
            });
            res.write(Buffer.from([137]), () => res.destroy());
            return;
          }
          if (withdrawFixture && req.url === "/registry/withdrawals.json") {
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify([
                {
                  deviceId: sample.device.id,
                  packageVersion: sample.packageVersion,
                },
              ]),
            );
            return;
          }
          next();
        });
      },
    },
  ],
  root: "apps/web",
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
try {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      colorScheme: "light",
    });
    const page = await context.newPage();
    const faults: string[] = [];
    page.on("pageerror", (error) => faults.push(error.message));
    page.on("requestfailed", (r) => faults.push(r.url()));
    page.on("response", (r) => {
      if (r.status() >= 400) faults.push(r.url() + " " + r.status());
    });
    const address = server.httpServer.address();
    assert(address && typeof address === "object");
    const origin = "http://127.0.0.1:" + address.port + "/";
    const model = sample.device.model,
      guide = sample.workflows[0]!,
      [first, second] = guide.steps;
    assert(first && second);
    async function keyTo(target: Locator, key = "Enter") {
      await expect(target).toBeVisible();
      for (let count = 0; count < 90; count++) {
        if (await target.evaluate((el) => el === document.activeElement)) {
          await page.keyboard.press(key);
          return;
        }
        await page.keyboard.press("Tab");
      }
      throw new Error(
        "Tab order did not reach " + (await target.textContent()),
      );
    }
    async function audit(name: string) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(
        violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.map((n) => n.target),
        })),
        [],
      );
      console.log(name + ": 0 axe violations");
    }
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const checkModel = async () => {
      await keyTo(page.getByLabel("Model on label"), "Home");
      await page.keyboard.type(model);
      await page.keyboard.press("Tab");
      await page.keyboard.type(sample.device.variant);
      await keyTo(
        page.getByRole("checkbox", { name: /confirm the model/ }),
        "Space",
      );
    };
    const begin = async () => {
      await checkModel();
      await keyTo(button("Start guide"));
    };
    await mkdir("test-results/screens", { recursive: true });
    await mkdir("docs/screenshots", { recursive: true });
    await page.goto(origin);
    await expect(
      page.getByRole("heading", { name: "Follow your panel one step at a time" }),
    ).toBeVisible();
    await expect(
      page.getByText("Demo — fictional device, not operating instructions"),
    ).toHaveCount(2);
    await audit("catalog");
    await page.screenshot({
      path: "docs/screenshots/catalog.png",
      fullPage: true,
    });
    await keyTo(
      page
        .getByRole("article")
        .filter({
          has: page.getByRole("heading", { name: model, exact: true }),
        })
        .getByRole("link", { name: "Inspect panel" }),
    );
    await expect(
      page.getByRole("heading", { name: model, exact: true }),
    ).toBeFocused();
    for (const width of [320, 360, 390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Horizontal overflow at " + width,
      );
      const img = page.getByRole("img");
      expect(
        await img.evaluate((el) => (el as HTMLImageElement).naturalWidth),
      ).toBe(sample.panels[0]!.width);
      const box = await img.boundingBox(),
        marker = await button("Control 1, Locator button").boundingBox();
      assert(box && marker);
      const bounds = sample.controls[0]!.bounds;
      assert(
        Math.abs(box.x + box.width * bounds.x - marker.x) < 1 &&
          Math.abs(box.y + box.height * bounds.y - marker.y) < 1,
      );
      await page.screenshot({
        path: "test-results/screens/detail-" + width + ".png",
        fullPage: true,
      });
    }
    await keyTo(button("Control 2, Signal indicator"));
    await expect(button("Control 2, Signal indicator")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await audit("panel");
    await keyTo(page.getByRole("link", { name: guide.title.en }));
    await expect(button("Start guide")).toBeDisabled();
    await audit("before start");
    await begin();
    await expect(
      page.getByRole("heading", { name: first.instruction.en }),
    ).toBeFocused();
    await audit("active guide");
    await page.screenshot({
      path: "docs/screenshots/guide.png",
      fullPage: true,
    });
    await keyTo(button("No, it looks different"));
    await expect(
      page.getByRole("heading", { name: "Stopped: it looks different" }),
    ).toBeFocused();
    await expect(button("Yes, I see this")).toHaveCount(0);
    await audit("mismatch stop");
    await expect(page.getByText(guide.safeStop.text.en)).toBeVisible();
    await expect(page.getByText(first.ifDifferent.text.en)).toBeVisible();
    await expect(button("Copy what happened")).toBeVisible();
    const copy = await button("Copy what happened").boundingBox();
    const below = await page
      .getByRole("heading", { name: "Observations you confirmed" })
      .boundingBox();
    assert(
      copy && below && below.y - (copy.y + copy.height) >= 16,
      "On the stopped screen, the heading sits too close to the button above it",
    );
    await keyTo(button("Restart guide"));
    await expect(button("Start guide")).toBeDisabled();
    await begin();
    await keyTo(button("Yes, I see this"));
    await expect(
      page.getByRole("heading", { name: second.instruction.en }),
    ).toBeFocused();
    await keyTo(button("Pause guide"));
    await checkModel();
    await expect(button("Resume guide")).toBeDisabled();
    await keyTo(
      page.getByRole("checkbox", { name: /confirm the current state/ }),
      "Space",
    );
    await keyTo(button("Resume guide"));
    await keyTo(button("Yes, I see this"));
    await expect(
      page.getByRole("heading", { name: "Guide complete" }),
    ).toBeFocused();
    await expect(
      page
        .getByRole("listitem")
        .filter({ hasText: first.expectedObservation.en }),
    ).toHaveCount(1);
    await expect(
      page
        .getByRole("listitem")
        .filter({ hasText: second.expectedObservation.en }),
    ).toHaveCount(1);
    await audit("completion");
    await page.reload();
    await expect(button("Start guide")).toBeDisabled();
    await page.goto(origin + "#/device/" + sample.device.id + "/9.9.9");
    await expect(
      page.getByRole("heading", { name: "Panel or guide unavailable" }),
    ).toBeVisible();
    // emulateMedia changes the rules but leaves the viewport at screen width.
    // A4 with the sheet's two 12 mm margins has 186 mm of printable width.
    await page.setViewportSize({
      width: Math.round((186 * 96) / 25.4),
      height: 1032,
    });
    for (const version of [
      sample.device.id + "/" + sample.packageVersion,
      "demo.example.practice-panel-x/" + sample.packageVersion,
      "lg.t65sksf4z/0.1.1",
      "voltas.183inv-can/0.1.1",
    ]) {
      await page.goto(origin + "#/device/" + version);
      await expect(button("Print sheet")).toBeVisible();
      if (version.startsWith("lg."))
        await page
          .getByLabel("Guide to print")
          .selectOption("select-normal");
      await page.emulateMedia({ media: "print" });
      const sheet = page.locator(".print-sheet");
      const reviewed = !version.startsWith("demo.");
      await expect(
        sheet.getByText("UNREVIEWED — not checked against the device"),
      ).toHaveCount(reviewed ? 0 : 1);
      if (reviewed)
        await expect(sheet.locator("thead")).toContainText("Device-tested");
      await expect(page.locator("nav")).toBeHidden();
      await expect(sheet.locator("thead")).toContainText(version);
      for (const element of ["html", "body", "#root"]) {
        await expect(page.locator(element)).toHaveCSS(
          "background-color",
          "rgb(255, 255, 255)",
        );
      }
      await checkPrintBadges(sheet, version);
      const pdf = await page.pdf({
        format: "A4",
        printBackground: true,
        displayHeaderFooter: false,
      });
      assert.equal(
        pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,
        1,
        "One printed page for " + version,
      );
      await page.emulateMedia({ media: "screen" });
    }
    assert.deepEqual(faults, []);
    console.log(
      "Keyboard walkthrough, mismatch, resume, exact deep links and six viewport checks passed on Chromium " +
        browser.version() +
        ".",
    );
    await context.close();
    // Each has its own browser context, so they can run side by side.
    await Promise.all([phoneSmoke(browser, origin), photoSmoke(browser, origin), stickerSmoke(browser, origin)]);
    await editorSmoke(browser, origin);
    await installSmoke();
    await updateSmoke();
    await stoppedOriginSmoke(browser);
    await offlineSmoke(
      browser,
      origin,
      (active) => {
        interruptImage = active;
      },
      () => {
        withdrawFixture = true;
      },
    );
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
