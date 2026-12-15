import assert from "node:assert/strict";
import variantCase from "../../../test-data/cases/variant-partial-included.json" with { type: "json" };
import { test } from "node:test";
import disabledCase from "../../../test-data/cases/disabled-feature.json" with { type: "json" };
import orderedCase from "../../../test-data/cases/first-matching-rule.json" with { type: "json" };
import * as evaluateModule from "../src/evaluate.ts";
import {
  EvaluationReason,
  type EvaluationContext,
  type EvaluationResult,
} from "../src/evaluate.ts";
import { createEngine } from "../src/engine.ts";

const twoContextTypes: EvaluationContext = {
  user: { id: "u1" },
  company: { id: "c1" },
};

const jsonAttributeValues: EvaluationContext = {
  user: {
    name: "Ada",
    seats: 3,
    active: true,
    note: null,
  },
};

const emptyAttributes: EvaluationContext = {
  company: {},
};

const underscoreLaterInName: EvaluationContext = {
  user_id: { id: "u1" },
};

const noContextTypes: EvaluationContext = {};

const leadingUnderscore: EvaluationContext = { _user: { id: "u1" } };

const underscoreBesideContextType: EvaluationContext = {
  user: { id: "u1" },
  _company: { id: "c" },
};

// @ts-expect-error a context type value must be an attribute object
const stringContext: EvaluationContext = { user: "u1" };
// @ts-expect-error a context type value must be an attribute object
const numberContext: EvaluationContext = { user: 1 };
// @ts-expect-error a context type value must be an attribute object
const booleanContext: EvaluationContext = { user: true };
// @ts-expect-error a context type value must be an attribute object
const arrayContext: EvaluationContext = { user: ["a"] };
// @ts-expect-error a context type value must be an attribute object
const nullContext: EvaluationContext = { user: null };
// @ts-expect-error context attributes cannot be arrays
const arrayAttribute: EvaluationContext = { user: { tags: ["beta"] } };

const result: EvaluationResult = { featureId: "new-checkout", enabled: true, reason: EvaluationReason.RULE_MATCH };

const resultWithPayloadAndVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  payload: { color: "blue" },
  variantKey: "control",
};

const stringPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error payload must be a JSON object
  payload: "nope",
};
const numberPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error payload must be a JSON object
  payload: 1,
};
const booleanPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error payload must be a JSON object
  payload: true,
};
const arrayPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error payload must be a JSON object
  payload: ["a"],
};
const nullPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error payload must be a JSON object
  payload: null,
};

const numberVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantKey must be a string or null
  variantKey: 1,
};
const booleanVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantKey must be a string or null
  variantKey: true,
};
const objectVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  reason: EvaluationReason.RULE_MATCH,
  // @ts-expect-error variantKey must be a string or null
  variantKey: { id: "control" },
};

void twoContextTypes;
void jsonAttributeValues;
void emptyAttributes;
void underscoreLaterInName;
void noContextTypes;
void leadingUnderscore;
void underscoreBesideContextType;
void stringContext;
void numberContext;
void booleanContext;
void arrayContext;
void nullContext;
void arrayAttribute;
void result;
void resultWithPayloadAndVariant;
void stringPayload;
void numberPayload;
void booleanPayload;
void arrayPayload;
void nullPayload;
void numberVariant;
void booleanVariant;
void objectVariant;

test("evaluate.ts does not export evaluate", () => {
  assert.equal("evaluate" in evaluateModule, false);
});

test("evaluation reports an error if reading the context throws", () => {
  const engine = createEngine(orderedCase.payload);
  const context = {
    get user(): Record<string, string> {
      throw new Error("unreadable context");
    },
  };

  assert.deepEqual(engine.evaluate(orderedCase.featureId, context), {
    featureId: orderedCase.featureId,
    enabled: false,
    reason: EvaluationReason.ERROR,
  });
});

test("a disabled feature skips its rules", () => {
  const engine = createEngine(disabledCase.payload);
  const context = {
    get user(): Record<string, string> {
      return assert.fail("disabled feature accessed an attribute context");
    },
  };

  assert.deepEqual(engine.evaluate(disabledCase.featureId, context), disabledCase.expected);
});

test("evaluation tries rules in order and stops at the first match", () => {
  const engine = createEngine(orderedCase.payload);
  const reads: string[] = [];
  const context = {
    user: {
      get first() {
        reads.push("first");
        return false;
      },
      get second() {
        reads.push("second");
        return true;
      },
      get third(): boolean {
        return assert.fail("evaluation read a rule after the first match");
      },
    },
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
  assert.ok(first.payload);
  first.payload.theme = "changed";
  assert.deepEqual(engine.evaluate(featureId, context), expected);
});

test("an unreadable diagnostic rule preserves the decision and the remaining trace", () => {
  const engine = createEngine(orderedCase.payload);
  const [first, second, third] = orderedCase.payload.features[0].rules;
  const context = {
    user: {
      first: true,
      get second(): boolean {
        throw new Error("unreadable attribute");
      },
      third: true,
    },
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
