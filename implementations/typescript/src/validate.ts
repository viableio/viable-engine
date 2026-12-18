import type { ErrorObject } from "ajv";
import validateSchema from "./generated-validator/validator.cjs";
import { ConditionOperator, ConditionType, ContextFieldType, type Condition, type RulesDocument, type Scalar } from "./payload.ts";
import { ContextKey } from "./evaluate.ts";
import { parseSemVer } from "./semver.ts";
import { MAX_WEIGHT } from "./weights.ts";
import { PayloadValidationCode as Code, type PayloadValidationIssue } from "./validation-error.ts";

type Identified = { id: string | null };

function duplicateIssues(items: readonly Identified[], path: string): PayloadValidationIssue[] {
  const seen = new Set<Identified["id"]>();
  const issues: PayloadValidationIssue[] = [];
  for (const [index, { id }] of items.entries()) {
    if (seen.has(id)) {
      issues.push({ code: Code.DUPLICATE_ID, path: `${path}/${index}/id`, message: `Duplicate ID ${JSON.stringify(id)} in ${path}` });
    }
    seen.add(id);
  }
  return issues;
}

function operandMatches(value: Scalar, fieldType: ContextFieldType): boolean {
  switch (fieldType) {
    case ContextFieldType.SEMVER:
      return parseSemVer(value) !== undefined;
    case ContextFieldType.DATETIME:
      return Number.isSafeInteger(value);
    default:
      return typeof value === fieldType;
  }
}

function fieldConditionError(condition: Condition, fieldTypes: ReadonlyMap<string, ContextFieldType>, path: string): PayloadValidationIssue | undefined {
  const fieldType = fieldTypes.get(condition.field);
  const field = JSON.stringify(condition.field);
  if (fieldType === undefined) return { code: Code.UNKNOWN_CONTEXT_FIELD, path: path + "/field", message: `unknown context field ${field}` };

  const operatorError: PayloadValidationIssue = { code: Code.INCOMPATIBLE_OPERATOR, path: path + "/operator", message: `operator ${condition.operator} is incompatible with ${fieldType} field ${field}` };
  const operandError: PayloadValidationIssue = { code: Code.INVALID_OPERAND, path: path + "/value", message: `operator ${condition.operator} requires a ${fieldType} operand for field ${field}` };
  switch (condition.operator) {
    case ConditionOperator.EXISTS:
    case ConditionOperator.NOT_EXISTS:
      return undefined;
    case ConditionOperator.CONTAINS:
    case ConditionOperator.STARTS_WITH:
    case ConditionOperator.ENDS_WITH:
      return fieldType === ContextFieldType.STRING ? undefined : operatorError;
    case ConditionOperator.GT:
    case ConditionOperator.GTE:
    case ConditionOperator.LT:
    case ConditionOperator.LTE:
      if (fieldType === ContextFieldType.STRING || fieldType === ContextFieldType.BOOLEAN) return operatorError;
      return operandMatches(condition.value, fieldType) ? undefined : operandError;
    case ConditionOperator.EQ:
    case ConditionOperator.NEQ:
      return operandMatches(condition.value, fieldType) ? undefined : operandError;
    case ConditionOperator.IN:
    case ConditionOperator.NOT_IN: {
      if (fieldType === ContextFieldType.DATETIME) return operatorError;
      const index = condition.value.findIndex((value) => !operandMatches(value, fieldType));
      return index === -1 ? undefined : { ...operandError, path: `${operandError.path}/${index}`, message: `${operandError.message} at value[${index}]` };
    }
  }
}

function conditionLocation(owner: string, index: number): string {
  return `${owner} condition[${index}]`;
}

function featureRuleLocation(feature: string, rule: string): string {
  return `feature ${JSON.stringify(feature)} rule ${JSON.stringify(rule)}`;
}

function semanticIssues(document: RulesDocument): PayloadValidationIssue[] {
  const issues = [
    ...duplicateIssues(document.contextFields, "/contextFields"),
    ...duplicateIssues(document.segments, "/segments"),
    ...duplicateIssues(document.features, "/features"),
  ];
  const fieldTypes = new Map(document.contextFields.map(({ id, type }) => [id, type]));
  fieldTypes.set(ContextKey.IDENTIFIER, ContextFieldType.STRING);
  const segmentIds = new Set(document.segments.map(({ id }) => id));

  for (const [segmentIndex, segment] of document.segments.entries()) {
    for (const [index, condition] of segment.conditions.entries()) {
      const issue = fieldConditionError(condition, fieldTypes, `/segments/${segmentIndex}/conditions/${index}`);
      if (issue !== undefined) {
        issues.push({ ...issue, message: `${conditionLocation(`segment ${JSON.stringify(segment.id)}`, index)}: ${issue.message}` });
      }
    }
  }
  for (const [featureIndex, feature] of document.features.entries()) {
    const featurePath = `/features/${featureIndex}`;
    issues.push(...duplicateIssues(feature.variants, featurePath + "/variants"));
    if (feature.variants.reduce((sum, variant) => sum + variant.weight, 0) !== MAX_WEIGHT) {
      issues.push({ code: Code.INVALID_VARIANT_TOTAL, path: featurePath + "/variants", message: `Variant weights must sum to ${MAX_WEIGHT}` });
    }
    const bucketField = feature.bucket?.field || ContextKey.IDENTIFIER;
    if (fieldTypes.get(bucketField) !== ContextFieldType.STRING) {
      issues.push({ code: Code.INVALID_BUCKET_FIELD, path: featurePath + "/bucket/field", message: "bucket.field must select identifier or a declared string field" });
    }
    for (const [ruleIndex, rule] of feature.rules.entries()) {
      const rulePath = `${featurePath}/rules/${ruleIndex}`;
      if (rule.variantId !== undefined && !feature.variants.some(({ id }) => id === rule.variantId)) {
        issues.push({ code: Code.UNKNOWN_VARIANT, path: rulePath + "/variantId", message: "rule variantId must reference a variant on its feature" });
      }
      for (const [index, condition] of rule.conditions.entries()) {
        const path = `${rulePath}/conditions/${index}`;
        const location = conditionLocation(featureRuleLocation(feature.id, rule.id), index);
        if (condition.type === ConditionType.SEGMENT) {
          for (const [valueIndex, id] of condition.value.entries()) {
            if (!segmentIds.has(id)) {
              issues.push({ code: Code.UNKNOWN_SEGMENT, path: `${path}/value/${valueIndex}`, message: `${location}: unknown segment ID ${JSON.stringify(id)}` });
            }
          }
        } else {
          const issue = fieldConditionError(condition, fieldTypes, path);
          if (issue !== undefined) {
            issues.push({ ...issue, message: `${location}: ${issue.message}` });
          }
        }
      }
    }
  }
  return issues;
}

export function isValidPayload(document: unknown): boolean {
  return validationIssues(document).length === 0;
}

function schemaCode(keyword: string): PayloadValidationIssue["code"] {
  switch (keyword) {
    case "required": return Code.REQUIRED_PROPERTY;
    case "additionalProperties": return Code.UNKNOWN_PROPERTY;
    case "type": return Code.INVALID_TYPE;
    case "enum":
    case "const":
    case "not": return Code.INVALID_VALUE;
    case "minimum":
    case "maximum": return Code.OUT_OF_RANGE;
    case "minItems":
    case "maxItems":
    case "minLength":
    case "maxLength": return Code.INVALID_LENGTH;
    case "format":
    case "pattern": return Code.INVALID_FORMAT;
    case "uniqueItems": return Code.DUPLICATE_VALUE;
    default: return Code.SCHEMA_VIOLATION;
  }
}

function structuralIssue(document: unknown, error: ErrorObject): PayloadValidationIssue {
  let path = error.instancePath;
  const property = error.keyword === "required" ? error.params.missingProperty
    : error.keyword === "additionalProperties" ? error.params.additionalProperty : undefined;
  if (typeof property === "string") {
    path += "/" + property.replaceAll("~", "~0").replaceAll("/", "~1");
  }
  const issue: PayloadValidationIssue = {
    code: schemaCode(error.keyword),
    path,
    message: `data${path} ${error.message ?? "violates schema"}`,
  };

  const match = /^(?:\/segments\/(\d+)|\/features\/(\d+)\/rules\/(\d+))\/conditions\/(\d+)(?:\/|$)/.exec(error.instancePath);
  if (match === null) return issue;
  const [, segmentIndex, featureIndex, ruleIndex, conditionIndex] = match;
  const payload = document as Partial<RulesDocument> | null;
  const segment = payload?.segments?.[Number(segmentIndex)];
  const feature = payload?.features?.[Number(featureIndex)];
  const rule = feature?.rules?.[Number(ruleIndex)];
  const index = Number(conditionIndex);
  const condition = (segmentIndex === undefined ? rule : segment)?.conditions?.[index];
  const owner = segmentIndex === undefined
    ? featureRuleLocation(
        typeof feature?.id === "string" ? feature.id : `[${featureIndex}]`,
        typeof rule?.id === "string" ? rule.id : `[${ruleIndex}]`,
      )
    : `segment ${JSON.stringify(typeof segment?.id === "string" ? segment.id : `[${segmentIndex}]`)}`;
  const location = conditionLocation(owner, index);
  if (typeof condition === "object" && condition !== null &&
    (condition.operator === ConditionOperator.EXISTS || condition.operator === ConditionOperator.NOT_EXISTS) &&
    "value" in condition) {
    const conditionPath = match[0].replace(/\/$/, "");
    return { code: Code.INVALID_OPERAND, path: conditionPath + "/value", message: `${location}: presence operator must omit value` };
  }
  return { ...issue, message: `${location}: ${issue.message}` };
}

export function validationIssues(document: unknown): PayloadValidationIssue[] {
  if (validateSchema(document) !== true) {
    const issues = (validateSchema.errors ?? []).map((error) => structuralIssue(document, error));
    return [...new Map(issues.map((issue) => [JSON.stringify(issue), issue])).values()];
  }
  return semanticIssues(document as RulesDocument);
}

export function schemaErrors(document: unknown): string {
  return validationIssues(document).map(({ message }) => message).join(", ");
}
