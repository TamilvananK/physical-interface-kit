import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";
import { readPackage } from "../../package-io/read.ts";
import {
  saveVersion,
  removeVersion,
} from "../../../apps/web/src/offline/store.ts";

const scope = "https://example.invalid/tools/panels/";
const pkg = await readPackage(
  "registry/devices/demo.example.practice-panel/0.1.1",
);
const base =
  "catalog/" + pkg.manifest.device.id + "/" + pkg.manifest.packageVersion + "/";
const entry = {
  base,
  manifest: pkg.manifest,
  digest: pkg.digest,
  status: "demo" as const,
};

const source = await readFile("apps/web/worker.js", "utf8");
const integrity = (bytes: Uint8Array) =>
  "sha256-" + createHash("sha256").update(bytes).digest("base64");
function harness() {
  const files = new Map<string, Uint8Array<ArrayBuffer>>();

  for (const [path, bytes] of pkg.files)
    files.set(new URL(base + path, scope).href, new Uint8Array(bytes));
  let online = true,
    claimed = false;
  const calls: string[] = [];
  const url = (input: string | Request) =>
    typeof input === "string" ? input : input.url;
  async function network(input: string | Request) {
    calls.push(url(input));
    if (!online) throw Error("Simulated network loss");
    const bytes = files.get(url(input));
    if (
      bytes &&
      typeof input !== "string" &&
      input.integrity &&
      integrity(bytes) !== input.integrity
    )
      throw Error("Integrity mismatch");
    return bytes ? new Response(bytes) : new Response(null, { status: 404 });
  }
  const stores = new Map<string, Map<string, Response>>();
  const caches = {
    keys: async () => [...stores.keys()],
    has: async (key: string) => stores.has(key),
    delete: async (key: string) => stores.delete(key),
    open: async (key: string) => {
      const data = stores.get(key) ?? new Map<string, Response>();
      stores.set(key, data);
      return {
        put: async (u: string | Request, r: Response) => {
          data.set(url(u), r.clone());
        },
        match: async (u: string | Request) => data.get(url(u))?.clone(),
        delete: async (u: string) => data.delete(u),
        addAll: async (requests: Request[]) => {
          const batch = new Map<string, Response>();
          for (const r of requests) {
            const result = await network(r);
            if (!result.ok) throw Error("Missing shell");
            batch.set(r.url, result);
          }
          for (const [key, response] of batch) data.set(key, response);
        },
      };
    },
  };
  type WorkerEvent = {
    data?: unknown;
    origin?: string;
    source?: object | null;
    request?: { url: string; method: string; cache: string; mode: string; destination: string };
    waitUntil?: (p: Promise<void>) => void;
    respondWith?: (p: Promise<Response>) => void;
  };

  function revisionWorker(revision: string, html = "index.html") {
    const shell = ["index.html", "assets/main-" + revision + ".js", "manifest.webmanifest", "icons/panel.png"];
    files.set(new URL(shell[0]!, scope).href, new TextEncoder().encode(html));
    files.set(
      new URL(shell[1]!, scope).href,
      new TextEncoder().encode(shell[1]!),
    );
    for (const path of shell.slice(2))
      files.set(new URL(path, scope).href, new TextEncoder().encode(path + revision));
    const listeners = new Map<string, (e: WorkerEvent) => void>();
    class Client {}
    const skipWaiting = vi.fn(async () => {});
    const worker = {
      registration: { scope },
      skipWaiting,
      clients: {
        claim: async () => {
          claimed = true;
        },
      },
      addEventListener: (name: string, fn: (e: WorkerEvent) => void) =>
        listeners.set(name, fn),
    };
    runInNewContext(source, {
      Response,
      self: worker,
      Client,
      caches,
      URL,
      Request,
      fetch: network,
      build: {
        shell,
        integrity: Object.fromEntries(
          shell.map((path) => [
            path,
            integrity(files.get(new URL(path, scope).href)!),
          ]),
        ),
        assets: [shell[1]],
        panelIntegrity: { [base + pkg.manifest.panels[0]!.asset]: integrity(pkg.files.get(pkg.manifest.panels[0]!.asset)!) },
        packages: Object.fromEntries(
          [...pkg.files.keys()].map((p) => [base + p, pkg.digest]),
        ),
        revision,
      },
    });
    async function lifecycle(type: string) {
      let task: Promise<void> | undefined;
      listeners.get(type)!({
        waitUntil: (p) => {
          task = p;
        },
      });
      await task;
    }
    function serve(path: string, mode = "cors", cache = "default", destination = "") {
      let response: Promise<Response> | undefined;
      listeners.get("fetch")!({
        request: { url: new URL(path, scope).href, method: "GET", mode, cache, destination },
        respondWith: (p) => {
          response = p;
        },
      });
      return response;
    }
    async function message(data: unknown, origin: string, source: object | null) {
      let task: Promise<void> | undefined;
      listeners.get("message")?.({ data, origin, source, waitUntil: (p) => { task = p; } });
      await task;
    }
    return { shell, lifecycle, serve, message, client: new Client(), skipWaiting };
  }
  return {
    revisionWorker,
    network,
    caches,
    files,
    calls,
    online: (value: boolean) => {
      online = value;
    },
    claimed: () => claimed,
  };
}
it("waits for an explicit activation request from a same-origin client", async () => {
  const worker = harness().revisionWorker("waiting");
  const { origin } = new URL(scope);
  const request = { type: "SKIP_WAITING" };
  await worker.lifecycle("install");
  await worker.message({ type: "OTHER" }, origin, worker.client);
  await worker.message(request, "https://other.invalid", worker.client);
  await worker.message(request, origin, null);
  await worker.message(request, origin, {});
  expect(worker.skipWaiting).not.toHaveBeenCalled();
  await worker.message(request, origin, worker.client);
  expect(worker.skipWaiting).toHaveBeenCalledOnce();
});

it("serves the active install artwork and manifest offline while a new build waits", async () => {
  const env = harness();
  const active = env.revisionWorker("first");
  await active.lifecycle("install");
  await active.lifecycle("activate");
  const waiting = env.revisionWorker("second");
  await waiting.lifecycle("install");
  env.online(false);
  for (const path of ["manifest.webmanifest", "icons/panel.png"]) {
    expect(await (await active.serve(path))?.text()).toBe(path + "first");
  }
  await waiting.lifecycle("activate");
  for (const path of ["manifest.webmanifest", "icons/panel.png"]) {
    expect(await (await waiting.serve(path))?.text()).toBe(path + "second");
  }
});

it("serves an image to the active shell while an update waits, even if Cache Storage rejects the lookup", async () => {
  const env = harness();
  const active = env.revisionWorker("A");
  await active.lifecycle("install");
  await active.lifecycle("activate");
  await env.revisionWorker("B").lifecycle("install");
  const asset = pkg.manifest.panels[0]!.asset;
  const path = base + asset;
  vi.spyOn(env.caches, "has").mockRejectedValueOnce(Error("Cache unavailable"));
  expect(new Uint8Array(await (await active.serve(path, "no-cors", "no-store", "image"))!.arrayBuffer()))
    .toEqual(new Uint8Array(pkg.files.get(asset)!));
  env.files.set(new URL(path, scope).href, new Uint8Array([0]));
  await expect(active.serve(path, "no-cors")).rejects.toThrow("Integrity mismatch");
  env.files.set(new URL(path, scope).href, new Uint8Array(pkg.files.get(asset)!));
  await saveVersion(entry, scope, env.caches, env.network);
  env.online(false);
  const saved = await active.serve(path, "no-cors", "no-store", "image");
  expect(new Uint8Array(await saved!.arrayBuffer())).toEqual(new Uint8Array(pkg.files.get(asset)!));
  expect(active.serve(path, "cors", "no-store")).toBeUndefined();
});

it("serves a scoped shell and explicitly verified package after network loss", async () => {
  const env = harness(),
    { caches, network } = env;
  const { shell, serve, lifecycle } = env.revisionWorker("test");
  await caches.open("pik-shell:" + scope + ":old");
  await caches.open("pik-shell:https://example.invalid/elsewhere/:old");
  await lifecycle("install");
  await lifecycle("activate");
  expect(env.claimed()).toBe(true);
  expect(await caches.keys()).not.toContain("pik-shell:" + scope + ":old");
  expect(await caches.keys()).toContain(
    "pik-shell:https://example.invalid/elsewhere/:old",
  );
  expect(serve("../", "navigate")).toBeUndefined();
  expect(serve("registry/withdrawals.json")).toBeUndefined();
  expect(serve(base + "device.json", "cors", "no-store")).toBeUndefined();
  const image = base + pkg.manifest.panels[0]!.asset;
  await serve(image);
  env.online(false);
  await expect(serve(image)).rejects.toThrow("network loss");
  expect(await (await serve("", "navigate"))!.text()).toBe("index.html");
  expect(await (await serve(shell[1]!))!.text()).toBe(shell[1]);
  env.online(true);
  await saveVersion(entry, scope, caches, network);
  env.online(false);
  expect(new Uint8Array(await (await serve(image))!.arrayBuffer())).toEqual(
    new Uint8Array(pkg.files.get(pkg.manifest.panels[0]!.asset)!),
  );
  await removeVersion(entry, scope, caches);
  await expect(serve(image)).rejects.toThrow("network loss");
});

it.each(["reload", "no-cache", "no-store"])(
  "serves a hash-route navigation with cache mode %s offline",
  async (mode) => {
    const env = harness(),
      worker = env.revisionWorker("one");
    await worker.lifecycle("install");
    await worker.lifecycle("activate");
    env.online(false);
    const response = await worker.serve(
      "#/device/demo/0.1.0",
      "navigate",
      mode,
    );
    expect(await response?.text()).toBe("index.html");
    expect(
      await (await worker.serve(worker.shell[1]!, "cors", mode))?.text(),
    ).toBe(worker.shell[1]);
    expect(
      await (
        await worker.serve("index.html?lang=en#/guide", "navigate", mode)
      )?.text(),
    ).toBe("index.html");
  },
);
it("falls back to the scoped document when an in-scope navigation loses the network", async () => {
  const env = harness(),
    worker = env.revisionWorker("one");
  await worker.lifecycle("install");
  await worker.lifecycle("activate");
  const destination = "other-page";
  env.files.set(
    new URL(destination, scope).href,
    new TextEncoder().encode("online page"),
  );
  expect(await (await worker.serve(destination, "navigate"))?.text()).toBe(
    "online page",
  );
  env.online(false);
  expect(await (await worker.serve(destination, "navigate"))?.text()).toBe(
    "index.html",
  );
  expect(
    env.calls.filter((url) => url === new URL(destination, scope).href),
  ).toHaveLength(2);
  expect(worker.serve("../", "navigate", "no-store")).toBeUndefined();
  const nested = await worker.serve("nested/page#/library", "navigate");
  expect(nested?.headers.get("location")).toBe(scope + "#/library");
  expect(
    worker.serve("registry/withdrawals.json", "cors", "no-store"),
  ).toBeUndefined();
});
it("keeps a working document and its hashed assets across installation and activation", async () => {
  const env = harness();
  const first = env.revisionWorker("first", "first document");
  await first.lifecycle("install");
  await first.lifecycle("activate");
  const next = env.revisionWorker("next");
  env.online(false);
  await expect(next.lifecycle("install")).rejects.toThrow();
  expect(await (await first.serve("", "navigate"))?.text()).toBe(
    "first document",
  );
  env.online(true);
  await next.lifecycle("install");
  await next.lifecycle("activate");
  env.online(false);
  expect(await (await next.serve("", "navigate"))?.text()).toBe("index.html");
  expect(await (await next.serve(first.shell[1]!))?.text()).toBe(
    first.shell[1],
  );
  const current = await env.caches.open("pik-shell:" + scope + ":next");
  await current.delete(new URL(next.shell[1]!, scope).href);
  expect(
    await (await next.serve("#/library", "navigate", "reload"))?.text(),
  ).toBe("first document");
  await current.delete(new URL("index.html", scope).href);
  expect(await (await next.serve("", "navigate", "no-store"))?.text()).toBe(
    "first document",
  );
});
it("rejects a mixed-revision update even when every boot URL returns 200", async () => {
  const env = harness(),
    active = env.revisionWorker("stable", "stable document");
  await active.lifecycle("install");
  await active.lifecycle("activate");
  const replacement = env.revisionWorker("replacement");
  env.files.set(
    new URL("index.html", scope).href,
    new TextEncoder().encode("different release"),
  );
  await expect(replacement.lifecycle("install")).rejects.toThrow(
    "Integrity mismatch",
  );
  env.online(false);
  expect(await (await active.serve("", "navigate", "reload"))?.text()).toBe(
    "stable document",
  );
});

it("retains a complete pre-update shell, skips incomplete copies and leaves a waiting revision intact", async () => {
  const env = harness(),
    prefix = "pik-shell:" + scope + ":";
  const html =
    '<script src="./assets/legacy.js"></script><link href="./assets/legacy.css">';
  const legacy = await env.caches.open(prefix + "legacy");
  await legacy.put(new URL("index.html", scope).href, new Response(html));
  for (const path of ["assets/legacy.js", "assets/legacy.css"])
    await legacy.put(new URL(path, scope).href, new Response(path));
  const partial = await env.caches.open(prefix + "partial");
  await partial.put(new URL("index.html", scope).href, new Response(html));
  const active = env.revisionWorker("active");
  await active.lifecycle("install");
  const waiting = env.revisionWorker("waiting");
  await waiting.lifecycle("install");
  await active.lifecycle("activate");
  expect(await env.caches.keys()).toEqual([
    prefix + "legacy",
    prefix + "active",
    prefix + "waiting",
  ]);
  env.online(false);
  expect(
    await (await active.serve("assets/legacy.css", "cors", "no-store"))?.text(),
  ).toBe("assets/legacy.css");
  await waiting.lifecycle("activate");
  expect(await env.caches.keys()).toEqual([
    prefix + "active",
    prefix + "waiting",
  ]);
});
