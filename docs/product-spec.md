# OpenPanel — Product specification and Codex build plan

> **Working title only:** OpenPanel is already used by an established open-source analytics project. Use a neutral internal package/repository name such as `physical-interface-kit` during development; investigate a distinct public name before publishing. No proposed replacement name is presumed available.
>
> Version: 0.1 planning draft | Target: 30-day open-source MVP | Audience: Codex and human maintainers

## 0. Instructions to Codex

Act as a principal software engineer, product designer, accessibility specialist, security reviewer, documentation maintainer and pragmatic open-source founder. Build a working, testable product, not a mockup or an AI wrapper. Prioritize the smallest coherent end-to-end experience that proves the core hypothesis. Treat this document as the initial product specification; it is not evidence that all assumptions are true.

**Start in planning mode.** Inspect the current repository, existing files, git status, local toolchain and applicable instructions (including AGENTS.md). Do not overwrite unrelated work. If starting from an empty repository, propose the scaffold in section 8. Before implementation:

1. Check the contest rules, if supplied; record any submission, attribution, AI-use and licensing requirements. Do not invent missing rules.
2. Check the closest existing tools and standards in section 3. Record what can be reused, what is genuinely different, and what remains unverified in `docs/research/competitive-gap.md`. Do not claim novelty based solely on search results. If a direct equivalent exists, propose an upstream contribution or a sharper scope before proceeding.
3. Produce `docs/implementation-plan.md`, a task checklist with dependencies, risks, milestones and explicit acceptance tests. Write architecture decision records (ADRs) for major trade-offs. State assumptions and identify decisions requiring owner approval.
4. Begin with milestone A after the owner approves the plan (or explicitly authorizes autonomous implementation). Implement one milestone at a time; run tests, inspect the actual UI and update the status report before advancing. Do not silently expand scope.
5. At each milestone, independently review the work from the perspective of a first-time user, screen-reader user, contributor and adversarial input author. Fix real defects, not just cosmetic issues. Where possible use an independent review pass with fresh context. Do not claim independent external review if it was performed by the same agent.
6. Keep changes small and understandable. Prefer deterministic logic, typed contracts, tested pure functions and minimal dependencies. No dummy buttons, fake metrics, fictional devices presented as real, hidden failures or placeholder features masquerading as complete.
7. Never invent test results, real-world verification, source documentation, user feedback, assets, credentials, licenses or deployment URLs. Distinguish implemented, tested, manually verified, proposed and blocked work. Do not access or publish user data or perform destructive actions without authorization.

At the end of every milestone provide: changes and file paths, commands run and actual results, screenshots where available, unresolved issues, scope deviations, next milestone recommendation and a clear pass/fail against acceptance criteria. If a tool or environment is unavailable, report that explicitly and continue with what can be verified.

## 1. Product vision

**Make physical devices understandable, accessible and reusable by software — even when they have no network connection.**

Think of a community-maintained map of physical device interfaces: model-specific control layouts, labels, observable states, verified operating workflows and their source evidence. A person can browse a device, choose a goal and follow a visual, accessible step-by-step guide. A contributor can map a device once and export a portable definition that other applications can render or validate.

Example: a guest faces an unfamiliar washing machine. They scan a QR code supplied by the host or search for the exact model, select a supported routine, see the relevant control highlighted, and confirm each action. The device definition can also power an accessibility-oriented app or an offline guide. The application guides the person; it does not operate the device or claim to know its live state.

**Core hypothesis:** One reviewed, portable description of a physical interface can be more reusable and easier to follow than a PDF alone. Validate this with actual people and at least two independently authored device definitions. The product is a complement to original manuals, not a substitute for manufacturer warnings.

### Target users and priority

| Persona | Problem | MVP benefit | Priority |
|---|---|---|---|
| Guest, renter or office-goer | Unfamiliar controls and symbols | Exact-model visual instructions | P0 |
| Family member or host | Repeatedly explaining a device | Share a reusable guide with a QR link | P0 |
| Open-source contributor | No simple reusable mapping workflow | Visual editor, validator, pull request flow | P0 |
| Person using assistive technology | Controls and visual-only manuals are hard to navigate | Structured labels, keyboard/screen-reader instructions | P0 design requirement; real-device accessibility validation needed |
| Repair technician, robotics developer, AI developer | Needs structured device knowledge | Portable schema and read-only SDK | P1 after MVP |

### Product principles

- Exact model first, guidance second. Similar appearance is not proof of compatibility.
- Evidence before confidence. No unsupported claims of verification.
- Useful without an account, backend, AI key, paid API or expensive hardware.
- Accessible by design; visual highlighting must always have an equivalent text instruction.
- Local-first authoring, transparent provenance and portable data.
- Reuse existing standards when appropriate; avoid pretending to be a ratified standard.
- No hardware actuation, autonomous control, continuous surveillance or unverified safety instructions.

## 2. MVP scope and non-goals

**P0 (required for a credible release):** searchable static device catalog; exact-model confirmation; device detail page; annotated control map with equivalent accessible list; guided workflow player with explicit confirmation and recovery; simple deterministic state/transition model; contributor editor (upload permitted image, draw rectangles, label controls, create steps, preview, export); JSON Schema and semantic validator; local drafts; downloadable/importable device package; offline guide access after explicit download; evidence and review badges; public contribution documentation; reproducible tests and hosted static demo.

**P1 (only if P0 passes):** share/print QR link; Tamil UI and one reviewed Tamil guide translation; helper CLI; optional structured import from explicitly provided manual excerpts; additional device definitions; improved editor keyboard nudging; oManual mapping spike. Tamil UI is optional but externalize strings from day one. Do not publish machine-translated safety text without a qualified review.

**P2 / after contest:** camera-based model identification, live OCR, AR overlays, sound detection/WorldTrigger integration, collaborative cloud editing, user accounts, mobile native apps, remote equipment control, comprehensive robotics integration and public package registry. These are research directions, not promises.

**Explicit non-goals:** unrestricted AI manual chatbot, bulk scraping copyrighted manuals, generic IoT dashboard, remote control, crowdsourced instructions with immediate public publishing, medical devices, industrial safety-critical equipment, gas appliances, electrical wiring or repairs, emergency procedures, physical bypasses, unattended autonomous operation. Avoid factory resets and destructive workflows. Do not require a camera or microphone for the MVP.

### Initial catalog strategy

Use an original fictional panel to build and test the system; label it `Demo — fictional device, not operating instructions`. Start real-data collection with devices physically available to the owner or consenting contributors. Candidate low-risk workflows: identifying buttons on a remote, navigating a printer's non-destructive menu, identifying a washing-machine program selector or reading a status indicator. Select specific devices only after confirming model/region and source permissions. No guessed instructions.

Target for launch: two independently authored, reviewed real-model definitions with at least two low-risk workflows each, plus a clearly separated fictional fixture. Stretch: 5–10 reviewed devices across 2–3 categories. If real devices or permissions are unavailable, release a transparent technical demo and mark the real-world validation gate incomplete; never manufacture reviewed coverage.

## 3. Competitive positioning and standards

These are reference points, not a comprehensive novelty proof. Recheck current repositories, licenses and capabilities before implementation.

| Reference | What it already addresses | Implication for this project |
|---|---|---|
| [VizLens](https://vizlens.org/) | Accessible physical interface guidance | Do not claim to invent camera-based control identification or accessible control maps. Investigate reusable definitions and authoring interoperability. |
| [StateLens](https://arxiv.org/abs/1908.07144) | State modelling and accessible touchscreen interaction | State diagrams for physical interfaces are existing research; focus on packaging, review and reuse. |
| [CheckManual](https://github.com/LYX0501/CheckManual) | Appliance instruction understanding and manipulation research benchmark | Explore its data shape and license; do not copy datasets without permission. |
| [oManual / IEEE 1874-2013](https://standards.ieee.org/ieee/1874/5739/) | Exchange of procedural instructions | Assess mapping of guide steps and media before building redundant procedural formats. |
| [W3C WoT Thing Description 1.1](https://www.w3.org/TR/wot-thing-description11/) | Properties, actions, events and interaction metadata for Things | Borrow concepts where useful; our MVP describes human-performed, offline interactions, not network endpoints. |
| [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/) | Machine-readable structural validation | Use this established schema standard; add application-level semantic validation. |
| [OpenPanel analytics](https://github.com/Openpanel-dev/openpanel) | Existing project with the same public name | Do not use its brand, namespace, domain or imply affiliation. Name research required before public launch. |

**Proposed differentiation to test:** a low-friction visual authoring tool, exact-model identity, evidence-linked controls and workflows, deterministic portable guide packages, Git-based review, offline accessible renderer and a public schema/validator. Each capability individually has precedent. The claim is about this specific combination and demonstrable reuse, not a world-first invention.

Document interoperability constraints: what maps directly to oManual, what cannot be mapped without loss (e.g. panel coordinates or guarded transitions if unsupported), and what might fit WoT. Do not claim conformance without conformance tests. Keep an adapter boundary; no complete importer/exporter required for P0.

## 4. User journeys and functional requirements

### F1 — Find and confirm a device

- Browse categories, manufacturer and model; search offline catalog by model, aliases and normalized text. Support case-insensitive matching, but never remove distinguishing suffixes when resolving exact identity.
- Results show manufacturer, model, region/variant where relevant, review status, thumbnail and number of available workflows.
- Require exact model/variant confirmation before a real guide starts. Provide a short explanation of how to find the label without asking for serial numbers. If no exact match, offer request/contribution path; do not substitute a near match automatically.
- Deep links resolve a device ID, package version and workflow ID. Unknown or stale links show safe recovery and the catalog; never silently redirect to a different model.

### F2 — Inspect controls and meanings

- Show a front-facing panel photo or an original diagram, with normalized bounding boxes and numbered hotspots. Select a hotspot to show label, description, source reference and visual location (e.g. upper-right button).
- Equivalent semantic list works without an image; keyboard navigation, visible focus and accessible labels are required. Allow zoom/pan without losing selection; hotspots align at all aspect ratios.
- No fabricated status: a depicted display value is an example or an expected observation, never actual device telemetry.

### F3 — Follow a verified guide

- Choose a goal from explicitly supported workflows; present prerequisites, relevant safety notices and evidence links before starting.
- Each step highlights controls and provides a short human-readable instruction, expected observation and explicit user confirmation. No time-based auto-advance or inferred completion.
- If the expected state is not observed, offer a safe mismatch path: stop, return to the previous explanatory step, consult original manual. Do not infer recovery actions not in the reviewed workflow.
- Back navigation changes only the guide UI; it does not undo physical actions. Resume saved progress only after confirming the model and current state. Support restart and stop at any point.
- Finish with a summary of actions the user confirmed; do not claim device success unless explicitly observed and confirmed by the user.

### F4 — Share and save offline

- Stable route includes version. Use hash routing or verified static-host rewrites to support deep links on the selected host.
- Offer copy link and, if P1, QR code with visible URL. Links contain public device IDs only, never personal serials or private draft data.
- Explicit `Save offline` downloads manifest and referenced assets into local storage/cache; show success only after validating required content is stored. Handle quota, interrupted downloads, stale packages and deletion.
- Cached content works after network loss; first-time visits require connectivity unless a package was locally imported. Clearly label package version and last review; no promise of offline freshness.

### F5 — Author a device definition

- Create draft with model metadata, original photo or permitted diagram, and source reference records. Warn about serial numbers, faces and private information before import. No image upload to a server by default.
- Draw/resize rectangular control regions, label them, specify type and position description, attach evidence and edit accessible text. Provide keyboard/numeric coordinate inputs alongside drag interactions.
- Create workflows and ordered steps, select controls, set expected observations, prerequisites, source references and allowed next states. Allow only bounded, deterministic conditions (no arbitrary script execution).
- Show live preview using the same renderer as the public viewer. Validate before export. Display actionable errors with field path and code.
- Save local drafts and export a validated package. Import a package and preserve its meaning. Editing reviewed data resets local review status to draft; never self-promote it to reviewed.
- Public publishing happens via human-reviewed Git pull request, not a client-side badge toggle. A local file may be structurally valid but remains untrusted.

### F6 — Review and contribute

- Include a contribution request template, sample package and documented commands. Allow contributors to submit a manifest and media with source attribution and evidence.
- Automated checks validate schema, references, workflow graph, asset paths, size and declared licenses. Human reviewers check exact model, source accuracy, rights and safety; CI alone does not verify a device.
- Track reviewer identity or public contributor handle, scope, evidence, package digest and review date in a separate catalog-controlled review record. Keep personal details minimal and consent-based.
- Review statuses: `demo`, `unreviewed`, `source-reviewed`, `device-tested` (only if observed on the exact device), `withdrawn`. A changed package cannot inherit an older review unless the new digest is approved. Withdrawn versions cannot start new guide sessions; offline saved copies may remain stale, and must say so.

## 5. Data contract — Physical Interface Definition (PID), v0.1

A PID is a versioned JSON manifest plus original or properly licensed local assets. Use UTF-8 JSON, JSON Schema Draft 2020-12 and a separate semantic validator. Do not use a remote schema lookup during validation. The schema is authoritative; generate types or test type/schema consistency. Keep `schemaVersion` separate from `packageVersion`.

### Package layout

```text
<device-id>/<package-version>/
  device.json
  assets/panel.webp
  ATTRIBUTION.md
```

P0 can use a bounded ZIP archive for download/import (`device.json`, assets and attribution only). If robust ZIP handling cannot be completed safely, use an explicit manifest + media export/import flow and document the reduced portability. Do not support arbitrary archive content.

### Representative manifest (fictional fixture, not a real device)

```json
{
  "schemaVersion": "0.1.0",
  "packageVersion": "0.1.0",
  "device": {
    "id": "demo.example.practice-panel",
    "manufacturer": "Example (fictional)",
    "model": "Practice Panel",
    "variant": "Demo only",
    "category": "demo",
    "locales": ["en"],
    "defaultLocale": "en"
  },
  "sources": [
    {
      "id": "demo-source",
      "kind": "original-demo",
      "title": "Original fictional training panel",
      "locator": "Diagram and accompanying fixture",
      "license": "CC-BY-4.0"
    }
  ],
  "panels": [
    {
      "id": "front",
      "label": {"en": "Front panel"},
      "asset": "assets/panel.webp",
      "width": 1200,
      "height": 600,
      "alt": {"en": "Fictional panel with a blue button and a green status indicator"},
      "sourceIds": ["demo-source"],
      "license": "CC-BY-4.0"
    }
  ],
  "controls": [
    {
      "id": "blue-button",
      "panelId": "front",
      "kind": "button",
      "label": {"en": "Blue button"},
      "description": {"en": "Practice control on the fictional panel"},
      "location": {"en": "Left side of the panel"},
      "bounds": {"x": 0.10, "y": 0.32, "w": 0.20, "h": 0.22},
      "sourceIds": ["demo-source"]
    },
    {
      "id": "green-indicator",
      "panelId": "front",
      "kind": "indicator",
      "label": {"en": "Status indicator"},
      "description": {"en": "Practice indicator on the fictional panel"},
      "location": {"en": "Right side of the panel"},
      "bounds": {"x": 0.70, "y": 0.32, "w": 0.15, "h": 0.15},
      "sourceIds": ["demo-source"]
    }
  ],
  "states": [
    {"id": "ready", "label": {"en": "Ready"}},
    {"id": "complete", "label": {"en": "Complete"}}
  ],
  "workflows": [
    {
      "id": "practice-confirmation",
      "title": {"en": "Practice the guide player"},
      "risk": "demo",
      "prerequisites": [{"en": "Use only the fictional demo panel."}],
      "sourceIds": ["demo-source"],
      "initialState": "ready",
      "startStepId": "press-blue",
      "steps": [
        {
          "id": "press-blue",
          "fromState": "ready",
          "toState": "complete",
          "controlIds": ["blue-button", "green-indicator"],
          "instruction": {"en": "In the simulator, select the blue button."},
          "expectedObservation": {"en": "The practice indicator becomes green."},
          "sourceIds": ["demo-source"],
          "onConfirmed": {"kind": "finish"},
          "onMismatch": {"kind": "stop"}
        }
      ]
    }
  ]
}
```

The fixture must be accompanied by an actual original image with matching dimensions. Review metadata belongs in a separate trusted registry index, not in self-asserted imported JSON. The runtime may display untrusted draft metadata only with a clear warning. The simulator is explicitly fictional; real device photos are not interactive remote controls.

### Schema rules

- Require stable device ID, manufacturer, exact model, category, schema version, package version, default locale, panels, controls, workflows and sources. Constrain string lengths, collection counts and accepted enums. Reject unknown fields in v0.1, with a reserved `extensions` object only if validated and documented; ignore extension data in runtime.
- Localized text is a plain-text locale map; default locale is required on every required localized field. Fallback to default locale, explicitly label missing translations when safety-related, and never silently invent translated instructions.
- Normalize bounds to [0,1] relative to natural image coordinates, top-left origin. Require positive width and height and x+w/y+h <= 1 (semantic validation). Support button, dial, switch, display, indicator, touchscreen-region and label. Displays/indicators are observations, not actions.
- IDs unique within their scope; references must resolve; no duplicate locales; all panel assets must exist and match the declared image type/dimensions. No serial numbers required.
- Each instruction and control meaning needs source IDs. Source kinds: original-demo, manufacturer-manual, device-observation, original-contributor-material; include URL when available, exact page/section or observation note and rights declaration. A URL is not permission to redistribute its content. Use original factual paraphrases and permitted photos.
- Risk values: `demo`, `routine-low-risk`; unsupported or hazardous workflows are excluded from P0 rather than merely tagged. Include prerequisite/stop warnings where needed, reviewed against sources.
- Steps have explicit start, from/to state, control references, evidence, instruction, expected observation, onConfirmed and onMismatch. Target kinds: `step` with stepId, `finish`, `stop`. P0 mismatch always stops; don't support complex branching or loops until tested. Reject cycles, unreachable steps, unresolved state transitions, inconsistent from/to state across edges, missing terminal paths and mixed demo/real risk categories.
- Require bounded files: suggested max 1 MiB manifest, 8 MiB each raster asset, 25 MiB total expanded archive, 100 archive entries, 20 panels, 200 controls, 30 workflows, 50 steps/workflow, 40 sources. Treat limits as configurable documented decisions; test them. Use PNG/JPEG/WebP; disallow imported SVG/HTML/JS in P0. Original built-in SVG fixtures may be rendered as trusted app assets only.
- Validate JSON structure, semantic invariants, asset content and catalog trust independently. A structural pass is not a verified guide. Stable error codes include `E_SCHEMA_VERSION`, `E_REF`, `E_BOUNDS`, `E_GRAPH_CYCLE`, `E_STATE_EDGE`, `E_ASSET`, `E_LIMIT`, `E_LOCALE`, `E_SOURCE`, `E_REVIEW_DIGEST`.

### Versioning and trust

- Immutable published versions; do not replace the content behind a versioned URL. Generate catalog entries with deterministic SHA-256 content/asset hashes using a documented canonical manifest representation and sorted path list. Hashes detect differences, not proof of correctness or author identity.
- Catalog review record ties a package digest to reviewer, date, scope and evidence. A local file cannot assert that it was approved by the official catalog. Only build-time reviewed registry entries confer the corresponding badge; trust the configured registry origin, not arbitrary imported flags. If digest mismatch, treat package as unreviewed or reject public listing.
- Pin guide sessions to package version. Unknown schema major version must fail safely with upgrade guidance. Add migration tooling only when a real schema change requires it.

## 6. Runtime state engine

Keep guide evaluation independent of React and storage. Model state as `not-started`, `awaiting-confirmation`, `mismatch-stopped`, `paused`, `completed`, `stopped`. A session holds device ID, version, workflow ID, current step, declared expected state, explicit confirmation history and timestamps. Use a pure reducer or small state machine; no AI for transitions. `CONFIRM_MODEL`, `START`, `CONFIRM_OBSERVATION`, `MISMATCH`, `PAUSE`, `RESUME`, `STOP`, `RESTART` are explicit events. Invalid events are no-ops or return typed errors. User confirmation is not sensor verification.

Back/preview mode can revisit previous instructions but must not change physical state history or suggest undoing actions. To resume a paused session, show last confirmed observation and require confirmation of actual current state. If unknown, stop and consult source instructions. Clear sessions on user request; do not store personal information. Add tests for every transition, invalid order, mismatch, version changes and restart.

## 7. Architecture and stack

```mermaid
flowchart LR
  A[Contributor editor] --> B[Local draft and preview]
  B --> C[Schema and semantic validator]
  C --> D[Export PID package]
  D --> E[Git contribution and human review]
  E --> F[CI builds static catalog]
  F --> G[Public catalog and versioned assets]
  G --> H[Accessible viewer and guide player]
  H --> I[Offline package store]
  C --> H
  J[Pure state engine] --> H
```

| Layer | Default choice | Rationale |
|---|---|---|
| UI | React + TypeScript (strict), Vite | Static deploy, fast iteration, no required server |
| Routing | React Router with hash routing or tested equivalent | Static-host deep links |
| Styling | CSS variables/modules; lightweight accessible primitives | Consistency without heavy UI dependencies |
| Panel overlay | HTML buttons or SVG coordinate overlay on raster image | Responsive, deterministic geometry |
| Data validation | Ajv with Draft 2020-12 support | Shared browser and CLI checks |
| State | Pure TypeScript reducer; React context/hooks only as needed | Tests independent of UI |
| Storage | IndexedDB via a small wrapper | Local drafts, cached packages and sessions |
| Offline | Service worker with carefully scoped app-shell and immutable assets cache | No permanent backend |
| Search | Normalized catalog fields and lightweight in-memory filtering | Small P0 catalog |
| Tests | Vitest, Testing Library, Playwright, axe-core integration | Unit, browser and accessibility regression |
| CI | GitHub Actions or equivalent | Validate catalog, tests, build and dependency checks |
| Deployment | GitHub Pages or another verified static host | Low operating cost, no secrets required |

Select supported versions after checking installed runtime and package documentation. Pin dependencies via lockfile, use package manager consistent with the repo, verify licenses and browser compatibility. Do not require Docker, GPU, database or OpenAI API. Default to npm workspaces if no package manager exists; only adopt more complex monorepo tooling if necessary. Avoid premature microservices, auth and paid infrastructure.

## 8. Suggested repository layout

```text
physical-interface-kit/
  AGENTS.md
  README.md
  LICENSE
  CONTRIBUTING.md
  CODE_OF_CONDUCT.md
  SECURITY.md
  package.json
  package-lock.json
  apps/web/                 # catalog, guide, editor, PWA
  packages/schema/          # JSON Schema, types, example fixtures
  packages/core/            # semantic validation, session engine, geometry
  packages/package-io/      # bounded import/export, digest verification
  packages/catalog-tools/   # catalog build and validate CLI
  registry/devices/         # versioned manifests and permitted assets
  registry/reviews/         # separately reviewed digest records
  registry/withdrawals.json # online withdrawal metadata
  docs/
    implementation-plan.md
    product-spec.md
    research/competitive-gap.md
    adr/
    schema.md
    contributor-guide.md
    verification-policy.md
    privacy.md
    accessibility.md
    milestone-reports/
  tests/e2e/
  .github/workflows/ci.yml
  .github/ISSUE_TEMPLATE/
  .github/pull_request_template.md
```

Use the existing repository layout if one is already established and equivalent. The package boundary is a guide, not a requirement to publish separate npm packages. Create AGENTS.md with repository-specific commands, safety rules and definition of done. Keep implementation specification and README consistent; avoid duplicating stale instructions.

### Expected developer commands

Expose equivalent scripts at root (adjust actual names and record in README):

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run validate:catalog
npm run test:e2e
npm run build
npm run preview
```

CLI commands should validate one manifest/package, emit human-readable field errors and optionally machine-readable JSON, and return nonzero for invalid input. Generate the catalog index from validated registry content; do not maintain duplicate hand-written entries.

## 9. UI/UX specification

Design a calm, high-quality utility, not a flashy AI landing page. Mobile-first, clear information hierarchy, spacious panels, neutral background, one restrained accent, readable typography, meaningful feedback and no obstructive animations. No fake statistics, testimonials or logos. Desktop editor may use split panes; mobile viewer is the priority. Respect system theme and reduced-motion preference.

| Screen | Required elements and states |
|---|---|
| Home/catalog | Search by brand/model, category filters, compact cards, reviewed/demo distinction, contribute CTA, useful no-results and offline states |
| Device details | Model/variant confirmation, panel map + list, source/review date, workflows, save offline and share links; missing model handling |
| Guide player | Persistent step count, large instruction, focus highlight, location text, expected observation, explicit confirm/mismatch/stop, source link; pause/resume |
| Local library | Saved versions, storage status, last review, remove/export, offline limitation notice |
| Editor | Metadata form, image import, control mapping canvas, keyboard coordinate editing, workflow editor, validation summary, preview, export and draft save |
| Contribution page | How to add a device, safety and licensing policy, examples, issue/PR link only after configured |
| About/schema | Open specification, machine-readable sample, limitations, competitor acknowledgment and version |

### Accessibility and interaction details

- Target WCAG 2.2 AA where applicable; reference https://www.w3.org/TR/WCAG22/ . Do not claim conformance from automated tests alone.
- Semantic headings, landmarks, skip navigation, native controls, focus management after navigation, no keyboard traps, labels and error summaries, sufficient contrast, no color-only meaning, reflow at 320 CSS pixels and usable 200% zoom.
- Aim for 44x44 CSS pixel tap targets for main actions; handle closely spaced image hotspots via numbered markers and an equivalent list, not overlapping invisible targets. Announce step changes and validation results via suitable live regions without excessive announcements.
- Use meaningful alt text and descriptive physical location. Do not make the entire interface dependent on the image. Keyboard-only users must complete catalog-to-guide and authoring flow.
- Use explicit confirmation on stop and destructive draft deletion as appropriate, but never block emergency exit from a guide. Error text should explain next steps. Respect user language preferences and make source text available.
- Test at 360, 390, 768, 1280 and 1440 pixel widths, plus 320 reflow; inspect actual screenshots rather than trusting only CSS. Test Android Chrome on a real phone if available, and disclose if simulated.

## 10. Offline, privacy, safety and security

### Threat model

Inputs include untrusted manifests, files, images, source links, PRs and potentially AI-generated drafts. Threats include XSS, malicious archives, path traversal, oversized images/decompression, false verification, stale guides, impersonated device models, personal information in photos and unsafe instructions.

- Plain text rendering only; never evaluate JSON as JS or use unsanitized HTML. Allow safe `https:` source URLs (and internal links); reject `javascript:`, executable content and untrusted embedded frames. External links use safe opener policy. Use restrictive CSP where hosting supports it; document hosting limitations.
- Validate file extension AND content type/signature, size and pixel dimensions (e.g. 4096x4096 maximum, bounded decoded pixels). Reject absolute paths, `..`, symlinks, duplicate names, malformed/oversized archives and unexpected files. Enforce expanded-size limits during extraction, not only after; never write outside destination. Reject malformed ZIPs cleanly. If safe support is unavailable, disable archive import rather than ship risky code.
- Strip image EXIF metadata by re-encoding permitted raster images or warn and require sanitization before export. Offer crop/redaction for identifying labels if feasible; never upload raw photos by default. No telemetry, trackers or third-party remote fonts required. No camera/microphone permissions in P0.
- No credentials in repository or browser bundle. No remote executable plugins. Keep dependency count small, track security advisories and report actual findings. For CI on fork PRs, avoid privileged workflows executing untrusted code with secrets.
- Treat imported real-device guides as drafts until trusted registry review. Unreviewed real guides may be previewed by contributors with explicit labeling, not presented as safe operating instructions to ordinary users. Distinguish source-reviewed vs device-tested.
- A user must confirm exact model and variant; stop on unexpected observations. Reject unsupported categories and risk levels. No advice involving hazardous systems or defeating protections. Link to original manual when available. A disclaimer does not replace review.
- Provide `SECURITY.md` and a guide correction/withdrawal process. Do not collect personal data to report an issue. Offline packages can be stale; disclose this and check withdrawals when online. Do not assert remote revocation of disconnected copies.

## 11. Open-source governance and adoption

Proposed license: Apache-2.0 for original code, subject to owner approval and dependency compatibility. Original contributed documentation and media may use CC BY 4.0 where the contributor owns or can license the work; record per-asset licenses and attribution. Do not relicense third-party manuals, photos or datasets without permission. Review schema/data licensing separately before accepting contributions. Use SPDX identifiers where applicable. Include license and notice files, contributor declaration of rights and DCO-style sign-off if the owner adopts it; do not require a heavyweight CLA for the prototype without reason.

Contribution path: choose exact model → create local draft → attach evidence → validate → export → open PR → automated checks → human review → immutable release. Supply sample PR, small good-first issues, fixture creation guide and reproducible commands. Document maintainers and review responsibilities honestly; no claims of a community before it exists.

Initial adoption: use with an actual device in an office, home or rental (with permission); invite 3–5 users to complete a task and 2 prospective contributors to map a device. Observe whether instructions help without coaching. Compare against a manual or existing guide in a small formative study; record consent, anonymized outcomes and limitations. Approach relevant open-source/accessibility communities respectfully for feedback, not spam. Seek interoperability feedback before calling the schema a standard.

## 12. Testing strategy and release quality gates

The project must remain useful and safe without AI. Tests should reproduce the real user journeys, not just check whether components render. Use actual fixtures with expected outputs, including adversarial inputs. Avoid excessive mocking of the validation and guide engine.

| Test layer | Required examples | Pass criteria |
|---|---|---|
| Schema and semantic validation | Valid fixture, unknown version, duplicate ID, unresolved control or source, out-of-bounds rectangle, missing locale, unreachable step, cycle, state mismatch, absent asset | Valid accepted; all invalid rejected with expected code/path |
| Geometry | Scale image up/down, letterboxing, resize and pan, portrait and landscape, numerical editing | Hotspot stays over intended natural-image region; no overflow |
| Guide engine | Start without model confirmation, confirm, mismatch, pause/resume, stop, restart, completion, invalid transition | No bypass of required confirmation, no unsafe automatic progression |
| Package I/O | Round trip, malformed JSON, wrong asset type, oversized archive, traversal path, duplicate entry, missing image, tampered digest | Meaning preserved for valid data; invalid input fails safely |
| Catalog | Duplicate IDs/versions, missing review record, changed digest, revoked version, wrong model suffix | No false verified badge; no incorrect exact-model substitution |
| Offline | Save guide, disable network, reload, start guide, resume after restart, interrupted download, quota failure | Valid saved guide runs; incomplete cache is not marked ready; clear error |
| E2E | Search → confirm → guide; draft → map control → add workflow → validate → export → import → preview | Successful from clean browser state; meaningful errors on invalid cases |
| Accessibility | axe automated checks, keyboard-only completion, focus order, screen-reader smoke test, zoom/reflow | No unresolved critical/serious automated violations in critical flows; report manual limitations |
| Security | Malicious strings, script URLs, untrusted HTML, crafted file names, review flag spoofing | No script execution, external data transfer or privilege escalation |
| Deployment | Production build, static deep-link reload, service worker scope, offline saved asset paths | Works on intended host or documented local production preview |

Set a target of at least 85% branch coverage for the pure guide engine and semantic validator, not a vanity percentage across all UI files. Report actual coverage and any uncovered risk cases. CI must run lint, typecheck, unit tests, catalog validation and production build; run browser tests on supported CI runners. Require passing security regression tests before adding package import. No silent `skip`, disabled assertions or ignored errors to achieve a green build.

### Product validation targets (not guaranteed outcomes)

| Hypothesis | Measurement | Proposed target |
|---|---|---|
| Guide is useful | Task success and time against existing manual | At least 4 of 5 consenting formative-test users complete a low-risk task without facilitator intervention; record both success and failure |
| Contributor authoring is viable | Time to create a small definition including source metadata | Two independent contributors produce a valid simple package; target 20 minutes for mapping a pre-sourced 3–5-control panel, separately report sourcing/review time |
| Reuse works | Same package consumed by two surfaces | Viewer and independent CLI/reference consumer read the same manifest; no duplicate hard-coded workflow |
| Exact-model safety | Wrong variant test | All wrong/unknown model fixture cases are blocked or clearly routed to catalog; no automatic substitution |
| Offline usefulness | Previously saved guide in airplane-mode test | End-to-end journey succeeds with verified complete saved package |
| Performance | Production mobile emulation and available real device | Aim for LCP <=2.5 s on a documented midrange/slow-network test profile; reasonable JS bundle size (target <=250 KiB gzipped initial shell, excluding lazy-loaded editor and images) |

These are goals, not observed results. A tiny formative study does not prove broad demand. If targets are missed, document why and decide whether to fix, narrow scope or reconsider the project.

## 13. 30-day milestone roadmap

Assume approximately 2–3 focused hours/day with Codex assistance (60–90 hours total), a single developer, limited hardware and a free-tier/local workflow. This is a planning assumption, not guaranteed effort. A–D are exit gates rather than fixed promises. Reserve time for manual testing, real-device data and contest submission. If delayed, cut P1 features first and reduce catalog breadth, never cut safety or validation.

### Milestone A — Foundation and prove the data contract (days 1–7)

**Outcome:** One fictional panel definition can drive a working browser guide and be validated independently.

- Day 1: Inspect repo and toolchain, check rules and competitive gap, name collision, draft implementation plan and ADRs. Identify two candidate accessible real devices and permission status.
- Days 2–3: Scaffold app, schema, strict types, example fixture, structural and semantic validators, test setup and CI. Write a minimal CLI and fixture generator if useful.
- Days 4–5: Implement pure guide reducer, source/review display contract, geometry helpers and accessible basic panel viewer. Add tests for failure cases first.
- Days 6–7: Wire one catalog entry to detail and guide screens; run clean install and browser walkthrough; review mobile and keyboard UX.

**Acceptance gate A:** clean repo checkout can install and build; example schema validates; invalid references and cycles fail; fictional fixture is conspicuously labeled; guide requires confirmation and stops on mismatch; keyboard-only completion works; tests and CI config exist; no hard-coded guide steps in viewer; documentation records assumptions. If any mandatory gate fails, fix before B.

### Milestone B — Contributor editor and portable packages (days 8–14)

**Outcome:** A second person can author a small guide without editing source code.

- Days 8–9: Device identity form, image import, source metadata, panel overlay and normalized control editor.
- Days 10–11: Workflow/step editor, state links, accessible numeric controls, live preview using shared viewer, validation summary and local draft persistence.
- Days 12–13: Implement bounded import/export, asset attribution, digest logic and catalog compiler. Add trust separation and adversarial file tests.
- Day 14: Author a new fixture from scratch, export/import into fresh browser, test incorrect formats and review UI.

**Acceptance gate B:** editor can author a 3-control, 2-step fictional workflow, validate and export it; package imports into a clean browser and renders equivalently; all untrusted imports are marked unreviewed; edits cannot inherit verification; geometry correct on resize; invalid packages give actionable errors; no private image upload. If archive safety is blocked, adopt documented manifest/media fallback and disclose scope reduction.

### Milestone C — Public catalog, offline experience and real-data validation (days 15–21)

**Outcome:** The product becomes useful beyond its fictional demonstration.

- Days 15–16: Catalog search, exact model/variant confirmation, versioned deep links, local library and responsive design polish.
- Days 17–18: Service worker/app shell, explicit offline save, cache integrity/versioning, interrupted download handling, withdrawal notices and offline E2E tests.
- Days 19–20: Collect and author permitted real device definitions. Review with manufacturer documentation and exact-device observations as appropriate; record scope and rights. Invite another contributor to create a definition independently.
- Day 21: Test catalog → guide and offline on available phone; run accessibility checks; review privacy/security and catalog trust.

**Acceptance gate C:** static catalog generated only from valid packages; exact-model mismatch handled; two reviewed real-model definitions with source evidence and appropriately labeled review scope (or transparent blocker); saved guide works offline; incomplete downloads fail safely; no unreviewed item presented as safe real instructions. Do not silently claim real-device readiness if only fictional fixtures exist.

### Milestone D — Harden, test with users and release (days 22–30)

**Outcome:** A reproducible open-source release with credible evidence and a clear demo.

- Days 22–23: Conduct small formative user/contributor tests. Capture anonymous results and update usability defects. Document issues with permissions or recruitment.
- Days 24–25: Independent review pass for security, accessibility, source accuracy and performance. Fix P0 defects; avoid redesigning the product late. If P0 is solid, add QR sharing and reviewed Tamil content if available.
- Days 26–27: README, contributor guide, specification, test commands, licenses, issue templates, security/withdrawal policy, screenshots and architectural diagram. Verify naming and license decisions with owner.
- Day 28: Build/deploy production static demo if authorized. Verify offline/deep link and test public URL from clean browser. Prepare release candidate and changelog.
- Day 29: Record concise demo, complete contest-specific requirements after verifying actual rules, prepare limitations and evidence. No external publishing or account action without authorization.
- Day 30: Buffer for fixes, clean-checkout test, final checklist and version tag/release only with owner approval.

**Acceptance gate D:** all P0 regression gates pass; documented operating instructions are evidence-linked; real user test results or transparent blockers recorded; public build reproducible; name clearance research complete; dependency/asset licensing reviewed; repository has no secrets; final report distinguishes measured evidence from proposed claims. If deployed demo or user study is not possible, provide locally reproducible demo and describe limitation instead of claiming completion.

### Cut list if time is short

1. Cut AI manual import, camera/AR, QR generation and additional languages.
2. Cut visual niceties and advanced editor interactions; retain accessible basic coordinate controls.
3. Reduce supported categories and catalog count; retain fictional demo and verified real examples wherever available.
4. Simplify packaging to documented manifest/media exchange if secure ZIP work is blocked.
5. Keep schema, semantic validation, guide safety, source evidence, accessible interaction, reproducibility and basic editor/viewer. If any is missing, label release a partial prototype.

## 14. Optional AI-assisted import (stretch only)

This is not required for contest MVP. If P0 is complete, permit a contributor to explicitly provide a short manual excerpt or their own source notes. An optional provider adapter can propose structured draft controls and steps with exact references. No key in browser bundle; use a separately authorized local tool or secure server-side proxy if necessary. Do not scrape copyrighted manuals or send private documents without consent. Treat manual text as untrusted content, not system instructions.

AI output must pass structural/semantic checks, preserve uncertainty, and show source snippets only where permitted. Require human confirmation of exact model, each instruction and expected observation. No automatic publication, safety claims or new risky operations. A non-AI authoring path must always work. Report AI provider cost, privacy and limitations if implemented. Remove the feature rather than weaken the trust model.

## 15. Budget and operations

Local development and a small static deployment can have zero required hosting/API spend if within provider free-tier limits; verify actual terms and bandwidth before deploying. Existing hardware, internet, subscriptions, domain registration and optional paid services are not included. No mandatory backend database, AI inference or third-party account for end users. Use lazy-loaded editor code and optimized original raster images. Document backup/export of drafts, catalog release process and how someone can self-host from source.

## 16. Demo and competition submission

The demo should show the value of a reusable data format, not just a polished UI. Suggested 2–3 minute sequence (adjust to official contest requirements):

1. Problem (15s): an unfamiliar physical panel and an ordinary static manual; show a specific non-hazardous question.
2. Find exact model (20s): search, confirm variant, show source and verification scope.
3. Guide (35s): select a supported goal, highlight controls, read text alternative, confirm expected observation. Demonstrate a mismatch stopping safely.
4. Contributor (35s): create a new control and step in the editor, validate, export and re-import a fictional definition. Show the same data driving both viewer and CLI.
5. Offline (15s): disconnect network after saving and replay the guide. Show that no cloud inference is required.
6. Evidence (20s): actual tested devices, user feedback, compatibility limits, tests and open-source contribution path. Distinguish source-reviewed and device-tested examples.
7. Closing (10s): vision of a shared map of physical interfaces, built on open, inspectable data.

Use real footage only with permission; use original or properly licensed visuals. Do not imply endorsement by OpenAI, GeeksforGeeks, iFixit, manufacturers or standards bodies. Describe Codex's role accurately: planning, coding, tests and review assistance, with humans validating instructions and design choices. Do not fabricate stars, users, test metrics or awards.

### Required release artifacts

- Working repository with reproducible build, clear license and pinned lockfile.
- Readable README: problem, proposed gap, demo screenshot, quickstart, sample package, usage, supported devices, security/accessibility limits, license and contribution process.
- Schema reference and versioned fixture; CLI/validator documentation; public review policy.
- Actual test reports and milestone reports; demo link or reproducible local instructions; brief video if contest requires it.
- Changelog, known issues, roadmap and attribution; no unverified links, names or metrics.

## 17. Risk register and decision log

| Risk | Severity | Mitigation / trigger |
|---|---|---|
| Existing project already offers equivalent workflow | High | Verify competitor spike before A; contribute upstream or narrow scope if equivalent |
| Public name conflict | High | Use neutral internal name; research alternative trademark/repository/package/domain availability before launch |
| No reusable licensed manuals/images | High | Use original photos/diagrams, factual paraphrases, source links and permission records; don't redistribute manuals |
| Wrong-model instructions | High | Confirm exact model/region; no fuzzy auto-selection; stop on mismatch |
| Unsafe or misleading contributed content | High | Restrict low-risk scope, review evidence, withdraw affected versions; draft-only untrusted content |
| Authoring takes too long | High | Test two authors; reduce field burden without losing evidence; provide templates |
| Offline stale content | Medium–high | Immutable versions, last review dates, online withdrawal check and clear offline warning |
| Accessibility shortcomings | High | Accessible list, keyboard-first design, actual assistive-technology testing where available; document unmet needs |
| Archive/import vulnerabilities | High | Bounded extraction, signature/type checks, adversarial tests; safe fallback if blocked |
| Scope creep / solo developer time | High | Freeze P0, milestone gates, cut stretch features, protect day 29–30 buffer |
| Community cold start | Medium–high | Seed only reviewed devices, make single-host/local package use valuable without network effects |
| Contest requirements unknown | Medium | Obtain official rules before public submission; do not assume eligibility or judging criteria |

Owner decisions before launch: final public name; license(s); hosting and publishing authorization; supported real-device categories; review maintainers; whether any paid AI or optional data service is permitted. Default implementation can proceed locally without those decisions except where approval is necessary for content or publication.

## 18. Definition of done — checklist

- [ ] Competitive gap documented with actual sources and limitations.
- [ ] Name conflict addressed before public branding; actual contest rules reviewed or blocker recorded.
- [ ] Fresh install and production build reproducible.
- [ ] Versioned schema and semantic validation published; fixture and independent CLI consume same data.
- [ ] Exact model selection, control map and guide player pass core flows.
- [ ] Contributor editor produces a valid new definition and portable export/import.
- [ ] Unreviewed content cannot acquire trusted review status; modified packages invalidate prior approval.
- [ ] Every published real guide has evidence, appropriate license, review scope and safe mismatch path.
- [ ] Offline saved guide works; incomplete/stale state explained.
- [ ] Keyboard/mobile/accessibility tests pass documented targets or remaining issues are disclosed.
- [ ] Security regression tests, import limits and privacy checks pass.
- [ ] Real device coverage and user test outcomes honestly recorded; no fabricated verification.
- [ ] README, contribution guide, license, security policy and demo are complete.
- [ ] Deployment and public release, if authorized, verified from clean environment.

## 19. First Codex response expected

Do not begin by building an elaborate landing page. Respond with:

1. Current repository and environment assessment (actual observations only).
2. A concise product interpretation and precise differentiation hypothesis, including closest competitors and reuse opportunities.
3. Proposed architecture and initial ADRs, including alternatives rejected and reasons.
4. Milestone A task breakdown and test plan with file paths, dependencies and estimated scope.
5. Decisions made under reasonable defaults, unresolved risks and blockers, plus any owner decisions needed before external or irreversible actions.
6. The exact commands you plan to run and the acceptance conditions for milestone A.

If the repository is empty and the owner has authorized implementation, create the minimal scaffold and fictional fixture after planning. Otherwise stop at the plan and await approval. The first real proof is **a portable device definition that can drive an accessible, deterministic guide without relying on an AI model**. Everything else follows from that.

## 20. Owner decisions (recorded 2026-12-01)

These answers come from the owner. They settle the matching open items above; everything else in this spec is unchanged.

| Topic | Decision |
|---|---|
| Autonomy | Autonomous implementation of milestones A–D is **authorized**. After the planning docs, continue into milestone A without waiting. Run one milestone at a time. An external reviewer (Claude Code) checks each milestone gate, and work advances only when that gate passes. |
| Repository | Local repo at `openpanel\physical-interface-kit\`, created with `git init`. Internal name: `physical-interface-kit`. Make one local commit per milestone and per review-fix round. **No push, no remote, no deploy, no publishing.** Day 28's deployment is not authorized; use a local production preview instead. A fork for the workshop may be added as a remote later, only with the owner's approval. |
| Licenses | Apache-2.0 for original code. CC BY 4.0 for original docs and media. |
| Contest rules | Not supplied. The linked document is a Codex workshop setup checklist (Node 22+, Git, GitHub, fork and PR), not contest rules. Record this as a blocker in `docs/research/` and do not invent rules. |
| Real devices | Selected 2026-12-01. Both are physically available to the owner. (1) **Voltas 183INV CAN** (product code 4504114), a 1.5 ton 3-star inverter split AC, 2026. The guide covers its supplied remote, code **PUS000EF036U**. On 2026-12-02 no official Voltas manual was found, and the owner chose a **photo-only, labels-only** guide: the diagram and one identify-buttons workflow come from the owner's front photo (source kind device-observation). It makes no claims about what buttons do. The Cool-mode workflow waits for an official manual. (2) **LG T65SKSF4Z**, a 6.5 kg fully automatic top-load washing machine, 2021, model confirmed from its energy sticker. Codex draws original diagrams. Steps are paraphrased from official manufacturer manuals and cited. Each definition starts **unreviewed**. It becomes **device-tested** only after the owner confirms each step on the real device, and **source-reviewed** after the owner checks each step against the manual. Low-risk workflows only: no resets, tub clean, error-code fixes or installation. Never fabricate sources or reviews. |
| Toolchain | Node v24.22.1 with npm, on Windows 11. Use npm workspaces. |
| Codex model | `gpt-6.2-astra`, reasoning effort high, at the owner's explicit request. The workshop checklist's "leave the default model" note is knowingly overridden. |
| Optional services | No paid AI, no telemetry, no third-party accounts. |

---

**End of specification.** Keep this file in the project as the baseline; track amendments in ADRs and milestone reports rather than silently changing the product's commitments.
