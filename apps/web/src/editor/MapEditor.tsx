import { editorText as copy } from "./strings.ts";
import { useRef, useState } from "react";
import type {
  Bounds,
  Control,
  PID,
  Panel,
} from "../../../../packages/schema/types.ts";
import { Choice, Field, References } from "./Fields.tsx";
import { control, type Update } from "./model.ts";
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const round = (v: number) => Math.round(v * 10000) / 10000;
type Point = { x: number; y: number };
export function rectangle(a: Point, b: Point): Bounds {
  const left = round(Math.min(a.x, b.x));
  const top = round(Math.min(a.y, b.y));
  return {
    x: left,
    y: top,
    w: round(round(Math.max(a.x, b.x)) - left),
    h: round(round(Math.max(a.y, b.y)) - top),
  };
}
function Surface({
  url,
  panel,
  controls,
  selected,
  select,
  change,
}: {
  url: string;
  panel: Panel;
  controls: Control[];
  selected: string;
  select: (id: string) => void;
  change: (b: Bounds) => void;
}) {
  const anchor = useRef<Point | null>(null);
  const [pending, setPending] = useState<Bounds | null>(null);
  const active = controls.find((c) => c.id === selected);
  function point(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp((e.clientX - r.left) / r.width, 0, 1),
      y: clamp((e.clientY - r.top) / r.height, 0, 1),
    };
  }
  return (
    <div
      className="ed-surface"
      onPointerDown={(e) => {
        if (!active || e.button !== 0) return;
        const hit = (e.target as HTMLElement).closest<HTMLButtonElement>(
          "[data-control]",
        );
        if (hit && hit.dataset.control !== selected) {
          select(hit.dataset.control!);
          return;
        }
        anchor.current = (e.target as HTMLElement).hasAttribute("data-resize")
          ? { x: active.bounds.x, y: active.bounds.y }
          : point(e);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (anchor.current) setPending(rectangle(anchor.current, point(e)));
      }}
      onPointerCancel={() => {
        anchor.current = null;
        setPending(null);
      }}
      onPointerUp={(e) => {
        if (!anchor.current) return;
        const b = rectangle(anchor.current, point(e));
        anchor.current = null;
        setPending(null);
        if (b.w >= 0.001 && b.h >= 0.001) change(b);
      }}
    >
      <img
        src={url}
        alt={panel.id}
        draggable={false}
        width={panel.width}
        height={panel.height}
      />
      {controls.map((c, i) => {
        const b = (c.id === selected && pending) || c.bounds;
        return (
          <button
            type="button"
            key={c.id}
            data-control={c.id}
            aria-label={copy.selectRegion + c.id}
            aria-pressed={c.id === selected}
            className="ed-region"
            style={{
              left: b.x * 100 + "%",
              top: b.y * 100 + "%",
              width: b.w * 100 + "%",
              height: b.h * 100 + "%",
            }}
            onClick={() => select(c.id)}
            onKeyDown={(e) => {
              const delta = (
                {
                  ArrowLeft: [-0.01, 0],
                  ArrowRight: [0.01, 0],
                  ArrowUp: [0, -0.01],
                  ArrowDown: [0, 0.01],
                } as Record<string, [number, number]>
              )[e.key];
              if (!delta || c.id !== selected) return;
              e.preventDefault();
              const [dx, dy] = delta;
              change(
                e.shiftKey
                  ? {
                      ...b,
                      w: round(clamp(b.w + dx, 0.001, 1 - b.x)),
                      h: round(clamp(b.h + dy, 0.001, 1 - b.y)),
                    }
                  : {
                      ...b,
                      x: round(clamp(b.x + dx, 0, 1 - b.w)),
                      y: round(clamp(b.y + dy, 0, 1 - b.h)),
                    },
              );
            }}
          >
            <span>{i + 1}</span>
            {c.id === selected && <i data-resize="" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
export function MapEditor({
  m,
  p,
  url,
  update,
}: {
  m: PID;
  p: Panel;
  url: string | undefined;
  update: Update;
}) {
  const [selected, select] = useState("");
  const controls = m.controls.filter((c) => c.panelId === p.id),
    c = controls.find((c) => c.id === selected) ?? controls[0],
    locale = m.device.defaultLocale;
  const edit = (fn: (c: Control) => void) =>
    update((m) => fn(m.controls.find((item) => item.id === c!.id)!));
  return (
    <section>
      <h3>{copy.controlRegions}</h3>
      <p>{copy.regionHelp}</p>
      {url && (
        <Surface
          url={url}
          panel={p}
          controls={controls}
          selected={c?.id ?? ""}
          select={select}
          change={(b) =>
            edit((c) => {
              c.bounds = b;
            })
          }
        />
      )}
      <button
        disabled={m.controls.length >= 200}
        onClick={() => {
          const item = control(m, p.id);
          update((m) => {
            m.controls.push(item);
          });
          select(item.id);
        }}
      >
        {copy.addControl}
      </button>
      {c && (
        <>
          <Choice
            label={copy.selectedControl}
            options={controls.map((item) => item.id)}
            value={c.id}
            onChange={select}
          />
          <div className="ed-grid">
            {(["label", "description", "location"] as const).map((key) => (
              <Field
                key={key}
                label={
                  {
                    label: copy.controlLabel,
                    description: copy.accessibleDescription,
                    location: copy.physicalLocation,
                  }[key]
                }
                value={c[key][locale] ?? ""}
                onChange={(v) =>
                  edit((c) => {
                    c[key][locale] = v;
                  })
                }
              />
            ))}
            <Choice
              label={copy.controlKind}
              value={c.kind}
              options={[
                "button",
                "dial",
                "switch",
                "display",
                "indicator",
                "touchscreen-region",
                "label",
              ]}
              onChange={(v) =>
                edit((c) => {
                  c.kind = v as Control["kind"];
                })
              }
            />
          </div>
          <fieldset className="ed-grid">
            <legend>{copy.boundsInNaturalImageCoordinates01}</legend>
            {(["x", "y", "w", "h"] as const).map((k) => (
              <label className="ed-field" key={k}>
                {
                  { x: copy.left, y: copy.top, w: copy.width, h: copy.height }[
                    k
                  ]
                }
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  max="1"
                  value={c.bounds[k]}
                  onChange={(e) => {
                    const n = e.target.valueAsNumber;
                    if (Number.isFinite(n))
                      edit((c) => {
                        c.bounds[k] = n;
                      });
                  }}
                />
              </label>
            ))}
          </fieldset>
          <References
            label={copy.controlEvidence}
            items={m.sources}
            value={c.sourceIds}
            onChange={(ids) =>
              edit((c) => {
                c.sourceIds = ids;
              })
            }
          />
          <button
            onClick={() =>
              update((m) => {
                m.controls = m.controls.filter((item) => item.id !== c.id);
              })
            }
          >
            {copy.removeSelectedControl}
          </button>
        </>
      )}
    </section>
  );
}
