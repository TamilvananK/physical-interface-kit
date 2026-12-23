# Codex Evidence Pack

- **Project:** Physical Interface Kit. It turns an appliance's real control panel into a step-by-step guide that you can check, print and use offline.
- **Repository:** https://github.com/TamilvananK/physical-interface-kit
- **Live app:** https://tamilvanank.github.io/physical-interface-kit/
- **Built:** 2026-12-01 to 2026-12-06 · solo entry (TamilvananK)
- **Submitted:** 2026-12-06, tag [v0.1.0](https://github.com/TamilvananK/physical-interface-kit/releases/tag/v0.1.0)

**Codex built the entry, v0.1.0.** Claude Code reviewed it and made the [seven commits](#commits-not-built-by-codex) listed below. This page describes the entry first, down to [Results at submission](#results-at-submission). Later work is under [After submission](#after-submission), with the model that built each part. Since 2026-12-23 that is Claude Code.

## Where to look

| What the contest scores | Where to find it here |
| --- | --- |
| Lifecycle Coverage and Depth | [Lifecycle stages](#lifecycle-stages), with the files behind each stage |
| Codex Capability Use and Fit | [Codex capabilities used](#codex-capabilities-used) |
| Model and Reasoning-Effort Discipline | [Why this split](#why-this-split) for the entry, the [table in AGENTS.md](../AGENTS.md#model-and-effort-by-task) that set model and effort for pull requests 1 and 2, and the model and effort of [each later pull request](#after-submission) |
| Working Result and Engineering Craft | The [live app](https://tamilvanank.github.io/physical-interface-kit/), the [results at submission](#results-at-submission) and the [results on 2026-12-23](#results-on-2026-12-23) |
| Problem Worth Solving and Originality | The [product vision](product-spec.md#1-product-vision), and [what already existed](research/competitive-gap.md) |

## Models and how they were used

| Role | Model and setting | What it did |
| --- | --- | --- |
| **Builder** | **Codex CLI, `gpt-6.2-astra`, reasoning effort `high`**, sandbox `workspace-write` | Wrote the code, tests and docs for the milestone and feature batches, using one resumed Codex session from Milestone A through the 2026-12-05 follow-ups. It ran lint, typecheck, unit tests, catalog validation and the build inside its sandbox. Pull requests 1 and 2, after the submission, each used a fresh session. See [After submission](#after-submission). |
| **Reviewer** | **Claude Code, Claude Opus 5.5** | Reviewed every Codex diff and ran the full check suite, including the Playwright browser tests that Codex's sandbox cannot launch. It checked the UI in a browser at desktop and phone sizes before each batch was accepted. It also made the seven commits listed under "Commits not built by Codex". |
| **Outside design review** | Google AI Studio chat | Critiqued reliability and suggested features once, mid-project. The useful points became Codex briefs. |
| **Human owner** | TamilvananK | Chose the devices, supplied the product spec and device photos, approved every push, and checked both real devices against their checklists. |

### Why this split

- **High effort for building.** The work is schema validation, a pure guide state engine, offline storage with digest checks, and a service worker. Mistakes there are subtle, so the builder ran on `high` throughout.
- **A second model reviewed.** The builder didn't grade its own work. Each batch was accepted only after the other model re-ran every check and opened the UI itself.
- **What happened at usage limits.** When Codex hit its usage limit, work waited for the reset and then resumed in the same Codex session (2026-12-04, 2026-12-05). On 2026-12-06, the deadline was too close to wait about three hours, so Claude Code made the review-unlock change directly. It's commit `eab7600`, described below.

## Codex capabilities used

- Non-interactive runs used `codex exec`. Each run took the written brief on standard input and saved the final message with `-o`.
- One long session covered Milestone A through the 2026-12-05 follow-ups. Codex resumed it with `codex exec resume <session id>`.
- Each run set the model with `-m gpt-6.2-astra` and the effort with `-c model_reasoning_effort="high"`.
- In `workspace-write` mode, Codex edited the repository and ran lint, typecheck, unit tests, catalog validation and the build. The sandbox could not launch Playwright's browser, so Claude Code ran the browser tests.
- AGENTS.md held the standing project instructions for every run.

After the submission, pull requests 1 and 2 each used a fresh `codex exec` session, with the model and effort chosen from the [table in AGENTS.md](../AGENTS.md#model-and-effort-by-task). `@codex review` did not run on GitHub, because this repository has no Codex environment. Codex reviewed both branches locally with `codex review` instead and fixed what it found.

## Lifecycle stages

These are the challenge's eight stages: Understand, Plan, Build, Test, Review, Document, Ship and Automate.

| # | Stage | What was done | Model and setting | Evidence |
| --- | --- | --- | --- | --- |
| 1 | **Understand** | Product spec, the user problem, a review of existing products, and a safety policy for real-device guidance. | Owner spec; Codex `high` for the research docs | `docs/product-spec.md`, `docs/research/competitive-gap.md`, `docs/verification-policy.md` |
| 2 | **Plan** | Implementation plan in four milestones (A–D), architecture decision records, the device-panel schema (PID 0.1, JSON Schema 2020-12) and the architecture, including where the trust boundary sits. | Codex `high` | `docs/implementation-plan.md`, `docs/adr/`, `packages/schema/`, `docs/architecture.md` |
| 3 | **Build** | Milestones A–D, the real LG and Voltas packages, update banner, print sheet, mismatch help, installable app, and the UX batch. | Codex `high` | The 13 commits marked "Built by Codex (gpt-6.2-astra, high)" from `97ae2f3` through `ba9520a`. |
| 4 | **Test** | Unit and DOM tests (Vitest), browser tests (Playwright) including keyboard, phone, offline, update and print, and accessibility scans (axe). | Codex wrote the tests; Claude Code ran the browser tests | `tests/`, `docs/milestone-reports/` |
| 5 | **Review** | Cross-model review of every batch, the outside design review, and the owner's device checks on the real washer and remote. | Claude Code; AI Studio; owner | `docs/research/release-review.md`, `docs/research/device-review-*.md`, `registry/reviews/index.json` |
| 6 | **Document** | README, AGENTS.md, architecture diagram, schema reference, contributor guide, accessibility, privacy and licence notes, changelog, and a report for each milestone. | Codex `high`; owner approved | `README.md`, `AGENTS.md`, `docs/`, `CHANGELOG.md` |
| 7 | **Ship** | Public GitHub repository and GitHub Pages deployment. | Owner approved every push; Claude Code wrote the Pages workflow | `.github/workflows/pages.yml`, the live URL above |
| 8 | **Automate** | Checks on every push and pull request, catalog validation, a shell-size budget, and automatic Pages deploys. | Codex `high` (CI); Claude Code (Pages) | `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, `tests/shell-size.mjs` |

## Commits not built by Codex

These commits through v0.1.0 were made by Claude Code. Every other commit through v0.1.0 was built by Codex and reviewed by Claude Code. For later work, the "After submission" table says what Claude Code built.

| Commit | Change |
| --- | --- |
| `2082d70` | Docs: repointed a README screenshot and refreshed the D report. |
| `9188c7d` | Recorded the owner's answers in the two device checklists. |
| `eab7600` | Bound the owner's reviews to the LG and Voltas packages, showed reviewer, date and scope in the UI, and updated tests and docs. Codex was at its usage limit. |
| `f2e57b6` | GitHub Pages deploy workflow. |
| `a27e175` | Added this evidence pack, linked the live app from the README and updated the publishing rule in AGENTS.md. |
| `2e8321c` | Described Claude Code as the reviewer. |
| `845a6ea` | Used the challenge's eight stage names. |

## Results at submission

- 159 unit and DOM tests and the full Chromium browser suite pass. The axe scans report 0 accessibility violations.
- The initial download is 153.13 KiB gzipped, against a 250 KiB budget.
- Four catalog packages validate: two fictional practice panels, the LG T65SKSF4Z washer, and the remote for the Voltas 183INV CAN. The two real devices were checked by the owner on the real devices. The Voltas check covers finding buttons only, because no official manual exists.

## After submission

The official submission form says to start and submit the project within one month of the workshop date. The owner entered 2026-11-28 as the workshop date. Tag v0.1.0 marks the submitted state. Each pull request after the submission gets one row here.

**Who builds now.** On 2026-12-23 the owner's Codex account no longer accepted the planned models. The owner then asked Claude Code to build the remaining work. Everything from pull request 3 on is built by Claude Code (Claude Opus 5.6) and has no review by a second model. All of it used the `max` effort setting, for small changes as well as risky ones. The owner approves each merge.

| Date | Pull request | Change | Model · effort | Why |
| --- | --- | --- | --- | --- |
| 2026-12-08 | [#1](https://github.com/TamilvananK/physical-interface-kit/pull/1) | Docs refresh. Updated README and CHANGELOG, added the Codex capabilities section and documented the pull request process in AGENTS.md. | `gpt-6.2-sol` · medium | A fast model at medium effort is enough for docs and saves usage for risky code. |
| 2026-12-08 | [#2](https://github.com/TamilvananK/physical-interface-kit/pull/2) | LG and Voltas 0.1.1 with corrected credit text and carried-over reviews | `gpt-6.2-astra` · high | It changes package versions and review records, where a mistake could unlock unreviewed content. Codex built the packages, the review fixes and the tests. On 2026-12-23 the Codex account no longer accepted the planned models, so Claude Code finished the LG credit line, recorded the owner's confirmation and corrected the check date shown on both device pages. |
| 2026-12-23 | [#3](https://github.com/TamilvananK/physical-interface-kit/pull/3) | Clearer guide steps on phones, simpler wording, plain error pages and corrected docs | Claude Opus 5.6 (Claude Code) · max | The owner asked for every part of the project to improve. On a 375 × 667 phone screen, the old answer button ended 912 to 1,381 px down on the nine steps measured, so each one needed scrolling. A browser check now fails if any step on the two real devices needs it. |
| 2026-12-23 | [#4](https://github.com/TamilvananK/physical-interface-kit/pull/4) | Find buttons on your own photo. Take a photo of the panel, tap four named spots, and the app draws a box round the other buttons | Claude Opus 5.6 (Claude Code) · max | Planned on 2026-12-08 for `gpt-6.2-astra` at high effort, because wrong maths would point at the wrong button. The first design used the kit's own drawing, and tests showed its boxes missing real washer buttons. The washer's positions are now measured from one of LG's product pictures and checked against two others. Nobody has tried them on the real washer yet. |
| 2026-12-23 | [#5](https://github.com/TamilvananK/physical-interface-kit/pull/5) | A QR code sticker on the print sheet. Scanning it opens the printed guide on a phone | Claude Opus 5.6 (Claude Code) · max | The product spec wanted it for people who keep explaining the same appliance. No second model reviews this work, so it uses a small library to draw the code instead of new code of its own. The tests read every code back with a different library. Nobody has scanned one from paper with a real phone yet. |
| 2026-12-23 | [#6](https://github.com/TamilvananK/physical-interface-kit/pull/6) | A weekly check of the tests, the live app and the submitted links | Claude Opus 5.6 (Claude Code) · max | The contest form links to this repository, this page and the live app. The owner asked that later work leaves those links alone. GitHub now opens them every Monday like a visitor would, and a test stops any pull request that moves this page. |
| 2026-12-23 | [#7](https://github.com/TamilvananK/physical-interface-kit/pull/7) | A [skill](../.agents/skills/map-a-device/SKILL.md) that takes a coding agent through adding a real device | Claude Opus 5.6 (Claude Code) · max | Mapping the first two devices left mistakes behind. Review wording inside the packages forced version 0.1.1, and the washer's drawn positions missed real buttons. The skill turns both into rules. Claude Code tried it on an invented remote with traps in its papers, such as a serial number and a shop's guess about one key, and corrected two steps that didn't work. Codex hasn't run it. |
| 2026-12-23 | [#8](https://github.com/TamilvananK/physical-interface-kit/pull/8) | More space above a heading on the stopped screen | Claude Opus 5.6 (Claude Code) · max | A demo recorded for the README showed the heading touching the button above it. A browser check now measures the gap. |
| 2026-12-23 | [#9](https://github.com/TamilvananK/physical-interface-kit/pull/9) | A shorter README with a demo of the washer's guide, and a clearer order on this page | Claude Opus 5.6 (Claude Code) · max | The old README opened with the invented panel, and most of it was instructions for hosts and contributors. Those now have their own pages. A new test follows every link between the documents and found one that was already dead. |

### Results on 2026-12-23

- 289 unit and DOM tests and the full Chromium browser suite pass. The axe scans report 0 accessibility violations.
- The initial download is 167.58 KiB gzipped, against the same 250 KiB budget.
- The weekly check was started once by hand, and the tests, the live app and the submitted links [all passed](https://github.com/TamilvananK/physical-interface-kit/actions/runs/51309052703).
- Not checked yet: the photo tool on the real washer, a printed sticker scanned with a real phone, Safari, Firefox and a screen reader. No user test has been run.
