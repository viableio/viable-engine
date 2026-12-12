# Design

## Context

`implementations/typescript` validates a rules payload with `isValidPayload` and `schemaErrors` in `src/validate.ts`, and describes the document with `RulesPayload` in `src/payload.ts`. `src/evaluate.ts` exports a free `evaluate(featureId, context)` that throws `new Error("Evaluation is not implemented")`, plus `EvaluationContext` and `EvaluationResult`. `npm test` is `tsc --noEmit` and then `node --test`. See `proposal.md` for why the payload has to be loaded before matching. The normative rules are in `specs/payload-loading/spec.md` and `specs/feature-evaluation/spec.md`.

The shared accept and reject documents already live in `test-data/schema/valid` and `test-data/schema/invalid`. `complete-document.json` is the minimal valid document: environment id `prod`, empty `segments`, empty `features`.

## Goals / Non-Goals

**Goals:**

- `createEngine` validates with the existing checks and returns an `EvaluationEngine` holding that document.
- `RulesPayload` in `payload.ts` is renamed to `RulesDocument`. The fields stay the same.
- Evaluation is a method on that value. The free function goes away.
- The method still throws and returns no result, including on a second call.
- Tests cover the shared schema fixtures, a fixed copy of the input, two independent loads, and the two failing evaluations.

**Non-Goals:**

- Looking up a feature, matching a rule, hashing a rollout, or choosing a variant.
- An index of features or segments. The retained value is the validated document.
- Parsing JSON text, reading a file, or fetching a payload.
- A new error type, a new dependency, or a change to the JSON Schema.
- Shared cases under `test-data/cases`, or a C# or Python package.
- Turning on `exactOptionalPropertyTypes`.

## Decisions

### Loaded value

Rename `RulesPayload` to `RulesDocument` in `src/payload.ts`. `test/fixtures.test.ts` imports `RulesDocument`. The fields of the type stay the same.

Add `implementations/typescript/src/engine.ts`. Export `createEngine` and `EvaluationEngine`. Import `RulesDocument` from `payload.ts`, `isValidPayload` and `schemaErrors` from `validate.ts`, and the evaluation types from `evaluate.ts`.

```typescript
export class EvaluationEngine {
  readonly document: RulesDocument;
  evaluate(featureId: string, context: EvaluationContext): EvaluationResult;
}

export function createEngine(document: unknown): EvaluationEngine
```

`document` on the returned value is the retained rules payload. `evaluate` takes the feature flag id and one context. It does not take a feature object, the environment document, or the segment list. Callers import `engine.ts` with the `.ts` extension, the same way fixture tests import `validate.ts`.

`EvaluationContext` and `EvaluationResult` stay in `evaluate.ts`. That module no longer exports a function named `evaluate`.

Alternative considered: keep `evaluate(featureId, context)` as a free function and store the payload in module state. Two environments could not be loaded at once, and a caller could still invoke evaluation with nothing loaded. A value returned from `createEngine` keeps each document with its own evaluations.

Alternative considered: `evaluate(loaded, featureId, context)`. That adds the document to the call the feature-evaluation spec keeps at two inputs.

### Validation and failure

`createEngine` passes the argument to `isValidPayload`. When that returns true, the argument is a `RulesDocument`. When it returns false, `createEngine` throws `new Error(schemaErrors(document))` and returns nothing.

A JSON string fails the existing schema check that the payload is an object, so `createEngine` has no separate text parser. File and network access stay out of this function.

Alternative considered: return a boolean or a result object, matching `isValidPayload`. Evaluation already fails by throwing. A thrown error means a failed load never produces a value whose `evaluate` can be called.

### Copy

On success, retain `structuredClone(document)` as `EvaluationEngine.document`. The clone is the value later evaluations read. Changing the caller's object after return leaves the clone as it was at load. Two calls retain two clones.

`structuredClone` is part of the ES2022 target already set in `tsconfig.json`. No new dependency.

The clone is a normal object. This change does not freeze it. A later evaluation change needs to read `document` while matching is added.

Alternative considered: retain the caller's object. A mutation of that object would change the document already loaded.

### The method throws

`evaluate` throws `new Error("Evaluation is not implemented")`. It does not read `document.features`, hash a rollout, or return `{ featureId, enabled: false }`. The same throw happens on every call, so a second call on that loaded payload also returns no result.

The return type stays `EvaluationResult`. Execution does not reach a return.

`evaluate` is a method on `EvaluationEngine`. Both calls use that same instance. The body does not consult `document`.

### Tests

Add `implementations/typescript/test/engine.test.ts`. Reuse the fixture walk in `test/fixtures.test.ts`: read `test-data/schema/valid` and `test-data/schema/invalid`, parse each file, and do not copy the documents into the package.

- Every valid fixture loads. `engine.document` deep-equals the fixture. For `complete-document.json`, `environmentId` is `prod` and `segments` and `features` are empty.
- Every invalid fixture throws, including a schema rejection such as `payload-is-not-an-object.json` and a collection-rule rejection such as `duplicate-feature-ids.json`.
- Copy `complete-document.json` into a mutable object, load it, set `environmentId` on that object to another string, and assert `engine.document.environmentId` is still `prod`.
- Load `complete-document.json` and `full-payload.json`. Each `document` deep-equals its own fixture.
- `createEngine` of `JSON.stringify` of the minimal document throws.
- A successful load's return value has no `enabled`, `payload`, or `variantKey`.

Update `test/evaluate.test.ts`. Keep the context and result assignment checks. Replace the runtime call to the free function.

- Import the `evaluate.ts` module namespace and assert it has no `evaluate` export.
- Load the minimal valid document, call `engine.evaluate("new-checkout", { user: { id: "u1" } })` twice, and assert each call throws `Error` with message `Evaluation is not implemented`.

Run `npm test` in `implementations/typescript`. The existing schema-fixture test stays as it is.

## Risks / Trade-offs

- [The retained document can still be mutated through `engine.document`] → The spec scenario covers changes to the input object. The clone stops those. Freezing the clone waits until something needs to protect the retained value from its holder.
- [A JSON string is rejected] → The rules payload is a JSON object. The caller parses text before calling `createEngine`.
- [Ajv's error text is the thrown message] → Tests assert that invalid fixtures throw. They do not assert the Ajv sentence.
- [The method holds a document it does not read] → The next evaluation change replaces the throw and reads `document`. This change does not build a feature index.
- [Removing the free function breaks the current test import] → `evaluate.test.ts` is the only caller. This change updates that test in the same step.

## Migration Plan

Nothing outside this package calls `evaluate`. Shipping the `RulesDocument` rename, `engine.ts`, the move of the method, and the test updates is the whole rollout. Rollback restores the name `RulesPayload` in `payload.ts` and `fixtures.test.ts`, deletes `engine.ts` and `engine.test.ts`, and restores the free function and its runtime test.
