# Physical Interface Kit

**Which button is it?** Physical Interface Kit shows you on a drawing of your exact washer or remote, then takes you through one step at a time. Every step says what you should see. If it looks different, the guide stops.

**[Open the live app](https://tamilvanank.github.io/physical-interface-kit/)** · **[How it was built with Codex](docs/codex-evidence.md)** · [What's new](CHANGELOG.md)

<img src="docs/demo.gif" width="640" alt="The guide for the LG T65SKSF4Z washer on a phone. While the last letter of the model is missing, the guide can't start. With the right model, step 1 marks Power and Start/Pause on the drawing, and step 2 marks Water Level, Process and Program. After the answer “No, it looks different”, the guide stops.">

*Recorded in Chromium at phone size, not on a real phone. This is the current app, which has changed since the contest entry.*

## What you can open

| Device | Guides | Checked on the real device |
| --- | --- | --- |
| **LG T65SKSF4Z** washer, 6.5 kg | Find the controls without pressing them. Choose Normal and a water level, ending before Start | By the owner on 2026-12-06: all seven controls and every step, also against LG's manual |
| Remote **PUS000EF036U** of the **Voltas 183INV CAN** air conditioner | Find the buttons by their labels, pressing nothing | By the owner on 2026-12-06: the labels and positions of all 18 controls. No official manual was found, so the guide doesn't say what the buttons do |
| **Practice Panel** and **Practice Panel X** | Find the controls | Invented, for trying the app without a device |

Still to be tried on the real thing: finding the washer's buttons on a photo, and scanning a printed sticker with a phone. No user test has been run yet.

## Try it in two minutes

You don't need the washer.

1. Open the [live app](https://tamilvanank.github.io/physical-interface-kit/). On the **T65SKSF4Z** card, choose **Identify controls without pressing them**.
2. Type the model without its last letter, `T65SKSF4`, and the variant, `6.5 kg`. Tick the box. **Start guide** stays off, because every letter has to match.
3. Add the `Z`, tick the box again and start. The drawing marks only the controls that the step is about.
4. Choose **Yes, I see this**. On step 2, choose **Can't find it? Use a photo**, then **Try it with a sample**, and tap the four spots it names. The app works out where the other controls are and draws a box round each one. Choose **Yes, they fit**.
5. Choose **No, it looks different**. The guide stops, because it can't know what your washer is doing.

## What it does

- **Exact model first.** A guide starts only when the model and variant match the label.
- **One step at a time.** Each step marks its own controls, says what you should see and names its source. It never moves on without your answer.
- **Your own photo.** Take one photo, tap four spots, and the app marks the buttons on it. The photo is never saved or sent.
- **Paper.** Print a guide on one page, with a QR code sticker for the appliance.
- **Offline.** Save a guide on your phone. The app checks that nothing is missing or changed.
- **Your own device.** In the editor, add a picture of a panel, mark its controls and write the steps. Share the result as a ZIP file.

[Using the app](docs/using-the-app.md) explains each of these.

## How guides are checked

- Every control and every step names its source: a page of the maker's manual, or what the owner saw on the device.
- A guide for a real device stays locked until a person has checked it on that device. The owner's answers are in the repository, row by row: [washer](docs/research/device-review-lg.t65sksf4z.md) and [remote](docs/research/device-review-voltas.183inv-can.md).
- The check belongs to the exact files. Change one letter, and the guide is unreviewed until the owner confirms it again. That happened with version 0.1.1, which corrected a credit line.
- A faulty version can be withdrawn. A phone that is offline learns about it when it reconnects.

The app has no accounts, no tracking and no connection to any appliance.

## How it was built

Codex CLI (`gpt-6.2-astra`, high effort) built the contest entry, [v0.1.0](https://github.com/TamilvananK/physical-interface-kit/releases/tag/v0.1.0), from 1 to 6 December 2026. Claude Code reviewed each Codex change and made seven commits itself. After the entry, Codex built pull request 1 and most of 2.

Since 23 December, Claude Code builds the later work, and no second model reviews it. That includes the phone layout in the demo above, finding buttons on a photo, the QR code sticker and the weekly check. The [Codex Evidence Pack](docs/codex-evidence.md) lists every stage and pull request with its model and effort.

## Run it yourself

Use Node 24 with npm.

```sh
npm ci
npm run dev
```

These are the checks that every pull request has to pass:

```sh
npm run lint
npm run typecheck
npm test
npm run validate:catalog
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser tests start the built app themselves. They cover keyboard use, accessibility scans, phone screens, photos, printing, offline use and updates.

Every Monday, GitHub repeats these checks, follows the washer's and the remote's guides in the live app, and opens the links in the contest submission. If something is wrong, it opens an issue. [Weekly runs](https://github.com/TamilvananK/physical-interface-kit/actions/workflows/weekly.yml) · To check the live app yourself, use `npm run test:live`.

## Read more

| If you want to | Read |
| --- | --- |
| Use a photo, a sticker, the offline library or the editor | [Using the app](docs/using-the-app.md) |
| Add a device or correct a guide | [Contributing](CONTRIBUTING.md), the [contributor guide](docs/contributor-guide.md) and the [map-a-device skill](.agents/skills/map-a-device/SKILL.md) for coding agents |
| See how it works | [Architecture diagram](docs/architecture.svg), [architecture notes](docs/architecture.md) and the [package format](docs/schema.md) |
| Compare it with similar projects | [What already existed](docs/research/competitive-gap.md) |
| Host your own copy | [Hosting](docs/hosting.md) |
| Know the limits | [Known issues and roadmap](CHANGELOG.md#known-issues), [accessibility](docs/accessibility.md), [privacy](docs/privacy.md) and [security](SECURITY.md) |

Code and schema use Apache-2.0. Docs, guide data and drawings use CC BY 4.0. See [NOTICE](NOTICE) and [licenses](docs/licenses.md).
