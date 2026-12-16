# Proposal

## Why

Feature rules and segments need to target timestamps such as a user's signup date using a common representation across local and remote evaluation.

## What Changes

- Add the `datetime` custom context field type with values and comparison operands expressed as integer Unix epoch milliseconds.
- Support `eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `exists`, and `notExists` for datetime conditions in feature rules and segments.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` adds the type declaration and field-specific condition validation.
- `feature-evaluation` defines datetime context validation, comparisons, and presence checks.

## Impact

The shared payload schema, TypeScript reference, intent document, and shared validation and evaluation fixtures are affected.
