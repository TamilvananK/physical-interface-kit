# Reading PID 0.1.0

The [JSON Schema](../packages/schema/pid-0.1.schema.json) defines the accepted fields, enums and collection limits. Regenerate strict TypeScript declarations with npm run types:generate. npm run typecheck detects drift. Strings resolve through the declared default locale. The A reader displays that locale for every instruction.

Normalized rectangles use the natural image's top left as the origin. Width and height must be positive, and the far edges must remain inside the unit square. Each workflow declares a starting state and step. Its confirmation edges form a single reachable acyclic path ending in finish or stop. Every mismatch terminates the session.

Packages contain exactly device.json, ATTRIBUTION.md and the declared local PNG, JPEG or WebP files in assets. Limits are 1 MiB for each text file, 8 MiB per raster, 4096 pixels per side and 25 MiB total. The reader checks decoded dimensions, file type, orientation and page count. A schema pass checks only the manifest. Validation and public registry admission are separate.

A package digest is lowercase SHA-256 of the UTF-8 JSON array of [path, hex SHA-256] pairs, sorted by path using JavaScript string order. Hash each file's bytes, except device.json, where object keys are recursively sorted and serialized as compact JSON with array order preserved. Use LF for attribution text to preserve its byte digest across checkouts. The A catalog recognizes only separately pinned demo digests. A future human review must bind the reviewed scope to a specific digest.

Common codes include E_SCHEMA_VERSION (unsupported reader version), E_SCHEMA (shape), E_DUPLICATE, E_REF, E_BOUNDS, E_GRAPH_CYCLE, E_GRAPH_UNREACHABLE, E_STATE_EDGE, E_LOCALE, E_SOURCE, E_ASSET, E_LIMIT, E_RISK and E_REVIEW_DIGEST. JSON field paths use array indices. File-level issues identify the package entry.
