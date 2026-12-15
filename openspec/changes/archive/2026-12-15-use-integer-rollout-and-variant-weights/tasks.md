# Tasks

## 1. Payload contract

- [x] 1.1 Change the shared schema and TypeScript payload types to require `rolloutWeight` and `weight`. Update shared schema fixtures and verify zero, an interior weight, and 10000 pass, while missing fields, legacy fields, fractions, strings, and out-of-range values fail.
- [x] 1.2 Update semantic validation to sum integer weights directly. Verify load accepts an omitted or empty variants array and totals of 10000, and rejects non-empty arrays with totals below or above 10000.

## 2. TypeScript bucketing and evaluation

- [x] 2.1 Implement the integer bucket conversion in `src/hash.ts`. Update `test-data/hashing/hash.json` and `test/hashing.test.ts` to verify exact buckets, both bucket purposes, digest prefix endpoints, and the existing inputs and SHA-1 digests.
- [x] 2.2 Update rollout and variant selection in `src/rollout.ts` and `src/engine.ts`. Convert shared evaluation inputs to integer weights and verify strict equality boundaries, zero-weight variants, zero and full rollout, and full rollout without a bucket attribute.
- [x] 2.3 Update the explanation trace types and fixtures to report `rolloutBucket` and `variantAllocationBucket`. Verify the trace values equal the decision buckets, fields remain absent when their bucket is skipped, and the explanation result matches evaluation.

## 3. Integration verification

- [x] 3.1 Run `npm test` in `implementations/typescript` to type-check the reference implementation and run the shared evaluation, hashing, and schema tests. Verify legacy field occurrences in active code and fixtures are limited to rejection coverage.
