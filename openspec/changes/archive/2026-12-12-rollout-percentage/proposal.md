# Proposal

## Why

Matching rules currently ignore rollout percentages, so features cannot be released consistently to a selected fraction of contexts.

## What Changes

- Apply the first matching rule's rollout percentage to the evaluation result.
- Return `ROLLOUT_EXCLUDED` when the matching rule excludes the context from rollout.
- Return `BUCKET_VALUE_INVALID` when a partial rollout needs a hash but the bucket value is missing or ineligible.
- Add optional feature bucket configuration and deterministic SHA-1 rollout bucketing.
- Remove object values from context attributes, including objects nested in arrays. Attribute maps remain keyed by context type.
- Update shared schema, cases, and hash vectors for parity.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation`: Apply rollout after a rule matches.
- `rules-payload`: Accept feature bucket configuration.

## Impact

TypeScript evaluation, context types, payload types and validation, shared schema and fixtures, and future language implementations are affected. Existing matching rules with rollout below 100 may now return disabled. Contexts containing object-valued attributes become invalid.
