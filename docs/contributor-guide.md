# Reading the example package

Open registry/devices/demo.example.practice-panel/0.1.1/device.json beside assets/front.png. The locator key occupies the rectangle starting at 18% of the natural image width and 42% of its height. Its entry links the control meaning to original-plate. The first workflow step references that control by ID. The expected observation describes the raised line visible on the key.

To try a change, copy the whole package to a scratch directory and edit the copy. Run npm run validate -- followed by its directory path. An unknown control ID produces E_REF at its reference. Change a step's confirmation edge to point back to itself to see E_GRAPH_CYCLE. Keep experimental packages outside registry/devices. For a new source or illustration, record the locator, rights and credit alongside it. Use the two fictional fixtures for practice. The LG washer and the Voltas remote are reviewed against the real devices, so an edited copy of either one opens as unreviewed.

The catalog pin covers the manifest, image and attribution. A package-level validity check does not approve a catalog change. See [verification policy](verification-policy.md).

## Author from a blank draft

A coding agent can prepare the draft with the [map-a-device skill](../.agents/skills/map-a-device/SKILL.md). It stops at a blank checklist, because the check belongs to a person at the device. To draft by hand:

1. Open **Editor**. Enter a stable device ID, exact model and variant. Give the source a title, locator and rights statement. Write the credit that should travel in ATTRIBUTION.md.
2. In **Panel and controls**, choose an original or permitted image after checking the visible content for private information. Supply its label, alternative text and license. Add a control, draw its rectangle or enter left, top, width and height. Choose its kind, describe its physical location and attach evidence.
3. In **Workflows**, add any observable states, a workflow and its prerequisites. Give each step an instruction, expected observation, evidence and control selection. A new step follows the previous finishing step by default. Use the state and confirmation selectors to adjust the path. Mismatch always stops.
4. Use **Validate package** to find field paths that need correction. **Preview** opens the control map or a guide in memory. **Export ZIP** repeats validation, includes the sanitized image bytes and records the digest.
5. Choose **Save local draft** for work in progress. Use a distinct draft name to keep another copy. A concurrent edit to a saved draft produces a conflict message. Opening a ZIP in another browser creates an unreviewed local copy. Save it explicitly to keep it after reload.

## Validate from the command line

```sh
npm run validate -- registry/devices/demo.example.practice-panel/0.1.1
npm run validate -- registry/devices/demo.example.practice-panel/0.1.1/device.json --json
npm run validate:catalog
```

Both CLI forms check the full directory and exit nonzero on failure. Each issue has a code, path and message. Catalog compilation also checks directory identity, the digest-bound demo pin or registry review, and the withdrawal list. See the [schema notes](schema.md) and [implementation plan](implementation-plan.md).

## Check the portable result

Open the exported ZIP in a fresh browser profile. Compare the diagram and its numbered directory, source locator, exact variant and step order. Trigger a mismatch, then restart and finish. Review status should read unreviewed even if the original was reviewed. For an independent check, validate an unpacked copy of **your own** export with the Node CLI. For an unfamiliar archive, use the bounded editor import first. Keep the ZIP as a backup before clearing the origin’s storage.

For a correction to a catalog version, provide its ID, version, step and evidence. A maintainer decides whether to withdraw it and reviews any replacement under a new version. Keep each guide's ID in the new version, because printed QR codes name it. [Contribution template](../.github/pull_request_template.md) · [Withdrawal procedure](verification-policy.md)
