# Proposal

## Why

Features can declare variants, but evaluation never selects them. SDKs and the main Viable app need the same deterministic assignment and payload for a given feature and context.

## What Changes

- Select variants only for contexts admitted by the first matching rule's rollout. Stack allocations in array order and use the existing hash inputs with purpose `variant`.
- Return the selected variant's id as `variantKey` and use reason `VARIANT_MATCH`. Use an object payload from the variant, including `{}`, or fall back to the feature payload when the variant payload is omitted or null.
- At full rollout, preserve enablement when the bucket value is missing or null. Assign a sole variant with 100 percent allocation even without a bucket value.
- Accept null as a variant payload in the shared schema.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation` adds variant bucketing, assignment, and result semantics.
- `rules-payload` accepts null variant payloads.

## Impact

The TypeScript reference engine, evaluation reason type, shared JSON Schema, and shared evaluation, hashing, and schema fixtures are affected. Consumers that exhaustively handle evaluation reasons need to handle `VARIANT_MATCH`.
