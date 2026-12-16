# Proposal

## Why

Feature rules need to activate and expire at configured times so scheduled releases can use a single rules payload.

## What Changes

- Add optional `startTime` and `endTime` bounds to feature rules. The start is inclusive and the end is exclusive.
- Use the evaluating runtime's clock once per invocation when request `currentTime` is null or undefined. Use the supplied timestamp otherwise.
- Apply rule timing to evaluation and its explanation, including when an inactive rule precedes a later eligible rule.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation` gains time-aware rule matching and nullish request clock fallback.
- `rules-payload` defines the optional rule timestamp fields.

## Impact

The shared payload schema, TypeScript reference implementation, evaluation and schema fixtures, and documented evaluation contract need updates.
