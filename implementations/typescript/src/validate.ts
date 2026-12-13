import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";

const addFormats = createRequire(import.meta.url)("ajv-formats") as typeof import("ajv-formats").default;

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, "../../../schema/payload.schema.json");
const MULTIPLE_OF_PRECISION = 12;
const HUNDREDTHS_PER_PERCENT = 100;
const FULL_ALLOCATION_HUNDREDTHS = 100 * HUNDREDTHS_PER_PERCENT;

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
  multipleOfPrecision: MULTIPLE_OF_PRECISION,
});
addFormats(ajv);

const schema: object = JSON.parse(readFileSync(schemaPath, "utf8"));
const validateSchema = ajv.compile(schema);

type Identified = { id: string };

type VariantShape = Identified & { allocationPercentage: number };

type FeatureShape = Identified & { variants?: VariantShape[] };

type PayloadShape = {
  segments: Identified[];
  features: FeatureShape[];
};

function hasDuplicateIds(items: Identified[]): boolean {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      return true;
    }
    seen.add(item.id);
  }
  return false;
}

function variantsPass(variants: VariantShape[] | undefined): boolean {
  if (variants === undefined || variants.length === 0) {
    return true;
  }
  if (hasDuplicateIds(variants)) {
    return false;
  }
  const total = variants.reduce(
    (sum, variant) => sum + Math.round(variant.allocationPercentage * HUNDREDTHS_PER_PERCENT),
    0,
  );
  return total === FULL_ALLOCATION_HUNDREDTHS;
}

function collectionRulesPass(document: PayloadShape): boolean {
  if (hasDuplicateIds(document.segments) || hasDuplicateIds(document.features)) {
    return false;
  }
  return document.features.every((feature) => variantsPass(feature.variants));
}

export function isValidPayload(document: unknown): boolean {
  if (validateSchema(document) !== true) {
    return false;
  }
  return collectionRulesPass(document as PayloadShape);
}

export function schemaErrors(document: unknown): string {
  if (validateSchema(document) !== true) {
    return ajv.errorsText(validateSchema.errors);
  }
  if (!collectionRulesPass(document as PayloadShape)) {
    return "id uniqueness or variant allocation total failed";
  }
  return "";
}
