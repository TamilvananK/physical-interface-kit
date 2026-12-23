import { describe, expect, it } from "vitest";
import {
  findOnPhoto,
  type Corners,
  type Layout,
  type Point,
  type Tap,
} from "../src/pointing.ts";

// Nine buttons in a grid, one just past the right-hand column and one far above.
const button = (x: number, y: number) => ({ x: x - 30, y: y - 20, w: 60, h: 40 });
const layout: Layout = {
  anchors: [
    { control: "a1" },
    { control: "a3" },
    { control: "c3" },
    { control: "c1" },
  ],
  controls: {
    a1: button(0, 0), a2: button(100, 0), a3: button(200, 0),
    b1: button(0, 80), b2: button(100, 80), b3: button(200, 80),
    c1: button(0, 160), c2: button(100, 160), c3: button(200, 160),
    beside: button(240, 80),
    far: button(100, -200),
  },
};
const photo = { width: 1500, height: 2000 };
const others = ["a2", "b1", "b2", "b3", "c2", "beside"];

type Pose = { tilt?: number; turn?: number; spin?: number; right?: number };
/** A pinhole camera, written out here so the check doesn't lean on the code it checks. */
function camera({ tilt = 0, turn = 0, spin = 0, right = 0 }: Pose) {
  const [a, b, c] = [tilt, turn, spin].map((d) => (d * Math.PI) / 180) as [number, number, number];
  return (p: Point): Point => {
    const x0 = (p.x - 100) / 200, y0 = (p.y - 80) / 200;
    const x1 = x0 * Math.cos(c) - y0 * Math.sin(c), y1 = x0 * Math.sin(c) + y0 * Math.cos(c);
    const y2 = y1 * Math.cos(a), z2 = y1 * Math.sin(a);
    const x3 = x1 * Math.cos(b) + z2 * Math.sin(b), z3 = z2 * Math.cos(b) - x1 * Math.sin(b);
    const depth = 2.5 + z3;
    return { x: 750 + right + (1800 * x3) / depth, y: 1000 + (1800 * y2) / depth };
  };
}
const centre = (id: string): Point => {
  const r = layout.controls[id]!;
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
};
const corners = (id: string): Point[] => {
  const { x, y, w, h } = layout.controls[id]!;
  return [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
};
const tapAll = (see: (p: Point) => Point, scale = 1): Tap[] =>
  layout.anchors.map(({ control }) => ({ ...see(centre(control)), scale }));
function found(taps: Tap[], from = layout) {
  const result = findOnPhoto(from, taps, photo);
  if ("refused" in result) throw new Error("Refused: " + result.refused);
  return result;
}
/** True when the point is on the same side of all four edges. */
function inside(p: Point, box: Corners | Point[]) {
  const sides = box.map((from, i) => {
    const to = box[(i + 1) % box.length]!;
    return Math.sign((to.x - from.x) * (p.y - from.y) - (to.y - from.y) * (p.x - from.x));
  });
  return sides.every((side) => side === sides[0]);
}

describe("four taps on a photo", () => {
  it.each<[string, Pose]>([
    ["straight on", {}],
    ["tilted back", { tilt: 40 }],
    ["from the side", { turn: -35 }],
    ["with the phone sideways", { spin: 90 }],
    ["upside down and tilted", { spin: 180, tilt: 25 }],
    ["at an awkward angle", { tilt: 30, turn: 20, spin: -12 }],
  ])("find every other button on a photo taken %s", (_, pose) => {
    const see = camera(pose);
    const { marks, missing } = found(tapAll(see));
    expect(missing).toEqual(["far"]);
    for (const id of others) {
      const mark = marks[id]!, truth = see(centre(id));
      expect(mark.centre.x, id).toBeCloseTo(truth.x, 6);
      expect(mark.centre.y, id).toBeCloseTo(truth.y, 6);
      // The box is a little larger than the button, and holds all of it.
      for (const corner of corners(id)) expect(inside(see(corner), mark.corners), id).toBe(true);
      // It never reaches the middle of a neighbour.
      for (const other of others) if (other !== id && other !== "beside" && id !== "beside")
        expect(inside(see(centre(other)), mark.corners), id + " over " + other).toBe(false);
    }
  });

  it("mark the four tapped buttons too", () => {
    const see = camera({ tilt: 20 });
    const { marks } = found(tapAll(see));
    for (const { control } of layout.anchors)
      expect(inside(see(centre(control)), marks[control]!.corners)).toBe(true);
  });

  it("can aim at a printed word instead of the middle of a control", () => {
    const see = camera({ tilt: 30 });
    const word = { x: 12, y: -6 };
    const aimed: Layout = {
      ...layout,
      anchors: [{ control: "a1", at: word }, ...layout.anchors.slice(1)] as unknown as Layout["anchors"],
    };
    const taps = [{ ...see(word), scale: 1 }, ...tapAll(see).slice(1)];
    const { marks } = found(taps, aimed);
    expect(marks.b2!.centre.x).toBeCloseTo(see(centre("b2")).x, 6);
    expect(marks.a1!.centre.x).toBeCloseTo(see(centre("a1")).x, 6);
  });

  it("leave out a button that is not in the picture", () => {
    // The right-hand column sits near the edge, so its neighbour is cut off.
    const see = camera({ right: 330 });
    expect(see(centre("a3")).x).toBeLessThan(photo.width);
    expect(see(centre("beside")).x).toBeGreaterThan(photo.width);
    const { marks, missing } = found(tapAll(see));
    expect(missing).toEqual(["beside", "far"]);
    expect(marks.beside).toBeUndefined();
  });
});

describe("taps that can't be trusted", () => {
  const see = camera({ tilt: 20 });
  const good = tapAll(see);
  const refused = (taps: Tap[]) => {
    const result = findOnPhoto(layout, taps, photo);
    return "refused" in result ? result.refused : "accepted";
  };
  it("accepts the same taps when they are right", () => {
    expect(refused(good)).toBe("accepted");
  });
  it("are refused when two are on the same place", () => {
    expect(refused([good[0]!, { ...good[0]!, x: good[0]!.x + 3 }, good[2]!, good[3]!])).toBe("close");
  });
  it("are refused when three are in a line", () => {
    const middle = { x: (good[0]!.x + good[2]!.x) / 2, y: (good[0]!.y + good[2]!.y) / 2, scale: 1 };
    expect(refused([good[0]!, middle, good[2]!, good[3]!])).toBe("close");
  });
  it("are refused when two are swapped", () => {
    expect(refused([good[1]!, good[0]!, good[2]!, good[3]!])).toBe("order");
  });
  it("are refused when they go round the wrong way, as on a mirrored photo", () => {
    expect(refused(good.map((t) => ({ ...t, x: photo.width - t.x })))).toBe("order");
  });
  it("are refused when the panel is almost edge-on", () => {
    expect(refused(tapAll(camera({ tilt: 76 }), 4))).toBe("steep");
  });
  it("are refused when a button was too small on screen to hit", () => {
    const short = 40 * (1800 / 200 / 2.5);
    expect(refused(tapAll(camera({}), 27 / short))).toBe("accepted");
    expect(refused(tapAll(camera({}), 25 / short))).toBe("small");
    // It says how much larger the photo has to be.
    expect(findOnPhoto(layout, tapAll(camera({}), 13 / short), photo)).toMatchObject({
      refused: "small", enlarge: expect.closeTo(2, 5),
    });
    // One tap made while zoomed out is enough, whatever the zoom was for the others.
    expect(refused(tapAll(camera({}), 1).map((t, i) => (i === 2 ? { ...t, scale: 25 / short } : t)))).toBe("small");
  });
  it("needs exactly four", () => {
    expect(() => findOnPhoto(layout, good.slice(0, 3), photo)).toThrow(/four/);
  });
});

it("still lands on the right button when every tap is 8 px off", () => {
  // The smallest size it accepts, seen at an angle: the hardest case it allows.
  const see = camera({ tilt: 25, turn: 10 });
  const sizes = others.map((id) => {
    const [a, , , d] = corners(id).map(see) as [Point, Point, Point, Point];
    return Math.hypot(a.x - d.x, a.y - d.y);
  });
  const scale = 27 / Math.min(...sizes), off = 8 / Math.SQRT2 / scale;
  let accepted = 0;
  for (let bits = 0; bits < 256; bits++) {
    const taps = tapAll(see, scale).map((t, i) => ({
      ...t,
      x: t.x + ((bits >> (2 * i)) & 1 ? off : -off),
      y: t.y + ((bits >> (2 * i + 1)) & 1 ? off : -off),
    }));
    const result = findOnPhoto(layout, taps, photo);
    if ("refused" in result) {
      expect(result.refused).toBe("small");
      continue;
    }
    accepted++;
    for (const id of others)
      expect(inside(result.marks[id]!.centre, corners(id).map(see)), id + " with taps " + bits).toBe(true);
  }
  expect(accepted).toBeGreaterThan(100);
});
