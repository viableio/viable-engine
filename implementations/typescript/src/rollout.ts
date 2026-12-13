import type { Variant } from "./payload.ts";

export const HUNDREDTHS_PER_PERCENT = 100;
export const FULL_ALLOCATION_HUNDREDTHS = 100 * HUNDREDTHS_PER_PERCENT;

export function isInRollout(fraction: number, percentage: number): boolean {
  return fraction < percentage / 100;
}

export function selectVariant(variants: Variant[], fraction: number): Variant | undefined {
  let cumulative = 0;
  for (const variant of variants) {
    cumulative += Math.round(variant.allocationPercentage * HUNDREDTHS_PER_PERCENT);
    if (fraction < cumulative / FULL_ALLOCATION_HUNDREDTHS) {
      return variant;
    }
  }
  return undefined;
}
