# Safety and correction reports

If something looks different from the guide, stop.

- **A wrong or unsafe guide:** open a [guide correction](https://github.com/TamilvananK/physical-interface-kit/issues/new?template=guide-correction.md). Include the package ID and version, the affected step and what you saw. Issues are public, so leave out serial numbers, private pictures and credentials.
- **A security problem in the app:** open an issue that says you found one, without the details. The owner will arrange a private way to share them. Private vulnerability reports are not switched on for this repository.

A maintainer can withdraw an exact version by adding its deviceId and packageVersion to registry/withdrawals.json. Keep this record when publishing a correction under a new version. Rebuild locally to emit the feed and mark affected catalog entries. The app checks the feed directly when online and remembers withdrawals it has seen. A disconnected browser may still have an older view of the registry. If an online check fails, the guide stays at confirmation. See the [registry record format](registry/reviews/README.md). The editor imports ZIPs into an unreviewed local workspace, with byte limits enforced during extraction. It keeps archive entries in memory and checks the exact file set before displaying the package. See the [ZIP exchange limits](docs/schema.md#zip-exchange).

The production HTML includes a Content Security Policy restricting network requests and scripts to the app origin, allowing local image blobs and blocking objects, base URL changes and form submissions. Ajv compiles the repository’s fixed schema at runtime, which needs the script evaluation permission. The renderer treats package content as data. React positions panel rectangles with inline styles. Frame-ancestor restrictions require HTTP response headers, so a page cannot set them for itself.

The live app runs on GitHub Pages, which does not let a site choose its response headers. On 2026-12-23 the live page sent `Strict-Transport-Security`. It did not send `X-Content-Type-Options` or a `frame-ancestors` rule, so another site could show the app inside a frame. The app has no accounts, holds no secrets and cannot operate a device. Any other Pages site under the same account would share its browser storage.

## Boundaries for maintainers

Use an isolated static origin. Serve attribution as plain UTF-8 text, set `X-Content-Type-Options: nosniff`, and set `frame-ancestors 'none'` in an HTTP Content-Security-Policy header if embedding is unnecessary. Keep the production meta policy in the page. Cache fingerprinted app assets by filename. Allow the worker, app document and withdrawal feed to revalidate. A hosting error page returned for a missing feed must not masquerade as a valid withdrawal list.

Do not execute package-supplied code or expand an unknown ZIP with a general-purpose extractor as part of review. The bounded reader examines regular entries in memory. Directory validation is for stable local files. Review dependencies, workflow changes, source claims, image pixels and trust-record diffs before granting admission. Anyone with script execution on the app origin can access that origin’s storage. Keep unrelated applications off it.

For an incident, stop the affected session, keep the smallest example that shows the problem, withdraw the exact version and check the resulting local preview. Record which bytes, scopes and tests were reviewed for a replacement. The owner controls disclosure and any external release. [Threat-model review](docs/research/release-review.md) · [Policy](docs/verification-policy.md) · [License inventory](docs/licenses.md)
