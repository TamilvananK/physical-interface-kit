// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import jsQR from "jsqr";
import sharp from "sharp";
import { afterEach, expect, it } from "vitest";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import index from "./generated/catalog.json";
import { PrintSheet } from "./PrintSheet.tsx";
import { reviewStatus } from "./reviewStatus.ts";

const LIVE = "https://tamilvanank.github.io/physical-interface-kit/";
const entries = index as Entry[];
const keyOf = ({ manifest: m }: Entry) => m.device.id + "/" + m.packageVersion;
const reviewed = entries.filter((e) => ["device-tested", "source-reviewed"].includes(reviewStatus(e)));
const washer = entries.find((e) => keyOf(e) === "lg.t65sksf4z/0.1.1")!;

function openLiveApp() {
  const base = document.createElement("base");
  base.href = LIVE;
  document.head.append(base);
}
/** Draws the code with another program, then reads it back like a phone. */
async function scan(svg: Element) {
  const { data, info } = await sharp(Buffer.from(new XMLSerializer().serializeToString(svg)), { density: 576 })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height, { inversionAttempts: "dontInvert" });
}
const stickers = () => document.querySelectorAll(".print-sheet .sticker");
const options = () => document.querySelector(".print-options")!;

afterEach(() => {
  cleanup();
  document.querySelector("base")?.remove();
});

it.each(reviewed.flatMap((entry) => entry.manifest.workflows.map((w) => ({ entry, w, of: keyOf(entry), guide: w.id }))))(
  "prints a sticker for $of $guide that reads back as its live address",
  async ({ entry, w, of, guide }) => {
    openLiveApp();
    render(<PrintSheet entry={entry} guide={guide} />);
    expect(stickers()).toHaveLength(1);
    const [sticker] = stickers(), { device } = entry.manifest;
    const address = LIVE + "#/device/" + of + "?guide=" + guide;
    const code = await scan(sticker!.querySelector("svg")!);
    expect(code?.data).toBe(address);
    // 41 squares and the white border fit in 26 mm at about half a millimetre each.
    expect(code!.version).toBeLessThanOrEqual(6);
    // It gets cut off the sheet, so it has to say by itself what it opens.
    for (const text of [device.model, device.variant, "v" + entry.manifest.packageVersion, w.title.en, address])
      expect(sticker!.textContent).toContain(text);
    expect(sticker!.textContent).not.toMatch(/only runs on this computer/);
    expect((await scan(options().querySelector("svg")!))?.data).toBe(address);
    expect(options().textContent).toContain(address);
  },
);

it("covers both reviewed devices", () => {
  expect(new Set(reviewed.map((e) => e.manifest.device.id))).toEqual(new Set(["lg.t65sksf4z", "voltas.183inv-can"]));
});

it("changes the sticker with the guide chosen for printing", async () => {
  render(<PrintSheet entry={washer} guide={undefined} />);
  const [first, second] = washer.manifest.workflows;
  expect((await scan(stickers()[0]!.querySelector("svg")!))?.data).toMatch(new RegExp("\\?guide=" + first!.id + "$"));
  fireEvent.change(screen.getByLabelText("Guide to print"), { target: { value: second!.id } });
  expect((await scan(stickers()[0]!.querySelector("svg")!))?.data).toMatch(new RegExp("\\?guide=" + second!.id + "$"));
  expect(stickers()[0]!.textContent).toContain(second!.title.en);
  expect(stickers()[0]!.textContent).not.toContain(first!.title.en);
});

it("says on screen and on paper when a phone can't open the code", () => {
  render(<PrintSheet entry={washer} guide={undefined} />);
  expect(window.location.hostname).toBe("localhost");
  expect(stickers()[0]!.textContent).toMatch(/only runs on this computer/);
  expect(options().textContent).toMatch(/only runs on this computer/);
});

it("prints no sticker for a practice panel", () => {
  const demo = entries.find((e) => e.manifest.device.category === "demo")!;
  render(<PrintSheet entry={demo} guide={undefined} />);
  expect(document.querySelector(".print-sheet")).toBeTruthy();
  expect(stickers()).toHaveLength(0);
  expect(options().textContent).not.toMatch(/QR/);
});
