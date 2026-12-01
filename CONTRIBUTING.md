# Contributing locally

Start with a scratch copy of a fictional package. The owner has selected an LG washer and a Voltas remote. Device checks and digest-bound reviews remain outstanding. Use the existing private project channel for corrections. Share the device ID, version, step, actual observation and source locator. Remove personal identifiers from notes and media. [Correction template](.github/ISSUE_TEMPLATE/guide-correction.md)

1. Identify the exact model, variant and scope. Gather a permitted diagram or photo, evidence for each control and observation, and the rights to distribute every file. Do not include a manual simply because it is publicly readable.
2. Prepare the package in the editor or edit the directory directly. Keep attribution with the files. Try the CLI and both the confirmed and mismatch paths. [Authoring walkthrough](docs/contributor-guide.md) · [Schema](docs/schema.md)
3. Record the commands, outcomes, keyboard path, source locations, credits and remaining review needs in a local change description. The repository contains a PR template for this purpose. Diffs that update a trust pin also need human review of the corresponding bytes. [Change template](.github/pull_request_template.md)
4. A maintainer checks source accuracy, exact identity, rights and safety before adding a new immutable version. An importer cannot grant review status. Report an erroneous existing version for withdrawal. [Review policy](docs/verification-policy.md)

Use Node 24 and the committed lockfile. Run the full command sequence in the README. Keep experimental packages outside `registry/devices` until admission. Original contributions follow the repository’s separate code and content licenses. Identify any exceptions at the asset level. Publication requires the owner’s separate authorization.
