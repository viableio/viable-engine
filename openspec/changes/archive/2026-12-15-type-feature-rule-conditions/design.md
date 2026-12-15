# Design

## Context

The TypeScript reference currently evaluates context conditions, then checks the feature rule's segment references. This payload format has yet to be deployed or used. Both evaluation and explanation use the same rule matcher. The payload schema and shared fixtures define the contract that future implementations will follow.

## Goals / Non-Goals

**Goals**

- Give the schema and TypeScript one discriminated feature rule condition model.
- Keep context attribute evaluation shared between feature rules and segment definitions.
- Preserve payload rule order and rollout selection.

**Non-goals**

- Nested segment references inside segment definitions.
- Changes to hashing, variant allocation, or the explanation response shape.

## Decisions

- Require a `type` discriminator in feature rule conditions so consumers can validate and dispatch each condition explicitly. Inferring the shape from `operator` would be ambiguous because both types support membership operators.
- Reuse the existing operator wire values `in` and `notIn` for `IN` and `NOT_IN`. Store segment IDs in the existing operator operand field, `value`, to keep the condition shape consistent. Validate ID uniqueness per list so separate conditions can refer to the same segment.
- Dispatch feature rule conditions by type. Evaluate segment membership with the existing segment context predicate and reuse the same membership result for positive and negative operators. Keep both evaluation entry points on the same rule matcher.
- Treat undefined IDs as providing no membership, consistent with current segment matching. Use the same any/none logic for empty lists. The alternative of rejecting undefined IDs would change an existing payload-loading guarantee.

## Risks / Trade-offs

- An undefined ID can make an exclusion match when no other listed segment applies. Specify that case explicitly and lock it down in shared fixtures.
