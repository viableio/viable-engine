import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { ConditionOperator, ConditionType, ContextFieldType, type Condition, type RulesDocument, type Scalar } from "./payload.ts";
import { ContextKey } from "./evaluate.ts";
import { parseSemVer } from "./semver.ts";
import { MAX_WEIGHT } from "./weights.ts";

const addFormats = createRequire(import.meta.url)("ajv-formats") as typeof import("ajv-formats").default;

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, "../../../schema/payload.schema.json");

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
});
addFormats(ajv);

const schema: object = JSON.parse(readFileSync(schemaPath, "utf8"));
const validateSchema = ajv.compile(schema);

type Identified = { id: string | null };

function hasDuplicateIds(items: Identified[]): boolean {
  const seen = new Set<Identified["id"]>();
  for (const item of items) {
    if (seen.has(item.id)) {
      return true;
    }
    seen.add(item.id);
  }
  return false;
}

function variantsPass(variants: RulesDocument["features"][number]["variants"]): boolean {
  if (hasDuplicateIds(variants)) {
    return false;
  }
  const total = variants.reduce(
    (sum, variant) => sum + variant.weight,
    0,
  );
  return total === MAX_WEIGHT;
}

function collectionRulesPass(document: RulesDocument): boolean {
  if (
    hasDuplicateIds(document.contextFields) ||
    hasDuplicateIds(document.segments) ||
    hasDuplicateIds(document.features)
  ) {
    return false;
  }
  return document.features.every((feature) => variantsPass(feature.variants));
}

function variantPinsPass(document: RulesDocument): boolean {
  return document.features.every(({ rules, variants }) =>
    rules.every(({ variantId }) =>
      variantId === undefined || variants.some(({ id }) => id === variantId)
    )
  );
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

function fieldConditionError(condition: Condition, fieldTypes: ReadonlyMap<string, ContextFieldType>): string | undefined {
  const fieldType = fieldTypes.get(condition.field);
  const field = JSON.stringify(condition.field);
  if (fieldType === undefined) return `unknown context field ${field}`;

  const operatorError = `operator ${condition.operator} is incompatible with ${fieldType} field ${field}`;
  const operandError = `operator ${condition.operator} requires a ${fieldType} operand for field ${field}`;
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
      return index === -1 ? undefined : `${operandError} at value[${index}]`;
    }
  }
}

function conditionLocation(owner: string, index: number): string {
  return `${owner} condition[${index}]`;
}

function featureRuleLocation(feature: string, rule: string): string {
  return `feature ${JSON.stringify(feature)} rule ${JSON.stringify(rule)}`;
}

function conditionError(document: RulesDocument): string | undefined {
  const fieldTypes = new Map(document.contextFields.map(({ id, type }) => [id, type]));
  fieldTypes.set(ContextKey.IDENTIFIER, ContextFieldType.STRING);
  const segmentIds = new Set(document.segments.map(({ id }) => id));

  for (const segment of document.segments) {
    for (const [index, condition] of segment.conditions.entries()) {
      const error = fieldConditionError(condition, fieldTypes);
      if (error !== undefined) {
        return `${conditionLocation(`segment ${JSON.stringify(segment.id)}`, index)}: ${error}`;
      }
    }
  }
  for (const feature of document.features) {
    for (const rule of feature.rules) {
      for (const [index, condition] of rule.conditions.entries()) {
        let error: string | undefined;
        if (condition.type === ConditionType.SEGMENT) {
          const missing = condition.value.find((id) => !segmentIds.has(id));
          if (missing !== undefined) error = `unknown segment ID ${JSON.stringify(missing)}`;
        } else {
          error = fieldConditionError(condition, fieldTypes);
        }
        if (error !== undefined) {
          return `${conditionLocation(featureRuleLocation(feature.id, rule.id), index)}: ${error}`;
        }
      }
    }
  }
  return undefined;
}

function bucketFieldsPass(document: RulesDocument): boolean {
  const stringFields = new Set(document.contextFields
    .filter(({ type }) => type === ContextFieldType.STRING)
    .map(({ id }) => id));
  return document.features.every(({ bucket }) => {
    const field = bucket?.field || ContextKey.IDENTIFIER;
    return field === ContextKey.IDENTIFIER || stringFields.has(field);
  });
}

export function isValidPayload(document: unknown): boolean {
  return schemaErrors(document) === "";
}

function structuralErrors(document: unknown): string {
  const errors = validateSchema.errors ?? [];
  const payload = document as Partial<RulesDocument> | null;
  for (const { instancePath } of errors) {
    const match = /^(?:\/segments\/(\d+)|\/features\/(\d+)\/rules\/(\d+))\/conditions\/(\d+)(?:\/|$)/.exec(instancePath);
    if (match === null) continue;
    const [path, segmentIndex, featureIndex, ruleIndex, conditionIndex] = match;
    const index = Number(conditionIndex);
    const segment = payload?.segments?.[Number(segmentIndex)];
    const feature = payload?.features?.[Number(featureIndex)];
    const rule = feature?.rules?.[Number(ruleIndex)];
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
      return `${location}: presence operator must omit value`;
    }
    const conditionPath = path.endsWith("/") ? path.slice(0, -1) : path;
    const conditionErrors = errors.filter(({ instancePath: errorPath }) =>
      errorPath === conditionPath || errorPath.startsWith(`${conditionPath}/`)
    );
    return `${location}: ${ajv.errorsText(conditionErrors)}`;
  }
  return ajv.errorsText(errors);
}

export function schemaErrors(document: unknown): string {
  if (validateSchema(document) !== true) {
    return structuralErrors(document);
  }
  const payload = document as RulesDocument;
  if (!collectionRulesPass(payload)) {
    return "id uniqueness or variant allocation total failed";
  }
  if (!variantPinsPass(payload)) {
    return "rule variantId must reference a variant on its feature";
  }
  if (!bucketFieldsPass(payload)) {
    return "bucket.field must select identifier or a declared string field";
  }
  return conditionError(payload) ?? "";
}
