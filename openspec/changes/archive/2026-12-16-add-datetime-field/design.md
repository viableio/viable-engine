# Design

## Context

The payload schema declares field types and validates condition shapes. The TypeScript loader resolves conditions against the custom field registry for checks that depend on a condition's field. Context normalization validates supplied properties before matching, and valid scalar properties flow through the existing matcher and bucket serializer.

## Goals / Non-Goals

**Goals**

Keep the same millisecond representation from JSON input through validation, matching, and bucketing. Preserve exact comparison and hashing parity for every accepted timestamp.

## Decisions

- Add `datetime` to the schema's custom field enum and the corresponding TypeScript named constant. Resolve datetime field references in the loader's existing feature rule and segment condition traversal, alongside the SemVer checks. Keep the shared schema responsible for the generic condition shape and presence-operator operand rules.
- Use signed safe integers for context properties and condition operands. This gives the engine an exact millisecond representation within JavaScript's safe integer range and allows zero and timestamps before the epoch.
- Validate datetime properties during context normalization and retain the numeric scalar. Reuse the numeric comparison and bucket serialization paths. The timestamp is already an absolute instant, so conversion through a date parser or date object would introduce an unnecessary second representation.

## Risks / Trade-offs

- A value can pass the generic JSON Schema condition shape while being invalid for a declared datetime field. Cover these cases at the payload loader boundary and check both feature rule and segment conditions.
- Values beyond the safe integer limit lose millisecond precision in JavaScript. Validate the range at both entry points and include fixtures for the limits.

## Migration Plan

Existing payloads require no migration. Deploy updated evaluators before publishing documents that declare datetime fields because older evaluators reject the new schema enum value.
