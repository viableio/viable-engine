# Proposal

## Why

Integer weights give payload producers and evaluators a shared unit of one hundredth of a percentage point. Computing buckets in the same unit lets rollout and variant selection compare integers directly.

## What Changes

- **BREAKING** Replace the rule field `rolloutPercentage` with `rolloutWeight` and the variant field `allocationPercentage` with `weight`. Both accept integers from 0 through 10000 inclusive, where 1250 represents 12.50%.
- Require non-empty variant arrays to have weights totaling exactly 10000.
- Derive integer buckets from 0 through 9999 using the existing SHA-1 input and digest prefix.
- **BREAKING** Expose the calculated integers in explanation traces as `rolloutBucket` and `variantAllocationBucket`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` defines the weight fields, accepted values, and variant totals.
- `payload-loading` rejects payloads that fail the updated validation rules.
- `feature-evaluation` defines integer bucket calculation, comparisons, and trace fields.

## Impact

The shared JSON Schema, TypeScript reference implementation, and shared evaluation, schema, and hash fixtures change together. SDK and remote evaluation callers need to coordinate payload producer and consumer upgrades.
