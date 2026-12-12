import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { createEngine } from "../src/engine.ts";
import type { EvaluationContext, EvaluationResult } from "../src/evaluate.ts";

type EvaluationCase = {
  payload: unknown;
  featureId: string;
  context: EvaluationContext;
  expected: EvaluationResult;
};

test("shared evaluation cases", async (suite) => {
  const directory = new URL("../../../test-data/cases/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => name.endsWith(".json")).sort();
  assert.ok(files.length > 0, "expected at least one shared evaluation case");

  for (const name of files) {
    await suite.test(name, async () => {
      const source = await readFile(new URL(name, directory), "utf8");
      const { payload, featureId, context, expected } = JSON.parse(source) as EvaluationCase;
      const engine = createEngine(payload);
      assert.deepEqual(engine.evaluate(featureId, context), expected);
    });
  }
});
