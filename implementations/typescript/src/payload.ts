export type Scalar = string | number | boolean;

export type EqualityCondition = {
  contextType: string;
  attribute: string;
  operator: "eq" | "neq";
  value: Scalar;
};

export type MembershipCondition = {
  contextType: string;
  attribute: string;
  operator: "in" | "notIn";
  value: Scalar[];
};

export type TextCondition = {
  contextType: string;
  attribute: string;
  operator: "contains" | "startsWith";
  value: string;
};

export type OrderCondition = {
  contextType: string;
  attribute: string;
  operator: "gt" | "gte" | "lt" | "lte";
  value: number;
};

export type ExistsCondition = {
  contextType: string;
  attribute: string;
  operator: "exists";
};

export type Condition =
  | EqualityCondition
  | MembershipCondition
  | TextCondition
  | OrderCondition
  | ExistsCondition;

export type JsonObject = { [key: string]: JsonValue };

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | JsonObject;

export type SegmentRule = {
  conditions: Condition[];
};

export type Segment = {
  id: string;
  rules: SegmentRule[];
};

export type FeatureRule = {
  segments: string[];
  conditions: Condition[];
  rolloutPercentage: number;
};

export type Variant = {
  id: string;
  rolloutPercentage: number;
  payload?: JsonObject;
};

export type Feature = {
  id: string;
  rules: FeatureRule[];
  payload?: JsonObject;
  variants?: Variant[];
};

export type RulesDocument = {
  environmentId: string;
  schemaVersion: number;
  revision: number;
  revisionDate: string;
  segments: Segment[];
  features: Feature[];
};
