import {
  ConditionOperator,
  type Condition,
  type JsonObject,
  type JsonValue,
  type Scalar,
} from "./payload.ts";

export type EvaluationContext = Record<string, JsonObject>;

export const EvaluationReason = {
  FEATURE_NOT_FOUND: "FEATURE_NOT_FOUND",
  FEATURE_DISABLED: "FEATURE_DISABLED",
  FEATURE_ENABLED: "FEATURE_ENABLED",
  RULE_MATCH: "RULE_MATCH",
  NO_RULE_MATCH: "NO_RULE_MATCH",
  ERROR: "ERROR",
} as const;

export type EvaluationReason = (typeof EvaluationReason)[keyof typeof EvaluationReason];

export type EvaluationResult = {
  featureId: string;
  enabled: boolean;
  reason: EvaluationReason;
  payload?: JsonObject;
  variantKey?: string;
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
    return false;
  }

  const attributes = context[contextType];
  if (!Object.hasOwn(attributes, attribute)) {
    return false;
  }

  const value = attributes[attribute];
  switch (condition.operator) {
    case ConditionOperator.EXISTS:
      return true;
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
