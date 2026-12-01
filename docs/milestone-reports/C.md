# Milestone C — catalog and offline library

The local build contains two fictional fixtures, Practice Panel (Studio 01) and Practice Panel X (Studio 01-X). The external Chromium run failed on offline reload. The worker fix awaits browser verification. Real-device coverage is blocked pending owner selection.

## Acceptance gate C

| Section 13 item | Result | Evidence |
| --- | --- | --- |
| Static catalog generated only from valid packages | PASS | The compiler validated both directories, decoded their panel images and matched the package digests to the registry pins. Tests rejected duplicate identities, missing review records, changed content and invalid attribution. The production preview served both packages with their pinned digests. |
| Exact-model mismatch handled | PASS | Search matched manufacturer, model and aliases offline. Category filters and empty results passed. Entering Practice Panel for the X model kept Start disabled. A wrong variant also failed the identity check. An unknown version kept its original URL and offered catalog and contribution links. |
| Two reviewed real-model definitions with source evidence and review scope | **BLOCKED — awaiting owner device selection** | Both fixtures are labeled fictional. The registry review index is empty. Physical observations, real-device rights and independent reviews remain outstanding. |
| Saved guide works offline | **FAIL in external review; fix awaiting Chromium rerun** | Claude Code observed a network error on reload after a verified save. The DOM integration test resumed at step two with zero fetch calls. The revised worker harness passes reload, network failure and revision-change cases. |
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

**Gate C: PASS, except the real-device item.** Real-device coverage remains BLOCKED pending the owner's device selection.
