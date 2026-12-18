import type { Variant } from "./payload.ts";
import type { DeepReadonly } from "./utils.ts";

export function isInRollout(bucket: number, weight: number): boolean {
  return bucket < weight;
}

export function selectVariant<T extends DeepReadonly<Variant>>(variants: readonly T[], bucket: number): T | undefined {
  let cumulative = 0;
  for (const variant of variants) {
    cumulative += variant.weight;
    if (bucket < cumulative) {
      return variant;
    }
  }
  return undefined;
}
