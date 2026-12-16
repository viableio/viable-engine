# Tasks

## 1. Payload contract and validation

- [x] 1.1 Add the named `semver` field type and extend ordering operand shapes in the shared JSON Schema and TypeScript types. Verify with type checking and shared schema fixtures for version declarations and ordering operands.
- [x] 1.2 Implement strict SemVer parsing and comparison in TypeScript. Verify full-string validation, leading-zero rules, ASCII prerelease ordering, numeric identifiers beyond the safe integer range, and metadata-insensitive precedence with focused tests.
- [x] 1.3 Validate version condition operands and allowed operators against the loaded registry in feature rules and segments. Run shared payload fixtures through the loader to verify that full versions load and that shorthand operands, malformed list entries, text operators on version fields, and string ordering on other fields are rejected.

## 2. Reference evaluation

- [x] 2.1 Validate and parse supplied version context values, accepting bare `MAJOR.MINOR` as patch zero. Use shared evaluation cases to verify shorthand, strict syntax, `ERROR` for malformed values even when unused, and presence behavior for omitted fields.
- [x] 2.2 Use the shared comparator for equality, ordering, and membership in rules and segments. Verify every operator, version boundaries, prerelease ordering, metadata equality, and unchanged numeric and text semantics with shared evaluation cases.
- [x] 2.3 Keep the original context strings in rollout and variant hash inputs. Verify with shared evaluation cases and hash vectors covering shorthand and build metadata.
- [x] 2.4 Update the current evaluation contract in `intent.md` and verify it describes the four field types, full condition operands, and context-only shorthand consistently with both spec deltas.

## 3. Integration checks

- [x] 3.1 Run `npm test` and `npm run lint` in `implementations/typescript` and verify that the shared schema, evaluation, and hashing suites pass for every implementation present.
