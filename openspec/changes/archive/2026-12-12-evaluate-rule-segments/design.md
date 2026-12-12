# Design

## Context

The TypeScript engine searches feature rules in order using `matchesCondition`, then applies rollout to the first match. The shared schema already describes segments and accepts unknown references. See the proposal and feature-evaluation delta for the behavior change.

## Goals / Non-Goals

**Goals:** Reuse existing condition semantics and preserve ordered rule selection, rollout, and cross-language parity.

**Non-Goals:** Changing payload validation, selecting variants, or adding segment nesting.

## Decisions

- Resolve each reference against the loaded document's segments by exact id and evaluate its rules with the existing condition matcher. A missing id contributes no match; rejecting the document would contradict the current schema contract. A matching known segment still satisfies a list containing missing ids.
- Combine the optional segment filter with the feature rule's condition conjunction before selecting the first matching rule. Applying rollout before this filter would incorrectly prevent later matching rules from being considered.
- Keep the current schema shape and TypeScript types. Update the schema description that says segment references are ignored. Use shared evaluation fixtures to specify behavior for every implementation.

## Risks / Trade-offs

- [Existing payloads with segment references may change result] → Identify this as a breaking behavior change and cover missing and nonmatching segments in shared cases.
- [Repeated lookups cost time for large lists] → Start with straightforward lookup; optimize only if measured, preserving exact id and matching semantics.

## Migration Plan

Release the reference change and aligned implementations together, and review existing payloads with segment references before adoption. Rolling back the engine restores the earlier conditions-only behavior.
