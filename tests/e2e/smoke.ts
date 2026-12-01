import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect, type Locator } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { preview } from "vite";
import { editorSmoke } from "./editor.ts";
import sample from "../../registry/devices/demo.example.practice-panel/0.1.0/device.json" with { type: "json" };

const server = await preview({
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
    const checkModel = () =>
      keyTo(page.getByRole("checkbox", { name: /confirm the model/ }), "Space");
    const begin = async () => {
      await checkModel();
      await keyTo(button("Start guide"));
    };
    await mkdir("test-results/screens", { recursive: true });
    await page.goto(origin);
    await expect(
      page.getByRole("heading", { name: "Panel catalog" }),
    ).toBeVisible();
    await expect(
      page.getByText("Demo — fictional device, not operating instructions"),
    ).toBeVisible();
    await audit("catalog");
    await keyTo(page.getByRole("link", { name: "Inspect panel" }));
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
    await keyTo(button("My observation differs"));
    await expect(
      page.getByRole("heading", { name: "Stopped on a mismatch" }),
    ).toBeFocused();
    await expect(button("I see this observation")).toHaveCount(0);
    await audit("mismatch stop");
    await keyTo(button("Restart guide"));
    await expect(button("Start guide")).toBeDisabled();
    await begin();
    await keyTo(button("I see this observation"));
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
    await keyTo(button("I see this observation"));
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
    assert.deepEqual(faults, []);
    console.log(
      "Keyboard walkthrough, mismatch, resume, exact deep links and six viewport checks passed on Chromium " +
        browser.version() +
        ".",
    );
    await context.close();
    await editorSmoke(browser, origin);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
