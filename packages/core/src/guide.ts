import type { PID } from "../../schema/types.ts";

type Workflow = PID["workflows"][number];
type Status =
  | "not-started"
  | "awaiting-confirmation"
  | "mismatch-stopped"
  | "paused"
  | "completed"
  | "stopped";
export interface Session {
  deviceId: string;
  version: string;
  workflowId: string;
  stepId: string;
  expectedState: string;
  status: Status;
  modelConfirmed: boolean;
  startedAt: number;
  updatedAt: number;
  history: { stepId: string; at: number }[];
}
export type GuideEvent =
  | {
      type:
        | "CONFIRM_MODEL"
        | "START"
        | "CONFIRM_OBSERVATION"
        | "MISMATCH"
        | "PAUSE"
        | "STOP"
        | "RESTART";
    }
  | { type: "RESUME"; model: boolean; state: boolean };

export function createSession(m: PID, w: Workflow, at: number): Session {
  return {
    deviceId: m.device.id,
    version: m.packageVersion,
    workflowId: w.id,
    stepId: w.startStepId,
    expectedState: w.initialState,
    modelConfirmed: false,
    status: "not-started",
    startedAt: at,
    updatedAt: at,
    history: [],
  };
}

export function reduce(
  m: PID,
  w: Workflow,
  s: Session,
  event: GuideEvent,
  at: number,
): Session {
  if (
    s.deviceId !== m.device.id ||
    s.version !== m.packageVersion ||
    s.workflowId !== w.id
  )
    return s;
  const active = s.status === "awaiting-confirmation";
  const update = (changes: Partial<Session>): Session => ({
    ...s,
    ...changes,
    updatedAt: at,
  });
  switch (event.type) {
    case "RESTART":
      return createSession(m, w, at);
    case "CONFIRM_MODEL":
      return s.status === "not-started" ? update({ modelConfirmed: true }) : s;
    case "START":
      return s.status === "not-started" && s.modelConfirmed
        ? update({ status: "awaiting-confirmation" })
        : s;
    case "STOP":
      return active || s.status === "paused" || s.status === "not-started"
        ? update({ status: "stopped" })
        : s;
    case "MISMATCH":
      return active ? update({ status: "mismatch-stopped" }) : s;
    case "PAUSE":
      return active ? update({ status: "paused" }) : s;
    case "RESUME":
      return s.status === "paused" && event.model && event.state
        ? update({ status: "awaiting-confirmation" })
        : s;
    case "CONFIRM_OBSERVATION": {
      if (!active) return s;
      const step = w.steps.find((step) => step.id === s.stepId);
      if (!step || step.fromState !== s.expectedState) return s;
      const target = step.onConfirmed;
      const history = [...s.history, { stepId: step.id, at }];
      if (target.kind === "step")
        return update({
          history,
          stepId: target.stepId,
          expectedState: step.toState,
        });
      return update({
        history,
        expectedState: step.toState,
        status: target.kind === "finish" ? "completed" : "stopped",
      });
    }
  }
}
