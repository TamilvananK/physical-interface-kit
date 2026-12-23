---
name: map-a-device
description: Use when asked to add, map or draw a real remote, printer or washer for Physical Interface Kit, or to turn a manual or photos of a control panel into a device package with guides.
---

# Map a device

Turn one real control panel into a package its owner can check: a drawing, the place and printed label of every control, and short guides.

**The device shows where things are and what is printed on them. The manual says what they do.** Write only what one of the two shows. The work ends with a blank checklist, because only a person at the device can confirm it.

To change a device that is already listed, follow the [contributor guide](../../../docs/contributor-guide.md) instead. Published folders never change.

## 1. Name the exact device

Copy the maker, model and variant from the label, with every suffix. For a remote that came with an appliance, `model` is the appliance and `variant` is the code on the remote. Keep serial numbers and personal details out of every file, picture and message.

The kit takes a `remote`, a `printer` or a `washer`. For anything else, stop and tell the owner.

**Done when** model and variant match the label character by character.

## 2. Collect the evidence

| You have | You may write |
| --- | --- |
| The maker's manual for this exact model | What each control does, citing the document number, revision and page you read |
| Only a photo, or the owner reading the device to you | Printed labels and positions, and one guide that finds them and presses nothing |
| Neither | Nothing yet. Ask the owner for one of them |

Shop pages, forums, manuals for other models and your own memory are not evidence. Keep photos and manual pages in `.cache/`, which git ignores.

**Done when** every fact you plan to write has a page or a photo behind it.

## 3. Draw the panel

Measure each control in a straight, front-on picture of the real device: left, top, width and height. A manual's picture is often a general one, so use it for positions only if nothing else exists, and say so in the credits.

Keep the measurements in one script that writes both the drawing and each control's `bounds`, so the two can't disagree. Draw at the measured proportions with your own shapes and type, without logos.

**Done when** you have laid the boxes over the picture you measured, looked at it, and seen every control inside its own box.

## 4. Write the package

Write `device.json`, `ATTRIBUTION.md` and `assets/` in a folder under `.cache/`, following the [format](../../../docs/schema.md). The device ID is maker and model in lower case, like `lg.t65sksf4z`, and a new device starts at version `0.1.0`. For the shape, see the [Voltas remote](../../../registry/devices/voltas.183inv-can/0.1.1/device.json), known only from a photo, or the [LG washer](../../../registry/devices/lg.t65sksf4z/0.1.1/device.json), which has a manual.

- **Label:** the words or symbol on the control. If the manual uses another word, keep the printed one and name the difference in `ATTRIBUTION.md`.
- **Location:** a place that someone can find without the picture, such as "left key in the second row below the screen".
- **Description:** what the manual says the control does. If no evidence explains it, write only what is printed: "Printed E+."
- **Credits:** in `ATTRIBUTION.md`, name who drew it, each source with its date, and the rights.
- **Review status:** goes nowhere in the package. The app reads it from the registry, and changing one word later means a new version and a new check. LG 0.1.1 still says "Owner check only" and "must compare", so leave those out when you copy its shape.

**Done when** every control has all three texts and its evidence, and the credits name every source.

## 5. Write the guides

A guide finds controls, reads a display or chooses a setting. It ends before the device starts to heat, move, fill or print. If switching on already does that, the guide begins with the device on and a person beside it, as a prerequisite.

Each step has one instruction and one thing the reader can see, cites its page or photo, and lists in `controlIds` the controls it names. Every mismatch stops.

Leave out timers, locks, resets, cleaning, repairs and anything that runs with nobody there. Tell the owner what you left out and why.

**Done when** `npm run validate -- <folder> --json` returns a digest and no issues, and every step can be checked by looking.

## 6. List it as a preview

1. Copy the folder to `registry/devices/` as `<device id>/<version>`.
2. Add its digest to `registry/contributor-previews.json` and its search words to `registry/aliases.json`.
3. Run all the checks in [AGENTS.md](../../../AGENTS.md). These tests list or count the whole catalog and fail until you add the new device to them: `apps/web/src/App.test.tsx`, `packages/catalog-tools/registry.test.ts`, `tests/e2e/phone.ts` and `tests/e2e/update.ts`. Any other failure points to a mistake in the package.

**Done when** the checks pass, the app shows the device as **Unreviewed** with its guides locked, and you have walked every guide in its contributor preview, once to the end and once to a mismatch.

## 7. Hand over a blank checklist

Write `docs/research/device-review-<device id>.md` like [LG's](../../../docs/research/device-review-lg.t65sksf4z.md): the sources, the digest, and one row for every control and every step, with the answers empty. Give each open question its own row, such as a key that no source explains.

Then stop, and ask the owner to fill it in at the device. A record in `registry/reviews/index.json` comes only from those answers. "We use it every day" doesn't replace them.
