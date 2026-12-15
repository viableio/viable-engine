import {
  ConditionOperator,
  ConditionType,
  type Condition,
  type FeatureRule,
  type JsonObject,
  type JsonValue,
  type Scalar,
  type Segment,
  type SegmentCondition,
} from "./payload.ts";

export type ContextAttribute = Scalar | null;
export type EvaluationContext = Record<string, Record<string, ContextAttribute>>;

function isContextAttribute(value: unknown): value is ContextAttribute {
  return value === null || typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

export type BucketAttribute = { contextType: string; attribute: string };

export function isValidContext(context: unknown): context is EvaluationContext;
export function isValidContext(context: unknown, bucketAttribute: BucketAttribute): boolean;
export function isValidContext(context: unknown, bucketAttribute?: BucketAttribute): boolean {
  if (typeof context !== "object" || context === null || Array.isArray(context)) {
    return false;
  }
  return Object.entries(Object.getOwnPropertyDescriptors(context)).every(([contextType, entry]) => {
    if (!("value" in entry)) return true;
    const attributes: unknown = entry.value;
    if (typeof attributes !== "object" || attributes === null || Array.isArray(attributes)) return false;
    return Object.entries(Object.getOwnPropertyDescriptors(attributes)).every(([name, attribute]) =>
      (bucketAttribute?.contextType === contextType && bucketAttribute.attribute === name) ||
      !("value" in attribute) || isContextAttribute(attribute.value)
    );
  });
}

export const EvaluationReason = {
  FEATURE_NOT_FOUND: "FEATURE_NOT_FOUND",
  FEATURE_DISABLED: "FEATURE_DISABLED",
  FEATURE_ENABLED: "FEATURE_ENABLED",
  RULE_MATCH: "RULE_MATCH",
  NO_RULE_MATCH: "NO_RULE_MATCH",
  ROLLOUT_EXCLUDED: "ROLLOUT_EXCLUDED",
  BUCKET_VALUE_INVALID: "BUCKET_VALUE_INVALID",
  ERROR: "ERROR",
} as const;

export type EvaluationReason = (typeof EvaluationReason)[keyof typeof EvaluationReason];

export type EvaluationResult = {
  featureId: string;
  enabled: boolean;
  reason: EvaluationReason;
  payload?: JsonObject;
  variantKey?: string | null;
};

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

function isScalar(value: JsonValue): value is Scalar {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

export function matchesCondition(
  condition: Condition,
  context: EvaluationContext,
): boolean {
  const { contextType, attribute } = condition;
  if (!Object.hasOwn(context, contextType)) {
    return condition.operator === ConditionOperator.NOT_EXISTS;
  }

  const attributes = context[contextType];
  if (!Object.hasOwn(attributes, attribute)) {
    return condition.operator === ConditionOperator.NOT_EXISTS;
  }

  const value = attributes[attribute];
  switch (condition.operator) {
    case ConditionOperator.EXISTS:
      return true;
    case ConditionOperator.NOT_EXISTS:
      return false;
    case ConditionOperator.EQ:
      return value === condition.value;
    case ConditionOperator.NEQ:
      return isScalar(value) && value !== condition.value;
    case ConditionOperator.IN:
      return isScalar(value) && condition.value.includes(value);
    case ConditionOperator.NOT_IN:
      return isScalar(value) && !condition.value.includes(value);
    case ConditionOperator.CONTAINS:
      return typeof value === "string" && value.includes(condition.value);
    case ConditionOperator.STARTS_WITH:
      return typeof value === "string" && value.startsWith(condition.value);
    case ConditionOperator.ENDS_WITH:
      return typeof value === "string" && value.endsWith(condition.value);
    case ConditionOperator.GT:
      return typeof value === "number" && value > condition.value;
    case ConditionOperator.GTE:
      return typeof value === "number" && value >= condition.value;
    case ConditionOperator.LT:
      return typeof value === "number" && value < condition.value;
    case ConditionOperator.LTE:
      return typeof value === "number" && value <= condition.value;
  }
}

function allConditionsMatch(
  conditions: Condition[],
  context: EvaluationContext,
): boolean {
  for (const condition of conditions) {
    if (!matchesCondition(condition, context)) {
      return false;
    }
  }
  return true;
}

function matchesSegmentCondition(
  condition: SegmentCondition,
  segments: Segment[],
  context: EvaluationContext,
): boolean {
  const anySegmentApplies = condition.value.some((segmentId) => {
    const segment = segments.find((item) => item.id === segmentId);
    return segment !== undefined && allConditionsMatch(segment.conditions, context);
  });

  return condition.operator === ConditionOperator.IN ? anySegmentApplies : !anySegmentApplies;
}

export function featureRuleMatches(
  rule: FeatureRule,
  segments: Segment[],
  context: EvaluationContext,
): boolean {
  return rule.conditions.every((condition) =>
    condition.type === ConditionType.CONTEXT
      ? matchesCondition(condition, context)
      : matchesSegmentCondition(condition, segments, context)
  );
}
