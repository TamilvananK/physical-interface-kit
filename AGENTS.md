# Working in Physical Interface Kit

Use Node 24 and npm workspaces. Read sections 0, 13 and 20 of docs/product-spec.md and the brief for the current pull request. Keep one topic per pull request. Preserve the supplied spec.

Main is protected. Changes arrive only through a pull request after the `verify` check passes, and every merge deploys the public app to GitHub Pages. Work on a side branch. The owner agreed on 2026-12-08 that side branches may be pushed without asking. Ask the owner before each merge into main, each tag, any other publication and any destructive action.

Keep the repository, docs/codex-evidence.md on main and the live app at their current addresses. The contest form links to all three.

Use npm ci, npm run lint, npm run typecheck, npm test, npm run validate:catalog, npm run build and npm run test:e2e. Install Chromium with npx playwright install chromium. Start interactive development with npm run dev. npm run test:live checks the published app, so it sees a change only after the merge.

Keep packages/schema authoritative, reducers pure, and package input untrusted. Write failure cases before fixes. Use original or permitted media and record attribution. Real guidance requires exact identity, evidence and trusted review. Mismatch stops the guide. Never infer observations, operate equipment or publish a self-asserted badge. To add a real device, follow [map-a-device](.agents/skills/map-a-device/SKILL.md).

Record actual command results, review limitations and gate outcomes in your final message and the pull request description. The reports in docs/milestone-reports stay as the record of Milestones A–D. Inspect the UI and complete a keyboard walkthrough. Do not invent sources, devices, user feedback or test results.

## Model and effort by task

| Task | Model · effort |
| --- | --- |
| Docs and wording | `gpt-6.2-sol` · medium |
| Contained features with tests | `gpt-6.2-sol` · high |
| Risky code (offline storage, service worker, guide engine, review records, safety text, point-and-find maths) | `gpt-6.2-astra` · high |
| Picture checks | `gpt-6.1-terra` · medium |

These are the Codex settings used for pull requests 1 and 2. On 2026-12-23 the owner's Codex account no longer accepted the planned models, so Claude Code (Claude Opus 5.6) builds from then on. Each pull request says which model built it and why.
