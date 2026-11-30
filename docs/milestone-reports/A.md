# Milestone A · Foundation

**All section 13 Gate A items have passing evidence.** The external reviewer verified the Chromium walkthrough and accessibility smoke before requesting a correction to the demo label. The corrected working tree passed its local regression checks. Final review of the correction and the local commit remain with the reviewer.

## Acceptance gates

| Section 13 item | Result | Evidence |
| --- | --- | --- |
| Clean install and production build | PASS on a clean source copy | Copied only Git-listed, nonignored project files into a new system temp directory outside the repo. npm ci installed 231 packages. The production build emitted the shell and all three package files. There was no commit available to clone. |
| Example schema validates | PASS | Ajv2020, semantic checks and raster decoding accepted the versioned fixture. Source and built package produced the same SHA-256 digest. |
| Invalid references and cycles fail | PASS | A modified package exited 1 with E_REF at /workflows/0/steps/0/controlIds/0 and E_GRAPH_CYCLE at /workflows/0/steps/0/onConfirmed. State-edge and unreachable-step errors were also reported. |
| Fictional fixture conspicuously labeled | PASS | The demo notice now belongs to its catalog card and its resolved detail and guide pages. Regression tests cover the demo label, digest-bound review status, the unreviewed fallback and an unavailable route. |
| Guide requires confirmation and stops on mismatch | PASS | Reducer and interaction tests reject starting without model confirmation and advancing after mismatch. The external reviewer also verified mismatch and resume in Chromium. |
| Keyboard-only completion | PASS | The external reviewer's Chromium keyboard walkthrough completed the guide. The local React keyboard regression passed again after the label change. |
| Tests and CI configuration exist | PASS | Eight Vitest files, tests/e2e/smoke.ts and .github/workflows/ci.yml. CI is configured for a read-only token and Ubuntu/Node 24. No hosted CI run took place. |
| No hard-coded guide steps in viewer | PASS | The guide resolves the current workflow step, its controls, state and evidence from the generated catalog. The CLI reads the same registry package. |
| Assumptions documented | PASS | The implementation plan, competitive research and six ADRs record decisions, dependencies, unresolved questions and owner restrictions. |

## External reviewer verification before the correction

Claude Code, the external reviewer, reported running npm ci, lint, typecheck, test, validate:catalog and build outside the sandbox. All exited 0. At that revision, 47 tests passed and core branch coverage was 94.73%.

The reviewer installed Chromium with `npx playwright install chromium` and ran `npm run test:e2e` on Chromium 159.0.8154.6. Axe reported **zero violations in each of six states** (catalog, panel, before start, active guide, mismatch stop and completion). The keyboard walkthrough, mismatch, resume, deep links and all six viewport checks passed. The reviewer also visually checked the catalog, detail and guide at widths of 1280 and 375 pixels and reported that they looked good.

## Local verification after the correction

Four new regression cases reproduced the misplaced banner before the fix and passed afterward. The viewer looks up non-demo status by package digest in registry/reviews/index.json. The production index is empty. Non-demo test entries are confined to the renderer tests.

| Command | Exit | Result |
| --- | --- | --- |
| npm run lint | 0 | ESLint completed with zero warnings. |
| npm run typecheck | 0 | Type generation check, one-package catalog validation and strict TypeScript checks passed. |
| npm test | 0 | 51 tests passed across 8 files, with no skips. Core branches covered 108/114 (94.73%). |
| npm run build | 0 | Vite 8.4.0 transformed 23 modules and emitted the shell, manifest, attribution and diagram. Initial JS was 73.02 kB gzip. |

The browser and visual results above apply to the external reviewer's pre-correction run. The post-correction checks exercised the status change in the React DOM tests.

## Original implementation run in the sandbox

Local host reported Node v24.22.1, npm 11.19.1 and Git 2.55.0.windows.5. The first install hit Windows child-process restrictions with esbuild. The final stack uses Vite 8 and Vitest worker threads. npm used a workspace-local cache. Four initial audit findings prompted dependency updates before final verification.

| Command | Exit | Observed result |
| --- | --- | --- |
| npm install | 0 | Final run reported up to date, 237 packages audited, 0 vulnerabilities. package-lock.json is present. |
| npm ci | 0 | Isolated source copy installed 231 packages and audited 237, with 0 vulnerabilities. |
| npm run lint | 0 | ESLint completed with max-warnings 0, in both locations. |
| npm run typecheck | 0 | Generated types matched the schema, catalog generation accepted one package, and strict tsc completed. |
| npm test | 0 | 7 files passed, 47 tests passed, no skips. Core branch coverage was 94.73% (108/114). Guide reducer 95.34%, semantic validator 100%, structural wrapper 85.71%, geometry 100%. The remaining branches include STOP handling and structural-error reporting paths. |
| npm run validate:catalog | 0 | Validated 1 catalog package(s). |
| npm run validate -- registry/devices/demo.example.practice-panel/0.1.0/device.json --json | 0 | valid was true, issues was empty. Digest e506bdae09fb5d8327f172e6d8a52deef347ccee92ff0c42e6b92fda3ed3fdd1. |
| npm run build | 0 | Vite 8.4.0 transformed 22 modules. Initial JS 233.50 kB (72.87 kB gzip), CSS 5.09 kB (1.89 kB gzip), image 15.74 kB. Clean-source run produced the same asset names and sizes. |
| npm run preview | Running during HTTP checks | GET returned 200 for the shell, manifest and PNG. The image response contained 15,743 bytes. |
| npm audit | 0 | found 0 vulnerabilities. |
| npx playwright install chromium | 1 | Download helper failed to spawn with EPERM. |
| npm run test:e2e | 1 | Playwright could not find chromium_headless_shell-1255. No browser assertion or axe scan ran. |

A separate attempt to launch installed Chrome through Playwright returned spawn EPERM. The execution policy rejected the proposed background Chrome debugging launch. A direct headless screenshot with an isolated profile failed when Chrome's Windows IPC channel reported access denied. This sandbox run produced no UI screenshot. The original 1200 × 600 diagram was inspected directly.

## Changes and review

- **Contract and provenance.** packages/schema contains Draft 2020-12 and generated strict types. packages/core checks scoped references, evidence, geometry, locale, risk and the entire step graph. packages/package-io reads bounded local files, checks raster signatures and decoded dimensions, and hashes canonical content. packages/catalog-tools validates independently and admits only digest-pinned fictional packages.
- **Viewer.** apps/web provides the single-entry catalog, panel diagram and equivalent text directory, versioned detail and guide routes, focus changes and explicit observation handling. The completion summary lists only confirmed observations. Registry generation precedes development, tests and production builds.
- **First-time and keyboard user.** The keyboard interaction test starts from the catalog, checks the disabled Start button, confirms the displayed variant and reaches the final summary. Code review found that the selected directory item could carry across guide steps. The panel now selects the current step's control on entry.
- **Screen-reader perspective.** Source inspection covered heading focus, labeled controls, reading order and textual locations. No screen reader, real phone, browser zoom or human participant was tested.
- **Contributor and untrusted-input perspective.** A clean-source install exercised the root commands. Invalid-input cases cover missing evidence, graph loops, out-of-range bounds, bad media and changed attribution. Building now emits only the validated package files, so stale generated public assets cannot enter a new build. The schema and fixture remain accessible to the independent CLI.
- **Review scope.** The implementation and self-review covered the fictional package and viewer. The external review and subsequent label correction are recorded above.

## Handoff

The reviewer owns the local milestone commit. The working tree contains the label correction and regression tests for final review. Hold B until the reviewer accepts the correction.

Contest rules remain unavailable. Gate C's two reviewed real-model definitions are **blocked: awaiting owner device selection**.
