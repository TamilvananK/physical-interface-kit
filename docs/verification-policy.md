# Review, correction and withdrawal

Two packages are pinned fictional demos. The LG washer and the Voltas remote carry device-tested reviews by the owner (TamilvananK), bound to their 0.1.0 and 0.1.1 digests in `registry/reviews/index.json`. The devices were checked on 2026-12-06. On 2026-12-08 the owner confirmed that the check covers 0.1.1, which changes only the version number and credit text. The Voltas review covers finding buttons only, because no official manual was found. The completed checklists are in `docs/research/`. “Verified saved version” in the library means that the saved bytes matched their digest. Human review has a separate status and date.

| Status | Who assigns it and what it covers |
| --- | --- |
| Demo | The compiler requires category `demo`, demo workflows and a matching digest for the exact ID and package version in `registry/demo-digests.json`. |
| Unreviewed / draft | Local authoring, editing a catalog copy and opening a ZIP always start here. An unreviewed real package stays outside the public player. |
| Source-reviewed | A registry reviewer checks the exact model and variant against permitted source material, reviews all stated controls, conditions, observations and rights, and records what that evidence supports. |
| Device-tested | A reviewer also observes the specified workflow on the exact physical model and records the scope and limits of that observation. |
| Withdrawn | Maintainers list the exact device ID and package version in the withdrawal feed. A known withdrawal blocks new starts and resumes. |

For a real candidate, compare the plate, source revision/locator, panel dimensions and control positions, every expected observation, prerequisite, mismatch stop and the redistribution rights. Reject unsafe or unsupported tasks. Ask the reviewer for consent to record a name or public handle. After full package validation, bind their status, date, scope and evidence to its canonical digest in the separate registry index. Record uncertainty as a limitation or leave the package in draft. [Registry record fields](../registry/reviews/README.md)

**Corrections.** Open a [guide correction](https://github.com/TamilvananK/physical-interface-kit/issues/new?template=guide-correction.md) with the exact ID, version, affected step and what you observed. Leave out serial numbers and personal details. If the version is unsafe or misleading, add the ID/version to `registry/withdrawals.json`, retain that entry, run `npm run validate:catalog` and rebuild the local preview. Verify that a new session is blocked. Create a new package version and review its new digest before admitting a corrected guide. Keep the historical version attributable.

The viewer checks withdrawals on public navigation, focus, reconnection and before starting or resuming online. A failed online check holds the guide at confirmation. A disconnected browser honors withdrawals it has learned but can miss a new one. Reconnect before relying on a saved copy’s status. No one can remotely erase a disconnected copy. [Offline storage](privacy.md)
