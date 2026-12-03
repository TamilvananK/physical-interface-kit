import { catalogUi } from "./catalog-strings.ts";
import { useContext, useEffect, useRef, useState } from "react";
import { GuideActivityContext } from "./offline/UpdateBanner.tsx";
import type {
  PID,
  Workflow,
  Localized,
} from "../../../packages/schema/types.ts";
import {
  createSession,
  reduce,
  type GuideEvent,
} from "../../../packages/core/src/guide.ts";
import { restoreProgress } from "../../../packages/core/src/progress.ts";
import { exactLabel } from "../../../packages/core/src/catalog.ts";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import { progressKey } from "./offline/shell.ts";
import { allowSession } from "./offline/withdrawals.ts";
import { Panel, Sources } from "./Panel.tsx";
import { ui } from "./strings.ts";
import { ScreenAwake } from "./ScreenAwake.tsx";
import { MismatchHelp } from "./MismatchHelp.tsx";

export function Guide({
  m,
  w,
  base,
  entry,
  previewDigest,
}: {
  previewDigest?: (() => Promise<string>) | undefined;
  entry?: Entry;
  m: PID;
  w: Workflow;
  base: string | ReadonlyMap<string, string>;
}) {
  const key = entry ? progressKey(entry.digest, w.id) : null;
  const [session, setSession] = useState(() => {
    if (key && entry) {
      try {
        const restored = restoreProgress(
          m,
          w,
          entry.digest,
          JSON.parse(localStorage.getItem(key) ?? "null"),
        );
        if (restored) return restored;
      } catch {
        /* Invalid or unavailable local history starts at the preflight. */
      }
    }
    return createSession(m, w, Date.now());
  });
  const [inputModel, setInputModel] = useState(""),
    [variant, setVariant] = useState("");
  const [error, setError] = useState(""),
    [checking, setChecking] = useState(false);
  const needsLabel = Boolean(entry) || m.device.category !== "demo";
  const matches = !needsLabel || exactLabel(m, inputModel, variant);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    if (!key || !entry) return;
    try {
      if (["awaiting-confirmation", "paused"].includes(session.status))
        localStorage.setItem(
          key,
          JSON.stringify({ ...session, digest: entry.digest }),
        );
      else localStorage.removeItem(key);
    } catch {
      setError(catalogUi.progressUnavailable);
    }
  }, [key, entry, session]);
  const [model, setModel] = useState(false),
    [state, setState] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const send = (event: GuideEvent) => {
    const at = Date.now();
    setSession((s) => reduce(m, w, s, event, at));
  };
  async function enter(resume: boolean) {
    if (!matches || !model || (resume && !state)) return;
    setChecking(true);
    setError("");
    try {
      if (entry) await allowSession(entry);
      if (!live.current) return;
      if (resume) send({ type: "RESUME", model, state });
      else {
        send({ type: "CONFIRM_MODEL" });
        send({ type: "START" });
      }
    } catch (e) {
      if (live.current)
        setError(e instanceof Error ? e.message : catalogUi.verificationFailed);
    } finally {
      if (live.current) setChecking(false);
    }
  }
  const restart = () => {
    setInputModel("");
    setVariant("");
    setError("");
    setModel(false);
    setState(false);
    send({ type: "RESTART" });
  };
  const t = (v: Localized) => v[m.device.defaultLocale];
  const s = w.steps.find((step) => step.id === session.stepId)!;
  const active = session.status === "awaiting-confirmation",
    before = session.status === "not-started",
    paused = session.status === "paused";
  const reportActivity = useContext(GuideActivityContext);
  useEffect(() => {
    reportActivity(active || paused ? (entry ? "guide" : "preview") : null);
    return () => reportActivity(null);
  }, [active, paused, entry, reportActivity]);
  const heading = before
    ? t(w.title)
    : active
      ? t(s.instruction)
      : paused
        ? ui.paused
        : session.status === "completed"
          ? ui.completed
          : session.status === "mismatch-stopped"
            ? ui.mismatchTitle
            : ui.stopped;
  const history = session.history.map((h) =>
    w.steps.find((step) => step.id === h.stepId)!,
  );
  useEffect(() => {
    title.current?.focus();
  }, [session.status, session.stepId]);
  return (
    <>
      <p className="kicker">
        {active ? ui.step(history.length + 1, w.steps.length) : ui.workflow}
      </p>
      <h1 ref={title} tabIndex={-1}>
        {heading}
      </h1>
      <p className="identity">
        {m.device.model} · {m.device.variant} · v{m.packageVersion}
      </p>
      {error && <p role="alert">{error}</p>}
      {(before || paused) && needsLabel && (
        <fieldset className="sheet" disabled={checking}>
          <legend>{catalogUi.matchLabel}</legend>
          <p>{catalogUi.findLabel}</p>
          <label>
            {catalogUi.model}
            <input
              value={inputModel}
              onChange={(e) => {
                setInputModel(e.target.value);
                setModel(false);
              }}
            />
          </label>
          <label>
            {catalogUi.variant}
            <input
              value={variant}
              onChange={(e) => {
                setVariant(e.target.value);
                setModel(false);
              }}
            />
          </label>
          {inputModel && variant && !matches && (
            <p role="status">{catalogUi.labelMismatch}</p>
          )}
          <a href="#/identify">{catalogUi.differentModel}</a>
        </fieldset>
      )}
      {before && (
        <section className="sheet">
          <h2>{ui.prereq}</h2>
          <ul>
            {w.prerequisites.map((v, i) => (
              <li key={i}>{t(v)}</li>
            ))}
          </ul>
          <Sources m={m} ids={w.sourceIds} />
          <label>
            <input
              type="checkbox"
              disabled={checking}
              checked={model}
              onChange={(e) => setModel(e.target.checked)}
            />
            {ui.confirmModel}
          </label>
          <button
            className="primary"
            disabled={!model || !matches || checking}
            onClick={() => enter(false)}
          >
            {ui.start}
          </button>
        </section>
      )}
      {active && (
        <div className="columns">
          <section className="sheet guide-actions">
            <ScreenAwake />
            <h2>{ui.expected}</h2>
            <p className="observation">{t(s.expectedObservation)}</p>
            <h3>{ui.focus}</h3>
            <ul>
              {s.controlIds.map((id) => {
                const c = m.controls.find((c) => c.id === id)!;
                return (
                  <li key={id}>
                    <strong>{t(c.label)}</strong> · {t(c.location)}
                  </li>
                );
              })}
            </ul>
            <Sources m={m} ids={s.sourceIds} />
            <div className="buttons">
              <button
                className="primary"
                onClick={() => send({ type: "CONFIRM_OBSERVATION" })}
              >
                {ui.confirm}
              </button>
              <button onClick={() => send({ type: "MISMATCH" })}>
                {ui.mismatch}
              </button>
              <button
                onClick={() => {
                  setInputModel("");
                  setVariant("");
                  setModel(false);
                  setState(false);
                  send({ type: "PAUSE" });
                }}
              >
                {ui.pause}
              </button>
              <button onClick={() => send({ type: "STOP" })}>{ui.stop}</button>
              <button onClick={restart}>{ui.restart}</button>
            </div>
          </section>
          <div>
            {m.panels
              .filter((p) =>
                m.controls.some(
                  (c) => c.panelId === p.id && s.controlIds.includes(c.id),
                ),
              )
              .map((p) => (
                <Panel
                  key={s.id + "/" + p.id}
                  m={m}
                  p={p}
                  base={base}
                  focus={s.controlIds}
                />
              ))}
          </div>
        </div>
      )}
      {paused && (
        <section className="sheet">
          <h2>{ui.current}</h2>
          <p>
            {t(m.states.find((st) => st.id === session.expectedState)!.label)}
          </p>
          <h3>{ui.previous}</h3>
          <p>
            {history.length ? t(history.at(-1)!.expectedObservation) : ui.none}
          </p>
          <label>
            <input
              type="checkbox"
              disabled={checking}
              checked={model}
              onChange={(e) => setModel(e.target.checked)}
            />
            {ui.confirmModel}
          </label>
          <label>
            <input
              type="checkbox"
              disabled={checking}
              checked={state}
              onChange={(e) => setState(e.target.checked)}
            />
            {ui.textState}
          </label>
          <div className="buttons">
            <button
              className="primary"
              disabled={!(model && state && matches) || checking}
              onClick={() => enter(true)}
            >
              {ui.resume}
            </button>
            <button onClick={() => send({ type: "STOP" })}>{ui.stop}</button>
            <button onClick={restart}>{ui.restart}</button>
          </div>
        </section>
      )}
      {!active && !before && !paused && (
        <section className="sheet">
          {session.status === "mismatch-stopped" && (
            <MismatchHelp
              m={m}
              w={w}
              step={s}
              number={history.length + 1}
              entry={entry}
              previewDigest={previewDigest}
            />
          )}
          <h2>{ui.summary}</h2>
          {history.length ? (
            <ol>
              {history.map((step) => (
                <li key={step.id}>{t(step.expectedObservation)}</li>
              ))}
            </ol>
          ) : (
            <p>{ui.none}</p>
          )}
          <Sources m={m} ids={w.sourceIds} />
          <button className="primary" onClick={restart}>
            {ui.restart}
          </button>
        </section>
      )}
    </>
  );
}
