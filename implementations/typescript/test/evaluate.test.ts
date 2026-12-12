import assert from "node:assert/strict";
import { test } from "node:test";
import completeDocument from "../../../test-data/schema/valid/complete-document.json" with { type: "json" };
import * as evaluateModule from "../src/evaluate.ts";
import {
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
    tags: ["beta"],
    meta: { region: "us" },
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

const result: EvaluationResult = { featureId: "new-checkout", enabled: true };

const resultWithPayloadAndVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  payload: { color: "blue" },
  variantKey: "control",
};

const stringPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error payload must be a JSON object
  payload: "nope",
};
const numberPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error payload must be a JSON object
  payload: 1,
};
const booleanPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error payload must be a JSON object
  payload: true,
};
const arrayPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error payload must be a JSON object
  payload: ["a"],
};
const nullPayload: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error payload must be a JSON object
  payload: null,
};

const numberVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error variantKey must be a string
  variantKey: 1,
};
const booleanVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error variantKey must be a string
  variantKey: true,
};
const objectVariant: EvaluationResult = {
  featureId: "new-checkout",
  enabled: true,
  // @ts-expect-error variantKey must be a string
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

function assertNotImplemented(run: () => void): void {
  assert.throws(run, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.message, "Evaluation is not implemented");
    return true;
  });
}

test("evaluation returns no result", () => {
  const engine = createEngine(completeDocument);
  const context = { user: { id: "u1" } };
  assertNotImplemented(() => engine.evaluate("new-checkout", context));
  assertNotImplemented(() => engine.evaluate("new-checkout", context));
});
