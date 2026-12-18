import type { ContextFieldType, Feature, JsonObject, RulesDocument, Segment, Variant } from "./payload.ts";
import { cumulativeVariantWeights, isInRollout, selectVariant } from "./rollout.ts";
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

type IndexedFeature = {
  feature: DeepReadonly<Feature>;
  variantsById: ReadonlyMap<Variant["id"], DeepReadonly<Variant>>;
  cumulativeWeights: readonly number[];
};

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
  readonly #featuresById: ReadonlyMap<string, IndexedFeature>;
  readonly #segmentsById: ReadonlyMap<string, DeepReadonly<Segment>>;

  constructor(document: DeepReadonly<RulesDocument>, key: typeof CONSTRUCTION_KEY) {
    if (key !== CONSTRUCTION_KEY) {
      throw new Error("Use createEngine() to construct an evaluation engine");
    }
    this.document = document;
    this.#contextFields = new Map(document.contextFields.map(({ id, type }) => [id, type]));
    this.#featuresById = new Map(document.features.map((feature) => [
      feature.id,
      {
        feature,
        variantsById: new Map(feature.variants.map((variant) => [variant.id, variant])),
        cumulativeWeights: cumulativeVariantWeights(feature.variants),
      },
    ]));
    this.#segmentsById = new Map(document.segments.map((segment) => [segment.id, segment]));
    Object.freeze(this);
  }

  evaluate(
    featureId: string,
    context: EvaluationContext,
  ): EvaluationResult {
    return this.#evaluateFeatures([featureId], context)[0];
  }

  evaluateMany(featureIds: readonly string[], context: EvaluationContext): EvaluationResult[] {
    return this.#evaluateFeatures(featureIds, context);
  }

  evaluateAll(context: EvaluationContext): EvaluationResult[] {
    return this.evaluateMany(Array.from(this.#featuresById.keys()), context);
  }

  explain(featureId: string, context: EvaluationContext): EvaluationExplanation {
    const diagnostics: DecisionTrace = { trace: { rules: [] } };
    const [result] = this.#evaluateFeatures([featureId], context, diagnostics);
    const { feature, trace, context: normalized } = diagnostics;
    if (normalized === undefined) return { result, trace };
    const remainingRules = feature?.rules.slice(trace.rules.length) ?? [];

    for (const rule of remainingRules) {
      let matched: boolean | null = null;
      try {
        matched = featureRuleMatches(rule, this.#segmentsById, normalized);
      } catch {
        // Keep the decision and continue tracing the remaining rules.
      }
      trace.rules.push({ ruleId: rule.id, matched, selected: false });
    }

    return { result, trace };
  }

  #evaluateFeatures(
    featureIds: readonly string[],
    input: EvaluationContext,
    diagnostics?: DecisionTrace,
  ): EvaluationResult[] {
    if (featureIds.length === 0) return [];

    let context: NormalizedContext | undefined;
    try {
      context = normalizeContext(input, this.#contextFields);
    } catch {
      return featureIds.map((featureId) => ({ featureId, enabled: false, reason: EvaluationReason.ERROR }));
    }
    if (context === undefined) {
      return featureIds.map((featureId) => ({ featureId, enabled: false, reason: EvaluationReason.INVALID_CONTEXT }));
    }

    const segmentMatches = featureIds.length > 1 ? new Map<string, boolean>() : undefined;
    const normalized = context;
    return featureIds.map((featureId) => this.#decide(featureId, normalized, diagnostics, segmentMatches));
  }

  #decide(
    featureId: string,
    context: NormalizedContext,
    diagnostics?: DecisionTrace,
    segmentMatches?: Map<string, boolean>,
  ): EvaluationResult {
    try {
      const indexedFeature = this.#featuresById.get(featureId);
      if (indexedFeature === undefined) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_NOT_FOUND };
      }

      const { feature, variantsById, cumulativeWeights } = indexedFeature;
      if (diagnostics !== undefined) {
        diagnostics.feature = feature;
        diagnostics.context = context;
      }

      if (!feature.enabled) {
        return { featureId, enabled: false, reason: EvaluationReason.FEATURE_DISABLED };
      }

      const matched = feature.rules.find((rule) => {
        if (diagnostics === undefined) return featureRuleMatches(rule, this.#segmentsById, context, segmentMatches);

        const entry: RuleTraceEntry = {
          ruleId: rule.id,
          matched: null,
          selected: false,
        };
        diagnostics.trace.rules.push(entry);
        entry.matched = featureRuleMatches(rule, this.#segmentsById, context);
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
        : variantsById.get(variantId);
      if (needsVariantBucket && bucketValue !== undefined) {
        const bucket = hashBucket(featureId, salt, bucketValue, HashPurpose.VARIANT);
        if (diagnostics !== undefined) diagnostics.trace.variantAllocationBucket = bucket;
        variant = selectVariant(variants, cumulativeWeights, bucket);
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
