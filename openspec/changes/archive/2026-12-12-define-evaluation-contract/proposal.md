# Proposal

## Why

SDKs and the main app need one function signature and one result shape before any feature is evaluated. The rules payload already exists. The evaluation method, the context it reads, and the result it returns do not, so a later change would otherwise invent that contract while implementing matching.

## What Changes

- Add a TypeScript evaluation method that takes a feature flag id and one evaluation context. It does not match rules, resolve segments, apply a rollout, or choose a variant.
- The feature argument is `featureId`, the feature's id string. The caller does not pass the feature's rules, payload, or variants.
- The evaluation context is a set of context types and the attributes on each type. A context type is a caller-defined name such as `user` or `company`. Each name maps to an object of attributes. Attribute values are JSON values.
- A key on the context may start with `_`. Those keys are not context types. This change accepts them and does not decide how that distinction is enforced.
- The result type carries `featureId`, `enabled` as a boolean, an optional JSON object `payload`, and an optional string `variantKey`. When evaluation exists, `variantKey` is the selected variant's `id`.
- Calling the method does not produce that result. Deciding `enabled`, `payload`, and `variantKey` is a later change.

## Capabilities

### New Capabilities

- `feature-evaluation`: The inputs and result for evaluating one feature. Covers the feature flag id, the context (context types and their attributes), and the result fields. Does not cover rule matching, rollout, hashing, or variant selection.

### Modified Capabilities

- None.

## Impact

- `implementations/typescript`: evaluation types and a method next to the existing payload types. Tests lock the context shape and lock that the method does not evaluate. Payload validation is unchanged.
- The method does not take the feature object, the environment document, or the segment list. Those stay on the rules payload.
- No JSON Schema for the context, no shared evaluation cases, and no C# or Python package. Those wait until evaluation behavior exists.
- `rules-payload` requirements stay as they are.
- Flag editing, storage, and the management API stay in the main Viable app.
