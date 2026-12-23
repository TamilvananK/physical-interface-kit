import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findOnPhoto, type Tap } from "../core/src/pointing.ts";
import {
  layoutFor,
  photoPositionProblem,
  type PhotoPositions,
} from "../core/src/photo-positions.ts";
import type { PID } from "../schema/types.ts";
import { loadCatalog } from "./registry.ts";

const LG = "lg.t65sksf4z/0.1.1", VOLTAS = "voltas.183inv-can/0.1.1";
const json = async (path: string) => JSON.parse(await readFile(join("registry", path), "utf8"));
async function device(key: string): Promise<{ m: PID; positions: PhotoPositions }> {
  const all: PhotoPositions[] = Object.values(await json("photo-positions.json"));
  return {
    m: await json("devices/" + key + "/device.json"),
    positions: all.find((record) => record.package === key)!,
  };
}

/** Centre x and y, then width and height, read off a real picture. */
type Seen = Record<string, [number, number, number, number]>;
// Numbers only. The pictures belong to LG and to the remote's owner, and are not in this repository.
const LG_FRONT: Seen = {
  "water-level": [748.8, 214.2, 23, 12], process: [789.8, 213.7, 23, 12], program: [830.8, 213.2, 23, 12],
  "start-pause": [893.5, 212.3, 27.4, 13.4], power: [914, 199.3, 22.6, 10.8],
  readout: [791, 195.3, 25.4, 9.4], "process-lamps": [756.2, 196.2, 17.2, 10.8],
};
const LG_LEFT: Seen = {
  "water-level": [863, 217.4, 22, 11.2], process: [899.8, 214, 22, 11.2], program: [935.8, 211.4, 22, 11.2],
  "start-pause": [989.6, 207, 25.6, 11.6], power: [998.6, 194.2, 20, 9.2],
  readout: [887.4, 198.8, 21, 7.4], "process-lamps": [859.4, 200.4, 17.2, 8],
};
const key = (x: number, y: number): [number, number, number, number] => [x, y, 128, 74];
const REMOTE: Seen = {
  "temp-minus": [481, 1130, 190, 76], "temp-plus": [706, 1130, 186, 76],
  mode: key(442, 1285), power: [595, 1280, 130, 130], fan: key(746, 1280),
  "v-swing": key(445, 1390), sleep: key(596, 1390), "h-swing": key(747, 1385),
  saver: key(445, 1497), lamp: key(596, 1495), turbo: key(747, 1493),
  "timer-on": key(447, 1603), set: key(597, 1602), "timer-off": key(748, 1597),
  temp: key(449, 1707), aqi: key(599, 1705), "wifi-adj": key(749, 1703),
};

describe("positions checked against real pictures", () => {
  it.each([
    ["LG's front picture", LG, LG_FRONT, { width: 1600, height: 1062 }, []],
    ["LG's left-hand picture", LG, LG_LEFT, { width: 1600, height: 1062 }, []],
    ["the owner's photo of the remote", VOLTAS, REMOTE, { width: 1500, height: 2000 }, ["lcd"]],
  ])("land on every other button in %s", async (_, name, seen, photo, missing) => {
    const { m, positions } = await device(name);
    const layout = layoutFor(positions, m, "photo");
    const taps: Tap[] = layout.anchors.map(({ control }) => {
      const [x, y] = seen[control]!;
      return { x, y, scale: 5 };
    });
    const result = findOnPhoto(layout, taps, photo);
    if ("refused" in result) throw new Error(result.refused);
    expect(result.missing).toEqual(missing);
    const tapped = layout.anchors.map(({ control }) => control);
    const others = Object.keys(seen).filter((id) => !tapped.includes(id));
    expect(others.length).toBe(name === LG ? 3 : 13);
    for (const id of others) {
      const [x, y, w, h] = seen[id]!, { centre } = result.marks[id]!;
      expect(Math.abs(centre.x - x), id + " across").toBeLessThan(w / 2);
      expect(Math.abs(centre.y - y), id + " down").toBeLessThan(h / 2);
    }
  });

  it("use the drawing's own positions for a picture of the drawing", async () => {
    const { m, positions } = await device(LG);
    const layout = layoutFor(positions, m, "drawing");
    const power = m.controls.find(({ id }) => id === "power")!.bounds;
    expect(layout.controls.power!.x).toBeCloseTo(power.x * 1200, 6);
    expect(layout.controls.power!.h).toBeCloseTo(power.h * 470, 6);
    // The measured spot for Rinse belongs to the real panel, not to the drawing.
    expect(layout.anchors[0]).toEqual({ control: "process-lamps" });
    expect(layoutFor(positions, m, "photo").anchors[0]).toEqual({ control: "process-lamps", at: { x: 752, y: 900 } });
  });
});

describe("positions are refused when they", () => {
  async function refuses(change: (record: PhotoPositions) => void, message: RegExp) {
    const { m, positions } = await device(LG);
    expect(photoPositionProblem(positions, m)).toBeUndefined();
    change(positions);
    expect(photoPositionProblem(positions, m)).toMatch(message);
  }
  it("name another package", () =>
    refuses((r) => { r.package = "lg.t65sksf4z/0.1.0"; }, /name should be/));
  it("don't say where they came from", () =>
    refuses((r) => { r.source = " "; }, /source/));
  it("ask for a control the panel doesn't have", () =>
    refuses((r) => { r.anchors[1]!.control = "eject"; }, /eject/));
  it("ask for the same control twice", () =>
    refuses((r) => { r.anchors[1]!.control = "water-level"; }, /four different/));
  it("don't say what to tap", () =>
    refuses((r) => { r.anchors[1]!.tap = ""; }, /what to tap/));
  it("don't go clockwise round the panel", () =>
    refuses((r) => { r.anchors.reverse(); }, /clockwise/));
  it("leave out a control", () =>
    refuses((r) => { delete r.controls!.readout; }, /readout/));
  it("give a control no size", () =>
    refuses((r) => { r.controls!.readout!.size = [38, 0]; }, /readout/));
  it("give an exact spot without measured positions", () =>
    refuses((r) => { delete r.controls; }, /exact spot/));
});

it("stops the catalog from building when positions belong to no published package", async () => {
  const root = await mkdtemp(join(tmpdir(), "pik-positions-"));
  try {
    await cp("registry", root, { recursive: true });
    const path = join(root, "photo-positions.json");
    const [record] = Object.values(await json("photo-positions.json"));
    await writeFile(path, JSON.stringify({ ["0".repeat(64)]: record }));
    await expect(loadCatalog(root)).rejects.toMatchObject({
      issues: [{ code: "E_REF", path: "photo-positions.json", message: expect.stringMatching(/no package/) }],
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
