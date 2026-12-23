# Contributing

Start with a scratch copy of a fictional package. The LG washer and the Voltas remote are reviewed, and their records are in the [review index](registry/reviews/index.json).

To report a mistake in a guide, open a [guide correction](https://github.com/TamilvananK/physical-interface-kit/issues/new?template=guide-correction.md). Give the device ID, version and step, what you saw and where the right answer comes from. Leave serial numbers, faces and other personal details out of notes and pictures. For a security problem, follow [SECURITY.md](SECURITY.md).

1. Identify the exact model, variant and scope. Gather a permitted diagram or photo, evidence for each control and observation, and the rights to distribute every file. Do not include a manual simply because it is publicly readable.
2. Prepare the package in the editor or edit the directory directly. Keep attribution with the files. Try the CLI and both the confirmed and mismatch paths. [Authoring walkthrough](docs/contributor-guide.md) · [Schema](docs/schema.md)
3. Record the commands, outcomes, keyboard path, source locations, credits and remaining review needs in a local change description. The repository contains a PR template for this purpose. Diffs that update a trust pin also need human review of the corresponding bytes. [Change template](.github/pull_request_template.md)
4. A maintainer checks source accuracy, exact identity, rights and safety before adding a new immutable version. An importer cannot grant review status. Report an erroneous existing version for withdrawal. [Review policy](docs/verification-policy.md)

Use Node 24 and the committed lockfile. Run the full command sequence in the README. Keep experimental packages outside `registry/devices` until admission. Original contributions follow the repository’s separate code and content licenses. Identify any exceptions at the asset level. The owner approves every merge, and each merge publishes the live app.
