import { catalogUi } from "../catalog-strings.ts";
export const appScope = () => new URL("./", document.baseURI).href;
export const progressKey = (digest: string, workflow: string) =>
  "pik-progress:" + appScope() + ":" + digest + "/" + workflow;
let registration: Promise<ServiceWorkerRegistration> | undefined;
export function registerShell() {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    registration = navigator.serviceWorker.register(
      new URL("sw.js", appScope()),
      { scope: appScope() },
    );
    registration.catch((error) =>
      console.error("Offline shell registration failed", error),
    );
  }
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
