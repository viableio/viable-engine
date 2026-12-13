# Tasks

## 1. Variant payload contract

- [x] 1.1 Accept null in the shared variant payload schema and TypeScript type. Add shared schema fixtures for explicit null and invalid scalar or array payloads, and verify they pass the schema fixture suite.

## 2. TypeScript reference evaluation

- [x] 2.1 Integrate variant selection after first-match rollout admission. Verify shared cases for omitted and empty variants, partial rollout inclusion and exclusion, zero rollout, first-match ordering, custom bucket fields and salt, and full rollout with missing or null bucket values for both sole and multiple variants.
- [x] 2.2 Use the variant hash purpose and ordered cumulative allocations in integer hundredths. Verify shared hash vectors for identical rollout and variant inputs with different purposes, and cover 20/50/30 allocation, a threshold boundary, zero allocation, and fractional percentages.
- [x] 2.3 Return the selected variant id, `VARIANT_MATCH`, and a clone of the resolved payload. Verify shared cases for object and empty object overrides, omitted and null variant payloads, and omission when the feature supplies no fallback.

## 3. Integration verification

- [x] 3.1 Run `npm test` in `implementations/typescript` to verify type checking and all shared evaluation, hashing, and schema data against the reference engine.
