// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "./App.tsx";

const LG = { route: "#/device/lg.t65sksf4z/0.1.1", model: "T65SKSF4Z", variant: "6.5 kg" };
const VOLTAS = { route: "#/device/voltas.183inv-can/0.1.1", model: "183INV CAN", variant: "PUS000EF036U" };
const DEMO = "#/device/demo.example.practice-panel/0.1.1/guide/identify-controls";

beforeEach(() => {
  vi.stubGlobal("fetch", async () => Response.json([]));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function start(device: typeof LG, guide: string, variant = device.variant) {
  const user = userEvent.setup();
  window.history.replaceState(null, "", device.route + "/guide/" + guide);
  render(<App />);
  await user.type(screen.getByLabelText("Model on label"), device.model);
  await user.type(screen.getByLabelText("Variant on label"), variant);
  await user.click(screen.getByRole("checkbox", { name: /confirm the model/ }));
  await user.click(screen.getByRole("button", { name: "Start guide" }));
  await screen.findByRole("button", { name: "Yes, I see this" });
  return user;
}
const comesBefore = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

it("shows where to look before it asks what you see", async () => {
  await start(VOLTAS, "find-buttons");
  const figure = screen.getByRole("region", { name: "Panel illustration" });
  const answer = screen.getByRole("button", { name: "Yes, I see this" });
  expect(comesBefore(figure, answer)).toBe(true);
  const where = screen.getByRole("list", { name: "Where to look" });
  expect(comesBefore(where, answer)).toBe(true);
  // Row 1 of the remote has two of its 18 keys. Their numbers match the printed sheet.
  expect(within(where).getAllByRole("listitem").map(li => li.textContent)).toEqual([
    expect.stringMatching(/^2TEMP −/), expect.stringMatching(/^3TEMP \+/),
  ]);
  expect(figure.querySelectorAll(".spot")).toHaveLength(2);
  expect(within(figure).queryAllByRole("button")).toHaveLength(0);
});

it("starts a tall remote as a close-up and a wide washer panel as a whole", async () => {
  const user = await start(VOLTAS, "find-buttons");
  const picture = () => screen.getByRole("region", { name: "Panel illustration" });
  expect(picture().classList.contains("close-up")).toBe(true);
  await user.click(screen.getByRole("button", { name: "Show whole panel" }));
  expect(picture().classList.contains("close-up")).toBe(false);
  // Zooming is optional, so its button comes after the answers. The choice stays for the next step.
  expect(comesBefore(
    screen.getByRole("button", { name: "No, it looks different" }),
    screen.getByRole("button", { name: "Enlarge diagram" }),
  )).toBe(true);
  await user.click(screen.getByRole("button", { name: "Yes, I see this" }));
  expect(await screen.findByText(/^Step 2 of 6/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Enlarge diagram" })).toBeTruthy();
  cleanup();
  localStorage.clear();
  await start(LG, "select-normal");
  expect(picture().classList.contains("close-up")).toBe(false);
  expect(screen.getByRole("button", { name: "Enlarge diagram" })).toBeTruthy();
});

it("numbers every control on the diagram while the full list is open", async () => {
  const user = await start(LG, "select-normal");
  const spots = () => document.querySelectorAll(".step-panel .spot");
  expect(spots()).toHaveLength(2);
  await user.click(screen.getByText("All controls"));
  await waitFor(() => expect(spots()).toHaveLength(7));
  expect(document.querySelectorAll(".step-panel .spot.marked")).toHaveLength(2);
});

it("keeps the full control list and the citation closed until they are wanted", async () => {
  await start(LG, "select-normal");
  for (const title of ["All controls", "Source for this step"]) {
    const box = screen.getByText(title).closest("details")!;
    expect(box.open, title).toBe(false);
  }
});

it("calls only the fictional guides practice guides", async () => {
  window.history.replaceState(null, "", LG.route + "/guide/identify");
  const { unmount } = render(<App />);
  expect(screen.getByRole("heading", { level: 1, name: "Identify controls without pressing them" })).toBeTruthy();
  expect(screen.queryByText("Practice guide")).toBeNull();
  unmount();
  const demo = (await import("../../../registry/devices/demo.example.practice-panel/0.1.1/device.json")).default;
  window.history.replaceState(null, "", DEMO.replace("identify-controls", demo.workflows[0]!.id));
  render(<App />);
  expect(screen.getByText("Practice guide")).toBeTruthy();
});

it("accepts a label typed without its space and still rejects a missing suffix", async () => {
  await start(LG, "identify", "6.5kg");
  cleanup();
  localStorage.clear();
  const user = userEvent.setup();
  window.history.replaceState(null, "", LG.route + "/guide/identify");
  render(<App />);
  await user.type(screen.getByLabelText("Model on label"), "T65SKSF4");
  await user.type(screen.getByLabelText("Variant on label"), "6.5kg");
  await user.click(screen.getByRole("checkbox", { name: /confirm the model/ }));
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Start guide" }).disabled).toBe(true);
  expect(screen.getByText(/These labels do not match/)).toBeTruthy();
});

it("says what is still needed while Start is unavailable", async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, "", LG.route + "/guide/identify");
  render(<App />);
  const needed = () => screen.getByText(/^Still needed:/).textContent;
  expect(needed()).toBe("Still needed: the model on your label, the variant on your label, the tick above.");
  await user.type(screen.getByLabelText("Model on label"), LG.model);
  expect(needed()).toBe("Still needed: the variant on your label, the tick above.");
  await user.type(screen.getByLabelText("Variant on label"), LG.variant);
  expect(needed()).toBe("Still needed: the tick above.");
  await user.click(screen.getByRole("checkbox", { name: /confirm the model/ }));
  expect(screen.queryByText(/^Still needed:/)).toBeNull();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Start guide" }).disabled).toBe(false);
});

it("asks for the paused state as well before it resumes", async () => {
  const user = await start(LG, "select-normal");
  await user.click(screen.getByRole("button", { name: "Pause guide" }));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Guide paused" })).toBeTruthy());
  expect(screen.getByText(/^Still needed:/).textContent).toBe(
    "Still needed: the model on your label, the variant on your label, both ticks above.",
  );
});
