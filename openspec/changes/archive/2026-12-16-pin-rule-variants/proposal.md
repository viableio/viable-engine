# Proposal

## Why

Every matching rule draws from the feature's weighted variant allocation. Viable needs to give internal testers a specific variant while using weighted allocation for customers.

## What Changes

- Let a feature rule optionally pin one of its feature's variants.
- Apply the first matching rule's rollout gate before assigning the pinned variant. An admitted pinned rule assigns directly without computing a variant bucket.
- Continue using the feature's allocation for admitted rules without a pin.
- Validate pin references when loading the payload.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation` gains direct variant assignment after rollout.
- `rules-payload` gains an optional rule field and a same-feature reference check.
- `payload-loading` covers rejection of unresolved pin references.

## Impact

The shared payload schema, TypeScript payload types, loader validation, evaluation and explanation paths, and shared fixtures are affected. Existing payloads without pins retain their evaluation behavior.
