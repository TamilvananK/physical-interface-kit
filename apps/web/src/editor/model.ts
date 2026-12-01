import type {
  PID,
  Source,
  Control,
  Workflow,
} from "../../../../packages/schema/types.ts";
import type { DevicePackage } from "../../../../packages/package-io/archive.ts";
export type Update = (change: (m: PID) => void) => void;
export function nextId(prefix: string, items: { id: string }[]) {
  let n = items.length + 1;
  while (items.some((item) => item.id === prefix + "-" + n)) n++;
  return prefix + "-" + n;
}
export function source(m: PID): Source {
  return {
    id: nextId("source", m.sources),
    kind:
      m.device.category === "demo"
        ? "original-demo"
        : "original-contributor-material",
    title: "",
    locator: "",
    license: "",
  };
}
export function blank(): DevicePackage {
  const manifest: PID = {
    schemaVersion: "0.1.0",
    packageVersion: "0.1.0",
    device: {
      id: "",
      manufacturer: "",
      model: "",
      variant: "",
      category: "demo",
      locales: ["en"],
      defaultLocale: "en",
    },
    sources: [],
    panels: [],
    controls: [],
    states: [{ id: "ready", label: { en: "Ready" } }],
    workflows: [],
  };
  manifest.sources.push(source(manifest));
  return { manifest, assets: new Map(), attribution: "" };
}
export function control(m: PID, panelId: string): Control {
  const empty = () => ({ [m.device.defaultLocale]: "" });
  return {
    id: nextId("control", m.controls),
    panelId,
    kind: "button",
    label: empty(),
    description: empty(),
    location: empty(),
    bounds: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 },
    sourceIds: m.sources.slice(0, 1).map((s) => s.id),
  };
}
export function workflow(m: PID): Workflow {
  return {
    id: nextId("workflow", m.workflows),
    title: { [m.device.defaultLocale]: "" },
    risk: m.device.category === "demo" ? "demo" : "routine-low-risk",
    prerequisites: [],
    sourceIds: m.sources.slice(0, 1).map((s) => s.id),
    initialState: m.states[0]!.id,
    startStepId: "",
    steps: [],
  };
}
export function appendStep(m: PID, w: Workflow) {
  const id = nextId("step", w.steps),
    prev = w.steps.at(-1);
  const fromState = prev?.toState ?? w.initialState;
  if (prev && prev.onConfirmed.kind === "finish")
    prev.onConfirmed = { kind: "step", stepId: id };
  if (!prev) w.startStepId = id;
  w.steps.push({
    id,
    fromState,
    toState: fromState,
    controlIds: m.controls.slice(0, 1).map((c) => c.id),
    instruction: { [m.device.defaultLocale]: "" },
    expectedObservation: { [m.device.defaultLocale]: "" },
    sourceIds: [...w.sourceIds],
    onConfirmed: { kind: "finish" },
    onMismatch: { kind: "stop" },
  });
}
