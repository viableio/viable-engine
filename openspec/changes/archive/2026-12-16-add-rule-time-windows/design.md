# Design

## Context

TypeScript currently resolves an omitted request time during context normalization. Evaluation and diagnostic tracing use the same rule matcher. The payload schema defines a closed feature rule object, so both optional bounds need to be declared there.

## Goals / Non-Goals

**Goals**

- Use one normalized request timestamp throughout a decision and its explanation.
- Preserve payload order and first-match selection when a rule is inactive.

## Decisions

- Use integer Unix epoch milliseconds for both rule bounds, matching the existing request timestamp representation and allowing direct comparisons.
- Resolve nullish request time in context normalization. Use the runtime clock there once and reuse the normalized context for diagnostic tracing. An explicit integer time, including zero, bypasses the clock.
- Check the window in the shared feature rule matcher before checking its conditions. This lets the existing selection loop continue past inactive rules and lets diagnostic tracing report the same eligibility.
- Apply each optional bound independently. Equal or reversed bounds describe a window with no active time, so validation only needs to check the timestamp type.

## Risks / Trade-offs

- Clock skew can produce different decisions near a boundary across runtimes. Callers can supply the same explicit request time when they need reproducible results.

## Migration Plan

Update payload consumers before distributing rules that use the new fields. Earlier consumers reject unknown rule fields, so remove the bounds from distributed payloads before rolling back a consumer.
