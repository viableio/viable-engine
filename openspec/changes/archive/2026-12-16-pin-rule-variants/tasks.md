# Tasks

## 1. Payload contract and loading

- [x] 1.1 Add optional `variantId` to the shared JSON Schema and TypeScript `FeatureRule` type. Verify schema fixtures for omitted, string, explicit null, and malformed pin values with the TypeScript fixture runner.
- [x] 1.2 Validate present pins against the containing feature's variant IDs during payload loading. Verify successful references and rejection of unknown IDs, IDs present only on another feature, and null without a null-ID variant using shared payload fixtures and loader tests.

## 2. TypeScript evaluation and explanation

- [x] 2.1 Assign a pinned variant only after the first matching rule admits the context. Verify shared evaluation cases for pinned internal testers, weighted customers, zero allocation weight, explicit null, full rollout without a bucket value, partial admission and exclusion, a missing partial rollout bucket value, and zero rollout with a later matching rule.
- [x] 2.2 Verify explanation returns the same decision as evaluation for a pin, reports the rollout bucket when computed, and omits the variant allocation bucket. Cover full and partial rollout in the TypeScript explanation tests.
- [x] 2.3 Document the optional pin and its rollout behavior in `intent.md`. Verify the documented wire field, null semantics, and gate order against the delta specs.

## 3. Integration

- [x] 3.1 Run `npm test` and `npm run lint` in `implementations/typescript`. Verify existing unpinned cases and shared SHA-1 vectors still pass, and run the shared cases against any other implementation present after the TypeScript reference passes.
