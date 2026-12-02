// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App.tsx";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.0/device.json";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("offers only categories present in the catalog, in stable order", async () => {
  window.history.replaceState(null, "", "#/");
  vi.stubGlobal("fetch", async () => Response.json([]));
  render(<App />);
  await waitFor(() => expect(screen.getByRole("combobox")).toBeTruthy());
  expect(screen.getAllByRole("option").map((el) => el.textContent)).toEqual([
    "All categories", "demo", "remote", "washer",
  ]);
});
it("follows the generated catalog, verifies the variant and completes by keyboard", async () => {
  const user = userEvent.setup();
  async function activate(element: HTMLElement, key = "{Enter}") {
    for (let i = 0; i < 70 && document.activeElement !== element; i++)
      await user.tab();
    expect(document.activeElement).toBe(element);
    if (key) await user.keyboard(key);
  }
  vi.stubGlobal("fetch", async (url: string) => {
    if (!url.endsWith("/registry/withdrawals.json"))
      throw Error("Unexpected URL");
    return Response.json([]);
  });
  render(<App />);
  const demoNotice = () =>
    screen.getAllByText(
      "Demo — fictional device, not operating instructions",
    )[0];
  expect(demoNotice()).toBeTruthy();
  await activate(
    within(
      screen
        .getByRole("heading", { name: fixture.device.model })
        .closest("article")!,
    ).getByRole("link", { name: /Inspect panel/ }),
  );
  const workflow = fixture.workflows[0]!;
  const guideLink = await screen.findByRole("link", {
    name: workflow.title.en,
  });
  expect(demoNotice()).toBeTruthy();
  await activate(guideLink);
  const start = await screen.findByRole<HTMLButtonElement>("button", {
    name: "Start guide",
  });
  expect(start.disabled).toBe(true);
  async function matchLabel() {
    await activate(screen.getByLabelText("Model on label"), "");
    await user.keyboard(fixture.device.model);
    await user.tab();
    await user.keyboard(fixture.device.variant);
    await activate(screen.getByRole("checkbox"), " ");
  }
  await matchLabel();
  await activate(start);
  expect(demoNotice()).toBeTruthy();
  await activate(
    screen.getByRole("button", { name: "My observation differs" }),
  );
  expect(screen.getByRole("heading", { name: "Stopped on a mismatch" })).toBe(
    document.activeElement,
  );
  expect(
    screen.queryByRole("button", { name: "I see this observation" }),
  ).toBeNull();
  await activate(screen.getByRole("button", { name: "Restart guide" }));
  const restart = screen.getByRole<HTMLButtonElement>("button", {
    name: "Start guide",
  });
  expect(restart.disabled).toBe(true);
  await matchLabel();
  await activate(restart);
  for (const step of workflow.steps) {
    const instruction = screen.getByRole("heading", {
      name: step.instruction.en,
    });
    expect(document.activeElement).toBe(instruction);
    expect(screen.getByText(step.expectedObservation.en)).toBeTruthy();
    await activate(
      screen.getByRole("button", { name: "I see this observation" }),
    );
  }
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Guide complete" })).toBe(
      document.activeElement,
    ),
  );
  expect(
    screen
      .getAllByRole("listitem")
      .filter((li) =>
        workflow.steps.some((s) => s.expectedObservation.en === li.textContent),
      ),
  ).toHaveLength(2);
});

it.each([
  {
    model: "T65SKSF4Z",
    alias: "LG 6.5 kg top load",
    guide: "lg.t65sksf4z/0.1.0/guide/select-normal",
  },
  {
    model: "183INV CAN",
    alias: "Voltas 1.5 ton inverter AC",
    guide: "voltas.183inv-can/0.1.0/guide/find-buttons",
  },
])(
  "finds $model by alias and keeps its preview out of public sessions",
  async ({ model, alias, guide }) => {
    window.history.replaceState(null, "", "#/");
    vi.stubGlobal("fetch", async () => Response.json([]));
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole("searchbox"), alias);
    const card = within(screen.getByRole("article"));
    expect(card.getByText("Unreviewed")).toBeTruthy();
    expect(card.getByRole("heading", { name: model })).toBeTruthy();
    await user.click(card.getByRole("link", { name: /Inspect panel/ }));
    expect(
      await screen.findByRole("link", { name: "Open contributor preview" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save offline" })).toBeNull();
    window.location.hash = "#/device/" + guide;
    expect(
      await screen.findByRole("heading", {
        name: "Panel or guide unavailable",
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
    window.history.replaceState(null, "", "#/");
  },
);
