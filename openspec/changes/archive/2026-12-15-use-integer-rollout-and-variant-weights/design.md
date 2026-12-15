# Design

## Context

TypeScript currently derives a fraction from the first six SHA-1 digest bytes. Rollout compares that fraction with a normalized percentage, and variant validation and selection convert allocation percentages into hundredths. The explanation converts the hash fraction back into a percentage.

## Goals / Non-Goals

Use a common integer scale in the wire contract, validation, evaluation, trace, and parity data. Preserve the SHA-1 input serialization, digest prefix, and distinct rollout and variant purposes.

## Decisions

- Compute `floor(prefix × 10000 / 2^48)` with exact integer arithmetic. Use BigInt in TypeScript for the intermediate product, which can exceed the safe integer range of a JavaScript number. Convert the final bucket to a number for evaluation and JSON traces.
- Compare the bucket directly against the rollout weight and running variant weight total. Both comparisons are strict, so equality crosses the boundary and a zero-weight variant has an empty interval. Flooring preserves the placement of thresholds at exact hundredths of a percentage point.
- Use a shared maximum weight constant in TypeScript and one integer definition in JSON Schema. Keep validation of the non-empty variant array total in semantic payload validation.
- Return the actual comparison values in `rolloutBucket` and `variantAllocationBucket`. Keep the existing omission conditions for each field.

## Risks / Trade-offs

- Old payload field names fail schema validation after the upgrade. Coordinate payload producers and evaluation consumers as one contract change.
- Scaled values and fractional hash calculations can obscure off-by-one behavior. Pin exact digest-to-bucket vectors and add strict comparison tests at equality and at the ends of the range.

## Migration Plan

Convert each existing percentage to an integer count of hundredths and emit it under the corresponding new field name. Coordinate the change with consumers of explanation traces. For rollback, restore the previous payload field names and divide the weights by 100 alongside the evaluator rollback.
