import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { attributeToString, hashFraction } from "../src/hash.ts";
import { isInRollout, selectVariant } from "../src/rollout.ts";
import type { Scalar } from "../src/payload.ts";

type Vector = {
  featureId: string;
  salt: string | null;
  value: Scalar;
  purpose: string;
  input: string;
  sha1: string;
  prefix: number;
  fraction: number;
};

test("shared hash vectors", async () => {
  const source = await readFile(new URL("../../../test-data/hashing/hash.json", import.meta.url), "utf8");
  const vectors = JSON.parse(source) as Vector[];
  for (const vector of vectors) {
    assert.equal([vector.featureId, vector.salt ?? "", attributeToString(vector.value), vector.purpose].join(":"), vector.input);
    const digest = createHash("sha1").update(vector.input, "utf8").digest();
    assert.equal(digest.toString("hex"), vector.sha1);
    assert.equal(digest.readUIntBE(0, 6), vector.prefix);
    assert.equal(hashFraction(vector.featureId, vector.salt, vector.value, vector.purpose), vector.fraction);
    assert.equal(isInRollout(vector.fraction, vector.fraction * 100), false);
  }
});

test("numeric conversion normalizes negative zero and rejects non-finite numbers", () => {
  assert.equal(attributeToString(-0), "0");
  for (const value of [NaN, Infinity, -Infinity]) assert.throws(() => attributeToString(value), RangeError);
});

test("variant allocation boundaries are exclusive and skip zero-width allocations", () => {
  const variants = [
    { id: "a", allocationPercentage: 24.99 },
    { id: "b", allocationPercentage: 0.01 },
    { id: "c", allocationPercentage: 0 },
    { id: "d", allocationPercentage: 75 },
  ];

  assert.equal(selectVariant(variants, 0.25 - 2 ** -48)?.id, "b");
  assert.equal(selectVariant(variants, 0.25)?.id, "d");
});
