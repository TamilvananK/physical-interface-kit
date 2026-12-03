const key = "pik-storage-persistence-requested";
let attempted = false;

// Called only from a successful user-initiated save. A denial never invalidates saved bytes.
export async function requestPersistence() {
  try {
    const storage = navigator.storage;
    if (!storage?.persisted || !storage.persist) return;
    if (await storage.persisted()) return;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      if (attempted) return;
    }
    attempted = true;
    await storage.persist();
  } catch {
    // Persistence is optional. The library reads the browser's actual grant.
  }
}
