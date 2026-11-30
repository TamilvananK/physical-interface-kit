# Two validation passes plus local asset inspection

Accepted for Milestone A.

Use the Draft 2020-12 schema as the source for TypeScript types. Compile locally with Ajv2020. Resolve scoped identifiers, transitions, locales and geometry after structure passes. Inspect local asset bytes in Node. A schema-only pass cannot prove an image exists or a graph terminates. Reject extensions in v0.1. [Ajv draft support](https://ajv.js.org/json-schema.html)
