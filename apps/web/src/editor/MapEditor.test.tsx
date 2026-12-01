// @vitest-environment jsdom
import { useState } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { expect, it, afterEach, vi } from "vitest";
import { MapEditor, rectangle } from "./MapEditor.tsx";
import type { PID } from "../../../../packages/schema/types.ts";
import example from "../../../../registry/devices/demo.example.practice-panel/0.1.0/device.json";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function Mapping() {
  const [m, setM] = useState(structuredClone(example) as PID);
  return (
    <MapEditor
      m={m}
      p={m.panels[0]!}
      url="blob:test"
      update={(fn) =>
        setM((old) => {
          const next = structuredClone(old);
          fn(next);
          return next;
        })
      }
    />
  );
}
it.each([320, 1200])(
  "maps pointer drag, handle resize and arrow keys at width %i",
  (width) => {
    const { container } = render(<Mapping />);
    const surface = container.querySelector<HTMLElement>(".ed-surface")!;
    const height = width / 2;
    vi.spyOn(surface, "getBoundingClientRect").mockReturnValue(
      new DOMRect(10, 20, width, height),
    );
    surface.setPointerCapture = vi.fn();
    const coords = (x: number, y: number) => ({
      clientX: 10 + width * x,
      clientY: 20 + height * y,
      button: 0,
      pointerId: 1,
    });
    fireEvent.pointerDown(surface, coords(0.6, 0.7));
    fireEvent.pointerMove(surface, coords(0.2, 0.3));
    fireEvent.pointerUp(surface, coords(0.2, 0.3));
    const value = (name: string) =>
      Number(
        screen.getByLabelText<HTMLInputElement>(name, { exact: true }).value,
      );
    expect([
      value("Left"),
      value("Top"),
      value("Width"),
      value("Height"),
    ]).toEqual([0.2, 0.3, 0.4, 0.4]);
    fireEvent.pointerDown(
      container.querySelector("[data-resize]")!,
      coords(0.6, 0.7),
    );
    fireEvent.pointerUp(surface, coords(0.9, 0.8));
    expect([value("Width"), value("Height")]).toEqual([0.7, 0.5]);
    const active = screen.getByRole("button", {
      name: "Select region locator",
    });
    fireEvent.keyDown(active, { key: "ArrowLeft" });
    fireEvent.keyDown(active, { key: "ArrowUp", shiftKey: true });
    expect([value("Left"), value("Height")]).toEqual([0.19, 0.49]);
    expect(active.style.left).toBe("19%");
  },
);
it("keeps a rectangle drawn against the image boundary inside the unit square", () => {
  const b = rectangle({ x: 0.33335, y: 0.56785 }, { x: 1, y: 1 });
  expect(b.x + b.w).toBe(1);
  expect(b.y + b.h).toBe(1);
});
