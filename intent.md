# Intent

## Requested by

Viable, 2026-12-11

## What they said

This repository evaluates feature flag rules for Viable, a feature flag and runtime release management platform. Rules, segments, variants, and the rest of the flag configuration arrive in a JSON payload. The evaluation context is made of context types (user, org, device, and others) and the attributes on those types.

The engine is used by the SDK for local evaluation and by the main app for remote evaluation.

TypeScript is the reference implementation. The engine will also be implemented in other languages, including C# and Python. Every language must have the exact same functionality. Other languages are added only after the TypeScript reference for that behavior exists.

Rollout percentages and variant buckets use SHA-1, through each language's standard library. That hashing must be exactly the same in every language.

The same test data must run against every implementation to verify parity.

A JSON Schema will verify the JSON payload.

## Current evaluation contract

An evaluation result has a feature ID, an enabled decision, and a reason. Enabled results have reason `RULE_MATCH`, a required `variantId` that may be null, and an optional JSON object payload. Disabled results have a disabled reason and omit `variantId` and `payload`.

The payload declares custom context fields in `contextFields`, an array of field ids and their types. A request context can supply a string `identifier`, an integer `currentTime` in Unix epoch milliseconds, and a `properties` object. Each custom property must be declared and match one of five types: `string`, `number`, `boolean`, `semver`, or `datetime`.

A `semver` context value is a full SemVer 2.0.0 string or bare `MAJOR.MINOR` shorthand that compares as `MAJOR.MINOR.0`. Version condition operands, including each membership list entry, require full SemVer 2.0.0 strings. Equality, ordering, and membership use SemVer precedence and ignore build metadata. Presence operators check whether the property was supplied. A malformed supplied version invalidates the context and returns `INVALID_CONTEXT`.

A `datetime` context value and its comparison operands use signed safe integers representing Unix epoch milliseconds. Feature rules and segments support `eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `exists`, and `notExists`. Presence operators omit the operand. Only `notExists` matches an omitted datetime property. An invalid supplied value returns `INVALID_CONTEXT`.

If `currentTime` is null, undefined, or omitted, the evaluator reads its clock once per invocation. Remote evaluation uses the server clock, and local evaluation uses the SDK runtime clock.

Batch evaluation accepts a list of feature IDs and one context. It returns one evaluation result per requested ID in input order, including duplicate and unknown IDs. An empty list returns an empty list. A nonempty batch validates the context once, uses one evaluation timestamp, and reuses segment matches within the batch. The results match individual evaluations at that timestamp. Invalid context data returns `INVALID_CONTEXT` for every requested ID, and an unexpected context preparation failure returns `ERROR` for every requested ID.

Evaluating all features accepts one context and returns a batch result for every feature in payload order, including disabled features.

Feature rules can specify optional `startTime` and `endTime` bounds as integer Unix epoch milliseconds. A rule can match when `startTime <= currentTime` if the start is supplied, and `currentTime < endTime` if the end is supplied. The rule must also satisfy its conditions. An omitted bound imposes no restriction.

Feature rule and segment context conditions must select the built-in string `identifier` or a declared context field by exact ID, including for presence checks. Equality and membership operands must match the selected field's type, including every membership entry. Text operations require a string field, and ordering supports number, SemVer, and datetime fields. Presence checks omit the operand. A declared field may be absent from an evaluation context, in which case only `notExists` matches.

Every ID listed by a feature rule's segment condition must resolve to a segment in the payload by exact equality, for both `in` and `notIn`. An invalid condition fails payload loading with its feature and rule or segment, condition position, and reason.

Rollout and variant allocation use `bucket.field`, which defaults to `identifier`. Payload loading rejects any other bucket selector unless it names a declared `string` field.

A feature rule can pin a variant with the optional `variantId` field. The ID must resolve on the same feature. Explicit null pins the null-ID variant, and omission uses the feature's weighted allocation. The first matching rule applies its rollout gate before variant selection. Once admitted, a pinned rule selects its variant directly, even at zero allocation weight, without computing a variant allocation bucket.

## What problem this solves

Viable needs one evaluation result for a given payload and context, whether that evaluation runs inside an SDK or in the main app. Separate implementations must not drift.

## Why now

The repository is the empty home for that engine. The reference implementation and the shared contract (schema, hashing, and test data) need to be fixed before any language is added.

## Constraints already known

- TypeScript defines the behavior. C#, Python, and later languages follow it.
- An alternate language is added only after the TypeScript reference for that behavior is implemented.
- Functionality is the same in every language: same inputs, same results.
- Rollout percentages and variant buckets use SHA-1 from each language's standard library, and every language produces the same hash for the same input.
- Parity is checked by running one shared set of test data against every implementation.
- The JSON payload is verified by a JSON Schema.

## Explicitly out of scope

Flag editing, storage, and the management UI. Those stay in the main Viable app. This repository receives the payload and the context and evaluates them.
