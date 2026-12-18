import type { Variant } from "./payload.ts";
import type { DeepReadonly } from "./utils.ts";

export function isInRollout(bucket: number, weight: number): boolean {
  return bucket < weight;
}

export function cumulativeVariantWeights(variants: readonly DeepReadonly<Variant>[]): number[] {
  let cumulative = 0;
  return variants.map((variant) => {
    cumulative += variant.weight;
    return cumulative;
  });
}

export function selectVariant<T extends DeepReadonly<Variant>>(
  variants: readonly T[],
  cumulativeWeights: readonly number[],
  bucket: number,
): T | undefined {
  let low = 0;
  let high = cumulativeWeights.length;

  // Find the first cumulative weight strictly greater than the bucket.
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (bucket < cumulativeWeights[middle]) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }

  return variants[low];
}
