import type { Code, Issue } from "../core/src/issues.ts";
export class PackageError extends Error {
  issues: Issue[];
  constructor(issues: Issue[]) {
    super(
      issues.map((e) => e.code + " " + e.path + " " + e.message).join("\n"),
    );
    this.issues = issues;
  }
}
export function fail(code: Code, path: string, message: string): never {
  throw new PackageError([{ code, path, message }]);
}
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return (
      "{" +
      Object.keys(obj)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(obj[k]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value);
}
async function sha(bytes: Uint8Array) {
  const hash = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function packageDigest(files: ReadonlyMap<string, Uint8Array>) {
  const hashes = [];
  for (const path of [...files.keys()].sort())
    hashes.push([path, await sha(files.get(path)!)]);
  return sha(new TextEncoder().encode(JSON.stringify(hashes)));
}
