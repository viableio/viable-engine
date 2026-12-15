import type { Variant } from "./payload.ts";

export function isInRollout(bucket: number, weight: number): boolean {
  return bucket < weight;
}

export function selectVariant(variants: Variant[], bucket: number): Variant | undefined {
  let cumulative = 0;
  for (const variant of variants) {
    cumulative += variant.weight;
    if (bucket < cumulative) {
      return variant;
    }
  }
  return undefined;
}
