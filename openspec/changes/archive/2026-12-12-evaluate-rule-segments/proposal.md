# Proposal

## Why

Feature rules currently ignore their segment references, so a feature can be enabled for contexts outside its intended audience. Segment definitions already exist in the payload but are not evaluated.

## What Changes

- **BREAKING**: A feature rule with segment references matches only when at least one referenced segment applies and all its own conditions match. Rules without segment references continue to depend on their conditions alone.
- Evaluate a segment as any matching segment rule, with all conditions required within each rule; empty rules and empty conditions retain their defined meanings.
- Treat an undefined segment reference as non-matching, and preserve first matching rule and rollout behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `feature-evaluation`: Apply referenced segments when matching feature rules and define segment evaluation.

## Impact

The TypeScript reference evaluator, shared evaluation cases, and the schema's descriptive text need updates. Existing valid payloads can produce different results; the payload shape and validation remain unchanged. Any other implementations must pass the same shared cases.
