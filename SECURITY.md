# Safety and correction reports

Report a problem to the repository owner through the existing private project channel. Include the package ID and version, the affected field or step and what you observed. Omit device serials, private images and credentials. Stop a guide on an unexpected observation.

A maintainer can withdraw an exact version by adding its deviceId and packageVersion to registry/withdrawals.json. Keep this record when publishing a correction under a new version. Rebuild locally to emit the feed and mark affected catalog entries. The app checks the feed directly when online and remembers withdrawals it has seen. A disconnected browser may still have an older view of the registry. If an online check fails, the guide stays at confirmation. See the [registry record format](registry/reviews/README.md). The editor imports ZIPs into an unreviewed local workspace, with byte limits enforced during extraction. It keeps archive entries in memory and checks the exact file set before displaying the package. See the [ZIP exchange limits](docs/schema.md#zip-exchange).

The production HTML includes a Content Security Policy restricting network requests and scripts to the app origin, allowing local image blobs and blocking objects, base URL changes and form submissions. Ajv compiles the repository’s fixed schema at runtime, which needs the script evaluation permission. The renderer treats package content as data. React positions panel rectangles with inline styles. Frame-ancestor restrictions require HTTP response headers from the eventual host. Hosting and its header configuration remain unverified.

## Boundaries for maintainers

Use an isolated static origin. Serve attribution as plain UTF-8 text, set `X-Content-Type-Options: nosniff`, and set `frame-ancestors 'none'` in an HTTP Content-Security-Policy header if embedding is unnecessary. Keep the production meta policy in the page. Cache fingerprinted app assets by filename. Allow the worker, app document and withdrawal feed to revalidate. A hosting error page returned for a missing feed must not masquerade as a valid withdrawal list.

Do not execute package-supplied code or expand an unknown ZIP with a general-purpose extractor as part of review. The bounded reader examines regular entries in memory. Directory validation is for stable local files. Review dependencies, workflow changes, source claims, image pixels and trust-record diffs before granting admission. Anyone with script execution on the app origin can access that origin’s storage. Keep unrelated applications off it.

For an incident, stop the affected session, retain a minimal private reproducer, withdraw the exact version and check the resulting local preview. Record which bytes, scopes and tests were reviewed for a replacement. The owner controls disclosure and any external release. [Threat-model review](docs/research/release-review.md) · [Policy](docs/verification-policy.md) · [License inventory](docs/licenses.md)
