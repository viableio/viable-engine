export const ConditionType = {
  CONTEXT: "CONTEXT",
  SEGMENT: "SEGMENT",
} as const;

export const ConditionOperator = {
  EQ: "eq",
  NEQ: "neq",
  IN: "in",
  NOT_IN: "notIn",
  CONTAINS: "contains",
  STARTS_WITH: "startsWith",
  ENDS_WITH: "endsWith",
  GT: "gt",
  GTE: "gte",
  LT: "lt",
  LTE: "lte",
  EXISTS: "exists",
  NOT_EXISTS: "notExists",
} as const;

export type Scalar = string | number | boolean;

export type EqualityCondition = {
  contextType: string;
  attribute: string;
  operator: typeof ConditionOperator.EQ | typeof ConditionOperator.NEQ;
  value: Scalar;
};

export type MembershipCondition = {
  contextType: string;
  attribute: string;
  operator: typeof ConditionOperator.IN | typeof ConditionOperator.NOT_IN;
  value: Scalar[];
};

export type TextCondition = {
  contextType: string;
  attribute: string;
  operator: typeof ConditionOperator.CONTAINS | typeof ConditionOperator.STARTS_WITH | typeof ConditionOperator.ENDS_WITH;
  value: string;
};

export type OrderCondition = {
  contextType: string;
  attribute: string;
  operator: typeof ConditionOperator.GT | typeof ConditionOperator.GTE | typeof ConditionOperator.LT | typeof ConditionOperator.LTE;
  value: number;
};

export type ExistsCondition = {
  contextType: string;
  attribute: string;
  operator: typeof ConditionOperator.EXISTS | typeof ConditionOperator.NOT_EXISTS;
};

export type Condition =
  | EqualityCondition
  | MembershipCondition
  | TextCondition
  | OrderCondition
  | ExistsCondition;

type ContextConditionType = {
  type: typeof ConditionType.CONTEXT;
};

export type FeatureContextCondition = Condition & ContextConditionType;

export type SegmentCondition = {
  type: typeof ConditionType.SEGMENT;
  operator: typeof ConditionOperator.IN | typeof ConditionOperator.NOT_IN;
  value: string[];
};

export type FeatureRuleCondition = FeatureContextCondition | SegmentCondition;

export type JsonObject = { [key: string]: JsonValue };

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | JsonObject;

export type Segment = {
  id: string;
  conditions: Condition[];
};

export type FeatureRule = {
  id: string;
  conditions: FeatureRuleCondition[];
  rolloutWeight: number;
};

export type Variant = {
  id: string | null;
  weight: number;
  payload?: JsonObject | null;
};

export type Feature = {
  id: string;
  enabled: boolean;
  salt?: string;
  bucket?: { contextType?: string; attribute?: string };
  rules: FeatureRule[];
  variants: Variant[];
};

export type RulesDocument = {
  environmentId: string;
  schemaVersion: number;
  revision: number;
  revisionDate: string;
  segments: Segment[];
  features: Feature[];
};
