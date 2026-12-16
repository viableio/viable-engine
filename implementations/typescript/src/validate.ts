import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { ConditionOperator, ConditionType, ContextFieldType, type Condition, type RulesDocument } from "./payload.ts";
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

function versionConditionIsValid(condition: Condition, versionFields: ReadonlySet<string>): boolean {
  const isVersion = versionFields.has(condition.field);
  switch (condition.operator) {
    case ConditionOperator.EXISTS:
    case ConditionOperator.NOT_EXISTS:
      return true;
    case ConditionOperator.EQ:
    case ConditionOperator.NEQ:
      return !isVersion || parseSemVer(condition.value) !== undefined;
    case ConditionOperator.IN:
    case ConditionOperator.NOT_IN:
      return !isVersion || condition.value.every((value) => parseSemVer(value) !== undefined);
    case ConditionOperator.GT:
    case ConditionOperator.GTE:
    case ConditionOperator.LT:
    case ConditionOperator.LTE:
      return isVersion ? parseSemVer(condition.value) !== undefined : typeof condition.value === "number";
    case ConditionOperator.CONTAINS:
    case ConditionOperator.STARTS_WITH:
    case ConditionOperator.ENDS_WITH:
      return !isVersion;
  }
}

function versionConditionsPass(document: RulesDocument): boolean {
  const versionFields = new Set(document.contextFields
    .filter(({ type }) => type === ContextFieldType.SEMVER)
    .map(({ id }) => id));
  return document.segments.every(({ conditions }) =>
    conditions.every((condition) => versionConditionIsValid(condition, versionFields))
  ) && document.features.every(({ rules }) =>
    rules.every(({ conditions }) => conditions.every((condition) =>
      condition.type === ConditionType.SEGMENT || versionConditionIsValid(condition, versionFields)
    ))
  );
}

export function isValidPayload(document: unknown): boolean {
  if (validateSchema(document) !== true) {
    return false;
  }
  const payload = document as RulesDocument;
  return collectionRulesPass(payload) && versionConditionsPass(payload);
}

export function schemaErrors(document: unknown): string {
  if (validateSchema(document) !== true) {
    return ajv.errorsText(validateSchema.errors);
  }
  const payload = document as RulesDocument;
  if (!collectionRulesPass(payload)) {
    return "id uniqueness or variant allocation total failed";
  }
  if (!versionConditionsPass(payload)) {
    return "condition operator or operand is incompatible with its field type";
  }
  return "";
}
