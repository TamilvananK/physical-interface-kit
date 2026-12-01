// @vitest-environment jsdom
import { render, cleanup } from "@testing-library/react";
import { afterEach, it, expect } from "vitest";
import { Panel } from "./Panel.tsx";
import type { PID } from "../../../packages/schema/types.ts";
import sample from "../../../registry/devices/demo.example.practice-panel/0.1.0/device.json";
afterEach(cleanup);
it("renders markup in an imported control label as text", () => {
  const m = structuredClone(sample) as PID;
  m.controls[0]!.label.en = "<em data-probe>Untrusted label</em>";
  const { container } = render(<Panel m={m} p={m.panels[0]!} base="" />);
  expect(container.textContent).toContain(m.controls[0]!.label.en);
  expect(container.querySelector("[data-probe]")).toBeNull();
});
