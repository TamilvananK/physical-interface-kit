import { ui } from "../strings.ts";
import { editorText as copy } from "./strings.ts";
import { useState } from "react";
import type { PID } from "../../../../packages/schema/types.ts";
import { validate } from "../../../../packages/core/src/validate.ts";
import { Panel } from "../Panel.tsx";
import { Guide } from "../Guide.tsx";
export function Preview({
  m,
  urls,
  previewDigest,
}: {
  previewDigest?: () => Promise<string>;
  m: PID;
  urls: ReadonlyMap<string, string>;
}) {
  const [flow, setFlow] = useState("");
  const errors = validate(m);
  if (errors.length || m.panels.some((p) => !urls.has(p.asset)))
    return <p>{copy.previewIncomplete}</p>;
  const w = m.workflows.find((w) => w.id === flow);
  return (
    <>
      <h2>{copy.localPreview}</h2>
      <p>
        {m.device.model} · {m.device.variant}
      </p>
      {m.device.category === "demo" ? (
        <p className="notice">
          {copy.demoFictionalDeviceNotOperatingInstructions}
        </p>
      ) : (
        <p className="notice">{ui.unreviewedWarning}</p>
      )}
      <label className="ed-field">
        {copy.previewView}
        <select value={flow} onChange={(e) => setFlow(e.target.value)}>
          <option value="">{copy.controlMap}</option>
          {m.workflows.map((w) => (
            <option key={w.id} value={w.id}>
              {w.title[m.device.defaultLocale]}
            </option>
          ))}
        </select>
      </label>
      {w ? (
        <Guide key={w.id} m={m} w={w} base={urls} previewDigest={previewDigest} />
      ) : (
        m.panels.map((p) => <Panel key={p.id} m={m} p={p} base={urls} />)
      )}
    </>
  );
}
