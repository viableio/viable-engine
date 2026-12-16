# Tasks

## 1. Payload contract

- [x] 1.1 Add optional integer epoch-millisecond bounds to the shared `featureRule` schema and the TypeScript `FeatureRule` type in `payload.ts`. Update the schema description and add shared fixtures under `test-data/schema` covering both optional fields, integer values, equal and reversed bounds, and rejected null, string, and fractional bounds. Run the TypeScript fixture checks.

## 2. Reference evaluation

- [x] 2.1 Update `EvaluationContext` and `normalizeContext` in `evaluate.ts` so null, explicit undefined, and omission use the runtime clock. Update `evaluate.test.ts` with a mocked clock to verify one read per evaluation or explanation, reuse throughout the trace, and zero reads for a valid supplied timestamp. Verify that invalid supplied values still produce `ERROR`.
- [x] 2.2 Apply the bounds in `featureRuleMatches` using the normalized time supplied by `engine.ts`. Add shared cases under `test-data/cases` covering inclusive and exclusive boundaries, one-sided and absent bounds, empty windows, failed conditions within a window, later-rule selection, and `NO_RULE_MATCH`. Verify inactive entries in explanation traces, including diagnostic-only entries.
- [x] 2.3 Update the evaluation contract in `intent.md` and verify that the documented timestamp units, clock fallback, and bound comparisons match the delta specs.

## 3. Integration verification

- [x] 3.1 Run `npm test` from `implementations/typescript` to type-check and run the shared schema, evaluation, and hashing suites. Run the same shared data against any additional implementations present at apply time.
