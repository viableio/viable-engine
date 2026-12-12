# Tasks

## 1. Reference behavior and shared cases

- [x] 1.1 Add shared evaluation cases for segment rule conjunction, alternative rules, empty rules and empty conditions; verify their expected results against the specification.
- [x] 1.2 Add shared cases for empty and multiple segment references, missing ids, matching and failing feature conditions, later rule selection, and rollout after a segment match; update existing cases whose conditions-only expectations change.
- [x] 1.3 Implement segment matching in the TypeScript reference using the existing condition matcher and verify all shared cases pass.
- [x] 1.4 Update the feature rule description in the shared schema and verify schema fixtures and TypeScript types remain consistent with the unchanged payload shape.

## 2. Parity and integration

- [x] 2.1 Run the full TypeScript test suite, including shared evaluation and schema fixtures, and resolve regressions.
- [x] 2.2 Port the reference behavior to any other implementations present at apply time and run the same shared evaluation cases against each; verify matching results and rollout buckets.
