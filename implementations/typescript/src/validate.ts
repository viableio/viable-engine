import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, "../../../schema/payload.schema.json");

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
});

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
  if (variants === undefined) {
    return true;
  }
  if (variants.length === 0 || hasDuplicateIds(variants)) {
    return false;
  }
  const total = variants.reduce(
    (sum, variant) => sum + variant.allocationPercentage,
    0,
  );
  return total === 100;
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
