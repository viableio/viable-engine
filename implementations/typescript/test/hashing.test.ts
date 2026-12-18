import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { attributeToString, bucketFromPrefix, hashBucket } from "../src/hash.ts";
import { cumulativeVariantWeights, isInRollout, selectVariant } from "../src/rollout.ts";
import type { Scalar } from "../src/payload.ts";

type Vector = {
  featureId: string;
  salt: string | null;
  value: Scalar;
  purpose: string;
  input: string;
  sha1: string;
  prefix: number;
  bucket: number;
};

test("shared hash vectors", async () => {
  const source = await readFile(new URL("../../../test-data/hashing/hash.json", import.meta.url), "utf8");
  const vectors = JSON.parse(source) as Vector[];
  for (const vector of vectors) {
    assert.equal([vector.featureId, vector.salt ?? "", attributeToString(vector.value), vector.purpose].join(":"), vector.input);
    const digest = createHash("sha1").update(vector.input, "utf8").digest();
    assert.equal(digest.toString("hex"), vector.sha1);
    assert.equal(digest.readUIntBE(0, 6), vector.prefix);
    assert.equal(hashBucket(vector.featureId, vector.salt, vector.value, vector.purpose), vector.bucket);
  }
});

test("digest prefix endpoints map to the first and last buckets", () => {
  assert.equal(bucketFromPrefix(0), 0);
  assert.equal(bucketFromPrefix(2 ** 48 - 1), 9999);
});

test("numeric conversion normalizes negative zero and rejects non-finite numbers", () => {
  assert.equal(attributeToString(-0), "0");
  for (const value of [NaN, Infinity, -Infinity]) assert.throws(() => attributeToString(value), RangeError);
});

test("rollout compares integer buckets with an exclusive upper bound", () => {
  assert.equal(isInRollout(2499, 2500), true);
  assert.equal(isInRollout(2500, 2500), false);
  assert.equal(isInRollout(9999, 10000), true);
  assert.equal(isInRollout(0, 0), false);
});

test("variant allocation boundaries are exclusive and skip zero-width allocations", () => {
  const variants = [
    { id: "leading-zero", weight: 0 },
    { id: "a", weight: 2499 },
    { id: "b", weight: 1 },
    { id: "c", weight: 0 },
    { id: "d", weight: 7500 },
    { id: "trailing-zero", weight: 0 },
  ];

  const cumulativeWeights = cumulativeVariantWeights(variants);
  assert.deepEqual(cumulativeWeights, [0, 2499, 2500, 2500, 10000, 10000]);

  for (let bucket = 0; bucket < 10000; bucket++) {
    const expected = bucket < 2499 ? "a" : bucket === 2499 ? "b" : "d";
    assert.equal(selectVariant(variants, cumulativeWeights, bucket)?.id, expected);
  }
  assert.equal(selectVariant(variants, cumulativeWeights, 10000), undefined);
});
