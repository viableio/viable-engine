# Proposal

## Why

A misspelled context field, unresolved segment ID, or mismatched operand can silently change which contexts qualify for a feature. Rejecting these payloads during load makes the error visible before any flag evaluation. [Issue #39](https://github.com/viableio/viable-engine/issues/39)

## What Changes

- **BREAKING** Reject feature rule and segment context conditions that select undeclared fields, use an incompatible operator, or supply incompatible operands. Validate presence checks and treat the built-in identifier as a string.
- **BREAKING** Reject missing segment IDs in inclusion and exclusion conditions, including lists that also contain valid IDs.
- Report the condition location and reason when these checks fail. Add shared invalid payloads and valid controls for future language implementations.
- Preserve results for valid payloads, including `notExists` when a declared field is absent from the request.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` defines field resolution, operator and operand compatibility, and segment reference integrity.
- `payload-loading` defines rejection and diagnostic requirements for invalid conditions.
- `feature-evaluation` describes matching for accepted payloads and removes scenarios that depend on invalid conditions loading successfully.

## Impact

The TypeScript payload validator, shared payload contract, and shared validation and evaluation fixtures change together. Payload producers must correct configurations that fail the new checks before loading them.
