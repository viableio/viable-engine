# Design

## Context

`EvaluationEngine.evaluate` checks the first matching rule's rollout before building the result. Only partial rollout currently resolves the bucket attribute. The existing SHA-1 helper already defines the variant purpose. Payload validation already checks allocation totals in integer hundredths of a percent.

## Goals / Non-Goals

- Use the existing bucket configuration and hash format for deterministic assignment across callers.
- Keep the public evaluation entry point and feature-level variant configuration.

## Decisions

- Keep rollout admission as the first decision. Resolve the existing bucket fields once when partial rollout or variant hashing needs them. Use the rollout purpose to admit a context and the variant purpose to assign it across the full allocation range. This keeps variants within the eligible population and gives each allocation its configured share of that population.
- For an admitted context with a bucket value, use the hash for every configured allocation, including a sole variant. At full rollout without an eligible bucket value, assign a sole 100 percent variant directly. With multiple variants, use the normal rule-match result. Partial rollout still requires an eligible bucket value for admission.
- Accumulate rounded integer hundredths of a percent using the same convention as allocation validation. Compare the variant fraction against cumulative hundredths divided by 10,000. A strict upper bound gives each variant a half-open interval and skips zero-width allocations.
- Resolve the result payload with nullish fallback, then clone the chosen object through the existing result construction. This preserves empty object overrides and prevents the returned payload from aliasing the loaded document. Widen only the variant payload definition in the TypeScript type and JSON Schema.

## Risks / Trade-offs

- Changing the order, allocations, salt, or bucket attribute can change assignments. Shared cases and explicit hash input vectors will pin behavior for a fixed configuration.
- Consumers with exhaustive reason handling need to account for `VARIANT_MATCH`. Deploy evaluators that accept null variant payloads before publishing documents that use them.
