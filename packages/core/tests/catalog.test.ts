import { expect, it } from "vitest";
import {
  searchCatalog,
  exactLabel,
  parseWithdrawals,
  keyOf,
} from "../src/catalog.ts";
import { restoreProgress } from "../src/progress.ts";
import sample from "../../../registry/devices/demo.example.practice-panel/0.1.1/device.json";
import type { PID } from "../../schema/types.ts";
const m = sample as PID;
const first = { manifest: m, aliases: ["Paper One"] },
  second = {
    manifest: {
      ...m,
      device: {
        ...m.device,
        model: "Practice Panel X",
        variant: "Studio 01-X",
      },
    },
    aliases: ["Paper One-X"],
  };
it("searches manufacturer and aliases offline, folds case and whitespace and keeps suffix punctuation", () => {
  expect(
    searchCatalog([first, second], "  pRactice   PANEL X  ", "demo"),
  ).toEqual([second]);
  expect(searchCatalog([first, second], "paper one-x", "")).toEqual([second]);
  expect(searchCatalog([first, second], "example", "")).toHaveLength(2);
  expect(searchCatalog([first, second], "practice panel xl", "")).toEqual([]);
  expect(searchCatalog([first, second], "", "printer")).toEqual([]);
  expect(exactLabel(second.manifest, "Practice Panel", "Studio 01-X")).toBe(
    false,
  );
  expect(exactLabel(second.manifest, "Practice Panel X", "Studio 01")).toBe(
    false,
  );
  expect(
    exactLabel(second.manifest, " practice  panel x ", "studio 01-x"),
  ).toBe(true);
  // A label can print "6.5 kg" and a person can type "6.5kg". Every other character still counts.
  expect(exactLabel(second.manifest, "PracticePanelX", "Studio01-X")).toBe(true);
  expect(exactLabel(second.manifest, "Practice Panel X", "Studio 01X")).toBe(false);
});
it("requires exact versioned withdrawal identities and rejects malformed feeds", () => {
  expect(
    parseWithdrawals([
      { deviceId: m.device.id, packageVersion: m.packageVersion },
    ]),
  ).toEqual([keyOf(m)]);
  expect(() => parseWithdrawals([{ deviceId: m.device.id }])).toThrow();
  expect(() => parseWithdrawals({})).toThrow();
});
it("replays only a valid, pinned history and always restores paused", () => {
  const flow = m.workflows[0]!;
  const snapshot = {
    digest: "a",
    deviceId: m.device.id,
    version: m.packageVersion,
    workflowId: flow.id,
    startedAt: 1,
    history: [{ stepId: flow.startStepId, at: 2 }],
  };
  expect(restoreProgress(m, flow, "a", snapshot)?.status).toBe("paused");
  expect(restoreProgress(m, flow, "a", snapshot)?.stepId).toBe(
    flow.steps[1]!.id,
  );
  expect(restoreProgress(m, flow, "b", snapshot)).toBeNull();
  expect(
    restoreProgress(m, flow, "a", {
      ...snapshot,
      history: [{ stepId: "wrong", at: 2 }],
    }),
  ).toBeNull();
});

it("rejects withdrawal identities that cannot identify a PID", () => {
  for (const [deviceId, packageVersion] of [
    ["bad..id", "0.1.0"],
    ["demo.panel", "01.0.0"],
  ])
    expect(() => parseWithdrawals([{ deviceId, packageVersion }])).toThrow();
});
