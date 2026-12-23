# Changelog

## Unreleased

- The README is shorter and opens with a demo of the washer's guide. [Using the app](docs/using-the-app.md) and [hosting it](docs/hosting.md) have their own pages. The evidence page starts with what Codex built, and a test follows every link between the documents.
- When a guide stops, the heading below **Copy what happened** no longer touches the button.
- A skill for coding agents, [map-a-device](.agents/skills/map-a-device/SKILL.md), covers adding a real device: exact model, evidence, measured drawing, guides that start nothing, and a blank checklist for the owner. Claude Code tried it on an invented remote. Codex hasn't run it yet.
- Every Monday, GitHub repeats all tests and the dependency audit, goes through the live app like a visitor on a phone, and opens the links in the contest submission. A problem opens one issue, and the next clean run closes it. A dead link to a manufacturer's manual is only a warning.
- Print sheets for checked devices end with a QR code sticker. Scanning it opens the printed guide's device page on a phone, where the model check still comes first. The page says so if that version was replaced or withdrawn. **Show the QR code** shows the same code on screen. Nobody has scanned one from paper with a real phone yet.
- Find buttons on your own photo of the LG washer or the Voltas remote. Take one photo and tap four named spots. The app draws a box round the other buttons, asks whether the boxes fit, and shows your photo in the rest of the guide. It never saves or sends the photo, and a photo never answers a step. A sample lets anyone try it without the device. The washer's positions come from LG's product pictures and haven't been tried on the real washer yet.
- Guide steps fit on one phone screen. Each step marks only its own controls, and a tall remote opens as a close-up on them. The answers now say **Yes, I see this** and **No, it looks different**.
- While **Start guide** is unavailable, the page says what is still needed. The label check ignores spaces, and every letter, digit and suffix still has to match.
- Catalog cards say what the appliance is and link straight to its guides. Model codes use a plain typeface, so they are easier to compare with a label.
- Every page links to the problem form, the source code and the privacy and accessibility notes. A page that fails to load says so and offers a reload. A link to an unknown version of a known device offers the current one.
- Correct outdated statements in the contributing, security, review and research docs.
- LG and Voltas 0.1.1 correct the credit text and carry over the owner's 2026-12-06 device checks. The catalog lists 0.1.1 for both devices. Each 0.1.0 page links to its newer version.
- Refresh the README and changelog, record the Codex capabilities used for the submission, and document the pull request process in AGENTS.md.

## 0.1.0 · 2026-12-06

The contest submission for PID schema 0.1.0 is tagged [v0.1.0](https://github.com/TamilvananK/physical-interface-kit/releases/tag/v0.1.0) and live on [GitHub Pages](https://tamilvanank.github.io/physical-interface-kit/). Both fictional guides advance to package 0.1.1 with cited mismatch help. The LG and Voltas 0.1.0 packages are device-tested by the owner (TamilvananK, 2026-12-06). The Voltas review covers finding buttons only.

- Explore two labeled Practice Panel variants, compare the exact model, and follow an observation guide with explicit mismatch and resume checks.
- Install the catalog from the browser and open it in a standalone window. The offline shell includes the web app manifest and original panel icons.
- Author a local definition using a sanitized image, keyboard or numeric mapping, source references and state-linked steps. Validate, export and re-import a bounded ZIP. Edits and imports open unreviewed.
- Save a version, verify its bytes, export or remove it from the local library. The worker retains a complete prior shell across updates. Known withdrawals block new sessions.
- Open tabs announce a waiting build. **Reload** switches the requesting tab to the new catalog. Each other tab offers its own reload, and a saved public guide resumes after label and state confirmation.
- Device pages show who checked a reviewed guide, when, and what the check covered.
- The category filter lists only categories present in the compiled catalog, alphabetically after **All categories**.
- Appliance cards come first. Device pages show guides after the model and variant and explain how unreviewed guides unlock. On phones, readers can expand the control directory, sources and attribution.
- During an update, the active worker can fetch its pinned panel image if the saved copy is unavailable. The catalog retries missing thumbnails when it learns of the new build.
- The search field and print selector fit narrow cards. The browser theme follows the light or dark page colour, and the library shows its storage retention message after a version is saved.
- The local library displays storage usage, quota and saved package sizes in B, KiB, MiB or GiB.
- Guides can keep the screen awake during observation. Device detail pages offer printable workflow sheets with numbered controls, exact identity and review status.
- Print sheets use a white page background and larger diagrams, with black-and-white number badges at control corners so the printed labels stay visible.
- A mismatch stops the guide and displays cited help or conservative generic guidance. Readers can preview and copy a local diagnostic note or download it as text.
- The first successful offline save can request persistent storage. The library reports the browser's retention decision.
- The registry reader now checks packaged images for embedded metadata. Copying a catalog package into the editor enforces its size limits while downloading. The detail page links to each package’s own attribution.
- The build emits browser dependency notices. The repository includes a local demo, study protocol, license inventory and release review. [D report](docs/milestone-reports/D.md)

### Known issues

An offline copy can miss a withdrawal until it reconnects. Clearing site storage can erase drafts and saved packages. Keep exported ZIPs. Imports, source licences and observations still require human review. The Voltas Cool-mode workflow awaits an official manual. Manual assistive-technology coverage, a physical-phone performance trace and formative user outcomes remain outstanding.

### Roadmap

1. Run Lighthouse checks on every pull request.
2. Add assist mode. It shows one step per screen, reads it aloud and never advances on its own.
3. Warn when a saved guide has not been checked for withdrawals in 30 days.
4. Run a three-person user test.

A Tamil interface with Tamil LG guides and a third real device come after the challenge. The Tamil guides need a qualified language reviewer and the same evidence checks as the originals.
