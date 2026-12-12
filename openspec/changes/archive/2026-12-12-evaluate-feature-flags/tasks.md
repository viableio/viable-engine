# Tasks

## 1. Payload contract

- [x] 1.1 Require boolean `enabled` in the feature schema and TypeScript `Feature` type. Update existing feature fixtures and replace the old enabled-field rejection fixture with missing and non-boolean cases. Verify the schema fixture tests accept both boolean values and reject missing and mistyped values.
- [x] 1.2 Add `endsWith` to the text operator schema and `TextCondition`. Verify shared schema fixtures accept a string suffix and reject a missing or mistyped suffix.

## 2. Reference evaluation

- [x] 2.1 Implement condition matching with own context keys, strict scalar equality and membership, case-sensitive text predicates, numeric comparisons, and presence checks. Verify shared cases exercise every operator, missing keys, null, type mismatches, and suffix matching.
- [x] 2.2 Replace the loaded engine's evaluation stub with feature lookup, the disabled check, and ordered conjunction matching. Return the optional feature payload on success. Verify shared cases cover disabled features, all or only some conditions matching across context types, empty conditions, no rules, no match, omitted payload, and the deferred fields. Replace the stub assertions with tests for unknown ids, repeatability, independent result payloads, and short-circuiting at disabled features and first matches.
- [x] 2.3 Run the shared cases from `test-data/cases` in the TypeScript suite using each case's payload, feature id, context, and expected result. Verify the complete reference suite with `npm test` in `implementations/typescript` and run the same cases against every other implementation present.
