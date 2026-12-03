# Reading PID 0.1.0

The [JSON Schema](../packages/schema/pid-0.1.schema.json) defines the accepted fields, enums and collection limits. Regenerate strict TypeScript declarations with npm run types:generate. npm run typecheck detects drift. Strings resolve through the declared default locale. The viewer displays that locale for each instruction. `schemaVersion` selects the reader contract. `packageVersion` identifies an immutable edition of one device definition.

Normalized rectangles use the natural image's top left as the origin. Width and height must be positive, and the far edges must remain inside the unit square. Each workflow declares a starting state and step. Its confirmation edges form a single reachable acyclic path ending in finish or stop. Every mismatch terminates the session.

Packages contain exactly device.json, ATTRIBUTION.md and the declared local PNG, JPEG or WebP files in assets. Limits are 1 MiB for each text file, 8 MiB per raster, 4096 pixels per side and 25 MiB total. The reader checks decoded dimensions, file type, orientation and page count. A schema pass checks only the manifest. Validation and public registry admission are separate.

A package digest is lowercase SHA-256 of the UTF-8 JSON array of [path, hex SHA-256] pairs, sorted by path using JavaScript string order. Hash each file's bytes, except device.json, where object keys are recursively sorted and serialized as compact JSON with array order preserved. Use LF for attribution text to preserve its byte digest across checkouts. Demo packages need an ID/version digest pin. A real package needs a registry-controlled review for public guide sessions. A separate contributor-preview pin can list its digest for owner inspection while it is unreviewed. Changed bytes require a new package version and review. See [verification policy](verification-policy.md).

Common codes include E_SCHEMA_VERSION (unsupported reader version), E_SCHEMA (shape), E_DUPLICATE, E_REF, E_BOUNDS, E_GRAPH_CYCLE, E_GRAPH_UNREACHABLE, E_STATE_EDGE, E_LOCALE, E_SOURCE, E_ASSET, E_LIMIT, E_RISK and E_REVIEW_DIGEST. JSON field paths use array indices. File-level issues identify the package entry.

## ZIP exchange

Place the manifest and attribution at the root and the referenced images under assets/. The editor writes stored ZIP entries. Its reader also accepts deflated files. The ZIP may occupy up to 26 MiB on disk, with at most 100 entries, 1 MiB of central directory metadata and 25 MiB of expanded content. It accepts single-disk, regular files. Directory entries, ZIP64, encryption, symlinks, overlapping or unlisted data, unexpected paths and duplicate entries fail validation.

The importer preflights the standard end record, checks the directory and local headers using zip.js strict mode, and counts actual bytes as each entry streams into a bounded buffer. It checks CRCs, manifest semantics, exact asset membership, raster signatures and dimensions before opening a draft. The browser decodes each panel and compares the resulting dimensions with the manifest. The reader accepts static PNG, JPEG and WebP. Remove embedded EXIF before packaging a raster. Importing an individual image through the editor re-encodes it to PNG. [zip.js reader documentation](https://gildas-lormeau.github.io/zip.js/api/classes/ZipReader.html)

Exports record the canonical package digest described above in the UTF-8 ZIP comment as `pid-sha256=<64 lowercase hex digits>`. A changed comment or changed valid content fails comparison. A standard ZIP with an empty comment gets a computed digest on import. Entry order, compression and ZIP timestamps do not enter the digest. Neither a matching checksum nor a digest found in the public catalog gives a local import a review badge.

## Fields to start with

PID 0.1.0 accepts optional `workflow.safeStop` and `step.ifDifferent`. Each has the shape `{"text":{"en":"End this paper exercise here."},"sourceRefs":["original-plate"]}`. The text follows the existing default-locale rules. Supply 1–40 distinct source IDs from the same manifest. The CLI, editor and catalog reject missing or dangling references. Both fields are display text on the stopped screen. Neither supplies a transition. Older manifests can omit both and receive the generic stop message. The fictional guides with these additions have new immutable package editions, 0.1.1.

| Field | What it identifies or constrains |
| --- | --- |
| `device` | Stable ID, manufacturer, exact model and variant, supported category, default locale and declared locales. Retain suffixes in labels. |
| `sources` | IDs, titles, specific locators, rights and optional HTTPS URLs. Cite these IDs from panels, controls, workflows and steps. |
| `panels`, `controls` | Local raster, natural pixel dimensions, alt text, image license and normalized rectangles. Each control names its panel, kind, label, location and description. |
| `states`, `workflows` | Observable state labels, bounded low-risk steps, prerequisites, controls and expected observations. Confirmation edges agree on state. A mismatch stops. |
| `ATTRIBUTION.md` | Required UTF-8 companion file identifying creators, source and redistribution rights for this package. Its exact bytes enter the digest. |

Validate the whole directory with `npm run validate -- registry/devices/demo.example.practice-panel/0.1.1 --json`. Success returns a digest and empty issues array. Failure exits nonzero and identifies the code, path and message. Catalog admission also checks review and withdrawals. [Sample manifest](../registry/devices/demo.example.practice-panel/0.1.1/device.json) · [Semantic checks](../packages/core/src/semantic.ts)
