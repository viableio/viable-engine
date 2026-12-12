# Proposal

## Why

The engine can load a rules payload, but evaluation currently throws. SDKs and the main Viable app need the same result for a feature id and context.

## What Changes

- **BREAKING** Require a boolean `enabled` on every feature. Producers of existing payloads must supply an explicit value.
- Return a disabled result immediately for a disabled feature. For an enabled feature, evaluate rules in array order and return its optional feature-level payload on the first match.
- Include a reason in every result and return `ERROR` when evaluation encounters an exception.
- Require every condition in a rule to match. An empty condition array matches automatically.
- Add the `endsWith` text operator. Defer segment membership, rollout percentages, and variant selection to later changes.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation` defines the result of evaluating a known feature and how conditions match context attributes.
- `rules-payload` requires the enabled field and accepts the new text operator.

## Impact

The change affects the shared JSON Schema, the TypeScript evaluator and payload types, and shared fixtures. SDKs and the main app must supply payloads with the new required field.
