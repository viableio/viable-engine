import type { Feature, RulesDocument, Scalar, Variant } from "./payload.ts";
import { isInRollout, selectVariant } from "./rollout.ts";
import { hashBucket, HashPurpose } from "./hash.ts";
import { isValidPayload, schemaErrors } from "./validate.ts";
import { MAX_WEIGHT } from "./weights.ts";
import {
  featureRuleMatches,
  isValidContext,
  EvaluationReason,
  type BucketAttribute,
  type EvaluationContext,
  type EvaluationExplanation,
  type EvaluationResult,
  type EvaluationTrace,
  type RuleTraceEntry,
} from "./evaluate.ts";

type DecisionTrace = {
  feature?: Feature;
  trace: EvaluationTrace;
};

const DEFAULT_CONTEXT_TYPE = "user";
const DEFAULT_ATTRIBUTE = "id";
const NO_ROLLOUT = 0;

function getBucketAttribute(feature: Feature): BucketAttribute {
  return {
    contextType: feature.bucket?.contextType || DEFAULT_CONTEXT_TYPE,
    attribute: feature.bucket?.attribute || DEFAULT_ATTRIBUTE,
  };
}

function getBucketValue({ contextType, attribute }: BucketAttribute, context: EvaluationContext): Scalar | undefined {
  if (!Object.hasOwn(context, contextType)) return undefined;

  const attributes = context[contextType];
  const value = attributes && Object.hasOwn(attributes, attribute) ? attributes[attribute] : undefined;
  return typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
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
    const diagnostics: DecisionTrace = { trace: { rules: [] } };
    const result = this.#decide(featureId, context, diagnostics);
    const { feature, trace } = diagnostics;
    const remainingRules = feature?.rules.slice(trace.rules.length) ?? [];

    for (const rule of remainingRules) {
      let matched: boolean | null = null;
      try {
        matched = featureRuleMatches(rule, this.document.segments, context);
      } catch {
        // Keep the decision and continue tracing the remaining rules.
      }
      trace.rules.push({ ruleId: rule.id, matched, selected: false });
    }

    return { result, trace };
  }

  #decide(featureId: string, context: EvaluationContext, diagnostics?: DecisionTrace): EvaluationResult {
    try {
      const contextValid = isValidContext(context);
      const feature = this.document.features.find((item) => item.id === featureId);
      // A full rollout can report an invalid allocation attribute separately from invalid context.
      if (!contextValid && (
        !feature?.enabled || feature.variants.length < 2 ||
        !isValidContext(context, getBucketAttribute(feature))
      )) {
        return { featureId, enabled: false, reason: EvaluationReason.ERROR };
      }
      if (feature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      if (diagnostics !== undefined) diagnostics.feature = feature;

      if (!feature.enabled) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
      }

      const matched = feature.rules.find((rule) => {
        if (diagnostics === undefined) return featureRuleMatches(rule, this.document.segments, context);

        const entry: RuleTraceEntry = {
          ruleId: rule.id,
          matched: null,
          selected: false,
        };
        diagnostics.trace.rules.push(entry);
        entry.matched = featureRuleMatches(rule, this.document.segments, context);
        entry.selected = entry.matched;
        return entry.matched;
      });
      if (!contextValid && matched?.rolloutWeight !== MAX_WEIGHT) {
        return { featureId, enabled: false, reason: EvaluationReason.ERROR };
      }
      if (matched === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.NO_RULE_MATCH };
      }

      if (matched.rolloutWeight === NO_ROLLOUT) {
        return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
      }
      const { variants } = feature;
      const isPartialRollout = matched.rolloutWeight !== MAX_WEIGHT;
      const needsVariantBucket = variants.length > 1;
      const bucketValue = isPartialRollout || needsVariantBucket
        ? getBucketValue(getBucketAttribute(feature), context)
        : undefined;
      const salt = feature.salt ?? null;

      if ((isPartialRollout || needsVariantBucket) && bucketValue === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.BUCKET_VALUE_INVALID };
      }
      if (isPartialRollout && bucketValue !== undefined) {
        const bucket = hashBucket(featureId, salt, bucketValue, HashPurpose.ROLLOUT);
        if (diagnostics !== undefined) diagnostics.trace.rolloutBucket = bucket;
        if (!isInRollout(bucket, matched.rolloutWeight)) {
          return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
        }
      }

      let variant: Variant | undefined = variants[0];
      if (needsVariantBucket && bucketValue !== undefined) {
        const bucket = hashBucket(featureId, salt, bucketValue, HashPurpose.VARIANT);
        if (diagnostics !== undefined) diagnostics.trace.variantAllocationBucket = bucket;
        variant = selectVariant(variants, bucket);
      }
      if (variant === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.ERROR };
      }
      const result: EvaluationResult = {
        featureId,
        enabled: true,
        reason: EvaluationReason.RULE_MATCH,
        variantKey: variant.id,
      };
      if (variant.payload != null) {
        result.payload = structuredClone(variant.payload);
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
