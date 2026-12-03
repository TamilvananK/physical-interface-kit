import { expect, type Browser } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
import sample from "../../registry/devices/demo.example.practice-panel/0.1.1/device.json" with { type: "json" };

export async function stoppedOriginSmoke(browser: Browser) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const server = await preview({
      root: "apps/web",
      preview: { host: "127.0.0.1", port: 0 },
      logLevel: "error",
    });
    try {
      const address = server.httpServer.address();
      assert(address && typeof address === "object");
      await page.goto(
        "http://127.0.0.1:" +
          address.port +
          "/#/device/" +
          sample.device.id +
          "/" +
          sample.packageVersion,
      );
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await page
        .getByRole("button", { name: "Save offline", exact: true })
        .click();
      await expect(page.getByText("Verified and saved offline.")).toBeVisible();
    } finally {
      await server.close();
    }
    const before = page.url();
    const [document] = await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded" }),
      page.evaluate(() => location.reload()),
    ]);
    expect(document?.status()).toBe(200);
    expect(document?.fromServiceWorker()).toBe(true);
    expect(page.url()).toBe(before);
    await expect(
      page.getByRole("heading", { name: sample.device.model, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("img")
      .evaluate((img) => (img as HTMLImageElement).decode());
    console.log(
      "Hash-route document and saved panel reloaded after the preview server stopped.",
    );
  } finally {
    await context.close();
  }
}

export async function offlineSmoke(
  browser: Browser,
  origin: string,
  interrupt: (active: boolean) => void,
  withdraw: () => void,
) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    acceptDownloads: true,
  });
  try {
    const page = await context.newPage(),
      button = (name: string) =>
        page.getByRole("button", { name, exact: true });
    const detail =
      origin + "#/device/" + sample.device.id + "/" + sample.packageVersion;
    const guide = sample.workflows[0]!;
    const route = detail + "/guide/" + guide.id;
    const reloadOffline = async () => {
      await page.waitForFunction(() => !navigator.onLine);
      const before = page.url();
      const response = await page.reload({ waitUntil: "domcontentloaded" });
      expect(response?.status()).toBe(200);
      expect(response?.fromServiceWorker()).toBe(true);
      expect(page.url()).toBe(before);
    };
    const library = () =>
      page.getByRole("link", { name: "Library", exact: true }).click();
    const label = async () => {
      await page.getByLabel("Model on label").fill(sample.device.model);
      await page.getByLabel("Variant on label").fill(sample.device.variant);
      await page.getByRole("checkbox", { name: /confirm the model/ }).check();
    };
    await page.goto(detail);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page
      .getByRole("img")
      .evaluate((img) => (img as HTMLImageElement).decode());
    interrupt(true);
    await button("Save offline").click();
    await expect(page.getByText(/Save failed\./)).toBeVisible();
    interrupt(false);
    await library();
    await expect(page.getByText(/No saved versions/)).toBeVisible();
    await page.goto(detail);
    await button("Save offline").click();
    await expect(page.getByText("Verified and saved offline.")).toBeVisible();
    await context.setOffline(true);
    await reloadOffline();
    await expect(
      page.getByText(/Offline\. Saved copies may be stale/),
    ).toBeVisible();
    await expect
      .poll(() =>
        page
          .getByRole("img")
          .evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBe(sample.panels[0]!.width);
    await page.getByRole("link", { name: guide.title.en }).click();
    await label();
    await page.getByLabel("Model on label").fill("Practice Panel X");
    await page.getByRole("checkbox", { name: /confirm the model/ }).check();
    await expect(button("Start guide")).toBeDisabled();
    await page
      .getByRole("link", { name: "My model differs or is unknown" })
      .click();
    await page.getByRole("searchbox").fill("paper panel x");
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { name: "Practice Panel X", exact: true }),
    ).toBeVisible();
    await page.goto(route);
    await label();
    await button("Start guide").click();
    await button("I see this observation").click();
    await expect(
      page.getByRole("heading", { name: guide.steps[1]!.instruction.en }),
    ).toBeVisible();
    await reloadOffline();
    await expect(button("Resume guide")).toBeDisabled();
    await label();
    await page
      .getByRole("checkbox", { name: /confirm the current state/ })
      .check();
    await button("Resume guide").click();
    await button("I see this observation").click();
    await expect(
      page.getByRole("heading", { name: "Guide complete" }),
    ).toBeVisible();
    await library();
    await expect(page.getByText("Verified saved version")).toBeVisible();
    const kept = await page.evaluate(() => navigator.storage.persisted());
    await expect(
      page.getByText(
        kept
          ? "Saved guides: kept by the browser."
          : /Saved guides may be removed by the browser/,
      ),
    ).toBeVisible();
    await page.screenshot({
      path: "test-results/screens/offline-library-375.png",
      fullPage: true,
    });
    await page.screenshot({
      path: "docs/screenshots/library.png",
      fullPage: true,
    });
    const audit = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(
      audit.violations.map((v) => v.id),
      [],
    );
    const exported = page.waitForEvent("download");
    await button("Export package").click();
    expect((await exported).suggestedFilename()).toContain(sample.device.id);
    withdraw();
    await context.setOffline(false);
    await page.goto(route);
    await expect(
      page.getByRole("alert").filter({ hasText: "Withdrawn version" }),
    ).toBeVisible();
    await expect(button("Start guide")).toHaveCount(0);
    await context.setOffline(true);
    await reloadOffline();
    await expect(button("Start guide")).toHaveCount(0);
    await library();
    await expect(page.getByText("Withdrawn", { exact: true })).toBeVisible();
    await button("Remove saved version").click();
    await expect(page.getByText(/No saved versions/)).toBeVisible();
    console.log(
      "Interrupted save, offline reload, exact label, resume, export, withdrawal and removal passed. Local library: 0 axe violations.",
    );
  } finally {
    await context.close();
  }
}
