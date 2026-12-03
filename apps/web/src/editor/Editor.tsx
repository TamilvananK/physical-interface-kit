import { editorText as copy } from "./strings.ts";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Entry } from "../../../../packages/catalog-tools/registry.ts";
import type { Issue } from "../../../../packages/core/src/issues.ts";
import type { Panel as PanelData } from "../../../../packages/schema/types.ts";
import {
  importZip,
  exportZip,
  validatePackage,
  type DevicePackage,
} from "../../../../packages/package-io/archive.ts";
import { importImage, MiB } from "../../../../packages/package-io/raster.ts";
import { limited } from "../offline/store.ts";
import {
  canonical,
  PackageError,
  fail,
} from "../../../../packages/package-io/shared.ts";
import { blank, nextId, type Update } from "./model.ts";
import { loadDraft, listDrafts, saveDraft } from "./drafts.ts";
import { Field, References } from "./Fields.tsx";
import { Identity } from "./Identity.tsx";
import { MapEditor } from "./MapEditor.tsx";
import { WorkflowEditor } from "./WorkflowEditor.tsx";
import { Preview } from "./Preview.tsx";
import "./editor.css";

const sections = [
  copy.identityAndSources,
  copy.panelAndControls,
  copy.workflows,
  copy.preview,
] as const;
function correctionSection(path: string) {
  if (/^\/(controls|panels|assets)(\/|$)/.test(path)) return sections[1];
  if (/^\/(workflows|states)(\/|$)/.test(path)) return sections[2];
  if (/^\/(device|sources|packageVersion|ATTRIBUTION\.md)(\/|$)/.test(path))
    return sections[0];
}
async function copyEntry(
  entry: Entry,
  signal: AbortSignal,
): Promise<DevicePackage> {
  let remaining =
    25 * MiB - new TextEncoder().encode(canonical(entry.manifest)).length;
  async function file(name: string, limit: number) {
    const resp = await fetch(entry.base + name, {
      signal,
      redirect: "error",
      credentials: "same-origin",
    });
    if (!resp.ok) throw new Error(copy.catalogFileError + name + ".");
    const bytes = await limited(resp, Math.min(remaining, limit));
    remaining -= bytes.length;
    return {
      bytes,
      type: resp.headers.get("content-type")?.split(";")[0] ?? "",
    };
  }
  const content: DevicePackage = {
    manifest: structuredClone(entry.manifest),
    assets: new Map(),
    attribution: new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode((await file("ATTRIBUTION.md", MiB)).bytes),
  };
  for (const p of entry.manifest.panels)
    if (!content.assets.has(p.asset)) {
      const { bytes, type } = await file(p.asset, 8 * MiB);
      content.assets.set(p.asset, new Blob([bytes], { type }));
    }
  if ((await validatePackage(content)) !== entry.digest)
    fail("E_REVIEW_DIGEST", "/", copy.reloadBeforeCopy);
  return content;
}
function useAssetUrls(assets: Map<string, Blob>) {
  const [urls, setUrls] = useState(new Map<string, string>());
  useLayoutEffect(() => {
    const map = new Map(
      [...assets].map(([path, blob]) => [path, URL.createObjectURL(blob)]),
    );
    setUrls(map);
    return () => map.forEach((url) => URL.revokeObjectURL(url));
  }, [assets]);
  return urls;
}
export default function Editor({ seed }: { seed?: Entry }) {
  const [pkg, setPkg] = useState(blank),
    [section, setSection] = useState<(typeof sections)[number]>(
      seed?.status === "unreviewed" ? copy.preview : sections[0],
    );
  const [draftName, nameDraft] = useState(""),
    [saved, setSaved] = useState<string[]>([]),
    [savedKey, pickSaved] = useState("");
  const [record, setRecord] = useState({ key: "", revision: 0 });
  const [panelId, pickPanel] = useState(""),
    [busy, setBusy] = useState(Boolean(seed)),
    [dirty, setDirty] = useState(false);
  const [origin, setOrigin] = useState<"draft" | "import">("draft");
  const [message, setMessage] = useState(""),
    [issues, setIssues] = useState<Issue[]>([]);
  const [storageError, setStorageError] = useState("");
  const [previewEdition, resetPreview] = useState(0);
  const urls = useAssetUrls(pkg.assets),
    m = pkg.manifest,
    locale = m.device.defaultLocale;
  const panel = m.panels.find((p) => p.id === panelId) ?? m.panels[0];
  const previewDigest = useCallback(() => validatePackage(pkg), [pkg]);
  const title = useRef<HTMLHeadingElement>(null);
  function replace(content: DevicePackage, kind: typeof origin) {
    // A replacement ZIP can reuse the same workflow ID with different evidence.
    resetPreview((edition) => edition + 1);
    const { manifest, assets, attribution } = content;
    setPkg({ manifest, assets, attribution });
    setOrigin(kind);
    pickPanel("");
    setRecord({ key: "", revision: 0 });
    nameDraft(content.manifest.device.id);
    setIssues([]);
    setDirty(false);
  }
  function problem(error: unknown) {
    setIssues(
      error instanceof PackageError
        ? error.issues
        : [
            {
              code: "E_ASSET",
              path: "/",
              message:
                error instanceof Error ? error.message : copy.localFileError,
            },
          ],
    );
    setMessage(copy.actionNeedsAttention);
  }
  useEffect(() => {
    title.current?.focus();
    let mounted = true;
    listDrafts().then(
      (keys) => {
        if (mounted) setSaved(keys);
      },
      () => {
        if (mounted) setStorageError(copy.storageUnavailable);
      },
    );
    const controller = new AbortController();
    if (seed)
      copyEntry(seed, controller.signal)
        .then(
          (content) => {
            if (mounted) {
              replace(content, "draft");
              setMessage(copy.catalogCopyOpened);
            }
          },
          (error) => {
            if (mounted) problem(error);
          },
        )
        .finally(() => {
          if (mounted) setBusy(false);
        });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [seed]);
  function changed() {
    setDirty(true);
    setOrigin("draft");
    setMessage("");
    setIssues([]);
  }
  const update: Update = (change) => {
    changed();
    setPkg((old) => {
      const manifest = structuredClone(old.manifest);
      change(manifest);
      return { ...old, manifest };
    });
  };
  const editPanel = (fn: (p: PanelData) => void) =>
    update((m) => fn(m.panels.find((p) => p.id === panel!.id)!));
  async function run(job: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    setIssues([]);
    try {
      await job();
    } catch (error) {
      problem(error);
    } finally {
      setBusy(false);
    }
  }
  function discard() {
    return !dirty || window.confirm(copy.replaceUnsaved);
  }
  async function addImage(file: File, replacePanel: boolean) {
    const { blob, width, height } = await importImage(file);
    const manifest = structuredClone(m),
      assets = new Map(pkg.assets);
    const id = replacePanel ? panel!.id : nextId("panel", m.panels);
    const p = replacePanel
      ? manifest.panels.find((p) => p.id === id)!
      : undefined;
    if (
      p &&
      !manifest.panels.some(
        (other) => other.id !== id && other.asset === p.asset,
      )
    )
      assets.delete(p.asset);
    let n = 1,
      path = "assets/" + id + ".png";
    while (assets.has(path)) path = "assets/" + id + "-" + n++ + ".png";
    assets.set(path, blob);
    if ([...assets.values()].reduce((n, b) => n + b.size, 0) > 25 * MiB)
      fail("E_LIMIT", "/assets", copy.imageBudgetExceeded);
    if (p) Object.assign(p, { asset: path, width, height });
    else
      manifest.panels.push({
        id,
        label: { [locale]: copy.frontPanel },
        alt: { [locale]: "" },
        asset: path,
        width,
        height,
        license: "",
        sourceIds: m.sources.slice(0, 1).map((s) => s.id),
      });
    changed();
    setPkg({ ...pkg, manifest, assets });
    pickPanel(id);
    setMessage(copy.sanitizedPanelImageReady);
  }
  async function validateNow() {
    const digest = await validatePackage(pkg);
    setMessage(copy.validPackageSHA256 + digest);
  }
  async function download() {
    const archive = await exportZip(pkg);
    const url = URL.createObjectURL(archive);
    const a = document.createElement("a");
    a.href = url;
    a.download = m.device.id + "-" + m.packageVersion + ".zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(copy.validatedZIPExported);
  }
  return (
    <div className="editor">
      <h1 ref={title} tabIndex={-1}>
        {copy.deviceEditor}
      </h1>
      <p className="identity">
        {origin === "draft" ? copy.draft : copy.importedPackage}{" "}
        {copy.unreviewed}
        {dirty ? copy.unsaved : ""}
      </p>
      <fieldset
        className="ed-body"
        disabled={busy}
        aria-label={copy.localAuthoring}
      >
        <details className="ed-tools">
          <summary>{copy.localDraftsAndPackages}</summary>
          <p>{copy.packagePrivacy}</p>
          <label className="ed-field">
            {copy.importPackageZIP}
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file && discard())
                  void run(async () => {
                    const result = await importZip(file);
                    replace(result, "import");
                    setSection(copy.preview);
                    setMessage(
                      copy.packageImportedUnreviewedSHA256 + result.digest,
                    );
                  });
              }}
            />
          </label>
          <Field
            label={copy.draftName}
            value={draftName}
            onChange={nameDraft}
          />
          <div className="ed-actions">
            <button
              onClick={() =>
                void run(async () => {
                  const key = (draftName.trim() || m.device.id).trim();
                  if (!key) throw new Error(copy.draftNameRequired);
                  const revision = record.key === key ? record.revision : 0;
                  await saveDraft({ key, revision, content: pkg });
                  setRecord({ key, revision: revision + 1 });
                  nameDraft(key);
                  setDirty(false);
                  setSaved(await listDrafts());
                  pickSaved(key);
                  setMessage(copy.draftSavedInThisBrowser);
                })
              }
            >
              {copy.saveLocalDraft}
            </button>
            <button
              onClick={() => {
                if (discard()) {
                  replace(blank(), "draft");
                  setSection(sections[0]);
                  setMessage(copy.newDraftOpened);
                }
              }}
            >
              {copy.newDraft}
            </button>
          </div>
          {saved.length > 0 && (
            <>
              <label className="ed-field">
                {copy.savedDraft}
                <select
                  value={savedKey || saved[0]}
                  onChange={(e) => pickSaved(e.target.value)}
                >
                  {saved.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => {
                  if (discard())
                    void run(async () => {
                      const d = await loadDraft(savedKey || saved[0]!);
                      replace(d.content, "draft");
                      setRecord({ key: d.key, revision: d.revision });
                      nameDraft(d.key);
                      setSection(sections[0]);
                      setMessage(copy.savedDraftOpened);
                    });
                }}
              >
                {copy.openSavedDraft}
              </button>
            </>
          )}
          {storageError && <p role="alert">{storageError}</p>}
        </details>
        <nav className="ed-sections" aria-label={copy.editorSections}>
          {sections.map((s) => (
            <button
              key={s}
              aria-pressed={section === s}
              onClick={() => setSection(s)}
            >
              {s}
            </button>
          ))}
        </nav>
        <div className="ed-content">
          {section === sections[0] && (
            <Identity
              m={m}
              update={update}
              attribution={pkg.attribution}
              setAttribution={(v) => {
                changed();
                setPkg({ ...pkg, attribution: v });
              }}
            />
          )}
          {section === copy.panelAndControls && (
            <>
              <h2>{copy.panelAndControls}</h2>
              <p id="image-privacy">{copy.imagePrivacy}</p>
              {m.panels.length < 20 && (
                <label className="ed-field">
                  {copy.addPanelImage}
                  <input
                    aria-describedby="image-privacy"
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void run(() => addImage(f, false));
                    }}
                  />
                </label>
              )}
              {panel && (
                <>
                  <label className="ed-field">
                    {copy.selectedPanel}
                    <select
                      value={panel.id}
                      onChange={(e) => pickPanel(e.target.value)}
                    >
                      {m.panels.map((p) => (
                        <option key={p.id}>{p.id}</option>
                      ))}
                    </select>
                  </label>
                  <label className="ed-field">
                    {copy.replacePanelImage}
                    <input
                      aria-describedby="image-privacy"
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) void run(() => addImage(f, true));
                      }}
                    />
                  </label>
                  <div className="ed-grid">
                    <Field
                      label={copy.panelLabel}
                      value={panel.label[locale] ?? ""}
                      onChange={(v) =>
                        editPanel((p) => {
                          p.label[locale] = v;
                        })
                      }
                    />
                    <Field
                      label={copy.panelAlternativeText}
                      value={panel.alt[locale] ?? ""}
                      onChange={(v) =>
                        editPanel((p) => {
                          p.alt[locale] = v;
                        })
                      }
                    />
                    <Field
                      label={copy.imageLicense}
                      value={panel.license}
                      onChange={(v) =>
                        editPanel((p) => {
                          p.license = v;
                        })
                      }
                    />
                  </div>
                  <References
                    label={copy.panelEvidence}
                    items={m.sources}
                    value={panel.sourceIds}
                    onChange={(ids) =>
                      editPanel((p) => {
                        p.sourceIds = ids;
                      })
                    }
                  />
                  <MapEditor
                    key={panel.id}
                    m={m}
                    p={panel}
                    url={urls.get(panel.asset)}
                    update={update}
                  />
                </>
              )}
            </>
          )}
          {section === copy.workflows && (
            <WorkflowEditor m={m} update={update} />
          )}
          {section === copy.preview && <Preview key={previewEdition} m={m} urls={urls} previewDigest={previewDigest} />}
        </div>
        <div className="ed-actions">
          <button onClick={() => void run(validateNow)}>
            {copy.validatePackage}
          </button>
          <button className="primary" onClick={() => void run(download)}>
            {copy.exportZIP}
          </button>
        </div>
      </fieldset>
      <p role="status" className="ed-result">
        {busy ? copy.working : message}
      </p>
      {issues.length > 0 && (
        <section aria-label={copy.validationSummary}>
          <h2>{copy.correctionsNeeded}</h2>
          <ul>
            {issues.map((i, n) => {
              const target = correctionSection(i.path);
              return (
                <li key={n}>
                  <code>
                    {i.code} {i.path || "/"}
                  </code>{" "}
                  · {i.message}{" "}
                  {target && (
                    <button onClick={() => setSection(target)}>
                      {copy.open} {target}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
