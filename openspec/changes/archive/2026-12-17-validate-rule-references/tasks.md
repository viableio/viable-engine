# Tasks

## 1. TypeScript condition validation

- [x] 1.1 Resolve every feature rule and segment context field and validate it against the operator matrix in the rules-payload delta. Verify through shared payload fixtures covering unknown fields, presence operands, identifier types, mixed membership entries, invalid text and ordering operators, full SemVer, and datetime safe-integer bounds. Include valid controls for all five field types and both presence operators.
- [x] 1.2 Validate every referenced segment ID for `in` and `notIn`. Verify through shared fixtures covering all-missing and mixed ID lists for both operators, plus empty and all-defined controls.
- [x] 1.3 Route condition validation failures through the loader's diagnostic path. Verify that engine factory errors identify the feature and rule or the segment, condition position, and reason for invalid references, operators, and operands, including a schema-rejected presence operand.
- [x] 1.4 Document field and segment constraints in `intent.md` and confirm the shared schema and TypeScript condition shapes still encode the local operator/value requirements. Verify that shared fixtures exercise both structural and semantic rejection through the validator.

## 2. Shared evaluation compatibility

- [x] 2.1 Correct the unresolved segment reference in the valid full-payload fixture and migrate the missing-segment evaluation cases to load rejection coverage. Keep evaluation cases for defined segments that apply and fail to apply, and verify that empty lists retain their existing semantics.
- [x] 2.2 Replace mixed-type operand evaluation cases with load rejection coverage and retain valid controls for strict scalar comparison, numeric ordering, and case-sensitive text matching. Verify the shared evaluation suite covers `notExists` for a declared field absent from the request and the existing SemVer and datetime behavior.

## 3. Integration checks

- [x] 3.1 Run `npm test` and `npm run lint` from `implementations/typescript`. Confirm the shared payload, evaluation, and hashing suites pass for the TypeScript reference, the only current implementation.
