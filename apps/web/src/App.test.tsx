// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
// These files cover the locked contributor-preview path, so they run without the owner reviews.
vi.mock("../../../registry/reviews/index.json", () => ({ default: {} }));
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App.tsx";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("retries failed catalog thumbnails when a replacement build becomes available", () => {
  window.history.replaceState(null, "", "#/");
  vi.stubGlobal("fetch", async () => Response.json([]));
  render(<App />);
  const card = within(screen.getAllByRole("article")[0]!);
  const image = card.getByRole("img");
  const source = image.getAttribute("src");
  fireEvent.error(image);
  expect(card.getByText("Panel image unavailable")).toBeTruthy();
  fireEvent(window, new Event("pik-shell-update"));
  expect(card.getByRole("img").getAttribute("src")).toBe(source);
});
it("offers only categories present in the catalog, in stable order", async () => {
  window.history.replaceState(null, "", "#/");
  vi.stubGlobal("fetch", async () => Response.json([]));
  render(<App />);
  await waitFor(() => expect(screen.getByRole("combobox")).toBeTruthy());
  expect(screen.getAllByRole("option").map((el) => el.textContent)).toEqual([
    "All categories", "demo", "remote", "washer",
  ]);
  expect(screen.getAllByRole("article").map((card) => within(card).getByRole("heading").textContent))
    .toEqual(["T65SKSF4Z", "183INV CAN", "Practice Panel", "Practice Panel X"]);
  expect(screen.getByRole("region", { name: "Practice panels (fictional)" })).toBeTruthy();
  expect(screen.getByRole("heading", {level: 1}).textContent).toBe("Follow your panel one step at a time");
  const search = screen.getByRole("searchbox", { name: "Search catalog" });
  expect(search.getAttribute("placeholder")).toBe("Manufacturer, model or alias");
  expect(document.title).toMatch(/^Panel catalog · /);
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
    guide: "lg.t65sksf4z/0.1.1/guide/select-normal",
  },
  {
    model: "183INV CAN",
    alias: "Voltas 1.5 ton inverter AC",
    guide: "voltas.183inv-can/0.1.1/guide/find-buttons",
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
    expect(card.getByText("Guides locked until checked")).toBeTruthy();
    expect(card.getByRole("heading", { name: model })).toBeTruthy();
    await user.click(card.getByRole("link", { name: /Inspect panel/ }));
    expect(
      await screen.findByRole("link", { name: "Open contributor preview" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save offline" })).toBeTruthy();
    expect(screen.getByText(/A reviewer still needs to check these steps/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
    window.location.hash = "#/device/" + guide;
    expect(
      await screen.findByRole("heading", {
        name: "Guides locked until checked",
      }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
    window.history.replaceState(null, "", "#/");
  },
);

it.each([true, false])("puts guides before the panel and adapts disclosures (narrow=%s)", async narrow => {
  vi.stubGlobal("matchMedia", () => ({ matches: narrow, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("fetch", async () => Response.json([]));
  const route = "#/device/lg.t65sksf4z/0.1.1";
  window.history.replaceState(null, "", route);
  const user = userEvent.setup();
  const { container } = render(<App />);
  const heading = screen.getByRole("heading", { name: "T65SKSF4Z" });
  expect(document.activeElement).toBe(heading);
  expect(document.getElementById(heading.getAttribute("aria-describedby")!)?.textContent)
    .toContain("Do not use this draft");
  const guides = screen.getByRole("heading", { name: "Available guides" });
  const panel = screen.getByRole("region", { name: "Panel illustration" });
  expect(guides.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const sections = Array.from(container.querySelectorAll<HTMLDetailsElement>("details.disclosure"));
  expect(sections.map(el => el.querySelector("summary")?.textContent)).toEqual([
    "Control directory", "Source evidence", "Attribution",
  ]);
  expect(sections.every(el => el.open === !narrow)).toBe(true);
  if (narrow) {
    const summary = sections[0]!.querySelector("summary")!;
    // user-event does not synthesize a summary click from Enter. Playwright covers native keys.
    await user.click(summary);
    expect(sections[0]!.open).toBe(true);
    await user.click(summary);
    expect(sections[0]!.open).toBe(false);
    expect(container.querySelector(".compact-notice")).toBeTruthy();
  }
  expect(screen.getByLabelText("Workflow to print").closest(".print-options")).toBeTruthy();
  window.location.hash = route + "/guide/select-normal";
  await screen.findByRole("heading", { name: "Guides locked until checked" });
  expect(container.querySelector(".compact-notice")).toBeNull();
  expect(container.querySelector("#device-warning")?.closest("details")).toBeNull();
  window.history.replaceState(null, "", "#/");
});
