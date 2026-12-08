import { expect, type Browser } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

export async function phoneSmoke(browser: Browser, origin: string) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  try {
    const page = await context.newPage();
    const audit = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.goto(origin);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS("outline-style", "none");
    await expect(page.locator("article h3")).toHaveText([
      "T65SKSF4Z", "183INV CAN", "Practice Panel", "Practice Panel X",
    ]);
    const search = page.getByRole("searchbox");
    expect(await search.evaluate((input: HTMLInputElement) => {
      const style = getComputedStyle(input);
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.font = style.font;
      const available = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return input.scrollWidth <= input.clientWidth && canvas.measureText(input.placeholder).width <= available;
    })).toBe(true);
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      expect(await page.evaluate(() => {
        const meta = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')]
          .filter(tag => matchMedia(tag.media).matches);
        return meta.length === 1 && meta[0]!.content ===
          getComputedStyle(document.body).getPropertyValue("--paper").trim();
      })).toBe(true);
      await audit();
    }
    await page.emulateMedia({ colorScheme: "light" });
    for (const model of ["T65SKSF4Z", "183INV CAN", "Practice Panel"]) {
      const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: model, exact: true }) });
      await card.getByRole("link", { name: "Inspect panel" }).click();
      await expect(heading).toHaveText(model);
      await expect(heading).toBeFocused();
      await expect(heading).toHaveCSS("outline-style", "none");
      await expect(heading).toBeInViewport({ ratio: 1 });
      await expect(page.locator(".identity")).toBeInViewport({ ratio: 1 });
      const guides = page.locator(".guides-card");
      if (model === "Practice Panel") {
        await expect(guides.getByRole("link", { name: "Identify the panel controls" })).toBeInViewport({ ratio: 1 });
      } else {
        // Owner-reviewed devices: reviewer line and the first guide link sit above the fold.
        await expect(guides.getByText("Checked by TamilvananK on 2026-12-08.")).toBeInViewport({ ratio: 1 });
        await expect(guides.locator("a.guide-link").first()).toBeInViewport({ ratio: 1 });
        await expect(guides.getByText("Guides locked until checked")).toHaveCount(0);
      }
      if (model === "T65SKSF4Z") {
        const select = page.getByLabel("Workflow to print");
        expect(await select.evaluate((el) => {
          const card = el.closest("section")!.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          return box.left >= card.left && box.right <= card.right;
        })).toBe(true);
        const directory = page.locator("details.disclosure").filter({
          has: page.locator("summary", { hasText: "Control directory" }),
        });
        const summary = directory.locator("summary");
        await expect(directory).toHaveJSProperty("open", false);
        await summary.focus();
        await summary.press("Enter");
        await expect(directory).toHaveJSProperty("open", true);
        await summary.press("Space");
        await expect(directory).toHaveJSProperty("open", false);
        await expect(summary).toBeFocused();
      }
      await audit();
      await page.getByRole("navigation").getByRole("link", { name: "Panel catalog" }).click();
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    const models = page.locator(".catalog-card h3");
    await expect(models.nth(0)).toBeInViewport({ ratio: 1 });
    await expect(models.nth(1)).toBeInViewport({ ratio: 1 });
    const inspect = page.getByRole("article").first().getByRole("link", { name: "Inspect panel" });
    await inspect.focus();
    await inspect.press("Enter");
    await expect(heading).toHaveText("T65SKSF4Z");
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS("outline-style", "solid");
    await expect(page.getByRole("heading", { name: "Available guides" })).toBeInViewport({ ratio: 1 });
  } finally {
    await context.close();
  }
}
