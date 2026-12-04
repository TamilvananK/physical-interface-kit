/* Build metadata is prefixed by make-worker.mjs. */
const scope = self.registration.scope;
const prefix = "pik-shell:" + scope + ":";
const shell = prefix + build.revision;
const url = (path) => new URL(path, scope).href;
const assets = new Set(build.assets.map(url));
const indexUrl = url("index.html");
const manifestUrl = url(".offline-shell-files");
const immutable = { ignoreVary: true };

async function completeIndex(name) {
  const cache = await caches.open(name);
  const index = await cache.match(indexUrl, immutable);
  if (!index?.ok || index.redirected) return;
  let required = build.shell;
  if (name !== shell) {
    const manifest = await cache.match(manifestUrl);
    // Earlier C builds only recorded these boot assets in Vite's HTML.
    required = manifest
      ? await manifest.json()
      : Array.from(
          (await index.clone().text()).matchAll(
            /(?:href|src)="\.\/(assets\/[^"]+)"/g,
          ),
          (match) => match[1],
        );
    if (!required.length) return;
  }
  const stored = await Promise.all(
    required
      .filter((path) => path !== "index.html")
      .map((path) => cache.match(url(path), immutable)),
  );
  if (stored.every((response) => response?.ok && !response.redirected))
    return index;
}
async function shellNames() {
  return (await caches.keys())
    .filter(
      (name) =>
        name.startsWith(prefix) && !name.slice(prefix.length).includes("/"),
    )
    .reverse();
}
async function cachedIndex() {
  if (await caches.has(shell)) {
    const current = await completeIndex(shell);
    if (current) return current;
  }
  for (const name of await shellNames()) {
    if (name === shell) continue;
    const previous = await completeIndex(name);
    if (previous) return previous;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const existed = await caches.has(shell);
      const cache = await caches.open(shell);
      try {
        // addAll commits the boot files together. A failed update leaves the active cache intact.
        await cache.addAll(
          build.shell.map(
            (path) =>
              new Request(url(path), {
                cache: "reload",
                redirect: "error",
                integrity: build.integrity[path],
              }),
          ),
        );
        await cache.put(manifestUrl, Response.json(build.shell));
      } catch (error) {
        if (!existed) await caches.delete(shell);
        throw error;
      }
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING" &&
      event.source instanceof Client && event.origin === new URL(scope).origin) {
    event.waitUntil(self.skipWaiting());
  }
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      let retained = false;
      const names = await shellNames();
      // A newer worker can already be installing. Leave its cache alone.
      for (const name of names.slice(names.indexOf(shell) + 1)) {
        if (!retained && (await completeIndex(name))) retained = true;
        else await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});
async function asset(request) {
  const current = assets.has(request.url);
  if (current && (await caches.has(shell))) {
    const hit = await (await caches.open(shell)).match(request.url, immutable);
    if (hit) return hit;
  }
  for (const name of await shellNames()) {
    if (name === shell) continue;
    const hit = await (await caches.open(name)).match(request.url, immutable);
    if (hit) return hit;
  }
  const response = await fetch(request);
  if (current && response.ok && !response.redirected)
    await (await caches.open(shell)).put(request.url, response.clone());
  return response;
}
async function installResource(request, path) {
  // Stable URLs belong to this worker's verified revision, even while another waits.
  if (await caches.has(shell)) {
    const hit = await (await caches.open(shell)).match(url(path), immutable);
    if (hit) return hit;
  }
  return fetch(request, { integrity: build.integrity[path], redirect: "error" });
}
async function savedPackageFile(request, digest) {
  const key = "pik-package:" + scope + ":" + digest;
  if (await caches.has(key)) {
    const cache = await caches.open(key);
    if (await cache.match(url(".offline-ready"))) {
      const hit = await cache.match(request.url, immutable);
      if (hit?.ok && !hit.redirected) return hit;
    }
  }
}
async function packageFile(request, digest, path) {
  try {
    const hit = await savedPackageFile(request, digest);
    if (hit) return hit;
  } catch {
    // An unreadable optional cache must not block the network path.
  }
  if (Object.hasOwn(build.panelIntegrity, path)) {
    // An img initiates a no-cors embed. Read our own pinned image directly,
    // even when the server has switched builds under this active worker.
    return fetch(new Request(request.url, {
      mode: "same-origin", redirect: "error", cache: "no-cache",
      integrity: build.panelIntegrity[path], signal: request.signal,
    }));
  }
  return fetch(request);
}
async function navigate(request, target, path) {
  if (path === "" || path === "index.html") {
    const index = await cachedIndex();
    if (index) return index;
  }
  try {
    const digest = build.packages[path];
    if (typeof digest === "string") return await packageFile(request, digest, path);
    return await fetch(request);
  } catch (error) {
    const index = await cachedIndex();
    if (!index) throw error;
    // Navigate back to the shell directory if relative boot URLs would resolve elsewhere.
    if (new URL("./", target).href !== scope)
      return Response.redirect(scope + target.hash, 302);
    return index;
  }
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const target = new URL(request.url);
  const path = target.pathname.slice(new URL(scope).pathname.length);
  if ((path === "manifest.webmanifest" || path.startsWith("icons/")) &&
      Object.hasOwn(build.integrity, path)) {
    event.respondWith(installResource(request, path));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(navigate(request, target, path));
    return;
  }
  if (path.startsWith("assets/")) event.respondWith(asset(request));
  else if (
    (request.destination === "image" || request.cache !== "no-store") &&
    typeof build.packages[path] === "string"
  )
    event.respondWith(packageFile(request, build.packages[path], path));
});
