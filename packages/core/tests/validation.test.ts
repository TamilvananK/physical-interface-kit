import { describe, expect, it } from "vitest";
import { validate } from "../src/validate.ts";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
import type { PID } from "../../schema/types.ts";

const sample = () => structuredClone(fixture) as PID;
const cases: [string, string, string, (m: PID) => void][] = [
  [
    "missing control",
    "E_REF",
    "/workflows/0/steps/0/controlIds/0",
    (m) => {
      m.workflows[0]!.steps[0]!.controlIds[0] = "absent";
    },
  ],
  [
    "missing evidence",
    "E_SOURCE",
    "/controls/0/sourceIds/0",
    (m) => {
      m.controls[0]!.sourceIds[0] = "absent";
    },
  ],
  [
    "duplicate ID",
    "E_DUPLICATE",
    "/controls/1/id",
    (m) => {
      m.controls[1]!.id = m.controls[0]!.id;
    },
  ],
  [
    "overflow",
    "E_BOUNDS",
    "/controls/0/bounds",
    (m) => {
      m.controls[0]!.bounds.x = 0.99;
    },
  ],
  [
    "locale fallback",
    "E_LOCALE",
    "/controls/0/location",
    (m) => {
      m.controls[0]!.location = { fr: "Gauche" };
    },
  ],
  [
    "cycle",
    "E_GRAPH_CYCLE",
    "/workflows/0/steps/0/onConfirmed",
    (m) => {
      const s = m.workflows[0]!.steps[0]!;
      s.onConfirmed = { kind: "step", stepId: s.id };
    },
  ],
  [
    "unreachable",
    "E_GRAPH_UNREACHABLE",
    "/workflows/0/steps/1",
    (m) => {
      m.workflows[0]!.steps[0]!.onConfirmed = { kind: "finish" };
    },
  ],
  [
    "wrong next state",
    "E_STATE_EDGE",
    "/workflows/0/steps/0/onConfirmed",
    (m) => {
      m.workflows[0]!.steps[1]!.fromState = m.states[0]!.id;
    },
  ],
  [
    "wrong initial state",
    "E_STATE_EDGE",
    "/workflows/0/initialState",
    (m) => {
      m.workflows[0]!.initialState = m.states[1]!.id;
    },
  ],
  [
    "unknown step",
    "E_REF",
    "/workflows/0/startStepId",
    (m) => {
      m.workflows[0]!.startStepId = "absent";
    },
  ],
  [
    "dangling edge",
    "E_REF",
    "/workflows/0/steps/0/onConfirmed/stepId",
    (m) => {
      m.workflows[0]!.steps[0]!.onConfirmed = {
        kind: "step",
        stepId: "absent",
      };
    },
  ],
  [
    "mixed risk",
    "E_RISK",
    "/workflows/0/risk",
    (m) => {
      m.workflows[0]!.risk = "routine-low-risk";
    },
  ],
  [
    "unsafe URL",
    "E_SOURCE",
    "/sources/0/url",
    (m) => {
      m.sources[0]!.url = "javascript:void(0)";
    },
  ],
  [
    "invalid locale list",
    "E_LOCALE",
    "/device/defaultLocale",
    (m) => {
      m.device.locales = ["fr"];
    },
  ],
  [
    "too many panels",
    "E_LIMIT",
    "/panels",
    (m) => {
      m.panels = Array(21).fill(m.panels[0]);
    },
  ],
];
describe("PID validation", () => {
  it.each(["safeStop", "ifDifferent"] as const)(
    "requires localized text and valid sourceRefs on %s",
    (field) => {
      const manifest = sample();
      const flow = manifest.workflows[0]!;
      const owner = field === "safeStop" ? flow : flow.steps[0]!;
      const at =
        field === "safeStop"
          ? "/workflows/0/safeStop"
          : "/workflows/0/steps/0/ifDifferent";
      Object.assign(owner, { [field]: { text: { en: "End the exercise." } } });
      expect(validate(manifest)).toContainEqual(
        expect.objectContaining({ code: "E_SOURCE", path: at + "/sourceRefs" }),
      );
      for (const refs of [[], ["absent"], [manifest.sources[0]!.id]]) {
        Object.assign(owner, {
          [field]: { text: { en: "End the exercise." }, sourceRefs: refs },
        });
        if (refs[0] === manifest.sources[0]!.id)
          expect(validate(manifest)).toEqual([]);
        else
          expect(validate(manifest)).toContainEqual(
            expect.objectContaining({ code: "E_SOURCE" }),
          );
      }
      Object.assign(owner, {
        [field]: {
          text: { fr: "Fin." },
          sourceRefs: [manifest.sources[0]!.id],
        },
      });
      expect(validate(manifest)).toContainEqual(
        expect.objectContaining({ code: "E_LOCALE", path: at + "/text" }),
      );
    },
  );
  it.each(cases)("rejects %s", (_, code, path, change) => {
    const manifest = sample();
    change(manifest);
    expect(validate(manifest)).toContainEqual(
      expect.objectContaining({ code, path }),
    );
  });
  it("rejects unknown versions and badge spoofing", () => {
    expect(validate({ ...fixture, schemaVersion: "9.0.0" })[0]?.code).toBe(
      "E_SCHEMA_VERSION",
    );
    expect(validate({ ...fixture, review: "device-tested" })[0]?.code).toBe(
      "E_SCHEMA",
    );
  });
  it("accepts the registry fixture", () =>
    expect(validate(fixture)).toEqual([]));
});
