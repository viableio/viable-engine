import type { RulesDocument } from "./payload.ts";
import { isInRollout } from "./rollout.ts";
import { hashFraction, HashPurpose } from "./hash.ts";
import { isValidPayload, schemaErrors } from "./validate.ts";
import {
  featureRuleMatches,
  isValidContext,
  EvaluationReason,
  type EvaluationContext,
  type EvaluationResult,
} from "./evaluate.ts";

const DEFAULT_CONTEXT_TYPE = "user";
const DEFAULT_ATTRIBUTE = "id";
const FULL_ROLLOUT = 100;
const NO_ROLLOUT = 0;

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
      if (!isValidContext(context)) {
        return { featureId, enabled: false, reason: EvaluationReason.ERROR };
      }
      const feature = this.document.features.find((item) => item.id === featureId);
      if (feature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      if (!feature.enabled) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
      }

      const matched = feature.rules.find((rule) =>
        featureRuleMatches(rule, this.document.segments, context),
      );
      if (matched === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.NO_RULE_MATCH };
      }

      if (matched.rolloutPercentage === NO_ROLLOUT) {
        return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
      }
      if (matched.rolloutPercentage !== FULL_ROLLOUT) {
        const contextType = feature.bucket?.contextType || DEFAULT_CONTEXT_TYPE;
        const attribute = feature.bucket?.attribute || DEFAULT_ATTRIBUTE;
        const attributes = Object.hasOwn(context, contextType) ? context[contextType] : undefined;
        const value = attributes && Object.hasOwn(attributes, attribute) ? attributes[attribute] : undefined;
        if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
          return { featureId, enabled: false, reason: EvaluationReason.BUCKET_VALUE_INVALID };
        }
        if (!isInRollout(hashFraction(featureId, feature.salt ?? null, value, HashPurpose.ROLLOUT), matched.rolloutPercentage)) {
          return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
        }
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
