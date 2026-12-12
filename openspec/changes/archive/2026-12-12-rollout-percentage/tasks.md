# Tasks

## 1. Payload contract

- [x] 1.1 Add optional bucket fields to the schema and TypeScript types, with shared valid and invalid schema fixtures covering defaults, empty strings, and invalid values. Run schema fixture tests.

## 2. Rollout evaluation

- [x] 2.0 Replace the context attribute type with a type excluding objects at any depth, validate runtime contexts, and verify supported values and object rejection with tests. Preserve JSON objects in feature and variant payloads.
- [x] 2.1 Implement SHA-1 input serialization and 48-bit bucketing in TypeScript. Add shared hash vectors covering strings, booleans, numeric edge cases, UTF-8, and threshold boundaries, and verify the vectors.
- [x] 2.2 Apply the first matching rule's rollout with own-key lookup and endpoint short circuits, returning `ROLLOUT_EXCLUDED` on exclusion and `BUCKET_VALUE_INVALID` when a partial rollout cannot hash the bucket value. Add shared cases for 0, 100, partial inclusion and exclusion, missing and ineligible attributes, defaults, custom bucket fields, and first-match precedence. Verify their results and reasons by running the shared cases.
- [x] 2.3 Update existing cases affected by rollout, including deferred rule fields, and run the TypeScript test suite and all existing implementations against shared data.
