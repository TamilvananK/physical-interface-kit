# Catalog trust records

The catalog contains two fictional demos. LG T65SKSF4Z and the PUS000EF036U remote supplied with Voltas 183INV CAN carry owner device-tested reviews from the 2026-12-06 device check. The 0.1.1 reviews, dated 2026-12-08, carry that check over. The Voltas scope is finding buttons only. Their pins in `../contributor-previews.json` stay in place but are ignored while a review exists for the digest.

The compiler validates each package and computes its SHA-256 digest from the canonical manifest, attribution and media. A fictional demo needs a matching entry in `../demo-digests.json`, keyed by device ID and version. A real guide admitted to public sessions needs a digest key in `index.json` with a record containing these fields.

| Field | Meaning |
| --- | --- |
| status | `source-reviewed` or `device-tested`. The latter requires observation on the exact device. |
| reviewer | Consented reviewer name or public handle |
| date | Review date in YYYY-MM-DD form |
| checkedOn | Optional. The day the device was checked, when a later review carries that check over to a new version. It cannot be after the review date |
| scope | What the reviewer checked |
| evidence | Reference identifying the supporting source or observations |
| summary | Optional. One plain sentence shown on catalog cards and the status banner |

Changing package bytes requires a new version and digest review. The viewer resolves review badges against the registry digest. Imports and edited copies open as unreviewed in the editor.

## Withdrawals and aliases

Each item in `../withdrawals.json` has a `deviceId` and a `packageVersion`. The production build emits that list at `registry/withdrawals.json` under the app scope. Retain withdrawn identities after removing packages. A browser that learns about a withdrawal blocks that version even if the next visit is offline. A browser that has stayed disconnected can miss a withdrawal.

`../aliases.json` maps each device ID/version pair to alternate search terms. Search can return several candidates. Starting or resuming a public guide requires the manifest’s exact model and variant. Aliases do not satisfy that check.

A matching ID/version and digest in `../contributor-previews.json` admits an unreviewed package for contributor inspection only. It grants no review status. Check each manual citation and complete the owner’s device checklist before creating any review record.
