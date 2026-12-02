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
