import type { PID } from "../../../packages/schema/types.ts";

export const route = (m: PID) => "#/device/" + m.device.id + "/" + m.packageVersion;

/** The device page with one of its guides first. Printed stickers carry this address, so it has to keep working. */
export const guideFirst = (m: PID, guide: string | undefined) =>
  route(m) + (m.workflows.some((w) => w.id === guide) ? "?guide=" + guide : "");

export function readHash(hash: string) {
  const [path = "", query] = hash.split("?");
  return { path, guide: new URLSearchParams(query).get("guide") ?? undefined };
}
