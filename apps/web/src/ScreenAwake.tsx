import { useEffect, useState } from "react";

// Mounted only while a step is awaiting an observation.
export function ScreenAwake() {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!navigator.wakeLock?.request) return;
    let live = true,
      pending = false;
    let lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (
        document.visibilityState !== "visible" ||
        pending ||
        (lock && !lock.released)
      )
        return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (!live || document.visibilityState !== "visible") {
          await next.release();
          return;
        }
        lock = next;
        setHeld(!next.released);
        next.addEventListener(
          "release",
          () => {
            if (live && lock === next) {
              lock = undefined;
              setHeld(false);
            }
          },
          { once: true },
        );
      } catch {
        // Platform policy and battery settings can decline a screen lock.
      } finally {
        pending = false;
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, []);
  return (
    <small aria-live="polite">
      {held && "Screen stays on during this guide."}
    </small>
  );
}
