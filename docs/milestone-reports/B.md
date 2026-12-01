# Milestone B · Local authoring and portable packages

**The editor and bounded ZIP exchange are implemented. Gate B awaits the fresh-browser walkthrough.** All five requested checks passed on the working tree based on 88c67fa. Playwright found the installed Chromium executable, but Windows rejected the launch before any browser assertions ran.

## Acceptance gates

| Section 13 item | Result | Evidence and limits |
| --- | --- | --- |
| Author, validate and export three controls and two steps | PASS in editor integration | A React test started from a blank draft, filled identity and evidence, imported an image, mapped three controls, authored two steps, validated and exported the ZIP. It also saved the package to an IndexedDB test implementation and rejected a conflicting save. |
| Import into a clean browser and render equivalently | FAIL to verify in Chromium | A fresh React mount with empty test storage imported the exported ZIP, reproduced the digest and three hotspots, and completed both steps in the shared guide. The independent package round-trip preserved the fixture manifest, attribution and image bytes. The clean Chromium context remains unverified. |
| Every local import shows unreviewed | PASS | Import assigned Unreviewed and the integration test observed it on the preview. A manifest with a self-asserted review field failed schema validation. |
| Edits cannot inherit verification | PASS | A test-only digest-bound review appeared on the catalog detail page. Opening its local copy and editing its model produced Draft · Unreviewed. The version in the registry stayed separate. |
| Geometry remains correct on resize | PASS in coordinate tests | The same pointer drag and handle resize produced the expected normalized rectangle at simulated surface widths of 320 and 1200 pixels. Arrow movement, Shift-arrow resize, numeric inputs and boundary rounding were exercised. Actual rendered alignment at 375 and 1280 pixels is part of the pending browser test. |
| Invalid packages give actionable errors | PASS | Tests rejected traversal, absolute paths, duplicate entries, symlinks, unexpected or absent files, wrong signatures, oversized files, excessive entry count, cumulative expanded bytes, invalid ZIP data, changed checksums and review spoofing. The UI test imported a malformed ZIP and observed a code, path and correction. |
| Private images stay local | PASS in implementation and integration checks | The editor reads local files, re-encodes pixels, previews through blob URLs and stores drafts in IndexedDB. The blank-draft integration test made zero fetch calls. Its JPEG input contained metadata and the resulting PNG had no EXIF. The Playwright test also checks browser requests when it can run. |

## Commands run

| Command | Exit | Actual result |
| --- | --- | --- |
| npm run lint | 0 | ESLint completed with zero warnings. |
| npm run typecheck | 0 | Generated schema types matched, the catalog compiler accepted one package and strict TypeScript passed. |
| npm test | 0 | **75 tests passed in 14 files**, with no skips. Core branch coverage was 94.73% (108/114). |
| npm run validate:catalog | 0 | Validated 1 catalog package(s). |
| npm run build | 0 | Vite 8.4.0 transformed 195 modules. The build measured **75,818 gzip bytes (74.04 KiB)** for the initial HTML and statically loaded JS/CSS, against the 250 KiB limit. The editor JS and CSS are separate dynamic assets. |
| npm run test:e2e | 1 | Chromium headless shell build 1255 failed at launch with `spawn EPERM`. No Milestone B axe results or browser screenshots were produced. |
| npm audit | 0 | Found 0 vulnerabilities. |

An in-place npm ci encountered EPERM while removing a native Rolldown binding. npm install restored the workspace dependencies. An isolated source copy then ran npm ci successfully (234 packages added, 240 audited) and built successfully. A separate loopback production-preview probe returned HTTP 200 for the HTML shell, shell JS, lazy editor JS and the fixture PNG.

## Implementation and review

The editor is available at **#/editor**. Its identity and source forms, panel mapper, workflow editor and local storage live under apps/web/src/editor/. Package validation uses the existing schema and semantic validator. Preview reuses Panel and Guide. A named draft saves its manifest, attribution and images atomically, with a revision check for concurrent edits. Copying from the catalog verifies the source digest before opening a draft.

The directory reader and ZIP exchange share canonical serialization and SHA-256 hashing. The archive reader checks both declared sizes and each arriving chunk against file and package budgets. It extracts only into memory. The editor writes a ZIP with a digest comment and rechecks the package on export. The CLI fixture digest remained unchanged. The archive format and limits are documented in [the schema notes](../schema.md#zip-exchange-in-milestone-b).

The first-time contributor walkthrough and keyboard controls were exercised in DOM tests. These tests use sharp for actual image decoding and encoding, a canvas adapter, and fake-indexeddb for browser storage. The native canvas, IndexedDB, download interaction, reflow and axe checks are in tests/e2e/editor.ts, invoked by npm run test:e2e. Screen-reader use, visual inspection in Chromium and independent contributor authoring remain unverified for B.

The registry still contains only the fictional fixture. The reviewer owns the local commit and the decision to advance beyond B.

## External reviewer verification (Claude Code, 2026-12-01)

The reviewer ran these outside the Codex sandbox on the same working tree.

- `npm run lint`, `npm run typecheck`, `npm test` (75 passed), `npm run validate:catalog` and `npm run build` all exited 0. The initial shell is 75,818 bytes gzip.
- `npm run test:e2e` exited 0 on Chromium 159.0.8154.6:
  - Milestone A smoke: 0 axe violations in all 6 states.
  - Milestone B editor: authored 3 controls and 2 steps, restored the IndexedDB draft, and completed a ZIP round trip in a fresh context with a matching digest. Geometry, guide, local-only requests and axe all passed.
- The reviewer opened `#/editor` in a browser and confirmed it loads lazily and shows "Draft · Unreviewed".
- The reviewer read `packages/package-io/archive.ts`. It uses a strict asset-path allowlist, per-entry and total expanded limits enforced during streaming, and rejects duplicates, symlinks, directories, encrypted entries and zip64 archives.

**Gate B: PASS.** The import into a clean browser, previously marked unverified, is now verified by the e2e run above. Screen-reader testing and authoring by an independent contributor remain unverified.
