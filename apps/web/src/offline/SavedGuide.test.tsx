// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { it, vi, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { App } from "../App.tsx";
import { Library } from "./Library.tsx";
import { appScope } from "./shell.ts";
import { saveVersion } from "./store.ts";
import { readPackage } from "../../../../packages/package-io/read.ts";
import { memoryCache } from "../../../../tests/memory-cache.ts";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import catalog from "../generated/catalog.json";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});
it("opens the saved digest offline, resumes the same confirmed history, and recovers after deletion", async () => {
  vi.stubGlobal("crypto", webcrypto);
  const cache = memoryCache();
  vi.stubGlobal("caches", cache);
  Object.defineProperty(navigator, "locks", {
    value: { request: (_key: string, task: () => Promise<unknown>) => task() },
    configurable: true,
  });
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const outbound = vi.fn(async () => {
    throw Error("Disconnected");
  });
  vi.stubGlobal("fetch", outbound);
  const entry = (catalog as Entry[])[0]!,
    m = entry.manifest,
    w = m.workflows[0]!;
  const pkg = await readPackage(
    "registry/devices/" + m.device.id + "/" + m.packageVersion,
  );
  const scope = appScope();
  await saveVersion(
    entry,
    scope,
    cache,
    async (url) =>
      new Response(
        new Uint8Array(pkg.files.get(url.slice((scope + entry.base).length))!),
      ),
  );
  window.history.replaceState(
    null,
    "",
    "#/device/" + m.device.id + "/" + m.packageVersion + "/guide/" + w.id,
  );
  function match() {
    fireEvent.change(screen.getByLabelText("Model on label"), {
      target: { value: m.device.model },
    });
    fireEvent.change(screen.getByLabelText("Variant on label"), {
      target: { value: m.device.variant },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: /confirm the model/ }),
    );
  }
  render(<App />);
  const start = await screen.findByRole("button", { name: "Start guide" });
  match();
  fireEvent.click(start);
  fireEvent.click(
    await screen.findByRole("button", { name: "I see this observation" }),
  );
  await screen.findByRole("heading", { name: w.steps[1]!.instruction.en! });
  cleanup();
  render(<App />);
  await screen.findByRole("heading", { name: "Guide paused" });
  const resume = screen.getByRole<HTMLButtonElement>("button", {
    name: "Resume guide",
  });
  match();
  expect(resume.disabled).toBe(true);
  fireEvent.click(
    screen.getByRole("checkbox", { name: /confirm the current state/ }),
  );
  fireEvent.click(resume);
  await screen.findByRole("heading", { name: w.steps[1]!.instruction.en! });
  expect(outbound).not.toHaveBeenCalled();
  cleanup();
  render(<Library entries={[]} />);
  await screen.findByText("Stale version — unavailable in this catalog");
  expect(screen.queryByRole("link", { name: "Open saved panel" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Remove saved version" }));
  await screen.findByText(/No saved versions/);
  cleanup();
  render(<App />);
  await screen.findByRole("heading", { name: "Panel unavailable offline" });
  expect(screen.queryByRole("button", { name: "Start guide" })).toBeNull();
  expect(outbound).not.toHaveBeenCalled();
  Reflect.deleteProperty(navigator, "locks");
});
