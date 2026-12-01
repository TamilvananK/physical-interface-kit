import { editorText as copy } from "./strings.ts";
import { useState } from "react";
import type { PID, Workflow, Step } from "../../../../packages/schema/types.ts";
import { Choice, Field, References } from "./Fields.tsx";
import { appendStep, nextId, workflow, type Update } from "./model.ts";
export function WorkflowEditor({ m, update }: { m: PID; update: Update }) {
  const [flowId, pickFlow] = useState(""),
    [stepId, pickStep] = useState("");
  const w = m.workflows.find((w) => w.id === flowId) ?? m.workflows[0],
    s = w?.steps.find((s) => s.id === stepId) ?? w?.steps[0];
  const locale = m.device.defaultLocale;
  const edit = (fn: (w: Workflow) => void) =>
    update((m) => fn(m.workflows.find((item) => item.id === w!.id)!));
  const editStep = (fn: (s: Step) => void) =>
    edit((w) => fn(w.steps.find((item) => item.id === s!.id)!));
  const states = m.states.map((st) => st.id);
  return (
    <>
      <h2>{copy.statesAndWorkflows}</h2>
      <fieldset>
        <legend>{copy.declaredStates}</legend>
        <div className="ed-grid">
          {m.states.map((st, i) => (
            <Field
              key={st.id}
              label={copy.stateLabel + st.id}
              value={st.label[locale] ?? ""}
              onChange={(v) =>
                update((m) => {
                  m.states[i]!.label[locale] = v;
                })
              }
            />
          ))}
        </div>
        <button
          disabled={m.states.length >= 200}
          onClick={() =>
            update((m) => {
              m.states.push({
                id: nextId("state", m.states),
                label: { [locale]: "" },
              });
            })
          }
        >
          {copy.addState}
        </button>
      </fieldset>
      <button
        disabled={m.workflows.length >= 30}
        onClick={() => {
          const item = workflow(m);
          update((m) => {
            m.workflows.push(item);
          });
          pickFlow(item.id);
          pickStep("");
        }}
      >
        {copy.addWorkflow}
      </button>
      {w && (
        <>
          <Choice
            label={copy.selectedWorkflow}
            value={w.id}
            options={m.workflows.map((item) => item.id)}
            onChange={(id) => {
              pickFlow(id);
              pickStep("");
            }}
          />
          <Field
            label={copy.workflowTitle}
            value={w.title[locale] ?? ""}
            onChange={(v) =>
              edit((w) => {
                w.title[locale] = v;
              })
            }
          />
          <fieldset>
            <legend>{copy.prerequisites}</legend>
            {w.prerequisites.map((pr, i) => (
              <div key={i}>
                <Field
                  label={copy.prerequisite + (i + 1)}
                  value={pr[locale] ?? ""}
                  onChange={(v) =>
                    edit((w) => {
                      w.prerequisites[i]![locale] = v;
                    })
                  }
                />
                <button
                  onClick={() =>
                    edit((w) => {
                      w.prerequisites.splice(i, 1);
                    })
                  }
                >
                  {copy.removePrerequisite} {i + 1}
                </button>
              </div>
            ))}
            <button
              disabled={w.prerequisites.length >= 20}
              onClick={() =>
                edit((w) => {
                  w.prerequisites.push({ [locale]: "" });
                })
              }
            >
              {copy.addPrerequisite}
            </button>
          </fieldset>
          <References
            label={copy.workflowEvidence}
            items={m.sources}
            value={w.sourceIds}
            onChange={(ids) =>
              edit((w) => {
                w.sourceIds = ids;
              })
            }
          />
          <Choice
            label={copy.initialState}
            value={w.initialState}
            options={states}
            onChange={(v) =>
              edit((w) => {
                w.initialState = v;
              })
            }
          />
          {w.steps.length > 0 && (
            <Choice
              label={copy.startStep}
              value={w.startStepId}
              options={w.steps.map((s) => s.id)}
              onChange={(v) =>
                edit((w) => {
                  w.startStepId = v;
                })
              }
            />
          )}
          <button
            disabled={w.steps.length >= 50}
            onClick={() => {
              const id = nextId("step", w.steps);
              edit((w) => appendStep(m, w));
              pickStep(id);
            }}
          >
            {copy.addStep}
          </button>
          {s && (
            <fieldset>
              <legend>{copy.stepInstructions}</legend>
              <Choice
                label={copy.selectedStep}
                value={s.id}
                options={w.steps.map((s) => s.id)}
                onChange={pickStep}
              />
              <Field
                label={copy.instruction}
                value={s.instruction[locale] ?? ""}
                onChange={(v) =>
                  editStep((s) => {
                    s.instruction[locale] = v;
                  })
                }
              />
              <Field
                label={copy.expectedObservation}
                value={s.expectedObservation[locale] ?? ""}
                onChange={(v) =>
                  editStep((s) => {
                    s.expectedObservation[locale] = v;
                  })
                }
              />
              <div className="ed-grid">
                <Choice
                  label={copy.fromState}
                  value={s.fromState}
                  options={states}
                  onChange={(v) =>
                    editStep((s) => {
                      s.fromState = v;
                    })
                  }
                />
                <Choice
                  label={copy.toState}
                  value={s.toState}
                  options={states}
                  onChange={(v) =>
                    editStep((s) => {
                      s.toState = v;
                    })
                  }
                />
                <label className="ed-field">
                  {copy.afterConfirmation}
                  <select
                    value={
                      s.onConfirmed.kind === "step"
                        ? "step/" + s.onConfirmed.stepId
                        : s.onConfirmed.kind
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      editStep((s) => {
                        s.onConfirmed =
                          v === "finish" || v === "stop"
                            ? { kind: v }
                            : { kind: "step", stepId: v.slice(5) };
                      });
                    }}
                  >
                    <option value="finish">{copy.finish}</option>
                    <option value="stop">{copy.stop}</option>
                    {w.steps
                      .filter((item) => item.id !== s.id)
                      .map((item) => (
                        <option key={item.id} value={"step/" + item.id}>
                          {item.id}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <p>{copy.mismatchStop}</p>
              <References
                label={copy.stepControls}
                items={m.controls}
                value={s.controlIds}
                onChange={(ids) =>
                  editStep((s) => {
                    s.controlIds = ids;
                  })
                }
              />
              <References
                label={copy.stepEvidence}
                items={m.sources}
                value={s.sourceIds}
                onChange={(ids) =>
                  editStep((s) => {
                    s.sourceIds = ids;
                  })
                }
              />
              <button
                onClick={() =>
                  edit((w) => {
                    w.steps = w.steps.filter((item) => item.id !== s.id);
                    if (w.startStepId === s.id)
                      w.startStepId = w.steps[0]?.id ?? "";
                  })
                }
              >
                {copy.removeSelectedStep}
              </button>
            </fieldset>
          )}
          <button
            onClick={() =>
              update((m) => {
                m.workflows = m.workflows.filter((item) => item.id !== w.id);
              })
            }
          >
            {copy.removeSelectedWorkflow}
          </button>
        </>
      )}
    </>
  );
}
