import type { JsonObject } from "./payload.ts";

export type EvaluationContext = Record<string, JsonObject>;

export type EvaluationResult = {
  featureId: string;
  enabled: boolean;
  payload?: JsonObject;
  variantKey?: string;
};
