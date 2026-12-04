import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { build, preview } from "vite";
import sample from "../../registry/devices/demo.example.practice-panel/0.1.1/device.json" with { type: "json" };
import type { Entry } from "../../packages/catalog-tools/registry.ts";

export async function updateSmoke() {
  const first = await mkdtemp(join(tmpdir(), "pik-build-a-"));
  const serve = (outDir: string, port: number) =>
    preview({
      root: "apps/web",
      build: { outDir },
      preview: { host: "127.0.0.1", port, strictPort: true },
      logLevel: "error",
    });
  let server: Awaited<ReturnType<typeof preview>> | undefined;
  try {
    // Build A predates the LG entry. B is the ordinary production build.
    await build({
      root: "apps/web",
      build: { outDir: first },
      logLevel: "error",
      plugins: [
        {
          name: "earlier-catalog",
          enforce: "pre",
          transform(code, id) {
            if (id.endsWith("/src/generated/catalog.json")) {
              const entries: Entry[] = JSON.parse(code);
              return JSON.stringify(
                entries.filter((e) => e.manifest.device.id !== "lg.t65sksf4z"),
              );
            }
          },
        },
      ],
    });
    execFileSync(process.execPath, ["apps/web/make-worker.mjs", first]);
    server = await serve(first, 0);
    const address = server.httpServer.address();
    assert(address && typeof address === "object");
    const origin = "http://127.0.0.1:" + address.port + "/";
    const context = await chromium.launchPersistentContext("");
    try {
      const page = await context.newPage();
      const passive = await context.newPage();
      const entryScript = (tab: Page) =>
        tab.locator('script[type="module"][src]').getAttribute("src");
      const flow = sample.workflows[0]!;
      await page.goto(
        origin +
          "#/device/" +
          sample.device.id +
          "/" +
          sample.packageVersion +
          "/guide/" +
          flow.id,
      );
      await page.waitForFunction(() =>
        Boolean(navigator.serviceWorker.controller),
      );
      const firstBundle = await entryScript(page);
      assert(firstBundle);
      const network = await context.newCDPSession(passive);
      await network.send("Network.enable");
      await network.send("Network.setCacheDisabled", { cacheDisabled: true });
      const servedImages = new Set<string>();
      passive.on("response", response => {
        if (response.fromServiceWorker() && response.ok() &&
            response.request().resourceType() === "image" && response.url().includes("/catalog/"))
          servedImages.add(response.url());
      });
      await passive.goto(origin);
      async function checkBuildAThumbnails() {
        await expect.poll(() => passive.locator(".catalog-card img").evaluateAll(
          images => images.filter(img => (img as HTMLImageElement).naturalWidth > 0).length,
        )).toBe(3);
        expect(servedImages.size).toBe(3);
      }
      await checkBuildAThumbnails();
      await passive.getByRole("searchbox").fill("LG 6.5 kg top load");
      await expect(passive.getByRole("article")).toHaveCount(0);
      const reload = (tab: Page) =>
        tab.getByRole("button", { name: "Reload", exact: true });
      await expect(reload(page)).toHaveCount(0);
      await page.getByLabel("Model on label").fill(sample.device.model);
      await page
        .getByLabel("Variant on label", { exact: true })
        .fill(sample.device.variant);
      await page.getByRole("checkbox", { name: /confirm the model/ }).check();
      await page.getByRole("button", { name: "Start guide" }).click();
      await page
        .getByRole("button", { name: "I see this observation" })
        .click();
      await expect(
        page.getByRole("heading", { name: flow.steps[1]!.instruction.en }),
      ).toBeVisible();

      await server.close();
      server = await serve(resolve("apps/web/dist"), address.port);
      await page.evaluate(async () => {
        await (await navigator.serviceWorker.ready).update();
      });
      await expect(page.getByText("A new version is available.")).toBeVisible();
      await expect(
        page
          .getByRole("status")
          .filter({ hasText: "A new version is available." }),
      ).toContainText(
        "Reloading pauses the guide. To resume, re-confirm the current state and exact label.",
      );
      servedImages.clear();
      await passive.reload();
      await expect(
        passive.getByText("A new version is available."),
      ).toBeVisible();
      expect(await entryScript(passive)).toBe(firstBundle);
      await checkBuildAThumbnails();
      await passive.getByRole("searchbox").fill("LG 6.5 kg top load");
      await expect(passive.getByRole("article")).toHaveCount(0);
      assert.deepEqual(
        (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
        [],
      );
      await reload(page).focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("button", { name: "Resume guide" }),
      ).toBeDisabled();
      const updatedBundle = await entryScript(page);
      assert(
        updatedBundle && updatedBundle !== firstBundle,
        "The requesting tab must load build B.",
      );
      await expect(
        page.getByRole("checkbox", { name: /confirm the current state/ }),
      ).not.toBeChecked();
      await expect(reload(page)).toHaveCount(0);
      await page.getByLabel("Model on label").fill(sample.device.model);
      await page
        .getByLabel("Variant on label", { exact: true })
        .fill(sample.device.variant);
      await page.getByRole("checkbox", { name: /confirm the model/ }).check();
      await expect(
        page.getByRole("button", { name: "Resume guide" }),
      ).toBeDisabled();
      await page
        .getByRole("checkbox", { name: /confirm the current state/ })
        .check();
      await page.getByRole("button", { name: "Resume guide" }).click();
      await expect(
        page.getByRole("heading", { name: flow.steps[1]!.instruction.en }),
      ).toBeVisible();

      await expect(
        passive.getByText("Reload to finish the update"),
      ).toBeVisible();
      assert.equal(await entryScript(passive), firstBundle);
      await expect(passive.getByRole("searchbox")).toHaveValue(
        "LG 6.5 kg top load",
      );
      await expect(passive.getByRole("article")).toHaveCount(0);
      assert.deepEqual(
        (await new AxeBuilder({ page: passive }).analyze()).violations.map(
          (v) => v.id,
        ),
        [],
      );
      await reload(passive).click();
      await expect(reload(passive)).toHaveCount(0);
      await passive.getByRole("searchbox").fill("LG 6.5 kg top load");
      await expect(
        passive.getByRole("heading", { name: "T65SKSF4Z" }),
      ).toBeVisible();
      assert.equal(await entryScript(passive), updatedBundle);
      console.log(
        "Same-origin A/B update, paused guide, independent tab reload and both update banner axe checks passed.",
      );
    } finally {
      await context.close();
    }
  } finally {
    await server?.close();
    await rm(first, { recursive: true, force: true });
  }
}
