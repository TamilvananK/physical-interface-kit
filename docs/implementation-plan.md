# Physical Interface Kit implementation plan

The starting tree contains docs/product-spec.md and an unborn main branch. Git reports no remotes. The owner identifies the host as Windows 11. Local probes returned Node v24.22.1, npm 11.19.1 and Git 2.55.0.windows.5. No prior app or repository instructions were present.

A guest should be able to identify a control from its location, read the evidence for its meaning, and confirm an observation one step at a time. A contributor should be able to validate that same description outside the app. The differentiation hypothesis is that exact-model identity, evidence and explicit confirmation can travel together between independently implemented consumers. Verify reuse with the CLI and viewer now and a second author in B. Comparisons and gaps are in [competitive research](research/competitive-gap.md).

## Work and dependencies

- [x] A1, day 1. Record source checks, owner constraints and the six ADRs. Decisions apply before choosing dependencies.
- [x] A2, days 2–3. Define the strict format in packages/schema and draw original raster artwork for registry/devices. Write failing corruption cases first. Use Ajv plus reference, graph, locale, bounds and filesystem checks. Make packages/catalog-tools consume the same validator as the catalog generator.
- [x] A3, days 4–5. Exercise rejected, interrupted and completed sessions in packages/core before implementing the reducer. Bind event handling to package identity. Check coordinate transforms at multiple aspect ratios. Render controls as both hotspots and a keyboard list.
- [ ] A4, days 6–7. Connect the generated catalog, package details and guide in apps/web. Exercise explicit confirmation, mismatch, restart, pause and keyboard completion in tests/e2e. Review mobile screenshots and axe results in production preview. Report every gate in docs/milestone-reports/A.md.
- [ ] B, days 8–14, after external review of A. Editor and drafts depend on the schema/renderer. Exercise numeric and drag mapping, author three controls/two steps, export, import into a clean browser, reject unsafe media and verify edits lose trusted status.
- [ ] C, days 15–21, after B. Build search, versioned library and verified offline storage. Exercise loss of network, interruption, stale links and variant mismatch. **Two reviewed real models blocked: awaiting owner device selection.** Hardware, rights and reviewers remain unidentified.
- [ ] D, days 22–30, after C review. Test with consenting users and contributors, record measured outcomes or recruitment blockers, run accessibility/security/performance review and reproduce a local release. Public name clearance and actual contest rules are outstanding.

Each day represents roughly 2–3 focused hours in the spec's estimate. Reduce optional languages, sharing and AI features before changing safety gates.

## Verification sequence

Run these commands from the root on Node 24. On Windows use npm.cmd if script policy requires it.

```sh
npm install
npm ci
npm run lint
npm run typecheck
npm test
npm run validate:catalog
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

A passes when a clean dependency install builds, the real fixture validates, broken references and cyclic graphs fail with stable field errors, the demo label persists, confirmation is mandatory, mismatch stops progress, and a keyboard user finishes. Inspect that steps come only from the manifest. Require executable tests, CI configuration and documented assumptions. Target at least 85% branch coverage separately on reducer and semantic validator. Inspect screenshots at 320, 360, 390, 768, 1280 and 1440 CSS pixels. A browser accessibility scan cannot establish assistive-technology user experience.

## Owner decisions and risks

One local commit per milestone or subsequent review round. Stop after A for the owner's external reviewer. Keep the internal name physical-interface-kit. Apache-2.0 covers code and CC BY 4.0 covers original content. The owner has authorized local A–D implementation only. Remote, deployment, accounts, paid inference and telemetry are outside scope. Contest submission is blocked until official rules arrive. Device selection, physical access, rights, review maintainers, final branding and any public action need owner input. Pinning identity prevents wrong-version substitutions. Keeping observations explicit limits what the app can claim about a panel. Reject untrusted packages before they reach the public catalog.
