# Tasks

## 1. Payload contract

- [x] 1.1 Update the shared JSON Schema and TypeScript payload types to require non-empty variants, allow explicit null IDs, and remove feature-level payloads. Update shared schema fixtures to exercise missing and empty variants, both valid sole IDs, invalid IDs, and rejected feature-level payloads.
- [x] 1.2 Update TypeScript semantic validation to enforce a 10000 weight total per feature and preserve ID uniqueness with nullable IDs. Verify shared fixtures cover valid and invalid totals, including a sole variant with an incorrect weight, duplicate string and null IDs, and a multivariant feature with one null ID.

## 2. TypeScript reference evaluation

- [x] 2.1 Update assignment in `engine.ts` to select a sole variant directly after rollout and bucket multiple variants through the existing allocation path. Verify shared cases for sole assignments with valid and invalid bucket values, zero and partial rollout, and full rollout with multiple variants and a missing or unusable bucket value.
- [x] 2.2 Update the result contract in `evaluate.ts` and the shared decision path to return `RULE_MATCH`, the selected variant's nullable ID, and its optional object payload. Update shared expected results and verify object, empty object, null, and omitted variant payloads, plus both allowed variant ID forms.
- [x] 2.3 Update explanation tests and shared trace cases to verify that a sole assignment omits `variantAllocationBucket` even with a valid bucket attribute, partial rollout can still report `rolloutBucket`, and successful multivariant allocation reports its existing bucket.

## 3. Integration verification

- [x] 3.1 Run `npm test` from `implementations/typescript` and verify that the shared evaluation, schema, and SHA-1 hashing vectors pass. Run the same shared fixtures against every other implementation present after the TypeScript reference passes.
