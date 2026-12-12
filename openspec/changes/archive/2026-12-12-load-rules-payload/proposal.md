# Proposal

## Why

SDKs and the main app receive one rules payload and evaluate many features and contexts against it. The document shape and the evaluation call already exist, but nothing loads that document into a value those calls can share. Without that, the next evaluation change would have to invent how the payload arrives while it implements matching.

## What Changes

- Add a load operation that accepts one rules payload, validates it with the existing rules-payload checks, and retains the validated document.
- A successful load can be the target of more than one evaluation. Each evaluation still takes a feature flag id and one context, and still does not match rules, resolve segments, apply a rollout, or choose a variant.
- An invalid document does not load. Load does not read a file or fetch configuration.
- **BREAKING** The free `evaluate(featureId, context)` function is replaced by evaluation on the loaded payload. The call still does not take the feature object, the environment document, or the segment list.

## Capabilities

### New Capabilities

- `payload-loading`: Accept one JSON rules payload, reject a document the existing rules-payload checks reject, and retain the validated document so later evaluations share that load. Does not cover rule matching, rollout, hashing, or variant selection.

### Modified Capabilities

- `feature-evaluation`: Evaluation is invoked on a previously loaded payload. The invocation still supplies only a feature flag id and one evaluation context, and still returns no result.

## Impact

- `implementations/typescript`: a load function that returns a loaded payload, and `evaluate` moves onto that value. Tests cover a successful load, a rejected document, and two evaluations against the same load that both return no result. Existing payload-schema tests stay.
- Load reuses `isValidPayload`. The JSON Schema, `test-data/schema`, and the `rules-payload` requirements stay as they are.
- No shared evaluation cases under `test-data/cases`, and no C# or Python package. Those wait until evaluation behavior exists.
- Flag editing, storage, and the management API stay in the main Viable app.
