import { useSyncExternalStore, type ReactNode } from "react";

const query = "(max-width: 767px)";
function subscribe(change: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener("change", change);
  return () => media?.removeEventListener("change", change);
}
export function useNarrowScreen() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false);
}

/** Open on wide screens unless `closed`, which keeps it shut until the person opens it. */
export function Disclosure({ title, children, closed = false, onOpen }: {
  title: string; children: ReactNode; closed?: boolean; onOpen?: (open: boolean) => void;
}) {
  const narrow = useNarrowScreen();
  return (
    <details open={!closed && !narrow} className="disclosure"
      onToggle={(e) => onOpen?.(e.currentTarget.open)}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}
