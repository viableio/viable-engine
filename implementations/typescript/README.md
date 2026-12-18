# Viable Engine for TypeScript

Viable Engine evaluates feature flags locally in an SDK or remotely in the Viable app. Give it a parsed rules payload and an evaluation context, and it returns a decision, including the selected variant when applicable.

## Public API

Import everything from `viable-engine`.

| Export | Purpose |
| --- | --- |
| `createEngine` | Validate a parsed rules payload and create an evaluation engine. |
| `PayloadValidationError` | The typed error thrown when construction rejects a payload. |
| `PayloadValidationCode`, `PayloadValidationIssue` | Machine-readable issue codes and structured issue type. |
| `EvaluationEngine` | The loaded engine, with the retained document and evaluation methods. |
| `EvaluationContext` | The identifier, evaluation time and custom properties. |
| `EvaluationResult` | A discriminated union of `EnabledResult` and `DisabledResult`. |
| `EnabledResult`, `DisabledResult` | The result types for enabled and disabled decisions. |
| `DisabledReason` | The reasons permitted in a disabled result. |
| `EvaluationExplanation` | The decision and its diagnostic trace. |
| `EvaluationReason` | The reason constants and their corresponding TypeScript type. |

### Loading a payload

`createEngine(document: unknown): EvaluationEngine` accepts a parsed JSON payload. It throws a `PayloadValidationError` if the payload is invalid. Each entry in its `issues` array has a `code` from `PayloadValidationCode`, a JSON Pointer `path` (empty string for the root), and a human-readable `message`. Use the code and path to handle errors programmatically.

The engine retains an immutable snapshot of the validated payload, accessible through `engine.document`. The engine indexes features and segments by ID and variants by ID within each feature when created for direct lookup during evaluation. It also precomputes cumulative variant weights for binary search during weighted variant selection. An SDK can reuse the engine for multiple evaluations and create a new engine when it receives an updated payload.

### Evaluation context

All context fields are optional.

| Field | Description |
| --- | --- |
| `identifier` | A string identifying the subject, used by default for rollout and variant allocation. |
| `currentTime` | Integer Unix epoch milliseconds. If omitted or null, the engine uses the runtime clock. |
| `properties` | Custom string, number or boolean values. Each supplied property must be declared in the payload and satisfy its declared type. SemVer fields use version strings and datetime fields use integer epoch milliseconds. |

### Evaluating a feature

`engine.evaluate(featureId: string, context: EvaluationContext): EvaluationResult` returns a result with the following fields.

- `featureId` — the requested feature ID.
- `enabled` — whether the feature is enabled for the context.
- `reason` — the reason for the decision, comparable against `EvaluationReason`.
- `variantId` — the selected variant ID, always present when enabled and possibly null.
- `payload` — the selected variant's JSON object, when configured and non-null.

An enabled result always has reason `EvaluationReason.RULE_MATCH`. A disabled result omits `variantId` and `payload`. Invalid context data returns a disabled result with `EvaluationReason.INVALID_CONTEXT`. An unexpected evaluation failure returns a disabled result with `EvaluationReason.ERROR`. Both reasons are available through `evaluate` and `explain`.

### Evaluating multiple features

`engine.evaluateMany(featureIds: readonly string[], context: EvaluationContext): EvaluationResult[]` evaluates multiple features against the same context.

```ts
const results = engine.evaluateMany(["new-checkout", "dark-mode"], {
  identifier: "user-123",
});
```

The returned array contains one result per requested ID in input order, including duplicates and unknown IDs. An empty list returns an empty array. The engine validates the context once, reads the runtime clock once when no evaluation time is supplied, and reuses segment matches for the duration of the batch. Each result follows the same contract as `evaluate`, including independent variant payload copies. An invalid context returns `INVALID_CONTEXT` for every requested feature.

`engine.evaluateAll(context: EvaluationContext): EvaluationResult[]` evaluates every feature in the retained payload in payload order, including disabled features, using the same batch behavior. A payload with no features returns an empty array.

```ts
const results = engine.evaluateAll({ identifier: "user-123" });
```

### Explaining a decision

`engine.explain(featureId: string, context: EvaluationContext): EvaluationExplanation` returns a `result` and a `trace` for the same evaluation. The trace includes rule entries in payload order, where available, and any calculated rollout or variant allocation buckets.

## SDK usage example

Load the parsed rules payload once when the SDK receives it. Reuse the returned engine for application requests.

```ts
import {
  createEngine,
  EvaluationReason,
  type EvaluationContext,
  type EvaluationEngine,
  type EvaluationResult,
} from "viable-engine";

function loadRules(payload: unknown): EvaluationEngine {
  return createEngine(payload);
}

function evaluateCheckout(engine: EvaluationEngine, userId: string): EvaluationResult {
  const context: EvaluationContext = { identifier: userId };
  const result = engine.evaluate("new-checkout", context);

  if (result.reason === EvaluationReason.ERROR ||
      result.reason === EvaluationReason.INVALID_CONTEXT) {
    console.warn("Checkout feature evaluation failed");
  }

  return result;
}
```

The SDK calls `loadRules` with the parsed payload it receives from Viable and retains the returned engine. Application code can use `evaluateCheckout(engine, "user-123").enabled` to decide whether to show the new checkout, and read `variantId` or `payload` after checking that the result is enabled.

For diagnostic information, call `engine.explain("new-checkout", { identifier: "user-123" })`.

## Building and testing

Run these commands from the TypeScript package directory.

```sh
npm ci
npm run build
npm test
```

The build emits JavaScript and TypeScript declarations under `dist/`.
