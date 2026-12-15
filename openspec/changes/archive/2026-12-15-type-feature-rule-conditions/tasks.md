# Tasks

## 1. Payload contract

- [x] 1.1 Define named TypeScript condition shapes and constants, update the shared schema, and update shared schema fixtures. Verify acceptance of mixed and empty condition arrays, both segment operators, empty ID lists, undefined IDs, and untyped segment definitions. Verify rejection of the top-level feature rule `segments` field, invalid discriminators and operands, duplicate IDs, and typed conditions inside segment definitions.

## 2. TypeScript reference evaluation

- [x] 2.1 Dispatch feature rule conditions by type in the shared rule matcher and reuse context condition evaluation for segment membership. Update shared evaluation fixtures and verify inclusion, exclusion, undefined IDs, empty ID lists, mixed and multiple segment conditions, and an empty feature rule conditions array.
- [x] 2.2 Exercise the same matcher through evaluation and explanation. Verify that a failing segment condition allows a later rule to match, and that rollout and explanation traces still reflect the selected rule.

## 3. Integration

- [x] 3.1 Run `npm --prefix implementations/typescript test` from the repo root and confirm the shared evaluation, schema, and hashing suites pass. Run the same shared cases in any additional implementations present and verify parity.
