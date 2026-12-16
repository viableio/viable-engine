# Design

## Context

`createEngine` validates the input through `validate.ts` before cloning the accepted payload. The validator already checks collection integrity, bucket fields, variant pins, and some operator constraints. Its condition check returns a boolean and skips segment references. Existing evaluation fixtures include unresolved references and mixed scalar comparisons that currently reach evaluation.

## Goals / Non-Goals

**Goals**

Enforce the complete condition contract at the load boundary. Use one validation path for acceptance and diagnostics so the result and error agree.

**Non-Goals**

Changes to the payload wire format or to matching and bucketing for accepted payloads.

## Decisions

- Keep structural validation in the shared JSON Schema. Check references and field-dependent operands in the semantic pass, using a field-type map and a segment-ID set built from the document. The schema describes local JSON shapes, while the semantic pass can compare values against declarations elsewhere in the document.
- Make the condition check produce a diagnostic that carries the location and specific reason. Reuse it for `isValidPayload`, `schemaErrors`, and the engine factory. Enrich structural condition errors with the containing feature and rule or segment using the schema error path and any available IDs. Preserve the factory's error mechanism and the existing string diagnostic interface.
- Reuse the full SemVer parser and safe-integer check. The existing presence shape in the shared schema already forbids `value`. The semantic pass also resolves the selected field for presence conditions.
- Use the current shared `test-data/schema/{valid,invalid}` fixture layout, where the TypeScript runner already tests the full payload validator. Follow its existing raw payload format. Test diagnostic contents through the engine factory with focused assertions.

## Risks / Trade-offs

- Existing payloads accepted with invalid references or typed operands will fail at load. Include valid controls for omitted context values, empty segment lists, and correctly typed negative operators so existing matching behavior stays covered.
- Schema errors from operator alternatives can be noisy. Test that a presence operand error names the owning rule or segment and the omitted-value requirement.

## Migration Plan

Before adopting the updated engine, validate existing payloads and fix each reported selector, segment ID, operator, or operand at the producer. The payload version and representation can stay the same.
