import { catalogUi } from "../catalog-strings.ts";
export const appScope = () => new URL("./", document.baseURI).href;
export const progressKey = (digest: string, workflow: string) =>
  "pik-progress:" + appScope() + ":" + digest + "/" + workflow;
let registration: Promise<ServiceWorkerRegistration> | undefined;
export function registerShell() {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    registration ??= navigator.serviceWorker.register(
      new URL("sw.js", appScope()),
      { scope: appScope() },
    );
    registration.catch((error) =>
      console.error("Offline shell registration failed", error),
    );
    return registration;
  }
}

export type ShellUpdate = "waiting" | "activated" | null;

export function watchShellUpdates(
  ready: Promise<ServiceWorkerRegistration>,
  announce: (state: ShellUpdate) => void,
  reloadPage: () => void,
) {
  const workers = navigator.serviceWorker;
  let controller = workers.controller;
  let reg: ServiceWorkerRegistration | undefined;
  let installing: ServiceWorker | null = null;
  let requested: ServiceWorker | null = null;
  let activated = false, reloading = false, disposed = false;
  let lastCheck = -Infinity;

  function inspect() {
    if (!reg || disposed) return;
    if (installing !== reg.installing) {
      installing?.removeEventListener("statechange", inspect);
      installing = reg.installing;
      installing?.addEventListener("statechange", inspect);
    }
    announce(activated ? "activated" : controller && reg.waiting ? "waiting" : null);
  }
  function check() {
    inspect();
    if (!reg || disposed || document.hidden || Date.now() - lastCheck < 60_000) return;
    lastCheck = Date.now();
    // An offline check can fail while an installed update is still available.
    reg.update().then(inspect, inspect);
  }
  function reloadOnce() {
    if (reloading) return;
    reloading = true;
    reloadPage();
  }
  function changed() {
    const previous = controller;
    controller = workers.controller;
    if (controller && previous && previous !== controller) {
      activated = true;
      if (controller === requested) reloadOnce();
    }
    inspect();
  }
  workers.addEventListener("controllerchange", changed);
  ready.then((result) => {
    if (disposed) return;
    reg = result;
    reg.addEventListener("updatefound", inspect);
    check();
  }, () => { /* registerShell reports registration failures. */ });
  document.addEventListener("visibilitychange", check);
  const timer = window.setInterval(check, 15 * 60_000);
  return {
    apply() {
      if (activated) reloadOnce();
      else if (reg?.waiting && controller) {
        requested = reg.waiting;
        requested.postMessage({ type: "SKIP_WAITING" });
      }
    },
    dispose() {
      disposed = true;
      window.clearInterval(timer);
      workers.removeEventListener("controllerchange", changed);
      document.removeEventListener("visibilitychange", check);
      reg?.removeEventListener("updatefound", inspect);
      installing?.removeEventListener("statechange", inspect);
    },
  };
}
export async function requireShell() {
  if (!registration || !globalThis.caches) throw Error(catalogUi.requiresShell);
  await registration;
  if (
    navigator.serviceWorker.controller?.scriptURL ===
    new URL("sw.js", appScope()).href
  )
    return;
  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", check);
    };
    const check = () => {
      if (
        navigator.serviceWorker.controller?.scriptURL ===
        new URL("sw.js", appScope()).href
      ) {
        finish();
        resolve();
      }
    };
    const timer = setTimeout(() => {
      finish();
      reject(Error(catalogUi.shellUnavailable));
    }, 15000);
    navigator.serviceWorker.addEventListener("controllerchange", check);
    check();
  });
}
