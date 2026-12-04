import { expect, type Browser, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

export async function editorSmoke(browser: Browser, origin: string) {
  const context = await browser.newContext({
    viewport: { width: 1040, height: 900 },
    acceptDownloads: true,
  });
  const dataDir = "test-results/editor";
  await mkdir(dataDir, { recursive: true });
  const outgoing: string[] = [];
  function observe(page: Page) {
    page.on("request", (r) => {
      if (
        (r.url().startsWith("http") &&
          new URL(r.url()).origin !== new URL(origin).origin) ||
        !["GET", "HEAD"].includes(r.method())
      )
        outgoing.push(r.method() + " " + r.url());
    });
    page.on("pageerror", (e) => outgoing.push(e.message));
  }
  const fresh = await browser.newContext({ acceptDownloads: true });
  try {
    const page = await context.newPage();
    observe(page);
    const loaded: string[] = [];
    page.on("request", (r) => loaded.push(r.url()));
    await page.goto(origin);
    await expect(
      page.getByRole("heading", { name: "Follow your panel one step at a time" }),
    ).toBeVisible();
    assert(!loaded.some((s) => /\/Editor-.*\.js/.test(s)));
    await page.getByRole("link", { name: "Editor", exact: true }).click();
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const fill = (label: string, value: string) =>
      page.getByLabel(label, { exact: true }).fill(value);
    await expect(
      page.getByRole("heading", { name: "Device editor" }),
    ).toBeVisible();
    assert(loaded.some((s) => /\/Editor-.*\.js/.test(s)));
    await button("Validate package").click();
    await expect(
      page.getByRole("heading", { name: "Corrections needed" }),
    ).toBeVisible();
    for (const [label, value] of [
      ["Device ID", "demo.test.layout"],
      ["Manufacturer", "Test studio (fictional)"],
      ["Exact model", "Layout exercise"],
      ["Region or variant", "Paper model"],
      ["Source title", "Fixture artwork"],
      [
        "Page, section or observation note",
        "Original Practice Panel front view",
      ],
      ["Source rights or license", "CC-BY-4.0"],
      [
        "Package attribution",
        "Practice Panel artwork by Physical Interface Kit contributors, CC BY 4.0. Fictional authoring exercise.",
      ],
    ])
      await fill(label!, value!);
    await button("Panel and controls").click();
    await page
      .getByLabel("Add panel image")
      .setInputFiles(
        "registry/devices/demo.example.practice-panel/0.1.1/assets/front.png",
      );
    await fill(
      "Panel alternative text",
      "Fictional locator, lens and printed title.",
    );
    await fill("Image license", "CC-BY-4.0");
    const labels = ["Locator key", "Signal lens", "Printed title"];
    for (const [i, name] of labels.entries()) {
      await button("Add control").click();
      await fill("Control label", name);
      await fill("Accessible description", "Diagram feature " + (i + 1));
      await fill(
        "Physical location",
        ["Left side", "Right side", "Upper left"][i]!,
      );
      if (i === 0) {
        await page.locator(".ed-surface").scrollIntoViewIfNeeded();
        const box = await page.locator(".ed-surface").boundingBox();
        assert(box);
        const x = (v: number) => box.x + box.width * v,
          y = (v: number) => box.y + box.height * v;
        await page.mouse.move(x(0.18), y(0.42));
        await page.mouse.down();
        await page.mouse.move(x(0.44), y(0.68));
        await page.mouse.up();
        expect(
          Math.abs(
            Number(
              await page.getByLabel("Left", { exact: true }).inputValue(),
            ) - 0.18,
          ),
        ).toBeLessThan(0.01);
        const handle = await page.locator("[data-resize]").boundingBox();
        assert(handle);
        await page.mouse.move(
          handle.x + handle.width / 2,
          handle.y + handle.height / 2,
        );
        await page.mouse.down();
        await page.mouse.move(x(0.5), y(0.75));
        await page.mouse.up();
        expect(
          Number(await page.getByLabel("Width", { exact: true }).inputValue()),
        ).toBeGreaterThan(0.3);
        const region = button("Select region control-1");
        await region.focus();
        const before = Number(
          await page.getByLabel("Left", { exact: true }).inputValue(),
        );
        await page.keyboard.press("ArrowRight");
        expect(
          Number(await page.getByLabel("Left", { exact: true }).inputValue()),
        ).toBeCloseTo(before + 0.01, 3);
      }
      const b = [
        [0.18, 0.42, 0.26, 0.26],
        [0.69, 0.45, 0.1, 0.2],
        [0.12, 0.15, 0.29, 0.11],
      ][i]!;
      for (const [j, k] of ["Left", "Top", "Width", "Height"].entries())
        await fill(k, String(b[j]));
      await page
        .getByLabel("Control kind")
        .selectOption(["button", "indicator", "label"][i]!);
    }
    await page.screenshot({
      path: "docs/screenshots/editor.png",
      fullPage: true,
    });
    await button("Workflows").click();
    await button("Add state").click();
    await fill("State label · state-2", "Key found");
    await button("Add workflow").click();
    await fill("Workflow title", "Inspect the diagram");
    await button("Add step").click();
    await fill("Instruction", "Locate the key.");
    await fill("Expected observation", "The key has a raised line.");
    await page.getByLabel("To state").selectOption("state-2");
    await button("Add step").click();
    await fill("Instruction", "Locate the lens.");
    await fill("Expected observation", "The lens has a dot.");
    const refs = page.getByRole("group", {
      name: "Step controls",
      exact: true,
    });
    await refs.getByLabel("control-1").uncheck();
    await refs.getByLabel("control-2").check();
    await button("Validate package").click();
    const editorResult = (tab: Page) =>
      tab.getByRole("status").and(tab.locator(".editor .ed-result"));
    const status = editorResult(page);
    await expect(status).toContainText("Valid package");
    const digest = (await status.innerText()).match(/[0-9a-f]{64}/)?.[0];
    assert(digest);
    await page.getByText("Local drafts and packages", { exact: true }).click();
    await button("Save local draft").click();
    await expect(status).toContainText("Draft saved");
    await page.reload();
    await page.getByText("Local drafts and packages", { exact: true }).click();
    await button("Open saved draft").click();
    await expect(page.getByLabel("Exact model")).toHaveValue("Layout exercise");
    await button("Preview").click();
    async function snapshot(p: Page) {
      return p.locator(".panel-section").evaluate((el) => ({
        alt: el.querySelector("img")?.alt,
        controls: [...el.querySelectorAll(".control-list button")].map(
          (b) => b.textContent,
        ),
        spots: [...el.querySelectorAll<HTMLElement>(".spot")].map((b) => [
          b.style.left,
          b.style.top,
          b.style.width,
          b.style.height,
        ]),
      }));
    }
    const baseline = await snapshot(page);
    const dl = page.waitForEvent("download");
    await button("Export ZIP").click();
    const path = join(dataDir, "layout.zip");
    await (await dl).saveAs(path);
    const imported = await fresh.newPage();
    observe(imported);
    await imported.goto(origin + "#/editor");
    await imported
      .getByText("Local drafts and packages", { exact: true })
      .click();
    await imported.getByLabel("Import package ZIP").setInputFiles(path);
    await expect(editorResult(imported)).toContainText(digest);
    await expect(imported.locator(".editor .identity").first()).toContainText(
      "Imported package · Unreviewed",
    );
    assert.deepEqual(await snapshot(imported), baseline);
    for (const width of [375, 1280]) {
      await imported.setViewportSize({ width, height: 850 });
      const img = await imported.locator(".panel-section img").boundingBox(),
        spot = await imported.locator(".spot").first().boundingBox();
      assert(img && spot);
      assert(
        Math.abs(spot.x - img.x - img.width * 0.18) < 1 &&
          Math.abs(spot.width - img.width * 0.26) < 1,
      );
      assert(
        await imported.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await imported.screenshot({
      path: join(dataDir, "imported-preview.png"),
      fullPage: true,
    });
    assert.deepEqual(
      (await new AxeBuilder({ page: imported }).analyze()).violations.map(
        (v) => v.id,
      ),
      [],
    );
    await imported
      .getByLabel("Preview view")
      .selectOption({ label: "Inspect the diagram" });
    await imported.getByRole("checkbox", { name: /confirm the model/ }).check();
    await imported
      .getByRole("button", { name: "Start guide", exact: true })
      .click();
    await imported
      .getByRole("button", { name: "My observation differs", exact: true })
      .click();
    await expect(
      imported.getByText(/Stop here\. Don't press more buttons/),
    ).toBeVisible();
    await expect(imported.locator(".stop-note")).toContainText(
      "Digest: " + digest.slice(0, 12),
    );
    await expect(imported.locator(".stop-note")).toContainText(
      "Review status: unreviewed",
    );
    await imported.getByRole("button", { name: "Restart guide" }).click();
    await imported.getByRole("checkbox", { name: /confirm the model/ }).check();
    await imported
      .getByRole("button", { name: "Start guide", exact: true })
      .click();
    for (const instruction of ["Locate the key.", "Locate the lens."]) {
      await expect(
        imported.getByRole("heading", { name: instruction }),
      ).toBeVisible();
      await imported
        .getByRole("button", { name: "I see this observation", exact: true })
        .click();
    }
    await imported
      .getByRole("button", { name: "Identity and sources" })
      .click();
    await imported.getByLabel("Exact model").fill("Changed draft");
    await expect(imported.locator(".editor .identity").first()).toContainText(
      "Draft · Unreviewed",
    );
    assert.deepEqual(outgoing, []);
    console.log(
      "B: authored 3 controls and 2 steps, restored IndexedDB draft, ZIP round trip in fresh context, matching digest, geometry, guide, local-only requests and axe passed.",
    );
  } finally {
    await context.close();
    await fresh.close();
  }
}
