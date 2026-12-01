import type { PID } from "../../schema/types.ts";
import schema from "../../schema/pid-0.1.schema.json" with { type: "json" };
const idRule = schema.properties.device.properties.id,
  versionRule = schema.properties.packageVersion;
const idPattern = new RegExp(idRule.pattern),
  versionPattern = new RegExp(versionRule.pattern);
export const keyOf = (m: PID) => m.device.id + "/" + m.packageVersion;
function normalize(s: string) {
  return s.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}
export function exactLabel(m: PID, model: string, variant: string) {
  return (
    normalize(model) === normalize(m.device.model) &&
    normalize(variant) === normalize(m.device.variant)
  );
}
export function searchCatalog<T extends { manifest: PID; aliases?: string[] }>(
  entries: T[],
  query: string,
  category: string,
) {
  const text = normalize(query);
  return entries.filter(
    ({ manifest: { device }, aliases = [] }) =>
      (!category || device.category === category) &&
      [
        device.manufacturer,
        device.model,
        ...aliases,
        device.manufacturer + " " + device.model,
      ].some((s) => normalize(s).includes(text)),
  );
}
export function parseWithdrawals(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 10000)
    throw new Error("Invalid withdrawal list.");
  return value.map((row) => {
    if (
      !row ||
      typeof row.deviceId !== "string" ||
      row.deviceId.length > idRule.maxLength ||
      !idPattern.test(row.deviceId) ||
      typeof row.packageVersion !== "string" ||
      row.packageVersion.length > versionRule.maxLength ||
      !versionPattern.test(row.packageVersion)
    )
      throw new Error("Invalid version in withdrawal list.");
    return row.deviceId + "/" + row.packageVersion;
  });
}
