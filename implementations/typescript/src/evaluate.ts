import type { JsonObject } from "./payload.ts";

export type EvaluationContext = Record<string, JsonObject>;

export type EvaluationResult = {
  featureId: string;
  enabled: boolean;
  payload?: JsonObject;
  variantKey?: string;
};

export function evaluate(
  featureId: string,
  context: EvaluationContext,
): EvaluationResult {
  throw new Error("Evaluation is not implemented");
}
