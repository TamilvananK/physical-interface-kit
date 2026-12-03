import { useEffect, useState } from "react";
import type { PID, Workflow, Step } from "../../../packages/schema/types.ts";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import { Sources } from "./Panel.tsx";
import { catalogUi } from "./catalog-strings.ts";
import { isWithdrawn } from "./offline/withdrawals.ts";
import { reviewStatus } from "./reviewStatus.ts";

export function MismatchHelp({
  m,
  w,
  step,
  number,
  entry,
  previewDigest,
}: {
  m: PID;
  w: Workflow;
  step: Step;
  number: number;
  entry?: Entry | undefined;
  previewDigest?: (() => Promise<string>) | undefined;
}) {
  const [localDigest, setLocalDigest] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!previewDigest || entry) return;
    let live = true;
    previewDigest().then(
      (d) => {
        if (live) setLocalDigest(d);
      },
      () => {
        if (live) setMessage("The local package digest could not be verified.");
      },
    );
    return () => {
      live = false;
    };
  }, [entry, previewDigest]);
  const digest = entry?.digest ?? localDigest;
  const locale = m.device.defaultLocale;
  const status = entry
    ? isWithdrawn(entry)
      ? "withdrawn"
      : reviewStatus(entry)
    : "unreviewed";
  const script = document.querySelector<HTMLScriptElement>(
    'script[type="module"][src]',
  )?.src;
  const build =
    script &&
    new URL(script).pathname.match(/\/assets\/(index-[\w-]+)\.js$/)?.[1];
  const note = [
    "Package ID: " + m.device.id,
    "Version: " + m.packageVersion,
    "Digest: " + digest.slice(0, 12),
    "Review status: " + status,
    "Workflow ID: " + w.id,
    "Step: " + number,
    "Expected observation: " +
      step.expectedObservation[locale]!.replace(/\s+/gu, " ").trim(),
    "App build: " + (build || "development"),
  ].join("\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(note);
      setMessage("Note copied.");
    } catch {
      const url = URL.createObjectURL(
        new Blob([note], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "guide-stop.txt";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Note downloaded.");
    }
  }
  return (
    <>
      {[step.ifDifferent, w.safeStop].map(
        (help, i) =>
          help && (
            <div key={i}>
              <p>{help.text[locale]}</p>
              <Sources m={m} ids={help.sourceRefs} />
            </div>
          ),
      )}
      {!step.ifDifferent && !w.safeStop && <p>{catalogUi.genericStop}</p>}
      {digest && (
        <>
          <pre className="stop-note">{note}</pre>
          <button onClick={copy}>Copy what happened</button>
        </>
      )}
      <small aria-live="polite">{message}</small>
    </>
  );
}
