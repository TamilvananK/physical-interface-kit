// @vitest-environment jsdom
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { afterEach, it, expect } from "vitest";
import { Preview } from "./editor/Preview.tsx";
import { Panel } from "./Panel.tsx";
import type { PID } from "../../../packages/schema/types.ts";
import washer from "../../../registry/devices/lg.t65sksf4z/0.1.0/device.json";
import sample from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
afterEach(cleanup);
it("renders markup in an imported control label as text", () => {
  const m = structuredClone(sample) as PID;
  m.controls[0]!.label.en = "<em data-probe>Untrusted label</em>";
  const { container } = render(<Panel m={m} p={m.panels[0]!} base="" />);
  expect(container.textContent).toContain(m.controls[0]!.label.en);
  expect(container.querySelector("[data-probe]")).toBeNull();
});

it("labels real-device previews and requires the full model before starting", () => {
  const m = washer as PID;
  render(
    <Preview m={m} urls={new Map([[m.panels[0]!.asset, "blob:preview"]])} />,
  );
  expect(screen.getByText(/Contributor preview only/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Preview view"), {
    target: { value: m.workflows[0]!.id },
  });
  const start = screen.getByRole<HTMLButtonElement>("button", {
    name: "Start guide",
  });
  fireEvent.change(screen.getByLabelText("Model on label"), {
    target: { value: "T65SKSF4" },
  });
  fireEvent.change(screen.getByLabelText(/variant on label/i), {
    target: { value: m.device.variant },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  expect(start.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Model on label"), {
    target: { value: m.device.model },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  expect(start.disabled).toBe(false);
});
