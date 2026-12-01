import { createSession, reduce } from "./guide.ts";
import type { PID, Workflow } from "../../schema/types.ts";
export function restoreProgress(
  m: PID,
  w: Workflow,
  digest: string,
  value: unknown,
) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (
    record.digest !== digest ||
    record.deviceId !== m.device.id ||
    record.version !== m.packageVersion ||
    record.workflowId !== w.id ||
    typeof record.startedAt !== "number" ||
    !Number.isFinite(record.startedAt) ||
    !Array.isArray(record.history) ||
    record.history.length >= w.steps.length
  )
    return null;
  let s = createSession(m, w, record.startedAt);
  s = reduce(m, w, s, { type: "CONFIRM_MODEL" }, s.startedAt);
  s = reduce(m, w, s, { type: "START" }, s.startedAt);
  for (const event of record.history) {
    if (
      !event ||
      event.stepId !== s.stepId ||
      s.status !== "awaiting-confirmation" ||
      typeof event.at !== "number" ||
      !Number.isFinite(event.at) ||
      event.at < s.updatedAt
    )
      return null;
    s = reduce(m, w, s, { type: "CONFIRM_OBSERVATION" }, event.at);
  }
  return s.status === "awaiting-confirmation"
    ? reduce(m, w, s, { type: "PAUSE" }, s.updatedAt)
    : null;
}
