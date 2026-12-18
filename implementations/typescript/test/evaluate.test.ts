import assert from "node:assert/strict";
import variantCase from "../../../test-data/cases/variant-partial-included.json" with { type: "json" };
import { test } from "node:test";
import disabledCase from "../../../test-data/cases/disabled-feature.json" with { type: "json" };
import orderedCase from "../../../test-data/cases/first-matching-rule.json" with { type: "json" };
import * as evaluateModule from "viable-engine";
import {
  createEngine,
  EvaluationReason,
  type EvaluationContext,
  type EvaluationResult,
} from "viable-engine";

const flatContext: EvaluationContext = {
  identifier: "u1",
  currentTime: 0,
  properties: { name: "Ada", seats: 3, _active: true },
};
const emptyContext: EvaluationContext = {};

// @ts-expect-error identifier must be a string
const numericIdentifier: EvaluationContext = { identifier: 1 };
// @ts-expect-error currentTime must be numeric
const stringTime: EvaluationContext = { currentTime: "0" };
// @ts-expect-error custom properties cannot be arrays
const arrayProperty: EvaluationContext = { properties: { tags: ["beta"] } };
// @ts-expect-error custom properties cannot be null
const nullProperty: EvaluationContext = { properties: { note: null } };

const result: EvaluationResult = { featureId: "new-checkout", enabled: true, reason: EvaluationReason.RULE_MATCH, variantId: null };

// @ts-expect-error enabled results must include a variant ID
const missingVariant: EvaluationResult = { featureId: "new-checkout", enabled: true, reason: EvaluationReason.RULE_MATCH };
// @ts-expect-error enabled results must have RULE_MATCH as their reason
const enabledError: EvaluationResult = { ...result, reason: EvaluationReason.ERROR };
// @ts-expect-error FEATURE_ENABLED is reserved and cannot be returned
const reservedReason: EvaluationResult = { ...result, reason: EvaluationReason.FEATURE_ENABLED };

const disabledResult: EvaluationResult = { featureId: "new-checkout", enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
// @ts-expect-error disabled results cannot have RULE_MATCH as their reason
const disabledMatch: EvaluationResult = { ...disabledResult, reason: EvaluationReason.RULE_MATCH };
// @ts-expect-error disabled results cannot include a variant ID
const disabledVariant: EvaluationResult = { ...disabledResult, variantId: null };
// @ts-expect-error disabled results cannot include a payload
const disabledPayload: EvaluationResult = { ...disabledResult, payload: {} };

const resultWithPayloadAndVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  payload: { color: "blue" },
  variantId: "control",
};

const stringPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  variantId: null,
  // @ts-expect-error payload must be a JSON object
  payload: "nope",
};
const numberPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  variantId: null,
  // @ts-expect-error payload must be a JSON object
  payload: 1,
};
const booleanPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  variantId: null,
  // @ts-expect-error payload must be a JSON object
  payload: true,
};
const arrayPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  variantId: null,
  // @ts-expect-error payload must be a JSON object
  payload: ["a"],
};
const nullPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  variantId: null,
  // @ts-expect-error payload must be a JSON object
  payload: null,
};

const numberVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantId must be a string or null
  variantId: 1,
};
const booleanVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantId must be a string or null
  variantId: true,
};
const objectVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantId must be a string or null
  variantId: { id: "control" },
};

void flatContext;
void emptyContext;
void numericIdentifier;
void stringTime;
void arrayProperty;
void nullProperty;
void result;
void missingVariant;
void enabledError;
void reservedReason;
void disabledMatch;
void disabledVariant;
void disabledPayload;
void resultWithPayloadAndVariant;
void stringPayload;
void numberPayload;
void booleanPayload;
void arrayPayload;
void nullPayload;
void numberVariant;
void booleanVariant;
void objectVariant;

test("the package does not export a standalone evaluate function", () => {
  assert.equal("evaluate" in evaluateModule, false);
});

test("evaluation reports an error if reading the context throws", () => {
  const engine = createEngine(orderedCase.payload);
  const context = {
    get properties(): Record<string, string> {
      throw new Error("unreadable context");
    },
  };

  const expected: EvaluationResult = {
    featureId: orderedCase.featureId,
    enabled: false,
    reason: EvaluationReason.ERROR,
  };
  assert.deepEqual(engine.evaluate(orderedCase.featureId, context), expected);
  assert.deepEqual(engine.explain(orderedCase.featureId, context).result, expected);
});

test("a disabled feature skips its rules", () => {
  const engine = createEngine(disabledCase.payload);
  const context = {
    properties: new Proxy({ value: true }, {
      get() {
        return assert.fail("disabled feature read a rule field");
      },
    }),
  };

  assert.deepEqual(engine.evaluate(disabledCase.featureId, context), disabledCase.expected);
});

test("evaluation tries rules in order and stops at the first match", () => {
  const engine = createEngine(orderedCase.payload);
  const reads: string[] = [];
  const context = {
    properties: new Proxy(orderedCase.context.properties, {
      get(target, key, receiver) {
        assert.notEqual(key, "third", "evaluation read a rule after the first match");
        reads.push(String(key));
        return Reflect.get(target, key, receiver);
      },
    }),
  };

  assert.deepEqual(engine.evaluate(orderedCase.featureId, context), orderedCase.expected);
  assert.deepEqual(reads, ["first", "second"]);
});

test("repeated evaluations return independent copies of the sole variant payload", () => {
  const { payload, featureId, context, expected } = orderedCase;
  const engine = createEngine(payload);
  const first = engine.evaluate(featureId, context);
  assert.deepEqual(first, expected);
  assert.ok(first.payload);
  first.payload.theme = "changed";
  assert.deepEqual(engine.evaluate(featureId, context), expected);
});

test("repeated evaluations return independent copies of the variant payload", () => {
  const { payload, featureId, context, expected } = variantCase;
  const engine = createEngine(payload);
  const first = engine.evaluate(featureId, context);
  assert.deepEqual(first, expected);
  assert.ok(first.enabled);
  const variantId: string | null = first.variantId;
  assert.equal(variantId, expected.variantId);
  assert.ok(first.payload);
  first.payload.theme = "changed";
  assert.deepEqual(engine.evaluate(featureId, context), expected);
});

test("an unreadable diagnostic rule preserves the decision and the remaining trace", () => {
  const engine = createEngine(orderedCase.payload);
  const [first, second, third] = orderedCase.payload.features[0].rules;
  const context = {
    properties: new Proxy({ ...orderedCase.context.properties, first: true }, {
      get(target, key, receiver) {
        if (key === "second") throw new Error("unreadable field");
        return Reflect.get(target, key, receiver);
      },
    }),
  };

  assert.deepEqual(engine.explain(orderedCase.featureId, context), {
    result: orderedCase.expected,
    trace: {
      rules: [
        { ruleId: first.id, matched: true, selected: true },
        { ruleId: second.id, matched: null, selected: false },
        { ruleId: third.id, matched: true, selected: false },
      ],
    },
  });
});


test("evaluation and explanation share one clock read for each nullish request time", (t) => {
  const now = t.mock.method(Date, "now", () => 10);
  const payload = structuredClone(orderedCase.payload);
  const [first, second, third] = payload.features[0].rules;
  Object.assign(first, { startTime: 11 });
  Object.assign(second, { startTime: 10, endTime: 11 });
  Object.assign(third, { endTime: 10 });
  const engine = createEngine(payload);
  const { featureId, context, expected } = orderedCase;

  for (const currentTime of [0, -1, "10", 10.5, Infinity, NaN]) {
    const input = { ...context, currentTime } as EvaluationContext;
    const reason = Number.isInteger(currentTime)
      ? EvaluationReason.RULE_MATCH
      : EvaluationReason.INVALID_CONTEXT;
    assert.equal(engine.evaluate(featureId, input).reason, reason);
    assert.equal(engine.explain(featureId, input).result.reason, reason);
  }
  assert.equal(now.mock.callCount(), 0);

  assert.deepEqual(engine.evaluate(featureId, context), expected);
  assert.equal(now.mock.callCount(), 1);
  assert.deepEqual(engine.evaluate(featureId, { ...context, currentTime: null }), expected);
  assert.equal(now.mock.callCount(), 2);
  assert.deepEqual(engine.explain(featureId, { ...context, currentTime: undefined }), {
    result: expected,
    trace: {
      rules: [
        { ruleId: first.id, matched: false, selected: false },
        { ruleId: second.id, matched: true, selected: true },
        { ruleId: third.id, matched: false, selected: false },
      ],
    },
  });
  assert.equal(now.mock.callCount(), 3);
});
