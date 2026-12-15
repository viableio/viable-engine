import { createHash } from "node:crypto";
import type { Scalar } from "./payload.ts";
import { MAX_WEIGHT } from "./weights.ts";

const HASH_PREFIX_BYTES = 6;
const HASH_RANGE = 1n << BigInt(HASH_PREFIX_BYTES * 8);
const FRACTION_BITS = 52n;
const EXPONENT_MASK = 0x7ffn;
const FRACTION_MASK = (1n << FRACTION_BITS) - 1n;
const EXPONENT_BIAS = 1023;

export const HashPurpose = { ROLLOUT: "rollout", VARIANT: "variant" } as const;

// Expand the exact IEEE 754 binary64 value into decimal without rounding or exponent notation.
export function attributeToString(value: Scalar): string {
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (!Number.isFinite(value)) throw new RangeError("Hash values must be finite");
  if (value === 0) return "0";

  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setFloat64(0, Math.abs(value), false);
  const bits = view.getBigUint64(0, false);
  const exponent = Number((bits >> FRACTION_BITS) & EXPONENT_MASK);
  let significand = bits & FRACTION_MASK;
  if (exponent !== 0) significand |= 1n << FRACTION_BITS;
  const power = (exponent === 0 ? 1 : exponent) - EXPONENT_BIAS - Number(FRACTION_BITS);
  let decimal: string;
  if (power >= 0) {
    decimal = (significand << BigInt(power)).toString();
  } else {
    const places = -power;
    const digits = (significand * 5n ** BigInt(places)).toString().padStart(places + 1, "0");
    decimal = `${digits.slice(0, -places)}.${digits.slice(-places)}`.replace(/0+$/, "").replace(/\.$/, "");
  }
  return value < 0 ? `-${decimal}` : decimal;
}

export function hashBucket(featureId: string, salt: string | null, value: Scalar, purpose: string): number {
  const input = [featureId, salt ?? "", attributeToString(value), purpose].join(":");
  const digest = createHash("sha1").update(input, "utf8").digest();
  return bucketFromPrefix(digest.readUIntBE(0, HASH_PREFIX_BYTES));
}

export function bucketFromPrefix(prefix: number): number {
  return Number(BigInt(prefix) * BigInt(MAX_WEIGHT) / HASH_RANGE);
}
