# Physical Interface Kit

Explore an illustrated device panel, identify each control by position or text, then follow an observation-by-observation guide. The catalog lists the LG T65SKSF4Z washer and the remote supplied with the Voltas 183INV CAN air conditioner first. Two fictional models follow, Practice Panel (Studio 01) and Practice Panel X (Studio 01-X). Each diagram and workflow comes from its own versioned definition.

A static manual can identify a control without helping a reader decide when to stop. This prototype tests whether an exact-model map and a portable observation guide help with that decision. The comparison is a hypothesis awaiting user testing. [Related projects and limits](docs/research/competitive-gap.md)

![Step 1 of 2 on the fictional Practice Panel. The locator key is outlined in blue and numbered 1 on the diagram, next to what you should see and the two answers.](docs/screenshots/guide.png)

*Practice Panel guide in a Chromium capture. The device page links to the package’s attribution.*

**Live app:** https://tamilvanank.github.io/physical-interface-kit/ · **How it was built:** [Codex Evidence Pack](docs/codex-evidence.md)

## Run locally

Use Node 24 with npm. Run these from the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Under **Practice panels (fictional)**, select **Inspect panel** on the Practice Panel card. In **Available guides**, choose **Identify the panel controls**, confirm the model and variant, then start. Choose **No, it looks different** to stop the session. Reloading an active public guide pauses it. To resume, recheck the label and the last confirmed state.

## Find buttons on your own photo

On the LG washer and the Voltas remote, a guide step can point at the buttons on your own photo. Choose **Can't find it? Use a photo**, fill one photo with the buttons and lamps, and tap the four spots the app names. The app works out the angle, draws a box round the other buttons and asks whether the boxes fit. No device nearby? Choose **Try it with a sample**.

The photo stays in the page's memory. The app never saves it, sends it or uses it to answer a step. The boxes are approximate, so check the printed label. The washer's positions come from LG's product pictures and haven't been tried on the real washer yet. [What the positions are based on](registry/reviews/README.md#positions-on-a-photo)

## Open a guide from a sticker

**Print sheet** on a device page makes one A4 page with the diagram, every control and the steps. For a checked device, the sheet ends with a QR code sticker. Cut it out and stick it near the panel. Scanning it opens the device page on a phone, with the printed guide first. The model check still comes before the guide starts, and the page says so if the printed version was replaced or withdrawn. To hand a guide to another phone without printing, choose **Show the QR code**.

The code holds only the public address of that page. The app draws it on your device, and no other service is involved. A browser test reads the printed code and follows it, but nobody has scanned one from paper with a real phone yet.

## Install as an app

Open the production site over HTTPS, or use the localhost production preview for testing. The public name is “Physical Interface Kit”. The home-screen label is “Panel Kit”.

- **Android Chrome:** Open the browser menu and choose **Install app**. On versions with **Install and create shortcut**, choose **Install** there. [Chrome help](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)
- **iPhone Safari:** Choose **Share → Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**. [Safari guide](https://support.apple.com/guide/iphone/iphea86e5236/ios)
- **Desktop Chrome or Edge:** Select the install icon in the address bar and confirm.

Open the catalog from the new icon once while online so its worker can cache the shell. In that window, choose **Save offline** for each guide you want to use when disconnected.

## Save a guide offline

Run `npm run build` and `npm run preview`. Open the local production preview, select the exact panel and choose **Save offline**. Wait for **Verified and saved offline** before disconnecting. **Library** shows the saved version, its last review and the available export and removal actions. The browser can check withdrawals when it reconnects.

## Validate a package

```sh
npm run validate -- registry/devices/demo.example.practice-panel/0.1.1
npm run validate -- registry/devices/demo.example.practice-panel/0.1.1/device.json --json
npm run validate:catalog
```

Both CLI forms check the full directory and exit nonzero on failure. Each issue has a code, path and message. Catalog compilation also checks directory identity, the digest-bound demo pin or registry review, and the withdrawal list. See the [schema notes](docs/schema.md) and [implementation plan](docs/implementation-plan.md).

## Author a local guide

Select **Editor** to start with an empty definition or **Edit a local copy** on the Practice Panel page. Add identity and source details, import a permitted panel image, then label its control regions. The workflow editor connects instructions to controls, states and evidence. **Preview** runs the same panel and guide components used by the catalog.

Under **Local drafts and packages**, save a named draft in IndexedDB or open a ZIP. **Export ZIP** validates the package and downloads a portable copy. Every import opens as unreviewed. See the [authoring walkthrough](docs/contributor-guide.md) and the [Milestone B report](docs/milestone-reports/B.md).

## Architecture

Follow a device definition from the editor through registry review to the guide player and offline library. [Open the architecture diagram (SVG)](docs/architecture.svg) · [Read the architecture notes](docs/architecture.md)

## Reproduce the checks

```sh
npm run lint
npm run typecheck
npm test
npm run validate:catalog
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

The browser smoke starts its own loopback production preview. It exercises keyboard navigation, axe scans, model mismatch, ZIP exchange, verified offline reload and withdrawals. Release screenshot paths are in [the capture guide](docs/screenshots/README.md). A supported Chromium host is required.

Every Monday, GitHub repeats these checks. It also goes through the live app like a visitor on a phone and opens the links in the contest submission. If something is wrong, it opens an issue. [Weekly runs](https://github.com/TamilvananK/physical-interface-kit/actions/workflows/weekly.yml) · To run the live part yourself, use `npm run test:live`.

Search **LG 6.5 kg top load** for the T65SKSF4Z washer panel. Search **Voltas 1.5 ton inverter AC** for the remote diagram and its label-reading exercise. Confirm model **183INV CAN** and remote code **PUS000EF036U**. The owner (TamilvananK) checked both devices on 2026-12-06 and confirmed on 2026-12-08 that the check covers the current 0.1.1 packages, so their guides are unlocked. The Voltas review covers finding buttons only, because no official manual was found. See the [current review records](registry/reviews/index.json) and the owner's completed [LG checklist](docs/research/device-review-lg.t65sksf4z.md) and [Voltas checklist](docs/research/device-review-voltas.183inv-can.md). The [Milestone C report](docs/milestone-reports/C.md) is the historical record. The project has no account system, telemetry or connection to equipment. Original code and schema use Apache-2.0. Original docs, guide data and artwork use CC BY 4.0. See [NOTICE](NOTICE), [contribution instructions](CONTRIBUTING.md) and [security reporting](SECURITY.md).

## Self-host the static build

For the local production demo run `npm run build && npm run preview` in a shell that supports `&&`. In Windows PowerShell 5, run each command on its own line and continue after a successful build. Open the loopback URL printed by Vite. Run this from the repository root after `npm ci`.

For a separately authorized static host, copy the **contents** of `apps/web/dist/` together under one stable directory on a dedicated HTTPS origin (loopback HTTP works locally). Include the worker, hashed assets, device directories, browser dependency notices and `registry/withdrawals.json`. Include the repository LICENSE and NOTICE alongside them. Serve JS, CSS, JSON and raster files with their proper media types and `.md` as plain UTF-8 text. Use the directory URL with a trailing slash. Device and guide routes use fragments. Serve real files at their own URLs and return an error for missing assets.

Keep `index.html`, `sw.js` and the withdrawal feed revalidatable. Long-lived immutable caching is suitable for fingerprinted JS/CSS. Stage a complete build before switching the host to it. Keep prior fingerprinted assets available during updates. Check the production content policy and host headers, then try a deep link, a verified offline save, a disconnected reload, and an online withdrawal in a disposable test registry. The public app is hosted on GitHub Pages. [Host security requirements](SECURITY.md)

### Pick up a new build in an open tab

After serving the new build on the same origin and path, return to the tab. When **A new version is available.** appears, choose **Reload** to load its catalog. Each other open tab offers **Reload to finish the update** and can continue until its reader is ready. Reloading a public guide pauses it. To resume the same package version and digest, confirm the exact model, variant and current state. Save an editor draft before reloading a local preview.

For the first upgrade from a build that predates the banner, close all tabs for this app once the replacement worker is installed, then reopen the app. This lets the waiting worker activate and preserves saved packages and drafts.

Serve `manifest.webmanifest` beside `index.html` as `application/manifest+json`. Copy the entire `icons/` directory with it and allow these stable URLs to revalidate. The installed window uses the same in-app navigation and **Reload** banner as the browser tab.

## Two-minute local walkthrough

1. The appliance cards appear first. The LG washer and the Voltas remote are **Device-tested** by the owner (TamilvananK, 2026-12-06). Each device page shows what was checked. The Voltas review covers finding buttons only, because no official manual was found. An unreviewed package shows **Guides locked until checked**. You can inspect its controls, print an unreviewed sheet or save it offline. To try a session, search for **Practice Panel X**, open its guide and compare the suffix and **Studio 01-X** against the fictional plate. Try the unsuffixed model and observe that Start stays disabled.
2. On the detail page choose **Print sheet** for a paper copy of the diagram, directory and selected workflow. Confirm the exact label to start the interactive guide. A supported browser can keep the screen on while you compare the rectangular key with its expected mark. Choose **No, it looks different** to stop, read the cited help and inspect the note before choosing **Copy what happened**.
3. Choose **Edit a local copy**, change a control label, validate and export. Import the ZIP in a fresh profile and see the changed label in Preview with an unreviewed status. Validate the original directory independently with the CLI above.
4. Save the public guide and wait for verification. Check the library for the browser's storage retention decision. Disconnect, reopen the saved version and re-confirm the state before resuming. [Milestone D evidence](docs/milestone-reports/D.md)

[Accessibility](docs/accessibility.md) · [Privacy](docs/privacy.md) · [Licenses](docs/licenses.md) · [Known issues and roadmap](CHANGELOG.md)
