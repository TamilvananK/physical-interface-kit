# Codex Evidence Pack

**Project:** Physical Interface Kit. It turns an appliance's real control panel into a step-by-step guide that you can check, print and use offline.
**Repository:** https://github.com/TamilvananK/physical-interface-kit
**Live app:** https://tamilvanank.github.io/physical-interface-kit/
**Built:** 2026-12-01 to 2026-12-06 · solo entry (TamilvananK)

## Models and how they were used

| Role | Model and setting | What it did |
| --- | --- | --- |
| **Builder** | **Codex CLI, `gpt-6.2-astra`, reasoning effort `high`**, sandbox `workspace-write` | Wrote the code, tests and docs for every milestone and feature batch, using one resumed Codex session. It ran lint, typecheck, unit tests, catalog validation and the build inside its sandbox. |
| **Reviewer** | **Claude Code, Claude Opus 5.5** | Reviewed every Codex diff and ran the full check suite, including the Playwright browser tests that Codex's sandbox cannot launch. It checked the UI in a browser at desktop and phone sizes before each batch was accepted. It also made the four commits listed under "Commits not built by Codex". |
| **Outside design review** | Google AI Studio chat | Critiqued reliability and suggested features once, mid-project. The useful points became Codex briefs. |
| **Human owner** | TamilvananK | Chose the devices, supplied the product spec and device photos, approved every push, and checked both real devices against their checklists. |

### Why this split

- **High effort for building.** The work is schema validation, a pure guide state engine, offline storage with digest checks, and a service worker. Mistakes there are subtle, so the builder ran on `high` throughout.
- **A second model reviewed.** The builder didn't grade its own work. Each batch was accepted only after the other model re-ran every check and opened the UI itself.
- **What happened at usage limits.** When Codex hit its usage limit, work waited for the reset and then resumed in the same Codex session (2026-12-04, 2026-12-05). On 2026-12-06, the deadline was too close to wait about three hours, so Claude Code made the review-unlock change directly. It's commit `eab7600`, described below.

## Lifecycle stages

These are the challenge's eight stages: Understand, Plan, Build, Test, Review, Document, Ship and Automate.

| # | Stage | What was done | Model and setting | Evidence |
| --- | --- | --- | --- | --- |
| 1 | **Understand** | Product spec, the user problem, a review of existing products, and a safety policy for real-device guidance. | Owner spec; Codex `high` for the research docs | `docs/product-spec.md`, `docs/research/competitive-gap.md`, `docs/verification-policy.md` |
| 2 | **Plan** | Implementation plan in four milestones (A–D), architecture decision records, the device-panel schema (PID 0.1, JSON Schema 2020-12) and the architecture, including where the trust boundary sits. | Codex `high` | `docs/implementation-plan.md`, `docs/adr/`, `packages/schema/`, `docs/architecture.md` |
| 3 | **Build** | Milestones A–D, the real LG and Voltas packages, update banner, print sheet, mismatch help, installable app, and the UX batch. | Codex `high` | Commits `97ae2f3` to `ba9520a`, each marked "Built by Codex (gpt-6.2-astra, high)" |
| 4 | **Test** | Unit and DOM tests (Vitest), browser tests (Playwright) including keyboard, phone, offline, update and print, and accessibility scans (axe). | Codex wrote the tests; Claude Code ran the browser tests | `tests/`, `docs/milestone-reports/` |
| 5 | **Review** | Cross-model review of every batch, the outside design review, and the owner's device checks on the real washer and remote. | Claude Code; AI Studio; owner | `docs/research/release-review.md`, `docs/research/device-review-*.md`, `registry/reviews/index.json` |
| 6 | **Document** | README, AGENTS.md, architecture diagram, schema reference, contributor guide, accessibility, privacy and licence notes, changelog, and a report for each milestone. | Codex `high`; owner approved | `README.md`, `AGENTS.md`, `docs/`, `CHANGELOG.md` |
| 7 | **Ship** | Public GitHub repository and GitHub Pages deployment. | Owner approved every push; Claude Code wrote the Pages workflow | `.github/workflows/pages.yml`, the live URL above |
| 8 | **Automate** | Checks on every push and pull request, catalog validation, a shell-size budget, and automatic Pages deploys. | Codex `high` (CI); Claude Code (Pages) | `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, `tests/shell-size.mjs` |

## Commits not built by Codex

These commits were made by Claude Code. Every other commit was built by Codex and reviewed by Claude Code.

| Commit | Change |
| --- | --- |
| `2082d70` | Docs: repointed a README screenshot and refreshed the D report. |
| `9188c7d` | Recorded the owner's answers in the two device checklists. |
| `eab7600` | Bound the owner's reviews to the LG and Voltas packages, showed reviewer, date and scope in the UI, and updated tests and docs. Codex was at its usage limit. |
| `f2e57b6` | GitHub Pages deploy workflow. |

## Results at submission

- 159 unit and DOM tests and the full Chromium browser suite pass. The axe scans report 0 accessibility violations.
- The initial download is 153.13 KiB gzipped, against a 250 KiB budget.
- Four catalog packages validate: two fictional practice panels, the LG T65SKSF4Z washer, and the remote for the Voltas 183INV CAN. The two real devices were checked by the owner on the real devices. The Voltas check covers finding buttons only, because no official manual exists.
