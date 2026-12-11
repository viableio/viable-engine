# Design

## Context

`schema/`, `test-data/schema/`, and `implementations/typescript/` exist and hold no implementation yet. See `proposal.md` for why this contract comes before evaluation. The normative shape and match rules are in `specs/rules-payload/spec.md`. This document records how that contract is stored and checked.

The payload is configuration. The evaluation context (context types and their attributes) is a separate input and is not part of this document.

## Goals / Non-Goals

**Goals:**

- One JSON Schema file that accepts and rejects the rules payload.
- Shared fixtures for every accept and reject case in the spec.
- TypeScript types that describe the same document, and a test that runs the fixtures through the schema and the uniqueness and variant-total checks.
- Schema `description` fields that state the match rules, id uniqueness, and the variant total, so a reader of the schema sees them without the OpenSpec files.

**Non-Goals:**

- Evaluating rules, choosing a rollout bucket, or hashing.
- A schema for the evaluation context.
- Checking that a feature rule's segment id exists in `segments`.
- Treating one id string as a collision across collections. A segment and a feature may share an id. Two features may use the same variant id.
- C# or Python packages.

## Decisions

### Schema file and dialect

Put the schema at `schema/payload.schema.json`. `$schema` is `https://json-schema.org/draft/2020-12/schema`. `$id` is `urn:viable:rules-payload`.

Draft 2020-12 is the current JSON Schema dialect and is what the TypeScript validator will implement. A `urn:` id names the schema without claiming an HTTP host this repository does not control.

Alternative considered: draft-07, which more libraries already speak. The reference implementation can depend on a 2020-12 validator, and later languages must follow that same dialect when they load this file.

### Closed objects, open payloads

Every object except feature and variant `payload` sets `additionalProperties: false`. `payload` is `type: object` and allows any JSON values inside it, including an empty object. Omitting `payload` is valid. A payload that is not an object is not.

Non-empty strings use `minLength: 1` for `environmentId`, ids, `contextType`, `attribute`, and segment ids inside a feature rule.

`rolloutPercentage` is `type: number` with `minimum: 0` and `maximum: 100`. Values such as `12.5` are valid. The schema does not force integers.

### Reusable definitions

Define the document in `$defs` and `$ref` them from the root:

- `condition`
- `segmentRule` — only `conditions`
- `segment` — `id`, `rules`
- `featureRule` — `segments`, `conditions`, `rolloutPercentage`
- `variant` — `id`, `rolloutPercentage`, optional `payload`
- `feature` — `id`, `rules`, optional `payload`, optional `variants`

The root object requires `environmentId`, `schemaVersion`, `revision`, `revisionDate`, `segments`, and `features`. `schemaVersion` is an integer greater than or equal to 1. `revision` is an integer greater than or equal to 0. `revisionDate` is a string matching an ISO 8601 date-time, including a `Z` or numeric offset. The pattern is a schema keyword, so a later language does not need a date-time format vocabulary.

`description` on `segmentRule`, `segment`, `featureRule`, `feature`, and `variant` states the match meaning from the spec: conditions in a rule are AND, segment rules are OR, a feature is on when any rule matches, a feature rule requires any listed segment (when the list is non-empty) and every condition, and a variant payload overrides the feature payload. The segment, feature, and variant descriptions also state that ids are unique inside that collection. The feature description states that a present `variants` array is non-empty and its percentages sum to exactly 100.

### Conditions are one schema, branched by operator

`condition` is a `oneOf` of branches that share `contextType`, `attribute`, and `operator`. Each branch lists its operators with `enum` and sets `additionalProperties: false`.

| Branch | Operators | `value` |
|---|---|---|
| Equality | `eq`, `neq` | string, number, or boolean |
| Membership | `in`, `notIn` | array of string, number, or boolean, empty array allowed |
| Text | `contains`, `startsWith` | string |
| Order | `gt`, `gte`, `lt`, `lte` | number |
| Presence | `exists` | property absent |

`oneOf` keeps a wrong `value` type on the failing branch instead of accepting a condition that merely has some operator. `exists` omits `value` from `properties`, so a present `value` fails that branch.

Null is not a permitted value type. Context types stay free strings. `user`, `org`, and `device` are examples, not an enum.

### Fixtures

`test-data/schema/valid/` and `test-data/schema/invalid/` hold one JSON document per spec scenario that accepts or rejects a document. The file name matches the scenario. Valid files are complete payloads. Invalid files are the rejected document itself, not a wrapper. Language tests load these directories. They do not copy the documents into the language package.

A minimal valid document is the anchor the other valid cases build on:

```json
{
  "environmentId": "prod",
  "schemaVersion": 1,
  "revision": 0,
  "revisionDate": "2026-12-11T05:00:00Z",
  "segments": [],
  "features": []
}
```

One valid document covers the full shape: a segment with two rules (one rule with two conditions, one rule with an empty `conditions` array), and a feature whose rule lists a known segment, an unknown segment id, conditions, and a fractional rollout, plus a payload and variants whose percentages sum to 100. That document also uses one id string as both a segment id and a feature id, and uses the same variant id on two features. Invalid documents cover one rejection each: unknown property, missing or empty `environmentId`, non-object payload, bad ids, extra properties, unknown operator, `value` type mismatches, `exists` with a value, `eq` without a value, rollout out of range or non-numeric, a non-object feature or variant payload, duplicate ids inside one collection, an empty `variants` array, and variant percentages that do not sum to 100.

### TypeScript check

`implementations/typescript` becomes a small package whose first job is this contract. Hand-written types in that package mirror the schema. A test loads `schema/payload.schema.json` with Ajv 8 (draft 2020-12), then applies the uniqueness and variant-total checks below, and asserts every file in `valid/` passes and every file in `invalid/` fails.

Ajv checks the document shape. The types stay aligned by assigning the parsed full valid example to the payload type in that same test. The test does not evaluate flags.

Dependencies, build output, and tool caches go in `implementations/typescript/.gitignore`. The root `.gitignore` stays limited to files that are not specific to one language.

Alternative considered: generating types from the schema. Generation adds a step and a second source of drift. The schema plus fixtures are the contract; the hand-written types are the reference view of that contract, checked by the assignment in the test.

### Uniqueness and variant totals

Draft 2020-12 cannot say "these ids are unique" or "these numbers sum to 100". `uniqueItems` compares whole array elements, so two segments can share an id and still differ in their rules.

The reference check runs Ajv, then applies two rules in code. Every later language applies the same two rules after its JSON Schema validator. The shared invalid fixtures fail a language that stops at the schema file.

- Segment ids are unique among `segments`. Feature ids are unique among `features`. Variant ids are unique among that feature's `variants`. Comparison is exact string equality.
- When `variants` is present, the array is non-empty and the `rolloutPercentage` values sum to exactly 100. Omitting `variants` skips this rule. An empty array fails it.

The sum is exact equality of the JSON numbers. Fixtures use totals that add to 100 in ordinary decimal arithmetic, such as `60` and `40`, or `12.5` and `87.5`.

Alternative considered: expressing both rules as JSON Schema keywords. No standard keyword does either job, and a custom Ajv keyword would not travel to C# or Python. The rules stay in the spec, the schema descriptions, and this shared check.

## Risks / Trade-offs

- [Match rules are described and not executed] → Schema `description` fields quote the spec. The evaluation change has to implement those rules rather than invent new ones. This change's test only checks accept and reject.
- [A feature rule can name a segment id that is not in `segments`] → That reference check stays out of this change. Evaluation defines what a missing segment means.
- [A language that only runs the JSON Schema file accepts duplicate ids and variant totals other than 100] → Those rules live in the shared check, and the invalid fixtures fail until that language runs the check.
- [Another language's JSON Schema library can disagree on an edge Ajv accepts] → Fixtures use only keywords this schema needs (`type`, `enum`, `required`, `additionalProperties`, `minLength`, `minimum`, `maximum`, `pattern`, `items`, `oneOf`, `$ref`). Later languages run these same files, plus the uniqueness and variant-total checks.
- [`additionalProperties: false` rejects a document that adds a field ahead of a schema change] → That is the contract. New fields land as a schema change with new fixtures.

## Migration Plan

Nothing consumes a rules payload from this repository yet. No migration. Rollback is removing `schema/payload.schema.json`, the new files under `test-data/schema/`, and the TypeScript package files this change adds.
