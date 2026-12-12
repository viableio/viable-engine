import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { isInRollout, rolloutFraction } from "../src/rollout.ts";
import type { Scalar } from "../src/payload.ts";

type Vector = {
  featureId: string;
  contextField: Scalar;
  input: string;
  sha1: string;
  prefix: number;
  fraction: number;
  thresholds: { percentage: number; included: boolean }[];
};

test("shared rollout hash vectors", async () => {
  const source = await readFile(new URL("../../../test-data/hashing/rollout.json", import.meta.url), "utf8");
  const vectors = JSON.parse(source) as Vector[];
  for (const vector of vectors) {
    const digest = createHash("sha1").update(vector.input, "utf8").digest();
    assert.equal(digest.toString("hex"), vector.sha1);
    assert.equal(digest.readUIntBE(0, 6), vector.prefix);
    assert.equal(rolloutFraction(vector.featureId, vector.contextField), vector.fraction);
    for (const threshold of vector.thresholds) {
      assert.equal(isInRollout(vector.fraction, threshold.percentage), threshold.included);
    }
  }
});
