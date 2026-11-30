// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App.tsx";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.0/device.json";

afterEach(cleanup);
it("follows the generated catalog, verifies the variant and completes by keyboard", async () => {
  const user = userEvent.setup();
  async function activate(element: HTMLElement, key = "{Enter}") {
    for (let i = 0; i < 70 && document.activeElement !== element; i++)
      await user.tab();
    expect(document.activeElement).toBe(element);
    await user.keyboard(key);
  }
  render(<App />);
  const demoNotice = () =>
    screen.getByText("Demo — fictional device, not operating instructions");
  expect(demoNotice()).toBeTruthy();
  await activate(screen.getByRole("link", { name: /Inspect panel/ }));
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
  await activate(screen.getByRole("checkbox"), " ");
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
  await activate(screen.getByRole("checkbox"), " ");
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
