# Design

## Context

The TypeScript evaluator looks up a context type and attribute in both condition matching and bucketing. The engine validates context before feature evaluation, with a special case for invalid variant bucket values at full rollout. The shared fixture suite exercises evaluation, schema validation, and SHA-1 bucketing.

## Goals / Non-Goals

Use one field lookup for rule conditions, segment conditions, rollout, and variant selection. Preserve condition operators, bucket serialization, SHA-1 inputs, and variant allocation. Time-based targeting and IP address handling are outside this change.

## Decisions

- Require `contextFields` as a top-level array of `{ id, type }` entries, with an empty array for environments without custom fields. Validate entry shape with the shared schema and reject duplicate ids during payload validation. Retain a per-payload lookup keyed by the exact id for evaluation-time type checks.
- Use a string for `identifier`, matching the identifier values used by default bucketing. Reserve that exact id in the registry so field lookup is unambiguous. Match other selectors against own keys in `properties`. Continue to treat selectors with no request value as missing.
- Validate all supplied custom values before rules or hashing, including unused properties and bucket inputs. This replaces the full-rollout exception for malformed bucket values. A missing field on a valid request still uses the existing bucket error when hashing is required.
- Normalize request time once for each `evaluate` or `explain` call using the local clock when absent. Preserve supplied epoch milliseconds, including zero. Keep top-level request time outside field lookup.
- Keep the existing `bucket` object and replace its two selectors with `field`. Accept an empty selector as a default, consistent with the existing bucket configuration. An explicit custom field uses its own request value.

## Risks / Trade-offs

- Flattening may expose duplicate attribute names across legacy context types. Assign each distinct custom field a unique id and update its conditions and bucket selectors in the same migration.
- Buckets depend on the serialized value. Preserve the old selected values and their types when migrating requests, and use shared hash vectors to verify the resulting assignments.

## Migration Plan

Coordinate payload producers and evaluation callers. Add the registry to each payload, map the primary subject id to `identifier`, and move other used attributes into `properties` under their declared ids. If an existing bucket selects a different subject, declare that subject's id as a custom field and set `bucket.field` explicitly. Update feature and segment condition selectors in the same release. Roll back the producer, caller, and evaluator together if needed.
