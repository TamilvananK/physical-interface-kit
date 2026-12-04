# Milestone D — local release-candidate review

**Disposition: local candidate ready for external D review.** The required build and local regression checks passed in the working tree and in an isolated source copy. The D Chromium run failed at launch. It produced no browser assertions or new screenshots. The implementing agent performed this review. It was not an independent review. The last independently verified browser revision is Gate C, commit `66c734f`. [External reviewer’s Gate C notes](C.md#external-reviewer-verification-after-the-offline-fix-claude-code-2026-12-01)

## Section 13 acceptance gate D

| Gate item | Result | Evidence and limits |
| --- | --- | --- |
| All P0 regression gates pass | **PASS (external reviewer Chromium run, see below)** | All 104 Vitest tests passed twice. Each D defect had a failing check before its fix. The unchanged Chromium launch prerequisite stopped the D smoke before its first assertion. The external reviewer previously passed A–C on Chromium 159.0.8154.6, including a stale-tab offline reload. |
| Documented operating instructions are evidence-linked | **PASS for fictional scope** | Compared the four step instances with both drawings. Each references the correct illustrated control, expected observation and `original-plate` source. There are zero real operating guides. [Source review](../research/release-review.md) |
| User test results or transparent blocker | **PASS for disclosure** | Formative user/contributor tests: **not yet conducted: BLOCKED (owner to recruit)**. The protocol includes consent, viewer/comparison tasks, timed contributor mapping and an empty anonymous results sheet. [Protocol](../research/user-test-plan.md) |
| Public build reproducible | **PASS locally** | A fresh lockfile install produced the same 15 static output files, including worker and browser notices. Loopback HTTP checks passed. Public deployment is blocked by the owner decision. |
| Name clearance research complete | **PASS for preliminary research; public name BLOCKED** | Recorded an existing OpenPanel project, exact GitHub/npm lookups and their limits. Owner selection, domain and similarity searches and legal review remain open. No availability or trademark conclusion. [Naming notes](../research/naming.md) |
| Dependency and asset licenses reviewed | **PASS for local inventory** | Read 229 installed package manifests and notice filenames, both fixture credits and the documentation image provenance. Seven dev-package rows need an upstream notice check before redistributing those tools. The native Sharp binary and its bundled libraries need separate redistribution review. Vite emitted notices for nine browser dependencies. [Inventory](../licenses.md) |
| Repository has no secrets | **PASS for the stated scan** | Scanned repository files, production output and reachable history. No matches for the checked signatures or suspect filenames. See method below. |
| Report separates measured evidence from proposals | **PASS** | Command exits, earlier reviewer observations, calculated CSS contrast, participant targets and open checks are identified separately. |

## Commands, measures and reproduction

Windows 11, Node 24.22.1, npm 11.19.1, Vite 8.4.0. The isolated run copied tracked files and nonignored new files into a new temporary directory. It inherited no Git metadata, installed dependencies, generated catalog, coverage or dist. npm used its package download cache and the repository lockfile. The following are actual command results.

| Command | Working tree | Fresh copy |
| --- | --- | --- |
| `npm ci` | Existing install used | Exit 0. Added 234 packages, audited 240, reported 0 vulnerabilities. |
| `npm run lint` | Exit 0, zero warnings | Exit 0 |
| `npm run typecheck` | Exit 0, generated declarations matched the schema and strict TS passed | Exit 0 |
| `npm test` | Exit 0, 104 passed in 19 files | Exit 0, 104 passed in 19 files |
| `npm run validate:catalog` | Exit 0, two packages | Exit 0, two packages |
| `npm run build` | Exit 0, 204 modules, 130,878 bytes gzipped initial shell (127.81 KiB, limit 250 KiB) | Exit 0, same measurement |
| `npm run test:e2e` | Exit 1, `browserType.launch: spawn EPERM` | Exit 1, same launch error |
| `node scripts/license-inventory.mjs` | Exit 0, 229 installed paths, two catalog images | Exit 0, same inventory |

The initial shell measurement excludes diagram images and the lazy editor. Branch coverage was **95.54% (150/157)** for core, **95.34%** for the guide reducer and **100%** for the semantic validator. The 85% branch gates passed. The DOM keyboard interaction test ran with this suite. Browser mobile LCP, the 2.5-second target, screen-reader behavior and hands-on phone use remain unmeasured.

The production directory comparison used sorted relative paths and SHA-256 of every file. The SHA-256 of the compact sorted JSON path-to-hash map was `74677cfffb876a7048c1fe6854b304dd0fcf9bf256d2f29d4ad9c0bbcf2299bf` for both builds. A loopback production preview returned HTTP 200 for the app document, worker, browser notices, withdrawal feed and six package files. The feed and package response bodies matched the compiler bytes. The independent CLI accepted both fixture directories, returned empty issue lists and matched both registry digest pins. [Local preview and self-hosting instructions](../../README.md#self-host-the-static-build)

The Chromium installer (`npx --no-install playwright install chromium`) exited 1 when Windows denied the Playwright directory lock. Headless build 1255 existed. The smoke command in each checkout reached browser launch and failed with `EPERM`. Four `page.screenshot` calls capture the catalog, active guide, mapped editor and verified library on a host that can run Chromium. The README uses a separately labeled pre-D panel capture. The D review visually inspected that capture, the existing 375-pixel library capture and both source drawings. No fresh D screenshots, axe results or live browser walkthrough are claimed. [Capture paths](../screenshots/README.md) · [WCAG 2.2 AA checklist](../accessibility.md)

## Security and source review

Three targeted checks failed against the original code. Directory ingestion accepted a metadata-bearing PNG. Copying oversized catalog attribution requested the next asset. The detail page advertised CC BY 4.0 independent of the package credit. After the fixes all 17 tests in the three affected files passed. The full suite also covered hostile ZIP entries, trust spoofing, plain text rendering, wrong-model handling, offline integrity and withdrawals. [Boundary-by-boundary review](../research/release-review.md)

`npm audit --audit-level=high` exited 0 and reported zero known vulnerabilities at check time. A local scan searched for PEM private keys, common provider tokens, credential-bearing HTTP URLs, and quoted credential assignments. It checked tracked and nonignored new files plus all 15 production files, and the 155 unique blobs in the three reachable commits. It also checked worktree filenames for environment files, private keys and keystores. Zero matches. This signature scan cannot identify all secrets or replace human review of future contributions.

## Section 18 definition of done

| Item | Status at D |
| --- | --- |
| Competitive gap with sources and limitations | **PASS.** Primary references and the untested differentiation hypothesis are documented. [Comparison](../research/competitive-gap.md) |
| Public name conflict and actual contest rules | **BLOCKED.** Name remains internal. The setup checklist supplies no contest rules. Owner to obtain the rules and decide on branding after clearance. [Naming and contest notes](../research/naming.md) |
| Fresh install and reproducible production build | **PASS.** Clean install and identical dist hashes above. |
| Versioned schema, semantic validation, fixture and independent CLI | **PASS in repository.** PID 0.1.0, generated types, validator and both fixtures ship as source. CLI results above. External publication is blocked. [Schema reference](../schema.md) |
| Exact model, control map and guide player | **PASS in local tests and external C run.** Wrong suffix blocks Start. Explicit confirmation advances the guide. A mismatch stops it. D Chromium rerun passed (external reviewer). |
| Contributor editor produces a valid portable definition | **PASS in local regressions and prior external browser run.** Three-control, two-step authoring, ZIP round-trip and fresh-context preview are scripted. D Chromium rerun passed (external reviewer). |
| Unreviewed content cannot self-promote | **PASS.** Admission binds immutable content to the external registry index. Imported packages and edited copies remain unreviewed. |
| Published real guides have evidence, license, review scope and safe stop | **BLOCKED — awaiting owner device selection.** Zero real guides and zero real-device review records. Both demo scopes and sources are explicit. |
| Saved offline guide, incomplete/stale behavior | **PASS in worker/integration tests and external C browser run.** The reviewer verified interrupted download, airplane-mode emulation, stopped server, stale tab and resume. Offline freshness limitation is documented. |
| Keyboard/mobile/accessibility evidence or limits | **PASS for disclosure.** D DOM keyboard test passed. Previous external Chromium smoke and six viewport checks passed. D Chromium, manual screen reader, 200% browser zoom and real phone checks are outstanding. |
| Security regressions, input limits and privacy | **PASS in local suite.** New directory metadata and streamed copy checks passed alongside malformed archive, rendering and trust tests. [Privacy](../privacy.md) |
| Real device coverage and user outcomes reported honestly | **PASS for disclosure; field work BLOCKED.** No physical-device observation, participant sessions, contributor timings or demand findings. |
| README, contribution guide, license, security policy and demo | **PASS for local materials.** Local walkthrough, actual prior screenshot, architecture diagram, test commands, contributor workflow, review policy, licenses, changelog and known issues are present. Four D browser captures were taken by the external reviewer. [README](../../README.md) · [Changelog](../../CHANGELOG.md) |
| Authorized deployment and public release verified | **BLOCKED — no deployment authorized.** Local preview verified. No public URL, tag, push or published release. |

The roadmap defers QR sharing and Tamil content. The next independent check is the D Chromium smoke on a browser-capable host. Recruitment, exact real-device selection, contest rules, public branding and deployment remain owner decisions.

## External reviewer verification (Claude Code, 2026-12-01)

- lint, typecheck, `npm test` (104 passed, core branches 95.54%), validate:catalog and build: all exit 0.
- `npm run test:e2e` exits 0 on Chromium 159.0.8154.6. All of the following passed on this D tree:
  - the A smoke (0 axe violations in 6 states)
  - the B editor round trip
  - the C stopped-server and offline reload, interrupted save, exact label, resume, export, withdrawal and removal checks
  - the library (0 axe violations)
- The four D screenshots were captured into docs/screenshots/ (catalog, guide, editor, library), and the reviewer viewed them. An interim `panel-C.png` was removed, and the README, license notes and capture notes now point at `guide.png`.
- Secret and personal-data scan of tracked and untracked files (excluding the lockfile and the owner-supplied spec): no matches.
- Nit, not blocking: the library shows the storage quota in KiB (for example "10486551 KiB available"). It should use larger units.
- **Fixed 2026-12-03.** The library scales usage, quota and saved package sizes to B, KiB, MiB or GiB. The reported quota now displays as 10 GiB.

**Gate D: PASS for everything verifiable locally.** The "D browser gate" row above is now verified. Real devices, formative user tests, contest rules, the public name and deployment remain BLOCKED on owner action. No tag, push or deploy has been done.

## 2026-12-03 follow-up — open-tab updates and catalog categories

Claude Code, the external reviewer, reported that a tab on `8c76024` kept loading the old shell after a rebuild on the same origin. The new worker was installed and waiting, but ordinary reloads still showed the old catalog. The reviewer also found a printer filter with no matching device. Both issues surfaced in manual browser checks after a fresh-clone run passed all 109 unit tests and the Chromium 159 e2e suite with zero axe violations.

The app now announces a waiting build. Choosing **Reload** activates it and reloads the requesting tab once. Other tabs keep their current page until their reader chooses to reload. A public guide with saved progress returns paused and asks for the exact label and current state. The category filter now uses the categories in the compiled catalog.

On the first follow-up tree, the reviewer passed lint, typecheck, 115 tests, catalog validation and build. The browser smoke and its axe scans passed before the editor test stopped on an ambiguous status locator. The update scenario had yet to run. Both editor result assertions now target the editor's feedback element, so the update announcement can remain mounted. The update scenario also uses the guide's actual variant label. It checks the requesting tab's new bundle, guide resume, the passive tab's old bundle and search, and the new LG entry after that tab opts in.

| Check on the corrected tree | Local result |
| --- | --- |
| Lint and typecheck | PASS. Both exited 0. |
| Unit and DOM tests | PASS. 115 tests in 21 files, 95.54% core branch coverage. |
| Catalog and production build | PASS. Four packages validated. Initial shell 132.51 KiB gzip. |
| Two-build fixture and preview | PASS over loopback HTTP. The same port served `index-CR5dSy6b.js` without the LG alias and then `index-WZgzrvE6.js` with it. The worker revisions differed and each worker's integrity record matched its served bundle. Build A used a temporary directory. The normal preview serves build B from `apps/web/dist`. |
| Corrected Chromium e2e and axe rerun | Codex sandbox: BLOCKED (`spawn EPERM` at Chromium launch). External reviewer (Claude Code), 2026-12-03: **PASS** on Chromium 159. The editor round trip, same-origin A/B update, paused-guide resume, independent passive-tab reload, offline and withdrawal checks passed with 0 axe violations, including both update-banner scans. |

## Quick wins after external design review

**2026-12-03.** The owner approved four changes after the outside design review.

| Change | Verification in this run |
| --- | --- |
| Keep the screen on | Mocked guide sessions acquired the lock while awaiting confirmation, released it on pause, stop, completion and unmount, and reacquired it on visibility. Rejection, missing support and a late grant after unmount are covered. |
| Print a workflow sheet | The DOM test selected the LG workflow, invoked print and checked the header, footer, digest, warning and selected observation. The Chromium smoke now checks print media and one A4 page for each catalog device. Actual pagination and physical printing await review. |
| Stop help and local note | Validation and catalog tests reject missing or dangling evidence. The stopped view shows cited help or the generic message. Tests cover the displayed note, clipboard, text download and unreviewed local-preview digest. The mismatch transition is unchanged. |
| Keep saved guides | Mocked browser grants, denials, unsupported APIs and errors are covered. The library reads the grant on load. Only a successful user save can request persistence. |

Both fictional packages advance to 0.1.1. Their new digest prefixes are `3b25a0c4a6a2` (Practice Panel) and `127fe9c9cdac` (Practice Panel X). Links and saved progress for 0.1.0 do not silently switch editions. LG and Voltas remain unreviewed at their existing 0.1.0 pins. The LG evidence on record did not establish a device-specific mismatch response, and the official PDF could not be reopened in this run. The owner checklist records that question. The Voltas workflow still involves no button presses.

Lint, typecheck, all 149 tests in 26 files, catalog validation (four packages) and the production build exited 0. Core branch coverage was 96.31%. The initial shell was **138,207 bytes (134.97 KiB) gzip**, within the 250 KiB budget. The updated Chromium e2e suite awaits the external reviewer. No physical-device wake-lock, storage-retention or printer result is claimed.

**2026-12-04 · Print follow-up.** The external reviewer passed the Chromium and axe suite at `0b215fc` and found obscured LG labels and a cream background in the A4 PDF. The LG diagram now spans the printable width above its directory. The Voltas remote prints beside its directory at 132 mm tall. A geometry check at A4 content width found zero intersections between the 29 corner badges or with any mapped control. The extended Chromium check verifies white page backgrounds, badge placement and numbering, and one A4 page per device with background graphics enabled. PDF verification for this revision awaits the reviewer.

Lint, typecheck, all 149 tests, catalog validation (four packages) and build passed locally. The initial shell was 135.17 KiB gzip.

## 2026-12-04 · Home-screen installation

The owner reported that `27263a7` passed the external Chromium, axe and A4 print checks. This follow-up adds a standalone web app manifest and original panel icons. The browser handles installation. The app's navigation, copied links and update banner use the same routes in an installed window.

Lint, typecheck, all 151 tests in 27 files, validation of four catalog packages and the production build passed locally. Core branch coverage was 96.31%. The shell measured **154,893 bytes (151.26 KiB) gzip**, including 16,075 bytes for the manifest and all six icon files. The budget is 250 KiB.

A loopback preview under `/tools/panels/` served the manifest as `application/manifest+json`. All ten shell responses matched the worker’s SHA-256 records. The five PNGs contained only image header, pixel data and end chunks. The maskable icon's artwork fits inside the 204.8 px safe radius.

The worker harness served the active revision's manifest and artwork offline while another revision waited. The new Chromium e2e checks installability through CDP, inspects the scoped shell cache and reloads offline. That browser run awaits the external reviewer. Installation from an Android, iPhone or desktop home screen has not been manually verified for this revision.

## UX batch after external site review

**2026-12-05.** The external reviewer passed the full installability and Chromium suite at `8325c2f`. In a separate desktop and 375 × 812 review, they found missing catalog images in a tab with a waiting update. Direct requests for the same images returned HTTP 200.

The old package route awaited a Cache Storage read before contacting the network. A rejected read ended the image request there. The image component then kept showing its failure message. The worker harness reproduced that failure. The reviewer's status-0 trace did not identify the browser exception in their tab. The active worker now uses its verified saved copy when available and can fetch the image directly from the same origin, checking the bytes against its own build. A waiting update or a return to the tab also gives failed thumbnails another chance to load.

A local production preview under `/tools/panels/` served all four images through the generated worker's fetch handler in Node. Both demo PNGs decoded at 1200 × 600, the washer at 1200 × 470 and the remote at 680 × 1480. The harness also checked a saved image offline and rejected changed network bytes.

Appliances appear before the fictional practice group. On a detail page the first guide link or lock explanation follows the device identity. An unreviewed panel can be inspected, printed or saved offline. Its guide deep link explains the required device check and offers no Start control. On phones, native disclosures keep the directory and evidence within reach without putting them ahead of the guide.

Lint, typecheck, all **156 tests in 27 files**, catalog validation (four packages) and the production build exited 0. Core branch coverage was 96.31%. The shell measured **156,156 bytes (152.50 KiB) gzip** against the 250 KiB limit.

Chromium and axe verification for this batch awaits external review. The browser checks cover decoded thumbnails with a waiting build, phone layout and focus, keyboard disclosure toggling, and light and dark catalog scans. A tab still controlled by an earlier worker picks up the routing fix when the user activates the update with **Reload**.
