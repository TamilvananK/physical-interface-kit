// Checks the published app and the links that point to it. It only reads.
import assert from "node:assert/strict";
import { appendFile, glob, readFile } from "node:fs/promises";
import { chromium, expect, type Browser } from "@playwright/test";
import { check, conclude, links, LIVE, type Finding, type Link } from "./published-links.ts";
import { phoneSmoke } from "./phone.ts";
import { photoSmoke } from "./photo.ts";
import { stickerSmoke } from "./sticker.ts";

/** Opens each main page. Every file has to arrive, from the app's own site. */
async function pagesOpen(browser: Browser, origin: string) {
  const page = await browser.newPage(), faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") faults.push(message.text()); });
  page.on("requestfailed", (request) => faults.push(request.url()));
  page.on("response", (response) => { if (response.status() >= 400) faults.push(response.status() + " " + response.url()); });
  page.on("request", (request) => { if (new URL(request.url()).origin !== new URL(origin).origin) faults.push(request.url()); });
  try {
    for (const [path, title] of [["", "Panel catalog"], ["#/library", "Library"], ["#/editor", "Editor"]] as const) {
      await page.goto(origin + path);
      await expect(page.getByRole("navigation").getByRole("link", { name: title })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
    assert.deepEqual(faults, []);
  } finally {
    await page.close();
  }
}

/** Runs one part on the live app. A network can stumble once, so only a second failure counts. */
async function works(browser: Browser, name: string, part: typeof pagesOpen): Promise<Finding | undefined> {
  for (const attempt of [1, 2]) {
    try {
      await part(browser, LIVE);
      console.log(name + ": passed");
      return undefined;
    } catch (error) {
      console.log(name + ", try " + attempt + ":", error);
    }
  }
  return { serious: true, text: name + " failed on the live app" };
}

/** The packages cite pages of the same manual, so each file is asked for once. */
async function manuals() {
  const found = new Map<string, Link>();
  for await (const file of glob("registry/devices/*/*/device.json")) {
    const { device, sources } = JSON.parse(await readFile(file, "utf8")) as { device: { model: string }; sources: { url?: string }[] };
    for (const { url } of sources) {
      const address = url?.split("#")[0];
      if (address) found.set(address, { name: "The manual for " + device.model, url: address });
    }
  }
  return [...found.values()];
}

const browser = await chromium.launch();
try {
  const found = async (checks: Promise<Finding | undefined>[]) => (await Promise.all(checks)).filter((finding) => finding !== undefined);
  const [app, submitted, sources] = await Promise.all([
    found([
      works(browser, "Opening each page", pagesOpen),
      works(browser, "Following every guide on a phone", phoneSmoke),
      works(browser, "Finding buttons on a photo", photoSmoke),
      works(browser, "Scanning the QR code stickers", stickerSmoke),
    ]),
    found(links.map((link) => check(link))),
    found((await manuals()).map((link) => check(link))),
  ]);
  const { problems, unclear, warnings, verdict } = conclude(app, submitted, sources);
  for (const text of warnings) console.log("::warning::" + text);
  for (const text of problems) console.log("::error::" + text);
  console.log(verdict);
  // The weekly workflow writes the issue from these two lines.
  if (process.env["GITHUB_OUTPUT"])
    await appendFile(process.env["GITHUB_OUTPUT"], "problems=" + problems.join(". ") + "\nunclear=" + unclear.join(". ") + "\n");
  if (problems.length) process.exitCode = 1;
} finally {
  await browser.close();
}
