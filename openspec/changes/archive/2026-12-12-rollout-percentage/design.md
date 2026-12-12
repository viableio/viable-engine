# Design

## Context

Rules already carry fractional rollout percentages. The engine currently uses the first matching rule and ignores its rollout. Context attributes currently accept all JSON values. Shared fixtures establish parity for future implementations.

## Goals / Non-Goals

**Goals:** Specify stable bucketing and preserve first-match rule ordering.

**Non-Goals:** Segment evaluation and variant assignment remain separate work.

## Decisions

- Store optional `bucket` on the feature with `contextType` and `attribute` fields, matching existing condition terminology. Missing or empty fields independently default to `user` and `id`.
- Define a separate context attribute type that excludes objects, including inside arrays. Keep the context type's attribute map and payload JSON object types. Invalid runtime context values must follow the evaluation error contract.
- Use own-key lookup, consistent with conditions. Strings are hashed as-is, booleans as `true` or `false`, and numbers using ECMAScript JSON number serialization. This defines a portable representation for scalar values. Null, arrays, and objects yield no hash. Other languages must reproduce the number representation.
- Hash the UTF-8 input with SHA-1 and interpret the first 48 bits in big-endian order. The 48-bit value fits safely in JavaScript integers. Compare its normalized fraction strictly below the percentage threshold.
- Apply rollout after the first matching rule. A rollout rejection returns `ROLLOUT_EXCLUDED`. A partial rollout with a missing or ineligible bucket value returns `BUCKET_VALUE_INVALID`. Both omit payload. Continuing to later rules would change existing first-match precedence.
- Short-circuit 0 and 100 before attribute lookup. This makes their outcomes independent of context.

## Risks / Trade-offs

- Numeric serialization across languages can differ → include shared vectors for numeric edge cases and use the specified representation.
- Existing payloads with matching rules below 100 change results → update shared cases and communicate the behavior change to consumers.

## Migration Plan

Update schema, types, TypeScript reference, and shared fixtures together. Consumers can omit `bucket` to use defaults. Rolling back restores the prior behavior that ignores rollout percentages.
