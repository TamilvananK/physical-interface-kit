import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

export async function installSmoke() {
  const base = "/tools/panels/";
  const server = await preview({
    root: "apps/web", base, preview: { host: "127.0.0.1", port: 0 }, logLevel: "error",
  });
  try {
    const address = server.httpServer.address();
    assert(address && typeof address === "object");
    const start = "http://127.0.0.1:" + address.port + base;
    // Use full Chromium and a fresh regular profile for browser installability checks.
    const context = await chromium.launchPersistentContext("", { channel: "chromium" });
    try {
      const page = await context.newPage();
      await page.goto(start);
      const manifestUrl = await page.locator('link[rel="manifest"]').evaluate(
        (link: HTMLLinkElement) => link.href,
      );
      expect(manifestUrl).toBe(start + "manifest.webmanifest");
      const response = await context.request.get(manifestUrl);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toMatch(/^application\/manifest\+json\b/i);
      const manifest = await response.json();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      const cdp = await context.newCDPSession(page);
      const parsed = await cdp.send("Page.getAppManifest");
      expect(parsed.errors).toEqual([]);
      expect(parsed.url).toBe(manifestUrl);
      expect((await cdp.send("Page.getInstallabilityErrors")).installabilityErrors).toEqual([]);
      expect(await page.evaluate(() =>
        window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })),
      )).toBe(false);

      const links = await page.locator('link[rel="apple-touch-icon"],link[rel="icon"]').evaluateAll(
        (nodes) => nodes.map((node) => (node as HTMLLinkElement).href),
      );
      const resources = [
        manifestUrl, ...links,
        ...manifest.icons.map((icon: {src: string}) => new URL(icon.src, manifestUrl).href),
      ];
      const cached = await page.evaluate(async () => {
        const { scope } = await navigator.serviceWorker.ready;
        const names = (await caches.keys()).filter((name) => name.startsWith("pik-shell:" + scope + ":"));
        if (names.length !== 1) throw new Error("Expected one shell in the fresh profile");
        return (await (await caches.open(names[0]!)).keys()).map((r) => r.url);
      });
      for (const url of resources) expect(cached).toContain(url);

      await context.setOffline(true);
      const navigation = await page.reload({ waitUntil: "domcontentloaded" });
      expect(navigation?.fromServiceWorker()).toBe(true);
      await expect(page.getByRole("searchbox")).toBeVisible();
      await page.getByRole("navigation").getByRole("link", {name: "Library"}).click();
      await expect(page.getByRole("main").getByRole("link", {name: /← Panel catalog/})).toBeVisible();
      const offlineManifest = await page.evaluate(async () => {
        const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
        return (await fetch(link.href, {cache: "no-store"})).json();
      });
      expect(offlineManifest).toEqual(manifest);
      for (const url of resources.slice(1)) {
        const bytes = await page.evaluate(async (href) => {
          const r = await fetch(href, {cache: "no-store"});
          return r.ok && r.headers.get("content-type")?.startsWith("image/") && (await r.blob()).size;
        }, url);
        expect(bytes).toBeGreaterThan(0);
      }
      console.log("Subpath installability, cached install resources and offline launch passed.");
    } finally {
      await context.close();
    }
  } finally {
    await server.close();
  }
}
