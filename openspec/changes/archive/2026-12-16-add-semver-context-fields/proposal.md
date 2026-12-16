# Proposal

## Why

Feature rules and segments need to target application and SDK versions for staged releases. Comparing versions as text can put `2.10.0` before `2.9.0`, producing incorrect targeting decisions.

## What Changes

- Add `semver` to the supported custom context field types. Values are JSON strings.
- Support `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `exists`, and `notExists` for these fields in feature rules and segments. Ordering, equality, and membership use SemVer 2.0.0 precedence, including prerelease ordering and ignoring build metadata. Presence operators take no operand.
- Require full SemVer 2.0.0 strings for condition operands and each membership list entry. Reject unsupported operators and malformed operands on `semver` fields when loading the payload.
- Accept full SemVer 2.0.0 strings in the evaluation context. Also accept a bare `MAJOR.MINOR` string and compare it as `MAJOR.MINOR.0`. Reject major-only strings, prefixes such as `v`, and leading zeroes in core components or numeric prerelease identifiers. SemVer-valid build metadata such as `+007` is accepted.
- Return the existing `ERROR` result for malformed supplied context values. An omitted version field matches only `notExists`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` adds the field declaration and defines valid operators and operands for version conditions.
- `feature-evaluation` defines context validation and SemVer comparison for feature rules and segments.

## Impact

The change affects the shared payload schema, TypeScript payload types and validation, and the reference evaluator. Shared schema and evaluation fixtures will cover ordering, prereleases, build metadata, shorthand, malformed values, and missing fields so future implementations can verify parity.
