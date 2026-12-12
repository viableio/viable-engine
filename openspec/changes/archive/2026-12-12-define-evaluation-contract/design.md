# Design

## Context

`implementations/typescript` already exports the rules-payload types from `src/payload.ts`, including `Feature`, `JsonObject`, and `JsonValue`. `npm test` is `tsc --noEmit` and then `node --test`. There is no evaluator. See `proposal.md` for why this contract comes before matching. The normative rules are in `specs/feature-evaluation/spec.md`.

A key that starts with `_` is not a context type. This change does not check that. How and where to enforce it waits until the system needs it.

## Goals / Non-Goals

**Goals:**

- A TypeScript method and types for a feature flag id plus one evaluation context, and for the result.
- The context type accepts every key the spec allows, including a key that starts with `_`.
- Calling the method fails and returns no result.
- Tests cover that type boundary and that failure. The existing payload tests stay green.

**Non-Goals:**

- A runtime parser or JSON Schema for the context or the result. Validity is the TypeScript type.
- Deciding which keys are context types. A key that starts with `_` is accepted like any other key.
- Rejecting an empty context type name. This change does not add a check for it.
- Turning on `exactOptionalPropertyTypes`.
- Shared cases under `test-data/cases`. There is no evaluation outcome to record.
- Taking the feature object, the rules payload, or the segment list as an argument.

## Decisions

### Method and module

Add `implementations/typescript/src/evaluate.ts`. Export `evaluate`, `EvaluationContext`, and `EvaluationResult`. Import `JsonObject` from `payload.ts`.

```typescript
export function evaluate(
  featureId: string,
  context: EvaluationContext,
): EvaluationResult
```

`featureId` is the feature's id from the rules payload. The caller does not pass that feature's rules, payload, or variants. The function is synchronous. Callers import it the same way the fixture test imports the payload types, with the `.ts` extension.

Alternative considered: take the `Feature` object. The caller identifies the flag by id. Supplying the feature definition is a different method.

### Context type

An evaluation context is an object. Each key maps to an attribute object, a `JsonObject`. `JsonValue` is already string, number, boolean, null, array, or object, which is the attribute value set in the spec. A key may start with `_`. The type does not treat that prefix differently, and every value is still an attribute object.

```typescript
export type EvaluationContext = Record<string, JsonObject>;
```

`user`, `company`, `user_id`, `_user`, a `_company` key beside `user`, an empty attribute object, and `{}` assign. A value that is a string, number, boolean, array, or null does not.

### Result type

```typescript
export type EvaluationResult = {
  featureId: string;
  enabled: boolean;
  payload?: JsonObject;
  variantKey?: string;
};
```

`featureId` is the feature's `id`. `enabled` is required. `payload` and `variantKey` are optional by omission. When `payload` is present it is a `JsonObject`, the same type as a feature payload. When `variantKey` is present it is a string: the selected variant's `id`, once selection exists.

`tsconfig.json` does not set `exactOptionalPropertyTypes`, so the compiler also allows `payload: undefined`. This change does not turn that flag on. Tests omit the properties.

The type requires `featureId` to be a string. It cannot prove the string equals the `featureId` passed to `evaluate`, and this change has no result to compare. The evaluation change that returns a result has to copy that argument.

### The method throws

The body throws `new Error("Evaluation is not implemented")`. It does not look up the feature, hash a rollout, or return `{ featureId, enabled: false }`. A disabled stub would be indistinguishable from a real off result.

The return type stays `EvaluationResult` so call sites typecheck against the contract. Execution does not reach a return.

Alternative considered: an empty body that returns a result built only from the feature flag id. That still chooses `enabled` and drops `payload` and `variantKey`, which is evaluation policy.

### Tests

Add `implementations/typescript/test/evaluate.test.ts`. `tsc` already compiles that directory, so `@ts-expect-error` is the check for invalid contexts and results. Those lines assign. They do not call `evaluate`, because a call throws at runtime and would fail the test file.

- Assign a context with `user` and `company`, JSON attribute values, an empty attribute object, `user_id`, `_user`, `_company` beside `user`, and `{}`.
- `@ts-expect-error` on a context type value that is a string, number, boolean, array, or null.
- Assign `{ featureId: "new-checkout", enabled: true }` and a result that also has an object `payload` and a string `variantKey`.
- `@ts-expect-error` on a non-object `payload` and a non-string `variantKey`.
- One runtime test: `evaluate("new-checkout", { user: { id: "u1" } })` throws `Error` with message `Evaluation is not implemented`.

Run `npm test` in `implementations/typescript`. No new dependency. No fixture under `test-data/`.

## Risks / Trade-offs

- [Underscore keys are accepted as attribute objects] → A later change decides how a key that starts with `_` stays out of context-type matching, and what type that key's value has. This change does not reject the key.
- [The method cannot see the feature or its segments] → Rules, payloads, variants, and segment definitions stay on the rules payload. The evaluation change has to decide how that document arrives. This change does not add a parameter.
- [Empty context type names typecheck] → The rules payload rejects an empty `contextType` on a condition. This context type does not. Add that check only if a later change needs it.
- [`payload?: JsonObject` also accepts `undefined`] → The spec's valid form is omission. Leave `exactOptionalPropertyTypes` off so the payload types stay as they are.
- [A thrown error is the whole runtime contract] → The next evaluation change replaces the throw and modifies the requirement that invocation returns no result.

## Migration Plan

Nothing calls an evaluator yet. Adding the module is the whole rollout. Removing that module and its test is the rollback.
