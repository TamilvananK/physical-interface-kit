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

export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  const narrow = useNarrowScreen();
  return (
    <details open={!narrow} className="disclosure">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
