# Tasks

## 1. Payload contract

- [x] 1.1 Add the datetime declaration to the JSON Schema and TypeScript field type constant. Add a shared payload fixture that declares a datetime field and verify the loader accepts it.
- [x] 1.2 Extend TypeScript field-specific condition validation for rule and segment datetime conditions. Add shared valid and invalid payload fixtures covering signed safe-integer operands, invalid operand types and ranges, unsupported operators, and presence operator shape. Verify these through the payload loader tests.

## 2. Evaluation and shared parity

- [x] 2.1 Validate supplied datetime properties in TypeScript context normalization and route them through the numeric comparison and bucket paths. Add shared evaluation cases covering all eight operators across feature rules and segments, missing fields, zero and negative timestamps, safe-integer limits, invalid values on unused properties, and numeric bucket parity. Verify the results through the shared cases suite.
- [x] 2.2 Update the current evaluation contract in `intent.md` and verify it agrees with the datetime payload and evaluation specs.
- [x] 2.3 Run `npm test` and `npm run lint` in `implementations/typescript` to verify the reference and shared data together. Run the shared cases in any additional implementation present when applying the change.
