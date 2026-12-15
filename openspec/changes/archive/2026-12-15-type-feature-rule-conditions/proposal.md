# Proposal

## Why

Feature rules currently check context attributes and segment membership through separate fields. A single conditions array lets each feature rule combine context checks, segment inclusion, and segment exclusion.

## What Changes

- Remove the feature rule's top-level `segments` field and require a `type` on each feature rule condition.
- Add `CONTEXT` for existing context checks and `SEGMENT` for membership checks across a list of segment IDs.
- Support `IN` when any listed segment applies and `NOT_IN` when none applies. A feature rule requires all of its conditions to match.
- Keep the conditions inside segment definitions as context checks without a type discriminator.

## Capabilities

### New Capabilities

### Modified Capabilities

- `rules-payload` defines the typed feature rule condition shapes and validates segment ID lists.
- `feature-evaluation` evaluates both condition types together and supports segment exclusion.

## Impact

The shared payload schema, TypeScript reference evaluator, and shared fixtures change. The typed condition shape defines the feature rule contract for the first deployment.
