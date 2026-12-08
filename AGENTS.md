# Working in Physical Interface Kit

Use Node 24 and npm workspaces. Read sections 0, 13 and 20 of docs/product-spec.md and the brief for the current pull request. Work on one pull request per run. Preserve the supplied spec. Ask the owner before external publication or destructive actions. Push, tag or deploy only with the owner's approval. The public repository deploys to GitHub Pages from main. Main is protected. Changes arrive only through a pull request after the `verify` check passes.

Use npm ci, npm run lint, npm run typecheck, npm test, npm run validate:catalog, npm run build and npm run test:e2e. Install Chromium with npx playwright install chromium. Start interactive development with npm run dev.

Keep packages/schema authoritative, reducers pure, and package input untrusted. Write failure cases before fixes. Use original or permitted media and record attribution. Real guidance requires exact identity, evidence and trusted review. Mismatch stops the guide. Never infer observations, operate equipment or publish a self-asserted badge.

Record actual command results, review limitations and gate outcomes in your final message and the pull request description. The reports in docs/milestone-reports stay as the record of Milestones A–D. Inspect the UI and complete a keyboard walkthrough. Do not invent sources, devices, user feedback or test results.

Leave changes uncommitted. Do not commit, push, tag or merge. The reviewer commits after review, pushes the branch and opens the pull request. The owner approves each merge into main.

## Model and effort by task

| Task | Model · effort |
| --- | --- |
| Docs and wording | `gpt-6.2-sol` · medium |
| Contained features with tests | `gpt-6.2-sol` · high |
| Risky code (offline storage, service worker, guide engine, review records, safety text, point-and-find maths) | `gpt-6.2-astra` · high |
| Picture checks | `gpt-6.1-terra` · medium |

Each pull request states its model, effort and reason.
