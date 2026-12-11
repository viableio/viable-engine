# Proposal

## Why

SDKs and the main Viable app both evaluate the same JSON rules payload, and that document has no schema yet. The shared contract has to be fixed before evaluation behavior or another language is added, so every caller accepts and rejects the same documents.

## What Changes

- Add one JSON Schema for the per-environment rules payload, shared by every language.
- The document carries `environmentId`, `schemaVersion`, `revision`, `revisionDate`, an array of segments, and an array of features.
- A segment has an id and rules. Conditions inside a rule are combined with AND. The segment matches if any rule matches (OR).
- A feature has an id, rules, an optional JSON payload, and an optional variants array. A feature is on when any rule matches. The payload is optional extra config applied when a rule matches.
- A feature rule lists segment ids, conditions, and a rollout percentage. The subject must be in any listed segment and every condition must match, then the rollout percentage includes them. An empty segments or conditions array adds no constraint.
- A condition names a context type, an attribute, an operator, and a value. The first operator set is `eq`, `neq`, `in`, `notIn`, `contains`, `startsWith`, `gt`, `gte`, `lt`, `lte`, and `exists`.
- A variant has an id, a rollout percentage, and an optional payload that overrides the feature payload. When a feature includes `variants`, that array is non-empty and the rollout percentages sum to exactly 100.
- Ids are unique inside each collection. Segment ids are unique among segments, feature ids among features, and variant ids among that feature's variants. The same string may be used on a segment and a feature, and two features may use the same variant id.
- Add shared documents under `test-data/schema` that validation accepts and rejects, and TypeScript types that match the schema.

Evaluation, rollout hashing, and the context document are not part of this change.

## Capabilities

### New Capabilities

- `rules-payload`: The shared JSON document for one environment, and the schema that accepts or rejects it. Covers environment identity, segments, conditions, features, rollout percentages, payloads, and variants.

### Modified Capabilities

- None.

## Impact

- `schema/`: the new JSON Schema. `schema/` is currently empty.
- `test-data/schema/`: valid and invalid payload fixtures. That directory is currently empty.
- `implementations/typescript`: types that mirror the schema, plus a test that checks the shared fixtures against the schema and the uniqueness and variant-total rules. No evaluator yet.
- Later languages consume this schema and these fixtures. They are not added here.
- Flag editing, storage, and the management API stay in the main Viable app.
