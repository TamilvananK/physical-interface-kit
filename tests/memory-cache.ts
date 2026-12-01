export function memoryCache() {
  const caches = new Map<string, Map<string, Response>>();
  return {
    keys: async () => [...caches.keys()],
    delete: async (name: string) => caches.delete(name),
    open: async (name: string) => {
      const values = caches.get(name) ?? new Map<string, Response>();
      caches.set(name, values);
      return {
        put: async (url: string, r: Response) => {
          values.set(url, r.clone());
        },
        match: async (url: string) => values.get(url)?.clone(),
        delete: async (url: string) => values.delete(url),
      };
    },
  };
}
