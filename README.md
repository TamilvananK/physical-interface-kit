# Physical Interface Kit

Explore an illustrated device panel, identify each control by position or text, then follow an observation-by-observation guide. The catalog contains two fictional models, Practice Panel (Studio 01) and Practice Panel X (Studio 01-X). Each diagram and workflow comes from its own versioned definition.

## Run locally

Use Node 24 with npm. Run these from the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite and select **Inspect panel**. Choose **Identify the panel controls**, confirm the model and variant, then start. Try **My observation differs** to stop the session. Reloading an active public guide pauses it. To resume, recheck the label and the last confirmed state. The panel illustration is an original static drawing.

## Save a guide offline

Run `npm run build` and `npm run preview`. Open the local production preview, select the exact panel and choose **Save offline**. Wait for **Verified and saved offline** before disconnecting. **Library** shows the saved version, its last review and the available export and removal actions. The browser can check withdrawals when it reconnects.

## Validate a package

```sh
npm run validate -- registry/devices/demo.example.practice-panel/0.1.0
npm run validate -- registry/devices/demo.example.practice-panel/0.1.0/device.json --json
npm run validate:catalog
```

Both CLI forms check the full directory and exit nonzero on failure. Each issue has a code, path and message. Catalog compilation also checks directory identity, the digest-bound demo pin or registry review, and the withdrawal list. See the [schema notes](docs/schema.md) and [implementation plan](docs/implementation-plan.md).

## Author a local guide

Select **Editor** to start with an empty definition or **Edit a local copy** on the Practice Panel page. Add identity and source details, import a permitted panel image, then label its control regions. The workflow editor connects instructions to controls, states and evidence. **Preview** runs the same panel and guide components used by the catalog.

Under **Local drafts and packages**, save a named draft in IndexedDB or open a ZIP. **Export ZIP** validates the package and downloads a portable copy. Every import opens as unreviewed. See the [authoring walkthrough](docs/contributor-guide.md) and the [Milestone B report](docs/milestone-reports/B.md).

## Reproduce the checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

The browser smoke starts an ephemeral loopback production preview and saves screenshots in test-results/screens. Keyboard and axe results and assistive-technology testing limitations are recorded in [Milestone A](docs/milestone-reports/A.md).

Real-device coverage is blocked pending owner selection. See the [Milestone C report](docs/milestone-reports/C.md). The project has no account system, telemetry or connection to equipment. Original code and schema use Apache-2.0. Original docs, guide data and artwork use CC BY 4.0. See [NOTICE](NOTICE), [contribution instructions](CONTRIBUTING.md) and [security reporting](SECURITY.md).
