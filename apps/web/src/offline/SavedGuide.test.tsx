// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { it, vi, expect, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { App } from "../App.tsx";
import { Library } from "./Library.tsx";
import { appScope } from "./shell.ts";
import { saveVersion } from "./store.ts";
import { readPackage } from "../../../../packages/package-io/read.ts";
import { memoryCache } from "../../../../tests/memory-cache.ts";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import catalog from "../generated/catalog.json";

async function saveCatalogEntry(entry: Entry, cache: ReturnType<typeof memoryCache>) {
  const { device, packageVersion } = entry.manifest;
  const { files } = await readPackage("registry/devices/" + device.id + "/" + packageVersion);
  const scope = appScope();
  await saveVersion(entry, scope, cache, async url =>
    new Response(new Uint8Array(files.get(url.slice((scope + entry.base).length))!)),
  );
}

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
  Object.defineProperty(navigator, "locks", {
    value: { request: (_key: string, task: () => Promise<unknown>) => task() },
    configurable: true,
  });
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "locks");
  window.history.replaceState(null, "", "/");
});
it("opens the saved digest offline, resumes the same confirmed history, and recovers after deletion", async () => {
  const cache = memoryCache();
  vi.stubGlobal("caches", cache);
  const outbound = vi.fn(async () => {
    throw Error("Disconnected");
  });
  vi.stubGlobal("fetch", outbound);
  const entry = (catalog as Entry[])[0]!,
    m = entry.manifest,
    w = m.workflows[0]!;
  await saveCatalogEntry(entry, cache);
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
});

it.each(["missing", "damaged", "intact"])("checks the %s newer edition before offering an offline upgrade", async state => {
  const cache = memoryCache();
  vi.stubGlobal("caches", cache);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const base = "catalog/lg.t65sksf4z/";
  const route = "#/device/lg.t65sksf4z/";
  const entries = catalog as Entry[];
  const previous = entries.find(e => e.base === base + "0.1.0/")!;
  const next = entries.find(e => e.base === base + "0.1.1/")!;
  await saveCatalogEntry(previous, cache);
  if (state !== "missing") await saveCatalogEntry(next, cache);
  if (state === "damaged") {
    const bucket = await cache.open((await cache.keys()).find(key => key.endsWith(next.digest))!);
    await bucket.put(appScope() + next.base + "ATTRIBUTION.md", new Response("Changed credit."));
  }
  window.history.replaceState(null, "", route + "0.1.0");
  render(<App />);
  await screen.findByText("Checked by TamilvananK on 2026-12-06.");
  if (state === "intact") {
    const link = await screen.findByRole("link", { name: "Open newer version 0.1.1" });
    fireEvent.click(link);
    await screen.findByText("Confirmed for version 0.1.1 on 2026-12-08.");
    expect(window.location.hash).toBe(route + "0.1.1");
  } else {
    await screen.findByText("Version 0.1.1 is available. Reconnect to open it.");
    expect(screen.queryByRole("link", { name: /Open newer version/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "Available guides" })).toBeTruthy();
    expect(window.location.hash).toBe(route + "0.1.0");
  }
  expect(fetch).not.toHaveBeenCalled();
});
