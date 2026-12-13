import type { Feature, RulesDocument, Scalar, Variant } from "./payload.ts";
import { isInRollout, selectVariant } from "./rollout.ts";
import { hashFraction, HashPurpose } from "./hash.ts";
import { isValidPayload, schemaErrors } from "./validate.ts";
import {
  featureRuleMatches,
  isValidContext,
  EvaluationReason,
  type EvaluationContext,
  type EvaluationExplanation,
  type EvaluationResult,
} from "./evaluate.ts";

type DecisionTrace = {
  buckets: Pick<EvaluationExplanation, "rolloutBucketPercentage" | "variantAllocationBucketPercentage">;
  feature?: Feature;
  rules: EvaluationExplanation["rules"];
};

const DEFAULT_CONTEXT_TYPE = "user";
const DEFAULT_ATTRIBUTE = "id";
const FULL_ROLLOUT = 100;
const NO_ROLLOUT = 0;

function getBucketValue(feature: Feature, context: EvaluationContext): Scalar | undefined {
  const contextType = feature.bucket?.contextType || DEFAULT_CONTEXT_TYPE;
  const attribute = feature.bucket?.attribute || DEFAULT_ATTRIBUTE;
  if (!Object.hasOwn(context, contextType)) return undefined;

  const attributes = context[contextType];
  const value = attributes && Object.hasOwn(attributes, attribute) ? attributes[attribute] : undefined;
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? value
    : undefined;
}

export class EvaluationEngine {
  readonly document: RulesDocument;

  constructor(document: RulesDocument) {
    this.document = document;
  }

  evaluate(
    featureId: string,
    context: EvaluationContext,
  ): EvaluationResult {
    return this.#decide(featureId, context);
  }

  explain(featureId: string, context: EvaluationContext): EvaluationExplanation {
    const trace: DecisionTrace = { rules: [], buckets: {} };
    const decision = this.#decide(featureId, context, trace);
    const remainingRules = trace.feature?.rules.slice(trace.rules.length) ?? [];

    for (const rule of remainingRules) {
      let matched: boolean | null = null;
      try {
        matched = featureRuleMatches(rule, this.document.segments, context);
      } catch {
        // Keep the decision and continue tracing the remaining rules.
      }
      trace.rules.push({ ruleId: rule.id, matched, selected: false });
    }

    return { ...decision, rules: trace.rules, ...trace.buckets };
  }

  #decide(featureId: string, context: EvaluationContext, trace?: DecisionTrace): EvaluationResult {
    try {
      if (!isValidContext(context)) {
        return { featureId, enabled: false, reason: EvaluationReason.ERROR };
      }
      const feature = this.document.features.find((item) => item.id === featureId);
      if (feature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      if (trace !== undefined) trace.feature = feature;

      if (!feature.enabled) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
      }

      const matched = feature.rules.find((rule) => {
        if (trace === undefined) return featureRuleMatches(rule, this.document.segments, context);

        const entry: EvaluationExplanation["rules"][number] = {
          ruleId: rule.id,
          matched: null,
          selected: false,
        };
        trace.rules.push(entry);
        entry.matched = featureRuleMatches(rule, this.document.segments, context);
        entry.selected = entry.matched;
        return entry.matched;
      });
      if (matched === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.NO_RULE_MATCH };
      }

      if (matched.rolloutPercentage === NO_ROLLOUT) {
        return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
      }
      const variants = feature.variants ?? [];
      const isPartialRollout = matched.rolloutPercentage !== FULL_ROLLOUT;
      const bucketValue = isPartialRollout || variants.length > 0
        ? getBucketValue(feature, context)
        : undefined;
      const salt = feature.salt ?? null;

      if (isPartialRollout) {
        if (bucketValue === undefined) {
          return { featureId, enabled: false, reason: EvaluationReason.BUCKET_VALUE_INVALID };
        }
        const fraction = hashFraction(featureId, salt, bucketValue, HashPurpose.ROLLOUT);
        if (trace !== undefined) trace.buckets.rolloutBucketPercentage = fraction * FULL_ROLLOUT;
        if (!isInRollout(fraction, matched.rolloutPercentage)) {
          return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
        }
      }

      const result: EvaluationResult = { featureId, enabled: true, reason: EvaluationReason.RULE_MATCH };
      let variant: Variant | undefined;
      if (bucketValue !== undefined && variants.length > 0) {
        const fraction = hashFraction(featureId, salt, bucketValue, HashPurpose.VARIANT);
        if (trace !== undefined) trace.buckets.variantAllocationBucketPercentage = fraction * FULL_ROLLOUT;
        variant = selectVariant(variants, fraction);
      } else if (variants.length === 1 && variants[0].allocationPercentage === FULL_ROLLOUT) {
        variant = variants[0];
      }
      if (variant !== undefined) {
        result.variantKey = variant.id;
        result.reason = EvaluationReason.VARIANT_MATCH;
      }
      const payload = variant?.payload ?? feature.payload;
      if (payload !== undefined) {
        result.payload = structuredClone(payload);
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
