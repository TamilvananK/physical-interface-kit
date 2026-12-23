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

## Positions on a photo

`../photo-positions.json` says where the controls really are, so that the app can find them on a reader's own photo. Each record is bound to one package digest, like a review.

| Field | Meaning |
| --- | --- |
| package | Device ID and version. They have to match the package with this digest |
| panelId | The panel these positions are for |
| source | Where the numbers came from and what they were checked against |
| anchors | Four controls to tap, clockwise from the top left. `tap` says exactly what to tap. `at` is optional and gives the exact spot when it isn't the middle of the control |
| controls | Optional. The measured `centre` and `size` of every control on the panel, in any unit. Without it, the app uses the drawing's positions |

The compiler rejects an unknown digest, a wrong name, a missing control or a wrong order. It can't tell whether the numbers are right, so check them against pictures of the real panel.

**The device-tested reviews don't cover these positions.** LG's were measured on 2026-12-23 from a picture on LG India's product page and checked against two more pictures there. Nobody has tried them on the real washer yet. Voltas uses the drawing's positions, checked against the owner's photo of the remote.

## Withdrawals and aliases

Each item in `../withdrawals.json` has a `deviceId` and a `packageVersion`. The production build emits that list at `registry/withdrawals.json` under the app scope. Retain withdrawn identities after removing packages. A browser that learns about a withdrawal blocks that version even if the next visit is offline. A browser that has stayed disconnected can miss a withdrawal.

`../aliases.json` maps each device ID/version pair to alternate search terms. Search can return several candidates. Starting or resuming a public guide requires the manifest’s exact model and variant. Aliases do not satisfy that check.

A matching ID/version and digest in `../contributor-previews.json` admits an unreviewed package for contributor inspection only. It grants no review status. Check each manual citation and complete the owner’s device checklist before creating any review record.
