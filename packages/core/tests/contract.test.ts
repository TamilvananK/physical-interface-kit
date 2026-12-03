import { describe, expect, it } from "vitest";
import fixture from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
import type { PID } from "../../schema/types.ts";
import { validate } from "../src/validate.ts";
import { createSession, reduce } from "../src/guide.ts";

describe("bounded structural input", () => {
  it.each([
    ["controls", 201],
    ["sources", 41],
    ["workflows", 31],
    ["panels", 21],
  ] as const)("rejects oversized %s", (key, n) => {
    expect(
      validate({ ...fixture, [key]: Array(n).fill(fixture[key][0]) }),
    ).toContainEqual(
      expect.objectContaining({ code: "E_LIMIT", path: "/" + key }),
    );
  });
  it("rejects oversized workflows", () => {
    const m = structuredClone(fixture);
    m.workflows[0]!.steps = Array(51).fill(m.workflows[0]!.steps[0]);
    expect(validate(m)).toContainEqual(
      expect.objectContaining({ code: "E_LIMIT", path: "/workflows/0/steps" }),
    );
  });
  it.each([
    "assets/../x.png",
    "/assets/x.png",
    "assets/front.svg",
    "https://example.invalid/a.jpg",
  ])("rejects external or unsupported asset path %s", (asset) => {
    const m = structuredClone(fixture);
    m.panels[0]!.asset = asset;
    expect(validate(m)).toContainEqual(
      expect.objectContaining({ code: "E_ASSET", path: "/panels/0/asset" }),
    );
  });
  it("requires evidence and unique locales", () => {
    const m = structuredClone(fixture);
    m.controls[0]!.sourceIds = [];
    m.device.locales.push("en");
    const result = validate(m);
    expect(result).toContainEqual(
      expect.objectContaining({
        code: "E_SOURCE",
        path: "/controls/0/sourceIds",
      }),
    );
    expect(result).toContainEqual(
      expect.objectContaining({ code: "E_LOCALE", path: "/device/locales" }),
    );
  });
  it("accepts HTTPS evidence and rejects malformed URLs", () => {
    const m = structuredClone(fixture) as PID;
    m.sources[0]!.url = "https://example.invalid/reference";
    expect(validate(m)).toEqual([]);
    m.sources[0]!.url = "relative";
    expect(validate(m)[0]?.code).toBe("E_SOURCE");
  });
});
it("honors a declared confirmation stop and rejects corrupted cursor states", () => {
  const m = structuredClone(fixture) as PID;
  const w = m.workflows[0]!;
  w.steps[0]!.onConfirmed = { kind: "stop" };
  const s = createSession(m, w, 0);
  const confirmed = reduce(m, w, s, { type: "CONFIRM_MODEL" }, 1);
  const active = reduce(m, w, confirmed, { type: "START" }, 2);
  for (const bad of [
    { ...active, stepId: "missing" },
    { ...active, expectedState: "missing" },
  ])
    expect(reduce(m, w, bad, { type: "CONFIRM_OBSERVATION" }, 3)).toBe(bad);
  expect(reduce(m, w, active, { type: "CONFIRM_OBSERVATION" }, 4).status).toBe(
    "stopped",
  );
  expect(reduce(m, w, s, { type: "MISMATCH" }, 4)).toBe(s);
  expect(reduce(m, w, s, { type: "PAUSE" }, 4)).toBe(s);
});
