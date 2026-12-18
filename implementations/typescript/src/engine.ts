import type { ContextFieldType, Feature, JsonObject, RulesDocument, Variant } from "./payload.ts";
import { isInRollout, selectVariant } from "./rollout.ts";
import { hashBucket, HashPurpose } from "./hash.ts";
import { validationIssues } from "./validate.ts";
import { PayloadValidationCode, PayloadValidationError } from "./validation-error.ts";
import { MAX_WEIGHT } from "./weights.ts";
import { deepFreeze, type DeepReadonly } from "./utils.ts";
import {
  featureRuleMatches,
  getContextField,
  normalizeContext,
  ContextKey,
  EvaluationReason,
  type EvaluationContext,
  type NormalizedContext,
  type EvaluationExplanation,
  type EvaluationResult,
  type EvaluationTrace,
  type RuleTraceEntry,
} from "./evaluate.ts";

type DecisionTrace = {
  feature?: DeepReadonly<Feature>;
  context?: NormalizedContext;
  trace: EvaluationTrace;
};

const NO_ROLLOUT = 0;

const CONSTRUCTION_KEY = Symbol();

class EvaluationEngine {
  readonly document: DeepReadonly<RulesDocument>;
  readonly #contextFields: ReadonlyMap<string, ContextFieldType>;

  constructor(document: DeepReadonly<RulesDocument>, key: typeof CONSTRUCTION_KEY) {
    if (key !== CONSTRUCTION_KEY) {
      throw new Error("Use createEngine() to construct an evaluation engine");
    }
    this.document = document;
    this.#contextFields = new Map(document.contextFields.map(({ id, type }) => [id, type]));
    Object.freeze(this);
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
    const { feature, trace, context: normalized } = diagnostics;
    if (normalized === undefined) return { result, trace };
    const remainingRules = feature?.rules.slice(trace.rules.length) ?? [];

    for (const rule of remainingRules) {
      let matched: boolean | null = null;
      try {
        matched = featureRuleMatches(rule, this.document.segments, normalized);
      } catch {
        // Keep the decision and continue tracing the remaining rules.
      }
      trace.rules.push({ ruleId: rule.id, matched, selected: false });
    }

    return { result, trace };
  }

  #decide(featureId: string, input: EvaluationContext, diagnostics?: DecisionTrace): EvaluationResult {
    try {
      const context = normalizeContext(input, this.#contextFields);
      if (context === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.INVALID_CONTEXT };
      }

      const feature = this.document.features.find((item) => item.id === featureId);
      if (feature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      if (diagnostics !== undefined) {
        diagnostics.feature = feature;
        diagnostics.context = context;
      }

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
      if (matched === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.NO_RULE_MATCH };
      }

      if (matched.rolloutWeight === NO_ROLLOUT) {
        return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
      }
      const { variants } = feature;
      const isPartialRollout = matched.rolloutWeight !== MAX_WEIGHT;
      const { variantId } = matched;
      const needsVariantBucket = variantId === undefined && variants.length > 1;
      const bucketValue = isPartialRollout || needsVariantBucket
        ? getContextField(context, feature.bucket?.field || ContextKey.IDENTIFIER)
        : undefined;
      const salt = feature.salt ?? null;

      if ((isPartialRollout || needsVariantBucket) && typeof bucketValue !== "string") {
        return { featureId, enabled: false, reason: EvaluationReason.BUCKET_VALUE_INVALID };
      }
      if (isPartialRollout && bucketValue !== undefined) {
        const bucket = hashBucket(featureId, salt, bucketValue, HashPurpose.ROLLOUT);
        if (diagnostics !== undefined) diagnostics.trace.rolloutBucket = bucket;
        if (!isInRollout(bucket, matched.rolloutWeight)) {
          return { featureId, enabled: false, reason: EvaluationReason.ROLLOUT_EXCLUDED };
        }
      }

      let variant: DeepReadonly<Variant> | undefined = variantId === undefined
        ? variants[0]
        : variants.find(({ id }) => id === variantId);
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
        variantId: variant.id,
      };
      if (variant.payload != null) {
        result.payload = structuredClone(variant.payload as unknown) as JsonObject;
      }
      return result;
    } catch {
      return { featureId, enabled: false, reason: EvaluationReason.ERROR };
    }
  }
}

export type { EvaluationEngine };

export function createEngine(document: unknown): EvaluationEngine {
  let snapshot: unknown;
  try {
    snapshot = structuredClone(document);
  } catch (cause) {
    throw new PayloadValidationError([
      { code: PayloadValidationCode.INVALID_DOCUMENT, path: "", message: "Payload must be a cloneable JSON document" },
    ], { cause });
  }

  const issues = validationIssues(snapshot);
  if (issues.length > 0) throw new PayloadValidationError(issues);

  let retained: DeepReadonly<RulesDocument>;
  try {
    retained = deepFreeze(snapshot as RulesDocument);
  } catch (cause) {
    throw new PayloadValidationError([
      { code: PayloadValidationCode.INVALID_DOCUMENT, path: "", message: "Payload must contain only JSON objects and arrays" },
    ], { cause });
  }
  return new EvaluationEngine(retained, CONSTRUCTION_KEY);
}
