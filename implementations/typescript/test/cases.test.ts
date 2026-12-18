import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  createEngine,
  type EvaluationContext,
  type EvaluationEngine,
  type EvaluationExplanation,
  type EvaluationResult,
} from "viable-engine";

type EvaluationCase = {
  payload: unknown;
  featureId: string;
  context: EvaluationContext;
  expected: EvaluationResult;
  expectedExplanation?: EvaluationExplanation;
};

type BatchEvaluationCase = {
  payload: unknown;
  featureIds: string[];
  context: EvaluationContext;
  expected: EvaluationResult[];
  expectedAll?: EvaluationResult[];
};

test("shared evaluation cases", async (suite) => {
  const directory = new URL("../../../test-data/cases/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => name.endsWith(".json")).sort();
  assert.ok(files.length > 0, "expected at least one shared evaluation case");

  for (const name of files) {
    await suite.test(name, async () => {
      const source = await readFile(new URL(name, directory), "utf8");
      const evaluationCase = JSON.parse(source) as EvaluationCase | BatchEvaluationCase;
      if ("featureIds" in evaluationCase) {
        const { payload, featureIds, context, expected, expectedAll } = evaluationCase;
        const engine = createEngine(payload);
        assert.deepEqual(engine.evaluateMany(featureIds, context), expected);
        assert.deepEqual(featureIds.map((id) => engine.evaluate(id, context)), expected);
        if (expectedAll !== undefined) {
          assert.deepEqual(engine.evaluateAll(context), expectedAll);
        }
        return;
      }
      const { payload, featureId, context, expected, expectedExplanation } = evaluationCase;
      const engine: EvaluationEngine = createEngine(payload);
      assert.deepEqual(engine.evaluate(featureId, context), expected);
      assert.deepEqual(engine.evaluateMany([featureId], context), [expected]);
      const explanation = engine.explain(featureId, context);
      assert.deepEqual(explanation.result, expected);
      if (expectedExplanation !== undefined) {
        assert.deepEqual(explanation, expectedExplanation);
      }
    });
  }
});
