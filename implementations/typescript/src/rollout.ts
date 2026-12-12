import { createHash } from "node:crypto";
import type { Scalar } from "./payload.ts";

const HASH_PREFIX_BYTES = 6;
const HASH_RANGE = 2 ** 48;

export function rolloutFraction(featureId: string, value: Scalar): number {
  const field = typeof value === "string" ? value : JSON.stringify(value);
  const digest = createHash("sha1").update(`${featureId}:${field}`, "utf8").digest();
  return digest.readUIntBE(0, HASH_PREFIX_BYTES) / HASH_RANGE;
}

export function isInRollout(fraction: number, percentage: number): boolean {
  return fraction < percentage / 100;
}
