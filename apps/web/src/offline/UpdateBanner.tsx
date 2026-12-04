import { createContext, useEffect, useRef, useState } from "react";
import { registerShell, watchShellUpdates, type ShellUpdate } from "./shell.ts";
import { catalogUi } from "../catalog-strings.ts";

export type GuideActivity = "guide" | "preview" | null;
export const GuideActivityContext = createContext<(activity: GuideActivity) => void>(() => {});
const reload = () => window.location.reload();

export function UpdateBanner({ activity, reloadPage = reload }: {
  activity: GuideActivity;
  reloadPage?: () => void;
}) {
  const [update, setUpdate] = useState<ShellUpdate>(null);
  useEffect(() => {
    if (update) window.dispatchEvent(new Event("pik-shell-update"));
  }, [update]);
  const apply = useRef<() => void>(undefined);
  useEffect(() => {
    const registration = registerShell();
    if (!registration) return;
    const watcher = watchShellUpdates(registration, setUpdate, reloadPage);
    apply.current = watcher.apply;
    return () => watcher.dispose();
  }, [reloadPage]);
  return (
    <div role="status" aria-atomic="true">
      {update && <div className="notice update-banner">
        <span>{update === "waiting" ? catalogUi.updateAvailable : catalogUi.finishUpdate}</span>
        {activity && <span>{activity === "guide" ? catalogUi.updateGuide : catalogUi.updatePreview}</span>}
        <button type="button" onClick={() => apply.current?.()}>{catalogUi.reload}</button>
      </div>}
    </div>
  );
}
