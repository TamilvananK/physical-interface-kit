# Milestone C — catalog and offline library

The original C build contained two fictional Practice Panel variants. Claude Code verified the offline reload fix on Chromium at commit 66c734f. The current catalog also lists the LG washer and the Voltas remote as unreviewed contributor previews.

## Acceptance gate C

| Section 13 item | Result | Evidence |
| --- | --- | --- |
| Static catalog generated only from valid packages | PASS | The compiler validated both directories, decoded their panel images and matched the package digests to the registry pins. Tests rejected duplicate identities, missing review records, changed content and invalid attribution. The production preview served both packages with their pinned digests. |
| Exact-model mismatch handled | PASS | Search matched manufacturer, model and aliases offline. Category filters and empty results passed. Entering Practice Panel for the X model kept Start disabled. A wrong variant also failed the identity check. An unknown version kept its original URL and offered catalog and contribution links. |
| Two reviewed real-model definitions with source evidence and review scope | **BLOCKED.** LG T65SKSF4Z: authored from the manufacturer manual, UNREVIEWED, awaiting owner device check. Voltas 183INV CAN: authored from owner photo, labels only, UNREVIEWED, awaiting owner device check. | LG has two contributor workflows. Voltas has one identification workflow. Neither model has a trusted review record. |
| Saved guide works offline | **PASS after external Chromium retest** | Claude Code reproduced the original error, then verified both stopped-server reload and stale-tab recovery after the worker fix. See the dated retest below. |
| Incomplete downloads fail safely | **PASS, including external Chromium review** | Claude Code confirmed that the interrupted download stayed out of the library and the retry reached “Verified and saved offline.” Local tests also cover quota failure, a corrupt cache write, eviction, repair and deletion. |
| No unreviewed item presented as safe real instructions | PASS | The compiler refused a non-demo test package without independent review. The public renderer blocked a direct guide link with no matching review. The editor import and review-reset regression tests passed. Online starts rechecked the withdrawal list, failed closed on malformed data, and blocked a newly withdrawn version. |

## External review and offline reload fix

Claude Code ran lint, typecheck, tests (95 passed, 95.54% core branch coverage), catalog validation and the production build (127.79 KiB gzip) outside the sandbox. All five exited 0. In Chromium 159, `npm run test:e2e` failed with `page.reload: net::ERR_INTERNET_DISCONNECTED` immediately after `context.setOffline(true)`.

The reviewer also stopped the preview server manually. A fresh origin on port 4174 served `/?x=1#/` and reloaded successfully. On port 4173, a tab previously used with Milestone B had a controller, a matching revision cache and a successful save, but reloading produced Chrome’s network error page.

The original worker compared a raw URL suffix after splitting on `?`. A hash-only guide URL could miss the app-document branch, while the query in the successful example removed the fragment from the comparison. A separate early return bypassed all `no-store` requests, including navigations. Activation deleted every previous shell cache, leaving no fallback for a missing file or a tab still requesting an older hashed asset. These paths were reproducible in the harness. The reviewer’s trace did not capture the fetch event’s URL or cache mode.

The worker now routes navigations by pathname, serves the complete cached app document across reload modes, and falls back to it when an in-scope navigation loses the network. Installation checks the build’s integrity hashes for HTML, JS and CSS. Activation retains a complete prior shell and its assets. The Playwright suite keeps offline emulation and separately closes a real preview server before calling `location.reload()`. Both scenarios assert that the document came from the service worker. [Worker regressions](../../packages/core/tests/worker.test.ts) · [Browser scenarios](../../tests/e2e/offline.ts)

## Commands and measurements

Node 24.22.1 on Windows, working tree based on `2c988d0`. After the worker fix, I reran lint, typecheck, tests, catalog validation and the production build. All five exited 0. The local browser rerun stopped at Chromium launch.

| Command | Exit | Actual result |
| --- | ---: | --- |
| `npm ci` | 0 | Clean install in an isolated workspace copy using the repository lockfile. Added 234 packages, audited 240, reported 0 vulnerabilities. |
| `npm run lint` | 0 | ESLint completed with zero warnings. |
| `npm run typecheck` | 0 | Generated types matched the schema, two catalog packages compiled, and strict TypeScript passed. |
| `npm test` | 0 | **102 tests passed in 19 files**, including eight worker tests. Core branch coverage was **95.54% (150/157)**, including **95.34%** in the guide reducer and **100%** in the semantic validator. |
| `npm run validate:catalog` | 0 | Validated 2 catalog packages. |
| `npm run build` | 0 | Vite transformed 204 modules. The production build emitted the scoped worker, withdrawal feed, both versioned packages and a separate editor chunk. The initial shell measured **130,859 gzip bytes (127.79 KiB)** against the 250 KiB limit. |
| `npx playwright install chromium` | 1 | Windows denied creation of the Playwright directory lock under LocalAppData. Chromium headless shell build 1255 was already present. |
| `npm run test:e2e` | 1 | Playwright failed at `browserType.launch: spawn EPERM`. This run produced no Chromium assertions, axe results or browser screenshots. |

After the fix, a Node VM ran the emitted worker with in-memory Cache Storage. It fetched the integrity-checked shell from a real loopback production preview. After the server closed, a direct network fetch failed and the worker returned the cached HTML for a hash-only guide URL, the reviewer’s query URL and a failed in-scope navigation. The cached JS and CSS also loaded under `no-store`.

The earlier production-preview probe returned HTTP 200 for the worker, its shell resources, the withdrawal list and all six package files. SHA-256 verification over the downloaded files matched both entries in [the demo digest registry](../../registry/demo-digests.json).

## Review notes

The public viewer requires an exact model and variant before starting or resuming. Its share link contains the public versioned route. Removing a version from **Library** deletes the saved package and its workflow progress. An archived digest that no longer matches the catalog remains available for verified export and removal. The worker bypasses its caches for withdrawal checks. Disconnected copies display a freshness warning. [Offline storage and session handling](../privacy.md) · [Registry records](../../registry/reviews/README.md)

The DOM keyboard walkthrough passed. I inspected the X fixture image and checked its printed model and variant against the manifest. Phone use, screen-reader use, visual inspection of the running C interface, and browser enforcement of the production content policy remain unverified. The next review run is `npm run build` followed by `npm run test:e2e` on a host that can launch Chromium. The C browser scenario covers a broken download, offline reload, model mismatch, resume, ZIP export, withdrawal and deletion at a 375-pixel viewport. [Playwright scenario](../../tests/e2e/offline.ts)

## External reviewer verification after the offline fix (Claude Code, 2026-12-01)

- lint, typecheck, `npm test` (102 passed, core branches 95.54%), validate:catalog and build: all exit 0.
- `npm run test:e2e` exits 0 on Chromium 159.0.8154.6. All A and B checks pass. In addition:
  - The hash-route document and saved panel reloaded after the preview server stopped.
  - Interrupted save, offline reload, exact label, resume, export, withdrawal and removal passed.
  - Local library: 0 axe violations.
- Manual retest of the earlier failure case. A Chromium tab had been controlled by the previous worker build. After loading the new build, the new and previous shell revisions were both retained. With the preview server stopped, `location.reload()` rendered the device page and its saved panel image offline, showing the "Withdrawal check unavailable" notice.

**Gate C at the external retest: PASS, except the real-device item.** Device selection was pending at that review.

## Selected-device follow-up · 2026-12-02

**LG T65SKSF4Z — authored from the manual, UNREVIEWED, awaiting owner device check.** LG India lists the English *Owner’s Manual — Washing Machine* (MFL68486525 Rev.01_150722) for this exact model. It covers the T65SK family. Pages 12, 16, 17 and 31 support selection feedback, the representative panel, Normal and the model-family features. The owner’s washer dates to 2021 and this manual revision dates to 2022. The original 1200 × 470 diagram is approximate. The checklist covers seven controls and all seven steps across two workflows. Setup ends before Start/Pause. [LG India support](https://www.lg.com/in/support/product-support/cs-T65SKSF4Z.ASFQEIL/) · [Manufacturer PDF](https://gscs-b2c.lge.com/open/downloadFile?fileId=gydHNnVnVWJSha0dn5Q) · [Owner checklist](../research/device-review-lg.t65sksf4z.md)

**Voltas 183INV CAN at the initial intake (before the owner supplied photos).** The owner selected product code 4504114 and its supplied remote. The manufacturer’s public support and search results did not establish an official manual for that exact combination. Authoring stopped there until the owner supplied the remote code and authorized the photo-only scope documented below. [Source search and open items](../research/device-review-voltas.183inv-can.md)

Search for “LG 6.5 kg top load” to inspect the washer. The catalog labels it **Unreviewed**. A separate contributor-preview digest pin permits inspection in the editor. The public guide route remains blocked and the detail page offers no offline session download. Contributor preview requires the exact model and variant before Start. No review record was added. Both physical and manual check columns remain blank for the owner.

| Local command | Exit | Result |
| --- | ---: | --- |
| `npm run lint` | 0 | ESLint passed with zero warnings. |
| `npm run typecheck` | 0 | Generated declarations and strict TypeScript passed. |
| `npm test` | 0 | 107 tests passed in 19 files. Core branches 95.54%. The DOM keyboard walkthrough passed. Regressions cover the preview pin, alias search, blocked public route and exact model in contributor preview. |
| `npm run validate:catalog` | 0 | Three packages validated: two fictional demos and the LG contributor preview. |
| `npm run build` | 0 | Initial shell 133,298 gzip bytes (130.17 KiB). |
| `npm run test:e2e` | 1 | Chromium launch failed with `spawn EPERM` before browser assertions. No browser walkthrough of the new preview was verified here. |

A separate clean source copy installed from the lockfile with `npm ci` (234 packages added, exit 0). Lint, typecheck, all 107 tests, catalog validation and the production build also passed there.

### External reviewer verification (Claude Code, 2026-12-02)

- Outside the sandbox, all of these exited 0: lint, typecheck, test (107 passed), validate:catalog, build (shell 130.17 KiB gzip) and `npm run test:e2e` on Chromium 159. The e2e covered the catalog, guide, editor and offline suites, with 0 axe violations. The existing e2e does not open the LG contributor preview; that path is covered by unit tests only.
- I inspected the LG diagram. It is original, carries no logos and is labelled approximate. The catalog status is Unreviewed, the warning shows, the setup workflow ends before Start/Pause and no review record exists.
- The LG manual PDF downloaded from the cited LG URL (about 20 MB). Its text layer is empty and I could not render its pages here, so the cited page numbers and claims are **not independently verified** by the reviewer. The owner checklist's "matches manual?" column covers this.
- I accept the Voltas block. No retailer or other-model source was used.


## Voltas remote follow-up · 2026-12-02

**Voltas 183INV CAN (4504114): authored from owner photo, labels only, UNREVIEWED, awaiting owner device check.** The catalog alias “Voltas 1.5 ton inverter AC” opens the entry for the supplied remote. Contributor preview requires the exact model **183INV CAN** and remote code **PUS000EF036U**. The catalog pins the draft digest separately from the review index. No device or manual review has been recorded.

The original 680 × 1480 PNG maps the LCD and 17 keys. Its caption marks the layout approximate and the LCD reading illustrative. Each of the six steps asks the reader to identify one row without pressing anything. Every control and step cites the same front-photo observation dated 2026-12-02. A mismatch stops the workflow. The owner checklist has 24 rows and retains the reviewer’s photo notes. The Cool-mode workflow remains open pending an official manual. [Owner checklist](../research/device-review-voltas.183inv-can.md) · [Drawing and source rights](../../registry/devices/voltas.183inv-can/0.1.0/ATTRIBUTION.md)

Lint, typecheck, tests, catalog validation and build each exited 0. Vitest passed **108 tests in 19 files** with **95.54% core branch coverage**. Four packages validated. The production shell measured **134,948 gzip bytes (131.79 KiB)**. The catalog interaction test found the Voltas alias, showed the Unreviewed label and blocked a direct public guide link. A separate check accepted the exact model and remote code and rejected the alias as a model and a truncated remote code. The DOM keyboard walkthrough passed. Playwright exited 1 before assertions because Chromium launch returned `spawn EPERM`.

### External reviewer verification, Voltas (Claude Code, 2026-12-02)

- Outside the sandbox, all of these exited 0: lint, typecheck, test (108 passed), validate:catalog, build (shell 131.79 KiB gzip) and `npm run test:e2e` on Chromium 159, with 0 axe violations. The e2e does not open the Voltas preview.
- I compared the diagram with the owner's front photo. It is original, has the same labels and row order, and carries no logo. The owner photo is not in the repo, and the label's serial line appears nowhere in it.
- The single source is a device-observation. The descriptions name printed labels only, and every step reads "press nothing" and stops on mismatch.
