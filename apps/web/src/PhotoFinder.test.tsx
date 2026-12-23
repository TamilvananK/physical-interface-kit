// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.tsx";
import * as withdrawals from "./offline/withdrawals.ts";
import { tiltedDrawing } from "./photo/sample.ts";

vi.mock("./photo/sample.ts", () => ({ tiltedDrawing: vi.fn(async () => new Blob(["drawing"])) }));

const LG = { route: "#/device/lg.t65sksf4z/0.1.1", model: "T65SKSF4Z", variant: "6.5 kg" };
const VOLTAS = { route: "#/device/voltas.183inv-can/0.1.1", model: "183INV CAN", variant: "PUS000EF036U" };
// Where the four spots are in LG's own top-view picture, 1600 by 1062 pixels.
const RINSE = [752, 900], POWER = [992.25, 914], START = [958.5, 953.25], LEVEL = [742.75, 955];
const WASHER = [RINSE, POWER, START, LEVEL];

// jsdom can't open dialogs, decode pictures or make object URLs. These stand in for the browser's own.
let picture = { width: 1600, height: 1062 }, readable = true, zoom = 2, made = 0;
let decoded: Promise<void> | undefined;
const revoked: string[] = [];
beforeEach(() => {
  picture = { width: 1600, height: 1062 };
  readable = true;
  decoded = undefined;
  zoom = 2;
  made = 0;
  revoked.length = 0;
  vi.mocked(tiltedDrawing).mockClear();
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  vi.stubGlobal("fetch", async () => Response.json([]));
  vi.stubGlobal("Image", class {
    naturalWidth = picture.width;
    naturalHeight = picture.height;
    onload = () => {};
    onerror = () => {};
    set src(_: string) {
      void Promise.resolve(decoded).then(() => (readable ? this.onload() : this.onerror()));
    }
  });
  URL.createObjectURL = () => "blob:photo-" + ++made;
  URL.revokeObjectURL = (url) => void revoked.push(url);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const [w, h] = this.classList.contains("photo-target") ? [picture.width * zoom, picture.height * zoom] : [0, 0];
    return { x: -100, y: -300, left: -100, top: -300, width: w, height: h, right: w - 100, bottom: h - 300 } as DOMRect;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const OPEN = "Can't find it? Use a photo";
async function start(device: typeof LG, guide: string, step = 1) {
  const user = userEvent.setup();
  window.history.replaceState(null, "", device.route + "/guide/" + guide);
  const { unmount } = render(<App />);
  await user.type(screen.getByLabelText("Model on label"), device.model);
  await user.type(screen.getByLabelText("Variant on label"), device.variant);
  await user.click(screen.getByRole("checkbox", { name: /confirm the model/ }));
  await user.click(screen.getByRole("button", { name: "Start guide" }));
  await screen.findByText(/^Step 1 of/);
  for (let n = 1; n < step; n++) await user.click(screen.getByRole("button", { name: "Yes, I see this" }));
  await screen.findByText(new RegExp("^Step " + step + " of"));
  return { user, unmount };
}
type User = ReturnType<typeof userEvent.setup>;
const dialog = () => screen.getByRole("dialog", { name: "Find buttons on your photo" });
const stage = () => within(dialog()).getByRole("application");
const pins = () => dialog().querySelectorAll(".pin");
async function choose(user: User) {
  const file = new File(["pixels"], "washer.jpg", { type: "image/jpeg" });
  await user.upload(within(dialog()).getByLabelText("Choose a photo"), file);
  await within(dialog()).findByText("Tap 1 of 4");
}
const tap = (spots: number[][]) => {
  for (const [x, y] of spots)
    fireEvent.click(stage(), { clientX: x! * zoom - 100, clientY: y! * zoom - 300 });
};
/** The middle of a box on the picture, in photo pixels. */
const middle = (spot: HTMLElement) => {
  const [left, top, width, height] = (["left", "top", "width", "height"] as const).map((k) => parseFloat(spot.style[k]));
  return [((left! + width! / 2) / 100) * picture.width, ((top! + height! / 2) / 100) * picture.height];
};

describe("the photo button", () => {
  it("shows only on steps where the four taps don't already include every control", async () => {
    const { user } = await start(LG, "identify");
    const offered: boolean[] = [];
    for (let step = 1; step <= 4; step++) {
      await screen.findByText("Step " + step + " of 4", { exact: false });
      offered.push(screen.queryByRole("button", { name: OPEN }) !== null);
      if (step < 4) await user.click(screen.getByRole("button", { name: "Yes, I see this" }));
    }
    expect(offered).toEqual([false, true, true, false]);
  });

  it("is missing from devices without checked positions", async () => {
    const demo = (await import("../../../registry/devices/demo.example.practice-panel/0.1.1/device.json")).default;
    window.history.replaceState(null, "", "#/device/demo.example.practice-panel/0.1.1");
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: demo.device.model })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Find buttons on a photo" })).toBeNull();
  });

  it("is missing from a withdrawn version", async () => {
    vi.spyOn(withdrawals, "isWithdrawn").mockReturnValue(true);
    window.history.replaceState(null, "", LG.route);
    render(<App />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Find buttons on a photo" })).toBeNull();
  });
});

describe("finding buttons on a photo", () => {
  it("asks for four named spots, shows the boxes, then uses the photo without answering the step", async () => {
    const { user, unmount } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    expect(dialog().textContent).toContain("Tap the word Rinse.");
    tap([RINSE]);
    expect(dialog().textContent).toContain("Tap 2 of 4");
    expect(dialog().textContent).toContain("Tap the middle of the round Power button.");
    tap([POWER, START, LEVEL]);
    // Every control gets a box, and the person says whether they fit.
    expect(await within(dialog()).findByText("Do the boxes fit?")).toBeTruthy();
    expect(dialog().querySelectorAll(".spot.marked")).toHaveLength(7);
    await user.click(within(dialog()).getByRole("button", { name: "Yes, they fit" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText(/^Step 2 of 4/)).toBeTruthy();
    const photo = screen.getByRole("region", { name: "Your photo" });
    const marks = [...photo.querySelectorAll<HTMLElement>(".spot.marked")];
    expect(marks.map((mark) => mark.textContent)).toEqual(["3", "4", "5"]);
    // Process is the one the four taps didn't include. Its real middle is at 804, 955.
    const [x, y] = middle(marks[2]!);
    expect(x).toBeCloseTo(804, 0);
    expect(y).toBeCloseTo(955, 0);

    // The photo stays for the next step, and the drawing is one press away.
    await user.click(screen.getByRole("button", { name: "Yes, I see this" }));
    expect(await screen.findByText(/^Step 3 of 4/)).toBeTruthy();
    expect(screen.getByRole("region", { name: "Your photo" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Show the drawing" }));
    expect(screen.getByRole("region", { name: "Panel illustration" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Your photo" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Show my photo" }));
    expect(screen.getByRole("region", { name: "Your photo" })).toBeTruthy();

    // Nothing about the photo is kept.
    expect(JSON.stringify({ ...localStorage })).not.toContain("blob:");
    expect(revoked).toEqual([]);
    unmount();
    expect(revoked).toEqual(["blob:photo-1"]);
  });

  it("can undo a tap", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap([RINSE, POWER]);
    expect(pins()).toHaveLength(2);
    await user.click(within(dialog()).getByRole("button", { name: "Undo last tap" }));
    expect(pins()).toHaveLength(1);
    expect(dialog().textContent).toContain("Tap 2 of 4");
  });

  it("works from the keyboard", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    stage().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{Shift>}{ArrowLeft}{/Shift}{Enter}");
    const [pin] = pins() as unknown as HTMLElement[];
    // Ten screen pixels a press, or two with Shift, from the middle of the photo.
    expect(parseFloat(pin!.style.left)).toBeCloseTo(50 + (100 * 18) / 3200, 4);
    expect(parseFloat(pin!.style.top)).toBeCloseTo(50 + (100 * 10) / 2124, 4);
    expect(dialog().textContent).toContain("Tap 2 of 4");
  });

  it.each([
    ["swapped spots", [POWER, RINSE, START, LEVEL], 2, /not in the order asked/],
    ["spots in a line", [RINSE, POWER, [872, 907], LEVEL], 2, /almost in a line/],
    ["buttons too small to hit", WASHER, 0.9, /small on this photo/],
  ])("explains %s and starts the taps again", async (_, spots, scale, message) => {
    zoom = scale;
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap(spots);
    expect((await within(dialog()).findByRole("alert")).textContent).toMatch(message);
    expect(dialog().textContent).toContain("Tap 1 of 4");
    expect(pins()).toHaveLength(0);
    // The next tap clears the message.
    tap([RINSE]);
    expect(within(dialog()).queryByRole("alert")).toBeNull();
  });

  it("doesn't ask for a closer photo when only the first taps were made too small", async () => {
    zoom = 0.9;
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap([RINSE]);
    await user.click(within(dialog()).getByRole("button", { name: "Zoom in" }));
    await user.click(within(dialog()).getByRole("button", { name: "Zoom in" }));
    zoom = 3.6;
    tap([POWER, START, LEVEL]);
    expect((await within(dialog()).findByRole("alert")).textContent).toMatch(/tap the four again/);
    // The photo stays as large as the person made it.
    expect(within(dialog()).getByRole("button", { name: "Zoom in" }).matches(":disabled")).toBe(true);
  });

  it("goes back to the start for another photo", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap([RINSE]);
    await user.click(within(dialog()).getByRole("button", { name: "Use another photo" }));
    expect(revoked).toEqual(["blob:photo-1"]);
    await choose(user);
    expect(pins()).toHaveLength(0);
  });

  it("lets the person reject the boxes", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap(WASHER);
    await user.click(await within(dialog()).findByRole("button", { name: "No, tap again" }));
    expect(dialog().textContent).toContain("Tap 1 of 4");
    expect(screen.queryByRole("region", { name: "Your photo" })).toBeNull();
  });

  it("says so when the file isn't a picture it can open", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    readable = false;
    await user.upload(within(dialog()).getByLabelText("Choose a photo"),
      new File(["?"], "photo.heic", { type: "image/heic" }));
    expect((await within(dialog()).findByRole("alert")).textContent).toMatch(/can't be opened/);
    expect(revoked).toEqual(["blob:photo-1"]);
  });

  it("says it's working while a large photo opens", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    let finish = () => {};
    decoded = new Promise((resolve) => { finish = resolve; });
    await user.upload(within(dialog()).getByLabelText("Choose a photo"), new File(["pixels"], "large.jpg", { type: "image/jpeg" }));
    expect(within(dialog()).getByRole("status").textContent).toBe("Opening the photo…");
    finish();
    await within(dialog()).findByText("Tap 1 of 4");
    expect(within(dialog()).queryByRole("status")).toBeNull();
  });

  // Browsers report a closed dialog a frame late. On a busy phone, that's after the next press on the button.
  it.each(["guide", "device page"])("opens again on the %s before the browser has reported the last close", async (page) => {
    let name = OPEN;
    if (page === "guide") await start(LG, "identify", 2);
    else {
      name = "Find buttons on a photo";
      window.history.replaceState(null, "", LG.route);
      render(<App />);
    }
    fireEvent.click(await screen.findByRole("button", { name }));
    let report = () => {};
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      report = () => void this.dispatchEvent(new Event("close"));
    };
    fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name }));
    act(() => report());
    expect(within(dialog()).getByRole("button", { name: "Try it with a sample" })).toBeTruthy();
    // The new dialog still closes as usual.
    fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    act(() => report());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("forgets the photo when the person closes it halfway", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    await choose(user);
    tap([RINSE]);
    await user.click(within(dialog()).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(revoked).toEqual(["blob:photo-1"]);
    expect(screen.getByRole("region", { name: "Panel illustration" })).toBeTruthy();
  });

  it("offers a tilted copy of the drawing to try, and says that's what it is", async () => {
    const { user } = await start(LG, "identify", 2);
    await user.click(screen.getByRole("button", { name: OPEN }));
    picture = { width: 1200, height: 470 };
    await user.click(within(dialog()).getByRole("button", { name: "Try it with a sample" }));
    await within(dialog()).findByText("Tap 1 of 4");
    expect(tiltedDrawing).toHaveBeenCalledWith("catalog/lg.t65sksf4z/0.1.1/assets/front.png");
    expect(dialog().textContent).toMatch(/tilted copy of this kit's drawing/);
    // The drawing isn't to scale, so the sample has to use the drawing's own positions.
    tap([[330, 170], [1060, 179], [975, 333], [222, 333]]);
    await user.click(await within(dialog()).findByRole("button", { name: "Yes, they fit" }));
    // It never calls the sample the person's own photo.
    const sample = screen.getByRole("region", { name: "Sample drawing" });
    expect(sample.parentElement!.textContent).toContain("Sample drawing, not your device.");
    await user.click(screen.getByRole("button", { name: "Show the drawing" }));
    await user.click(screen.getByRole("button", { name: "Show the sample" }));
    const marks = [...screen.getByRole("region", { name: "Sample drawing" }).querySelectorAll<HTMLElement>(".spot.marked")];
    const [x, y] = middle(marks[2]!);
    expect(x).toBeCloseTo(457, 0);
    expect(y).toBeCloseTo(333, 0);
  });
});

it("finds the remote's buttons too, except the LCD, which is too far from the taps", async () => {
  picture = { width: 1500, height: 2000 };
  const { user } = await start(VOLTAS, "find-buttons");
  expect(screen.queryByRole("button", { name: OPEN })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Yes, I see this" }));
  await user.click(await screen.findByRole("button", { name: OPEN }));
  await choose(user);
  tap([[481, 1130], [706, 1130], [749, 1703], [449, 1707]]);
  await within(dialog()).findByText("Do the boxes fit?");
  expect(dialog().querySelectorAll(".spot.marked")).toHaveLength(17);
  expect(dialog().textContent).toContain("No box for LCD:");
});

it("names any button the person presses on their photo, on the device page", async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, "", LG.route);
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Find buttons on a photo" }));
  await choose(user);
  tap(WASHER);
  await user.click(await within(dialog()).findByRole("button", { name: "Yes, they fit" }));
  const photo = screen.getByRole("region", { name: "Your photo" });
  await user.click(within(photo).getByRole("button", { name: "Control 5, Process" }));
  expect(within(photo).getByRole("button", { name: "Control 5, Process" }).getAttribute("aria-pressed")).toBe("true");
  expect(document.querySelector(".meaning strong")!.textContent).toBe("Process");
});
