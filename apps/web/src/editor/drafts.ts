import type { DevicePackage } from "../../../../packages/package-io/archive.ts";
export interface Draft {
  key: string;
  revision: number;
  content: DevicePackage;
}
async function openDrafts() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("physical-interface-kit-drafts", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("drafts", { keyPath: "key" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function listDrafts(): Promise<string[]> {
  const db = await openDrafts();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const req = db.transaction("drafts").objectStore("drafts").getAllKeys();
      req.onsuccess = () => resolve(req.result.map(String));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function loadDraft(key: string): Promise<Draft> {
  const db = await openDrafts();
  try {
    return await new Promise<Draft>((resolve, reject) => {
      const req = db.transaction("drafts").objectStore("drafts").get(key);
      req.onsuccess = () =>
        req.result
          ? resolve(req.result)
          : reject(new Error("Draft no longer exists."));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function saveDraft(draft: Draft) {
  const db = await openDrafts();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite"),
        store = tx.objectStore("drafts");
      const req = store.get(draft.key);
      let conflict = false;
      req.onsuccess = () => {
        if ((req.result?.revision ?? 0) !== draft.revision) {
          conflict = true;
          tx.abort();
          return;
        }
        store.put({ ...draft, revision: draft.revision + 1 });
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () =>
        reject(
          conflict
            ? new Error(
                "This draft changed in another tab. Export your work or save under a new name.",
              )
            : (tx.error ?? new Error("Draft save failed.")),
        );
    });
  } finally {
    db.close();
  }
}
