// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import * as shell from "./shell.ts";
import { UpdateBanner } from "./UpdateBanner.tsx";

function worker(state: ServiceWorkerState) {
  return Object.assign(new EventTarget(), { state, postMessage: vi.fn() });
}
async function setup(controlled: boolean, alreadyWaiting = false) {
  const old = worker("activated"), next = worker("installing");
  const sw = Object.assign(new EventTarget(), { controller: controlled ? old : null });
  const reg = Object.assign(new EventTarget(), {
    installing: alreadyWaiting ? null : next,
    waiting: alreadyWaiting ? next : null,
    update: vi.fn(async () => {}),
  });
  if (alreadyWaiting) next.state = "installed";
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: sw });
  vi.spyOn(shell, "registerShell").mockResolvedValue(reg as unknown as ServiceWorkerRegistration);
  const reload = vi.fn();
  await act(async () => { render(<UpdateBanner activity="guide" reloadPage={reload} />); });
  const installed = () => act(() => {
    reg.dispatchEvent(new Event("updatefound"));
    next.state = "installed";
    reg.installing = null;
    reg.waiting = next;
    next.dispatchEvent(new Event("statechange"));
  });
  const claimed = () => act(() => {
    reg.waiting = null;
    sw.controller = next;
    sw.dispatchEvent(new Event("controllerchange"));
  });
  return { reg, next, reload, installed, claimed };
}
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, "serviceWorker");
  vi.restoreAllMocks();
});
it("keeps first installation and the first claim silent", async () => {
  const app = await setup(false);
  app.installed();
  expect(screen.queryByRole("button")).toBeNull();
  app.claimed();
  expect(screen.queryByRole("button")).toBeNull();
  expect(app.reload).not.toHaveBeenCalled();
});
it("announces an existing waiting update, explains guide resume and reloads once on consent", async () => {
  const app = await setup(true, true);
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("A new version is available.");
  expect(status.textContent).toMatch(/pauses the guide.*re-confirm the current state/i);
  fireEvent.click(within(status).getByRole("button", { name: "Reload" }));
  expect(app.next.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  expect(app.reload).not.toHaveBeenCalled();
  app.claimed();
  app.claimed();
  expect(app.reload).toHaveBeenCalledOnce();
});
it("offers a later installation and lets a passive tab finish at its own pace", async () => {
  const app = await setup(true);
  expect(screen.queryByRole("button")).toBeNull();
  app.installed();
  expect(screen.getByText("A new version is available.")).toBeTruthy();
  app.claimed();
  expect(screen.getByText("Reload to finish the update")).toBeTruthy();
  expect(app.reload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Reload" }));
  expect(app.reload).toHaveBeenCalledOnce();
  expect(app.next.postMessage).not.toHaveBeenCalled();
});
it("checks on load and throttles update requests on visibility changes", async () => {
  const now = vi.spyOn(Date, "now").mockReturnValue(10000);
  const app = await setup(true);
  expect(app.reg.update).toHaveBeenCalledOnce();
  fireEvent(document, new Event("visibilitychange"));
  expect(app.reg.update).toHaveBeenCalledOnce();
  now.mockReturnValue(10000 + 60 * 60 * 1000);
  fireEvent(document, new Event("visibilitychange"));
  expect(app.reg.update).toHaveBeenCalledTimes(2);
});
