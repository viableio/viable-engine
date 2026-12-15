# Proposal

## Why

Standard and multivariant flags currently supply configuration through different paths. Requiring variants gives every flag the same payload model and makes allocation a separate step only for flags with multiple variants.

## What Changes

- **BREAKING** Require at least one variant per feature, remove feature-level `payload`, and require variant weights to total exactly 10000.
- Accept null variant IDs. A sole variant should use a null ID, and a non-empty string ID is also valid.
- Assign a sole variant directly after rollout. Allocate among multiple variants using the configured bucket attribute and return `BUCKET_VALUE_INVALID` if that value cannot be bucketed.
- **BREAKING** Return `RULE_MATCH` for every successful assignment, with the selected variant's ID and optional payload.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` defines required variants, nullable IDs, and payload validation.
- `feature-evaluation` defines assignment, result fields, reasons, and explanation traces.

## Impact

The shared JSON Schema, TypeScript payload and result types, validation, evaluator, and shared fixtures need coordinated updates. Payload producers must emit the new shape and result consumers must handle nullable variant keys and the updated reason.
