import type { RulesDocument } from "./payload.ts";
import { isValidPayload, schemaErrors } from "./validate.ts";
import {
  matchesCondition,
  EvaluationReason,
  type EvaluationContext,
  type EvaluationResult,
} from "./evaluate.ts";

export class EvaluationEngine {
  readonly document: RulesDocument;

  constructor(document: RulesDocument) {
    this.document = document;
  }

  evaluate(
    featureId: string,
    context: EvaluationContext,
  ): EvaluationResult {
    try {
      const feature = this.document.features.find((item) => item.id === featureId);
      if (feature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      if (!feature.enabled) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
      }

      const matched = feature.rules.some((rule) =>
        rule.conditions.every((condition) => matchesCondition(condition, context))
      );
      if (!matched) {
        return { featureId, enabled: false, reason: EvaluationReason.NO_RULE_MATCH };
      }

      const result: EvaluationResult = { featureId, enabled: true, reason: EvaluationReason.RULE_MATCH };
      if (feature.payload !== undefined) {
        result.payload = structuredClone(feature.payload);
      }
      return result;
    } catch {
      return { featureId, enabled: false, reason: EvaluationReason.ERROR };
    }
  }
}

export function createEngine(document: unknown): EvaluationEngine {
  if (isValidPayload(document) !== true) {
    throw new Error(schemaErrors(document));
  }

  return new EvaluationEngine(structuredClone(document) as RulesDocument);
}
