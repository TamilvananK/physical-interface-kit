# How a definition reaches a guide

![A local draft can travel as an unreviewed ZIP. The catalog compiler checks registry pins, reviews and withdrawals before routing a version to the app. Exact-label checks guard guide sessions, and digest verification makes saved packages available offline.](architecture.svg)

```mermaid
flowchart LR
    Dir[Local package directory] --> Reader[Node reader and image decode]
    Reader --> CLI[Independent validation CLI]
    Reader --> Compiler[Catalog compiler]
    Policy[Demo pins, reviews, aliases, withdrawals] --> Compiler
    Compiler --> Static[Versioned static catalog and assets]
    Static --> Viewer[Panel and Guide]
    Static --> Save[Save offline and verify digest]
    Save --> Cache[Local package cache]
    Cache --> Viewer
    Worker[Scoped service worker] --> Shell[Revisioned app shell]
    Banner[UpdateBanner and shell.ts] -->|Reload requests activation| Worker
    Worker -->|controllerchange in each open tab| Banner
    File[Local raster or ZIP] --> Editor[Lazy editor and bounded package I/O]
    Editor <--> Drafts[IndexedDB drafts]
    Editor --> Viewer
    Editor --> ZIP[Portable unreviewed ZIP]
    Schema[PID JSON Schema and semantic checks] --> Reader
    Schema --> Editor
    Viewer --> Engine[Pure guide reducer]
```

The catalog compiler reads a directory under `registry/devices/<id>/<version>/`. It checks identity and the package digest against records controlled by the registry. The CLI can validate the same directory without admitting it to the catalog. The build emits static files, a compiled index and the withdrawal feed. The worker caches the initial shell and fingerprinted application assets. Saving a device copies its versioned content into a separate cache and marks it ready only after readback and digest verification.

The guide reducer accepts explicit observations. The public player stores a replayable sequence for pause/resume and rechecks the exact label and current state. Editor preview uses the same panel and player with local blob URLs. Saving a draft, exporting or reopening a ZIP stays on the contributor side of the review boundary. [Architecture decisions](adr/0001-architecture.md) · [Review policy](verification-policy.md)

### Finding buttons on a photo

A flat panel looks different from every angle, but four known points settle the angle. [`pointing.ts`](../packages/core/src/pointing.ts) takes four taps on named controls and works out where the others must be. It refuses taps that are out of order or almost in a line, photos taken from too far to one side, and buttons too small to tap reliably. It gives no position for a control outside the photo or far from the four taps.

A package's drawing is only approximate, so the real positions come from [`photo-positions.json`](../registry/photo-positions.json), bound to one package digest. [How a record works](../registry/reviews/README.md#positions-on-a-photo). The dialog and the picture are in `apps/web/src/photo/`. They sit outside the guide reducer and can't send it an event, so a photo can't answer a step.

### Sticker links

A printed QR code opens `#/device/<id>/<version>?guide=<guide id>`. [`links.ts`](../apps/web/src/links.ts) makes and reads that address. The device page puts the named guide first and selects it for printing. It ignores a guide ID it doesn't know. From a replaced version, the link to the newer one keeps the guide.

A printed address can't be corrected later. Keep this route working, keep published versions in the registry, and keep a guide's ID when it moves to a new version. The code itself comes from the `uqr` library. The tests read it back with a different one, `jsqr`, which isn't part of the app.

### Installing under a subpath

Vite copies the contents of `apps/web/install/` beside the built index. The web app manifest supplies both working names and a stable app ID. Its relative start URL and scope follow the host directory, including deployments below the origin root. The app keeps its header, back links and versioned hash routes in the standalone window.

The worker installs the manifest and six icon files in the same SHA-256-checked batch as the HTML, boot JavaScript and CSS. Requests for these stable icon and manifest URLs read the active revision's cache while an update waits. The gzip budget uses that same list of shell files. Device packages still require a separate verified save.

### Updating an open tab

The active worker serves its complete cached shell on ordinary reloads. A newer worker installs its integrity-checked boot files in a separate revision cache and waits. In a controlled tab, `offline/shell.ts` detects an already-waiting worker or an installation that finishes later. It checks on load, when the tab becomes visible and every 15 minutes while visible, with at least a minute between network checks.

**Reload** sends `SKIP_WAITING` to the waiting worker. The worker accepts the message from a same-origin client, activates, retains one complete previous shell and claims the open tabs. The tab that requested activation reloads once on `controllerchange`. Other tabs keep their running bundle and offer **Reload to finish the update**. The first worker claim is silent. Public guide progress is keyed by package digest and workflow, so reloading the same guide restores its saved step paused and requires the exact label and current state before resuming.

### Weekly check

[`weekly.yml`](../.github/workflows/weekly.yml) runs every Monday, or when someone starts it by hand. It repeats the pull request checks. Then [`live.ts`](../tests/e2e/live.ts) runs the phone, photo and sticker tests on the live app and opens each address in [`published-links.ts`](../tests/e2e/published-links.ts) without signing in. A missing or moved page fails the run. github.com can turn away the shared machines this runs on, so an unclear answer from it is only a warning. A dead link to a manufacturer's manual is only a warning too.

Only the last job can write, and it can write only issues. It opens one issue for a problem and adds later problems to it. It closes the issue once everything passes and every submitted link has opened.

GitHub pauses the schedule after 60 days without activity in the repository. To start it again, open **Actions**, choose **Weekly check** and select **Enable workflow**.
