// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Library, SaveOffline } from "./Library.tsx";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import catalog from "../generated/catalog.json";
import * as store from "./store.ts";
import * as shell from "./shell.ts";
import * as withdrawals from "./withdrawals.ts";
import { catalogUi } from "../catalog-strings.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  Reflect.deleteProperty(navigator, "storage");
});
it.each(["granted", "already kept", "denied", "unsupported", "error"])(
  "keeps offline saving usable when persistence is %s",
  async (mode) => {
    let kept = mode === "already kept";
    const persist = vi.fn(async () => {
      if (mode === "error") throw Error("denied");
      return (kept = mode === "granted");
    });
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value:
        mode === "unsupported" ? {} : { persisted: async () => kept, persist },
    });
    vi.stubGlobal("caches", {});
    vi.spyOn(store, "listSaved").mockResolvedValue([]);
    vi.spyOn(store, "saveVersion").mockResolvedValue(undefined);
    vi.spyOn(shell, "requireShell").mockResolvedValue(undefined);
    vi.spyOn(withdrawals, "refreshWithdrawals").mockResolvedValue(undefined);
    const entry = (catalog as Entry[])[0]!;
    const library = render(<Library entries={[entry]} />);
    await screen.findByText(catalogUi.emptyLibrary);
    expect(screen.queryByText(/Saved guides: kept|may be removed by the browser/)).toBeNull();
    expect(persist).not.toHaveBeenCalled();
    library.unmount();
    const save = render(<SaveOffline entry={entry} online />);
    fireEvent.click(screen.getByText("Save offline"));
    await screen.findByText("Verified and saved offline.");
    fireEvent.click(screen.getByText("Save offline"));
    await waitFor(() => expect(store.saveVersion).toHaveBeenCalledTimes(2));
    await screen.findByText("Verified and saved offline.");
    expect(persist).toHaveBeenCalledTimes(
      ["already kept", "unsupported"].includes(mode) ? 0 : 1,
    );
    save.unmount();
    vi.mocked(store.listSaved).mockResolvedValue([{ entry, bytes: 1024, savedAt: "2026-12-04" }]);
    vi.spyOn(store, "readSaved").mockResolvedValue(new Map());
    render(<Library entries={[entry]} />);
    await screen.findByText(
      kept ? /Saved guides: kept/ : /may be removed by the browser/,
    );
  },
);
