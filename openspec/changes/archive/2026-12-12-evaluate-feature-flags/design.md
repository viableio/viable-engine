# Design

## Context

`createEngine` validates and clones a rules document. `EvaluationEngine.evaluate` currently throws. The loaded engine already owns the feature lookup inputs and exposes the public evaluation entry point.

## Goals / Non-Goals

- Keep evaluation on the loaded engine so callers can reuse one validated payload.
- Define portable condition semantics in the TypeScript reference and verify them with shared JSON cases.
- Defer execution of segment membership, rollout percentages, and variants. Continue validating their existing payload fields at load time.

## Decisions

- Add `enabled` to the schema and the TypeScript `Feature` type together. An implicit default was considered. Requiring the producer to specify a boolean makes its intent explicit.
- Use early returns for a missing feature, a disabled feature, and exhausted rules. Include the reason on every path so callers can distinguish these outcomes. Catch unexpected exceptions at the evaluation boundary and return `ERROR`.
- Check `enabled` before accessing rules or context. Walk rules in array order and stop at the first conjunction that matches. Use the existing feature-level payload and return an independent copy so mutating a result cannot affect a later evaluation.
- Use own-key lookup and dispatch by condition operator. Use strict scalar comparisons, native case-sensitive string predicates, and numeric comparisons with explicit type checks. Coercion would make parity dependent on language-specific conversions.
- Use shared JSON cases for observable results and targeted TypeScript tests for short-circuiting, which result-only cases cannot distinguish when two rules both match.

## Risks / Trade-offs

- Existing feature documents lack the now-required boolean. Coordinate the producer and consumer update.
- A rule containing only segment or rollout configuration matches once the feature is enabled. Keep those fields subject to their existing schema constraints and cover their current evaluation behavior with a shared case.

## Migration Plan

Update shared fixtures and payload producers to supply `enabled` for every feature. Use `true` to keep a feature eligible for rule evaluation and `false` to disable it. Deploy the updated producer and loader together because the previous schema rejects the new field. Roll back both sides together if needed.
