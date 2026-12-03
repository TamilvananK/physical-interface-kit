// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Guide } from "./Guide.tsx";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
import type { PID } from "../../../packages/schema/types.ts";

const m = fixture as PID;
function start() {
  const view = render(<Guide m={m} w={m.workflows[0]!} base="" />);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Start guide" }));
  return view;
}
function mockLock() {
  const sentinel = Object.assign(new EventTarget(), {
    release: vi.fn(async () => {}),
    released: false,
  });
  const request = vi.fn(async () => sentinel);
  Object.defineProperty(navigator, "wakeLock", {
    configurable: true,
    value: { request },
  });
  return { request, sentinel };
}
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, "wakeLock");
  vi.restoreAllMocks();
});
it.each([
  "Pause guide",
  "Stop guide",
  "My observation differs",
  "complete",
  "unmount",
])("releases the screen lock on %s", async (action) => {
  const { request, sentinel } = mockLock();
  const view = start();
  await screen.findByText("Screen stays on during this guide.");
  expect(request).toHaveBeenCalledWith("screen");
  if (action === "unmount") view.unmount();
  else if (action === "complete") {
    for (const step of m.workflows[0]!.steps) {
      expect(
        screen.getByRole("heading", { name: step.instruction.en! }),
      ).toBeTruthy();
      fireEvent.click(screen.getByText("I see this observation"));
    }
  } else fireEvent.click(screen.getByText(action));
  await waitFor(() => expect(sentinel.release).toHaveBeenCalledOnce());
});
it("re-acquires a released lock when visible again", async () => {
  const { request, sentinel } = mockLock();
  start();
  await screen.findByText("Screen stays on during this guide.");
  const visibility = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("hidden");
  act(() => sentinel.dispatchEvent(new Event("release")));
  fireEvent(document, new Event("visibilitychange"));
  expect(request).toHaveBeenCalledTimes(1);
  visibility.mockReturnValue("visible");
  fireEvent(document, new Event("visibilitychange"));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
});
it("releases a grant that arrives after the guide has closed", async () => {
  const { request, sentinel } = mockLock();
  let grant!: (lock: typeof sentinel) => void;
  request.mockReturnValueOnce(
    new Promise((resolve) => {
      grant = resolve;
    }),
  );
  const view = start();
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  view.unmount();
  grant(sentinel);
  await waitFor(() => expect(sentinel.release).toHaveBeenCalledOnce());
});
it.each(["unsupported", "denied"])(
  "keeps the session usable when wake lock is %s",
  async (mode) => {
    if (mode === "denied")
      mockLock().request.mockRejectedValue(Error("denied"));
    start();
    expect(await screen.findByText("I see this observation")).toBeTruthy();
    expect(screen.queryByText("Screen stays on during this guide.")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  },
);
