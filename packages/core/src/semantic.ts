import type { PID, StopHelp } from "../../schema/types.ts";
import type { Code, Issue } from "./issues.ts";

export function semantic(m: PID): Issue[] {
  const issues: Issue[] = [];
  function error(code: Code, path: string, message: string) {
    issues.push({ code, path, message });
  }
  function index<T extends { id: string }>(items: T[], path: string) {
    const records = new Map<string, T>();
    items.forEach((item, i) => {
      if (records.has(item.id))
        error(
          "E_DUPLICATE",
          path + "/" + i + "/id",
          "Choose a unique ID in this collection.",
        );
      records.set(item.id, item);
    });
    return records;
  }
  const sources = index(m.sources, "/sources");
  const panels = index(m.panels, "/panels");
  const controls = index(m.controls, "/controls");
  const states = index(m.states, "/states");
  index(m.workflows, "/workflows");

  function reference(
    records: ReadonlyMap<string, unknown>,
    id: string,
    path: string,
    code: Code = "E_REF",
  ) {
    if (!records.has(id)) error(code, path, "Unknown ID: " + id);
  }
  function evidence(ids: string[], path: string) {
    ids.forEach((id, i) =>
      reference(sources, id, path + "/sourceIds/" + i, "E_SOURCE"),
    );
  }
  function localized(value: Record<string, string>, path: string) {
    if (!Object.hasOwn(value, m.device.defaultLocale))
      error("E_LOCALE", path, "Supply text in the device default locale.");
    if (Object.keys(value).some((key) => !m.device.locales.includes(key)))
      error("E_LOCALE", path, "Use only declared device locales.");
  }
  function stopHelp(help: StopHelp, path: string) {
    localized(help.text, path + "/text");
    help.sourceRefs.forEach((id, i) =>
      reference(sources, id, path + "/sourceRefs/" + i, "E_SOURCE"),
    );
  }
  if (!m.device.locales.includes(m.device.defaultLocale))
    error("E_LOCALE", "/device/defaultLocale", "Declare the default locale.");
  m.sources.forEach((source, i) => {
    if (
      source.url !== undefined &&
      (!URL.canParse(source.url) || new URL(source.url).protocol !== "https:")
    )
      error("E_SOURCE", "/sources/" + i + "/url", "Use an absolute HTTPS URL.");
  });
  m.panels.forEach((p, i) => {
    const path = "/panels/" + i;
    localized(p.label, path + "/label");
    localized(p.alt, path + "/alt");
    evidence(p.sourceIds, path);
  });
  m.controls.forEach((c, i) => {
    const path = "/controls/" + i;
    reference(panels, c.panelId, path + "/panelId");
    localized(c.label, path + "/label");
    localized(c.location, path + "/location");
    localized(c.description, path + "/description");
    evidence(c.sourceIds, path);
    const { x, y, w, h } = c.bounds;
    if (x + w > 1 || y + h > 1)
      error(
        "E_BOUNDS",
        path + "/bounds",
        "Keep the whole rectangle inside the panel.",
      );
  });
  m.states.forEach((s, i) => localized(s.label, "/states/" + i + "/label"));
  m.workflows.forEach((flow, i) => {
    const path = "/workflows/" + i;
    const steps = index(flow.steps, path + "/steps");
    localized(flow.title, path + "/title");
    flow.prerequisites.forEach((v, j) =>
      localized(v, path + "/prerequisites/" + j),
    );
    evidence(flow.sourceIds, path);
    if (flow.safeStop) stopHelp(flow.safeStop, path + "/safeStop");
    if ((m.device.category === "demo") !== (flow.risk === "demo"))
      error("E_RISK", path + "/risk", "Match the risk to the device category.");
    reference(states, flow.initialState, path + "/initialState");
    reference(steps, flow.startStepId, path + "/startStepId");
    const start = steps.get(flow.startStepId);
    if (start && start.fromState !== flow.initialState)
      error(
        "E_STATE_EDGE",
        path + "/initialState",
        "Initial state must match the start step.",
      );
    flow.steps.forEach((s, j) => {
      const at = path + "/steps/" + j;
      reference(states, s.fromState, at + "/fromState");
      reference(states, s.toState, at + "/toState");
      s.controlIds.forEach((id, k) =>
        reference(controls, id, at + "/controlIds/" + k),
      );
      localized(s.instruction, at + "/instruction");
      localized(s.expectedObservation, at + "/expectedObservation");
      evidence(s.sourceIds, at);
      if (s.ifDifferent) stopHelp(s.ifDifferent, at + "/ifDifferent");
      if (s.onConfirmed.kind === "step") {
        const next = steps.get(s.onConfirmed.stepId);
        if (!next)
          error(
            "E_REF",
            at + "/onConfirmed/stepId",
            "Choose an existing next step.",
          );
        else if (s.toState !== next.fromState)
          error(
            "E_STATE_EDGE",
            at + "/onConfirmed",
            "Next step must start in this step's destination state.",
          );
      }
    });
    const seen = new Set<string>();
    function walk(id: string) {
      const chain = new Set<string>();
      let step = steps.get(id);
      while (step && !seen.has(step.id)) {
        seen.add(step.id);
        chain.add(step.id);
        if (step.onConfirmed.kind !== "step") break;
        if (chain.has(step.onConfirmed.stepId)) {
          error(
            "E_GRAPH_CYCLE",
            path + "/steps/" + flow.steps.indexOf(step) + "/onConfirmed",
            "Remove the loop and provide a terminal transition.",
          );
          break;
        }
        step = steps.get(step.onConfirmed.stepId);
      }
    }
    walk(flow.startStepId);
    const reachable = new Set(seen);
    flow.steps.forEach((s, j) => {
      if (!reachable.has(s.id)) {
        error(
          "E_GRAPH_UNREACHABLE",
          path + "/steps/" + j,
          "Connect this step to the start path.",
        );
        walk(s.id);
      }
    });
  });
  return issues;
}
