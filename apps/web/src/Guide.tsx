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
import { ControlList, PhotoChoice, Sources, StepPanel, ZoomButton } from "./Panel.tsx";
import { startsClose } from "../../../packages/core/src/geometry.ts";
import { Disclosure } from "./Disclosure.tsx";
import { photoUi, ui } from "./strings.ts";
import { PhotoFinder } from "./photo/PhotoFinder.tsx";
import { positionsFor, usePanelPhoto } from "./photo/photo.ts";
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
  const [showAll, setShowAll] = useState(false);
  const [zoomChoice, setZoomChoice] = useState<boolean | null>(null);
  const [photo, setPhoto] = usePanelPhoto();
  const [finding, setFinding] = useState(false),
    [onPhoto, setOnPhoto] = useState(true);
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
  const shown = useRef("");
  useEffect(() => {
    const view = session.status + " " + session.stepId;
    const moved = shown.current !== "" && shown.current !== view;
    shown.current = view;
    // Focus alone leaves the new step in the middle of a phone screen, with its answer below the fold.
    title.current?.focus({ preventScroll: moved });
    if (moved) title.current?.scrollIntoView?.({ block: "start" });
  }, [session.status, session.stepId]);
  // Once a photo is in place, start again from the top of the step, where the picture is.
  useEffect(() => {
    if (!photo) return;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView?.({ block: "start" });
  }, [photo]);
  const missingTicks = Number(!model) + Number(paused && !state);
  const needed = [
    needsLabel && !inputModel.trim() && ui.needModel,
    needsLabel && !variant.trim() && ui.needVariant,
    inputModel.trim() && variant.trim() && !matches && ui.needMatch,
    missingTicks > 0 &&
      (missingTicks === 2 ? ui.needBothTicks : ui.needTick),
  ].filter(Boolean);
  const stillNeeded = needed.length > 0 && (
    <p id="still-needed" className="needed">
      {ui.stillNeeded} {needed.join(", ")}.
    </p>
  );
  const stepPanels = m.panels.filter((p) =>
    m.controls.some((c) => c.panelId === p.id && s.controlIds.includes(c.id)),
  );
  const zoom =
    zoomChoice ??
    stepPanels.every((p) =>
      startsClose(
        p,
        m.controls
          .filter((c) => c.panelId === p.id && s.controlIds.includes(c.id))
          .map((c) => c.bounds),
      ),
    );
  const demo = m.device.category === "demo";
  const positions = entry && positionsFor(entry);
  const photoPanel = stepPanels.find((p) => p.id === positions?.panelId);
  // Someone who can already find all four spots to tap needs no help on a step about only those.
  const canHelp = photoPanel && s.controlIds.some((id) =>
    positions!.anchors.every(({ control }) => control !== id),
  );
  const usable = photo && s.controlIds.some((id) => photo.found.marks[id]) ? photo : null;
  return (
    <>
      {(active || demo) && (
        <p className="kicker">
          {active ? (
            <>
              {ui.step(history.length + 1, w.steps.length)}{" "}
              <span>{m.device.model}</span>
            </>
          ) : (
            ui.workflow
          )}
        </p>
      )}
      <h1 ref={title} tabIndex={-1} className={active ? "step-title" : undefined}>
        {heading}
      </h1>
      {!active && (
        <p className="identity">
          {m.device.model} · {m.device.variant} · v{m.packageVersion}
        </p>
      )}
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
            aria-describedby={needed.length ? "still-needed" : undefined}
            onClick={() => enter(false)}
          >
            {ui.start}
          </button>
          {stillNeeded}
          <Disclosure title={ui.guideSources} closed>
            <Sources m={m} ids={w.sourceIds} />
          </Disclosure>
        </section>
      )}
      {active && (
        <div className="step">
          <div>
            {stepPanels.map((p) => (
              <StepPanel
                key={p.id}
                m={m}
                p={p}
                base={base}
                focus={s.controlIds}
                showAll={showAll}
                zoom={zoom}
                photo={onPhoto && p === photoPanel ? usable : null}
              />
            ))}
          </div>
          <section className="sheet guide-actions">
            <h2>{ui.expected}</h2>
            <p className="observation">{t(s.expectedObservation)}</p>
            <div className="answers">
              <button
                className="primary"
                onClick={() => send({ type: "CONFIRM_OBSERVATION" })}
              >
                {ui.confirm}
              </button>
              <button onClick={() => send({ type: "MISMATCH" })}>
                {ui.mismatch}
              </button>
              {canHelp && !usable && (
                <button className="find" onClick={() => setFinding(true)}>
                  {photoUi.open}
                </button>
              )}
            </div>
            <div className="buttons">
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
              <ZoomButton zoom={zoom} set={setZoomChoice} />
              {usable && (
                <PhotoChoice photo={usable} onPhoto={onPhoto} set={setOnPhoto} replace={() => setFinding(true)} />
              )}
            </div>
            <ScreenAwake />
            <Disclosure title={ui.controls} closed onOpen={setShowAll}>
              {stepPanels.map((p) => (
                <ControlList key={p.id} m={m} p={p} label={t(p.label)} />
              ))}
            </Disclosure>
            <Disclosure title={ui.stepSource} closed>
              <Sources m={m} ids={s.sourceIds} />
            </Disclosure>
          </section>
        </div>
      )}
      {active && finding && photoPanel && (
        <PhotoFinder
          m={m}
          p={photoPanel}
          base={base}
          positions={positions!}
          onUse={(found) => {
            setPhoto(found);
            setOnPhoto(true);
            setFinding(false);
          }}
          onClose={() => setFinding(false)}
        />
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
              aria-describedby={needed.length ? "still-needed" : undefined}
              onClick={() => enter(true)}
            >
              {ui.resume}
            </button>
            <button onClick={() => send({ type: "STOP" })}>{ui.stop}</button>
            <button onClick={restart}>{ui.restart}</button>
          </div>
          {stillNeeded}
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
          <button className="primary" onClick={restart}>
            {ui.restart}
          </button>
          <Disclosure title={ui.guideSources} closed>
            <Sources m={m} ids={w.sourceIds} />
          </Disclosure>
        </section>
      )}
    </>
  );
}
