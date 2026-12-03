import { expect, it } from "vitest";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
import type { PID } from "../../schema/types.ts";
import { createSession, reduce, type GuideEvent } from "../src/guide.ts";
const manifest = fixture as PID;
const flow = manifest.workflows[0]!;
const fresh = createSession(manifest, flow, 1);
const act = (state: typeof fresh, event: GuideEvent) =>
  reduce(manifest, flow, state, event, 2);
const ready = act(fresh, { type: "CONFIRM_MODEL" });
const active = act(ready, { type: "START" });
it("guards model confirmation, version, workflow and event order", () => {
  expect(act(fresh, { type: "START" })).toBe(fresh);
  expect(act(fresh, { type: "CONFIRM_OBSERVATION" })).toBe(fresh);
  expect(
    reduce(
      { ...manifest, packageVersion: "2.0.0" },
      flow,
      active,
      { type: "CONFIRM_OBSERVATION" },
      3,
    ),
  ).toBe(active);
  expect(
    reduce(
      { ...manifest, device: { ...manifest.device, id: "other" } },
      flow,
      active,
      { type: "START" },
      3,
    ),
  ).toBe(active);
  expect(
    reduce(manifest, { ...flow, id: "other" }, active, { type: "START" }, 3),
  ).toBe(active);
  expect(act(active, { type: "CONFIRM_MODEL" })).toBe(active);
});
it("records only explicit confirmations through finish", () => {
  const next = act(active, { type: "CONFIRM_OBSERVATION" });
  expect(next.stepId).toBe(flow.steps[1]!.id);
  const done = act(next, { type: "CONFIRM_OBSERVATION" });
  expect(done.status).toBe("completed");
  expect(done.history.map((item) => item.stepId)).toEqual(
    flow.steps.map((s) => s.id),
  );
  expect(act(done, { type: "CONFIRM_OBSERVATION" })).toBe(done);
});
it("requires both checks after pause and blocks progress after mismatch", () => {
  const paused = act(active, { type: "PAUSE" });
  expect(act(paused, { type: "RESUME", model: true, state: false })).toBe(
    paused,
  );
  expect(act(paused, { type: "RESUME", model: false, state: true })).toBe(
    paused,
  );
  expect(act(paused, { type: "RESUME", model: true, state: true }).status).toBe(
    "awaiting-confirmation",
  );
  const stopped = act(active, { type: "MISMATCH" });
  expect(stopped.status).toBe("mismatch-stopped");
  expect(act(stopped, { type: "CONFIRM_OBSERVATION" })).toBe(stopped);
  expect(act(stopped, { type: "RESUME", model: true, state: true })).toBe(
    stopped,
  );
  expect(act(stopped, { type: "RESTART" }).modelConfirmed).toBe(false);
  expect(act(paused, { type: "STOP" }).status).toBe("stopped");
});
