import { editorText as copy } from "./strings.ts";
import type { PID, Source } from "../../../../packages/schema/types.ts";
import { source, type Update } from "./model.ts";
import { Choice, Field } from "./Fields.tsx";
export function Identity({
  m,
  update,
  attribution,
  setAttribution,
}: {
  m: PID;
  update: Update;
  attribution: string;
  setAttribution: (s: string) => void;
}) {
  return (
    <>
      <h2>{copy.deviceIdentity}</h2>
      <div className="ed-grid">
        {(["id", "manufacturer", "model", "variant"] as const).map((key) => (
          <Field
            key={key}
            label={
              {
                id: copy.deviceID,
                manufacturer: copy.manufacturer,
                model: copy.exactModel,
                variant: copy.regionOrVariant,
              }[key]
            }
            value={m.device[key]}
            onChange={(v) =>
              update((m) => {
                m.device[key] = v;
              })
            }
          />
        ))}
        <Field
          label={copy.packageVersion}
          value={m.packageVersion}
          onChange={(v) =>
            update((m) => {
              m.packageVersion = v;
            })
          }
        />
        <Choice
          label={copy.deviceCategory}
          value={m.device.category}
          options={["demo", "remote", "printer", "washer"]}
          onChange={(v) =>
            update((m) => {
              m.device.category = v as PID["device"]["category"];
              for (const w of m.workflows)
                w.risk = v === "demo" ? "demo" : "routine-low-risk";
            })
          }
        />
      </div>
      <h2>{copy.sourcesAndAttribution}</h2>
      {m.sources.map((s, i) => {
        const edit = (fn: (s: Source) => void) =>
          update((m) => fn(m.sources[i]!));
        return (
          <fieldset key={s.id}>
            <legend>{s.id}</legend>
            <div className="ed-grid">
              <Choice
                label={copy.sourceKind}
                value={s.kind}
                options={[
                  "original-demo",
                  "manufacturer-manual",
                  "device-observation",
                  "original-contributor-material",
                ]}
                onChange={(v) =>
                  edit((s) => {
                    s.kind = v as Source["kind"];
                  })
                }
              />
              {(["title", "locator", "license", "url"] as const).map((k) => (
                <Field
                  key={k}
                  label={
                    {
                      title: copy.sourceTitle,
                      locator: copy.pageSectionOrObservationNote,
                      license: copy.sourceRightsOrLicense,
                      url: copy.sourceHTTPSURLOptional,
                    }[k]
                  }
                  value={s[k] ?? ""}
                  onChange={(v) =>
                    edit((s) => {
                      if (k === "url" && !v) delete s.url;
                      else s[k] = v;
                    })
                  }
                />
              ))}
            </div>
            {m.sources.length > 1 && (
              <button
                onClick={() =>
                  update((m) => {
                    m.sources.splice(i, 1);
                  })
                }
              >
                {copy.removeSource} {s.id}
              </button>
            )}
          </fieldset>
        );
      })}
      <button
        disabled={m.sources.length >= 40}
        onClick={() =>
          update((m) => {
            m.sources.push(source(m));
          })
        }
      >
        {copy.addSource}
      </button>
      <Field
        label={copy.packageAttribution}
        multiline
        value={attribution}
        onChange={setAttribution}
      />
    </>
  );
}
