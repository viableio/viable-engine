import {
  ConditionOperator,
  ConditionType,
  ContextFieldType,
  type Condition,
  type FeatureRule,
  type JsonObject,
  type Scalar,
  type Segment,
  type SegmentCondition,
} from "./payload.ts";
import { isObject, type DeepReadonly } from "./utils.ts";
import { compareSemVer, parseSemVer, type SemVer } from "./semver.ts";

export const ContextKey = {
  IDENTIFIER: "identifier",
  CURRENT_TIME: "currentTime",
  PROPERTIES: "properties",
} as const;

export type EvaluationContext = {
  identifier?: string;
  currentTime?: number | null | undefined;
  properties?: Record<string, Scalar>;
};

type ParsedVersionFields = {
  versions?: ReadonlyMap<string, SemVer>;
};

export type NormalizedContext = EvaluationContext & ParsedVersionFields & { currentTime: number };

const MINOR_VERSION = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?![\s\S])/;

export function normalizeContext(
  context: unknown,
  fields: ReadonlyMap<string, ContextFieldType>,
): NormalizedContext | undefined {
  if (!isObject(context) || !Reflect.ownKeys(context).every((key) =>
    key === ContextKey.IDENTIFIER || key === ContextKey.CURRENT_TIME || key === ContextKey.PROPERTIES
  )) {
    return undefined;
  }

  const suppliedTime = Object.hasOwn(context, ContextKey.CURRENT_TIME)
    ? context[ContextKey.CURRENT_TIME]
    : undefined;
  const currentTime = suppliedTime ?? Date.now();
  if (typeof currentTime !== "number" || !Number.isInteger(currentTime)) return undefined;

  const normalized: NormalizedContext = { currentTime };
  if (Object.hasOwn(context, ContextKey.IDENTIFIER)) {
    const identifier = context[ContextKey.IDENTIFIER];
    if (typeof identifier !== "string") return undefined;
    normalized.identifier = identifier;
  }
  if (Object.hasOwn(context, ContextKey.PROPERTIES)) {
    const properties = context[ContextKey.PROPERTIES];
    if (!isObject(properties)) return undefined;
    const versions = new Map<string, SemVer>();
    for (const key of Reflect.ownKeys(properties)) {
      if (typeof key !== "string") return undefined;
      const type = fields.get(key);
      // Validate data properties without triggering a field read during rule matching.
      const descriptor = Object.getOwnPropertyDescriptor(properties, key);
      const value: unknown = descriptor && "value" in descriptor ? descriptor.value : properties[key];
      if (type === ContextFieldType.DATETIME) {
        if (!Number.isSafeInteger(value)) return undefined;
        continue;
      }
      if (type === ContextFieldType.SEMVER) {
        if (typeof value !== "string") return undefined;
        const version = parseSemVer(MINOR_VERSION.test(value) ? value + ".0" : value);
        if (version === undefined) return undefined;
        versions.set(key, version);
        continue;
      }
      if (type === undefined || typeof value !== type ||
        (type === ContextFieldType.NUMBER && !Number.isFinite(value))) {
        return undefined;
      }
    }
    normalized.properties = properties as Record<string, Scalar>;
    if (versions.size > 0) normalized.versions = versions;
  }
  return normalized;
}

export function getContextField(context: EvaluationContext, field: string): Scalar | undefined {
  if (field === ContextKey.IDENTIFIER) {
    return Object.hasOwn(context, ContextKey.IDENTIFIER) ? context.identifier : undefined;
  }
  const properties = Object.hasOwn(context, ContextKey.PROPERTIES) ? context.properties : undefined;
  return properties && Object.hasOwn(properties, field) ? properties[field] : undefined;
}

export const EvaluationReason = {
  FEATURE_NOT_FOUND: "FEATURE_NOT_FOUND",
  FEATURE_DISABLED: "FEATURE_DISABLED",
  FEATURE_ENABLED: "FEATURE_ENABLED",
  RULE_MATCH: "RULE_MATCH",
  NO_RULE_MATCH: "NO_RULE_MATCH",
  ROLLOUT_EXCLUDED: "ROLLOUT_EXCLUDED",
  BUCKET_VALUE_INVALID: "BUCKET_VALUE_INVALID",
  INVALID_CONTEXT: "INVALID_CONTEXT",
  ERROR: "ERROR",
} as const;

export type EvaluationReason = (typeof EvaluationReason)[keyof typeof EvaluationReason];

export type DisabledReason = Exclude<EvaluationReason,
  typeof EvaluationReason.RULE_MATCH | typeof EvaluationReason.FEATURE_ENABLED>;

export type EnabledResult = {
  featureId: string;
  enabled: true;
  reason: typeof EvaluationReason.RULE_MATCH;
  variantId: string | null;
  payload?: JsonObject;
};

export type DisabledResult = {
  featureId: string;
  enabled: false;
  reason: DisabledReason;
  variantId?: never;
  payload?: never;
};

export type EvaluationResult = EnabledResult | DisabledResult;

export type RuleTraceEntry = {
  ruleId: string;
  matched: boolean | null;
  selected: boolean;
};

export type EvaluationTrace = {
  rules: RuleTraceEntry[];
  rolloutBucket?: number;
  variantAllocationBucket?: number;
};

export type EvaluationExplanation = {
  result: EvaluationResult;
  trace: EvaluationTrace;
};

function matchesVersionCondition(condition: DeepReadonly<Condition>, version: SemVer): boolean {
  const compare = (operand: Scalar): number => {
    const other = parseSemVer(operand);
    return other === undefined ? NaN : compareSemVer(version, other);
  };

  switch (condition.operator) {
    case ConditionOperator.EXISTS:
      return true;
    case ConditionOperator.NOT_EXISTS:
    case ConditionOperator.CONTAINS:
    case ConditionOperator.STARTS_WITH:
    case ConditionOperator.ENDS_WITH:
      return false;
    case ConditionOperator.EQ:
      return compare(condition.value) === 0;
    case ConditionOperator.NEQ:
      return Math.abs(compare(condition.value)) > 0;
    case ConditionOperator.IN:
      return condition.value.some((operand) => compare(operand) === 0);
    case ConditionOperator.NOT_IN:
      return condition.value.every((operand) => Math.abs(compare(operand)) > 0);
    case ConditionOperator.GT:
      return compare(condition.value) > 0;
    case ConditionOperator.GTE:
      return compare(condition.value) >= 0;
    case ConditionOperator.LT:
      return compare(condition.value) < 0;
    case ConditionOperator.LTE:
      return compare(condition.value) <= 0;
  }
}

type ConditionContext = EvaluationContext & ParsedVersionFields;

export function matchesCondition(condition: DeepReadonly<Condition>, context: ConditionContext): boolean {
  const version = context.versions?.get(condition.field);
  if (version !== undefined) return matchesVersionCondition(condition, version);

  const value = getContextField(context, condition.field);
  if (value === undefined) return condition.operator === ConditionOperator.NOT_EXISTS;

  switch (condition.operator) {
    case ConditionOperator.EXISTS:
      return true;
    case ConditionOperator.NOT_EXISTS:
      return false;
    case ConditionOperator.EQ:
      return value === condition.value;
    case ConditionOperator.NEQ:
      return value !== condition.value;
    case ConditionOperator.IN:
      return condition.value.includes(value);
    case ConditionOperator.NOT_IN:
      return !condition.value.includes(value);
    case ConditionOperator.CONTAINS:
      return typeof value === "string" && value.includes(condition.value);
    case ConditionOperator.STARTS_WITH:
      return typeof value === "string" && value.startsWith(condition.value);
    case ConditionOperator.ENDS_WITH:
      return typeof value === "string" && value.endsWith(condition.value);
    case ConditionOperator.GT:
      return typeof value === "number" && typeof condition.value === "number" && value > condition.value;
    case ConditionOperator.GTE:
      return typeof value === "number" && typeof condition.value === "number" && value >= condition.value;
    case ConditionOperator.LT:
      return typeof value === "number" && typeof condition.value === "number" && value < condition.value;
    case ConditionOperator.LTE:
      return typeof value === "number" && typeof condition.value === "number" && value <= condition.value;
  }
}

function allConditionsMatch(
  conditions: readonly DeepReadonly<Condition>[],
  context: ConditionContext,
): boolean {
  for (const condition of conditions) {
    if (!matchesCondition(condition, context)) {
      return false;
    }
  }
  return true;
}

function matchesSegmentCondition(
  condition: DeepReadonly<SegmentCondition>,
  segmentsById: ReadonlyMap<string, DeepReadonly<Segment>>,
  context: ConditionContext,
  segmentMatches?: Map<string, boolean>,
): boolean {
  const anySegmentApplies = condition.value.some((segmentId) => {
    const cached = segmentMatches?.get(segmentId);
    if (cached !== undefined) return cached;

    const segment = segmentsById.get(segmentId);
    const matched = segment !== undefined && allConditionsMatch(segment.conditions, context);
    segmentMatches?.set(segmentId, matched);
    return matched;
  });

  return condition.operator === ConditionOperator.IN ? anySegmentApplies : !anySegmentApplies;
}

export function featureRuleMatches(
  rule: DeepReadonly<FeatureRule>,
  segmentsById: ReadonlyMap<string, DeepReadonly<Segment>>,
  context: NormalizedContext,
  segmentMatches?: Map<string, boolean>,
): boolean {
  const { currentTime } = context;
  if (rule.startTime !== undefined && currentTime < rule.startTime) return false;
  if (rule.endTime !== undefined && currentTime >= rule.endTime) return false;

  return rule.conditions.every((condition) =>
    condition.type === ConditionType.CONTEXT
      ? matchesCondition(condition, context)
      : matchesSegmentCondition(condition, segmentsById, context, segmentMatches)
  );
}
