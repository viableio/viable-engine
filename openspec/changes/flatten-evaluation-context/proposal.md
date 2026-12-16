# Proposal

## Why

Callers need a single request context and a payload-defined list of custom fields. Removing context types gives feature rules, segment conditions, and bucketing one field lookup model.

## What Changes

- **BREAKING** Replace nested context types with optional `identifier`, `currentTime`, and `properties` fields. Default omitted time to the evaluating runtime's clock in Unix epoch milliseconds.
- **BREAKING** Add a required `contextFields` array of custom field definitions. Reject undeclared or mistyped custom properties during evaluation.
- **BREAKING** Replace condition selectors with `field`. Use `bucket.field` for rollout and variant allocation and default it to `identifier`.
- Make `identifier` and custom properties available to selectors. Reserve request time for a future evaluation change.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` describes the custom field registry and field selectors.
- `feature-evaluation` describes request validation, field lookup, and bucketing.

## Impact

The shared payload schema, TypeScript evaluator and loader, SDK and main app inputs, and shared fixtures need coordinated updates.
