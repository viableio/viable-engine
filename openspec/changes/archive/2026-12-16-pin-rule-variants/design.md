# Design

## Context

The TypeScript engine uses the first rule that matches the conditions and active window, then applies its rollout weight. The same evaluator serves evaluation and explanation. Payload validation already separates JSON Schema checks from document-wide checks such as ID uniqueness and allocation totals.

## Goals / Non-Goals

**Goals** are to resolve pins deterministically and keep the selection path shared by evaluation and explanation.

**Scope** covers accepted payloads, evaluation, and the existing explanation trace.

## Decisions

- Use an optional `variantId` on `FeatureRule`. An omitted field preserves weighted allocation. Explicit null targets the variant whose ID is null. Reusing the existing ID representation gives every feature variant a valid reference and avoids dependence on array order.
- Enforce the shape in `schema/payload.schema.json` and check references in TypeScript payload validation. Validate every rule against its containing feature's variants at load time, including rules on disabled features. This catches configuration errors consistently before evaluation and keeps the existing uniqueness and allocation-total checks.
- Update the decision that determines whether a variant bucket is needed to account for pin presence. Partial rollout still reads the configured bucket field and uses the rollout hash. After admission, resolve the pinned variant by exact ID and use the shared result construction path. Full rollout with a pin requires no bucket value. The explanation trace records each bucket only when computed.

## Risks / Trade-offs

- A truthiness check would skip an explicit null pin. Use an absence check and cover null with a shared evaluation case.
- A zero-weight variant can receive pinned traffic. Treat its weight as the share of weighted allocations and cover this distinction in the shared cases.
- An evaluator with the previous closed rule schema rejects payloads carrying the new property. Update consumers before distributing payloads with pins.

## Migration Plan

Existing payloads require no migration. To roll back to an evaluator using the previous schema, remove the new property from published payloads before rolling back.
