import { useState, useEffect } from "react";
import { createPortal, flushSync } from "react-dom";
import type { Entry } from "../../../packages/catalog-tools/registry.ts";
import { keyOf } from "../../../packages/core/src/catalog.ts";
import { stickerUi, ui } from "./strings.ts";
import { Disclosure } from "./Disclosure.tsx";
import { isWithdrawn } from "./offline/withdrawals.ts";
import { reviewStatus } from "./reviewStatus.ts";
import { onlyHere, QrCode, Sticker, stickerAddress } from "./Sticker.tsx";
import "./print.css";

export function PrintSheet({ entry, guide }: { entry: Entry; guide: string | undefined }) {
  const { manifest: m, digest } = entry;
  const [selected, setSelected] = useState(guide ?? m.workflows[0]!.id);
  const [date, setDate] = useState(() => new Date().toLocaleDateString());
  useEffect(() => {
    const stamp = () =>
      flushSync(() => setDate(new Date().toLocaleDateString()));
    window.addEventListener("beforeprint", stamp);
    return () => window.removeEventListener("beforeprint", stamp);
  }, []);
  const locale = m.device.defaultLocale;
  const w = m.workflows.find((flow) => flow.id === selected) ?? m.workflows[0]!;
  const status = isWithdrawn(entry) ? "withdrawn" : reviewStatus(entry);
  const reviewed = status === "device-tested" || status === "source-reviewed";
  const identity = [
    m.device.model,
    m.device.variant,
    "v" + m.packageVersion,
    digest.slice(0, 12),
    status === "demo" ? "DEMO" : ui.reviewStatus[status],
    date,
  ].join(" · ");
  // The validator guarantees a single acyclic path. Follow transitions even if the array was reordered.
  const steps = [];
  let step = w.steps.find((s) => s.id === w.startStepId);
  while (step) {
    steps.push(step);
    const next = step.onConfirmed;
    step =
      next.kind === "step"
        ? w.steps.find((s) => s.id === next.stepId)
        : undefined;
  }
  return (
    <>
      <section className="sheet print-options">
        {m.workflows.length > 1 && status !== "withdrawn" && (
          <label>
            Guide to print
            <select value={w.id} onChange={(e) => setSelected(e.target.value)}>
              {m.workflows.map((flow) => (
                <option key={flow.id} value={flow.id}>
                  {flow.title[locale]}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" onClick={() => window.print()}>
          Print sheet
        </button>
        {reviewed && (
          <>
            <p>{stickerUi.note}</p>
            {onlyHere() && <p><strong>{stickerUi.onlyHere}</strong></p>}
            <Disclosure title={stickerUi.show} closed>
              <QrCode address={stickerAddress(m, w)} />
              <p className="address">{stickerAddress(m, w)}</p>
            </Disclosure>
          </>
        )}
      </section>
      {createPortal(
        <table className="print-sheet">
          <thead>
            <tr>
              <td>
                <strong>{identity + " · " + keyOf(m)}</strong>
                {!reviewed && (
                  <strong className="print-warning">
                    UNREVIEWED — not checked against the device
                  </strong>
                )}
                {status === "unreviewed" && <div>{ui.unreviewedWarning}</div>}
                {status === "demo" && <div>{ui.demo}</div>}
                {status === "withdrawn" && (
                  <div>Withdrawn. Do not use this guide.</div>
                )}
                <div>
                  Match the exact model and variant. Stop if what you see
                  differs.
                </div>
              </td>
            </tr>
          </thead>
          <tbody>
            {m.panels.map((p) => {
              const controls = m.controls.filter((c) => c.panelId === p.id);
              const landscape = p.width >= p.height;
              const maxHeightMm = landscape ? 80 : 132;
              return (
                <tr key={p.id}>
                  <td>
                    <h2>{p.label[locale]}</h2>
                    <div
                      className={
                        landscape ? "print-panel landscape" : "print-panel"
                      }
                    >
                      <div
                        className="print-diagram"
                        style={{
                          maxWidth: (maxHeightMm * p.width) / p.height + "mm",
                        }}
                      >
                        <img
                          src={entry.base + p.asset}
                          alt={p.alt[locale]}
                          width={p.width}
                          height={p.height}
                        />
                        {controls.map((c, i) => (
                          <b
                            key={c.id}
                            style={{
                              left: `clamp(var(--badge-half-width), ${c.bounds.x * 100}%, calc(100% - var(--badge-half-width)))`,
                              top: `max(var(--badge-height), ${c.bounds.y * 100}%)`,
                            }}
                          >
                            {i + 1}
                          </b>
                        ))}
                      </div>
                      <ol>
                        {controls.map((c) => (
                          <li key={c.id}>
                            <strong>{c.label[locale]}</strong> ·{" "}
                            {c.location[locale]}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </td>
                </tr>
              );
            })}
            {status !== "withdrawn" && (
              <>
                <tr>
                  <td>
                    <h2>{w.title[locale]}</h2>
                    {w.prerequisites.map((p, i) => (
                      <p key={i}>{p[locale]}</p>
                    ))}
                  </td>
                </tr>
                {steps.map((s, i) => (
                  <tr key={s.id}>
                    <td className="print-step">
                      <strong>
                        {i + 1}. {s.instruction[locale]}
                      </strong>
                      <div>
                        You should see: {s.expectedObservation[locale]}
                      </div>
                    </td>
                  </tr>
                ))}
              </>
            )}
            {reviewed && (
              <tr>
                <td>
                  <Sticker m={m} w={w} />
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td>{identity} · Stop if what you see differs.</td>
            </tr>
          </tfoot>
        </table>,
        document.body,
      )}
    </>
  );
}
