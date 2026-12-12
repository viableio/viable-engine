import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import fullPayload from "../../../test-data/schema/valid/full-payload.json" with { type: "json" };
import type { RulesDocument } from "../src/payload.ts";
import { isValidPayload, schemaErrors } from "../src/validate.ts";

type WidenStrings<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends null
        ? null
        : T extends readonly (infer Item)[]
          ? WidenStrings<Item>[]
          : T extends object
            ? { [Key in keyof T]: WidenStrings<T[Key]> }
            : T;

function assignPayload<T extends WidenStrings<RulesDocument>>(
  document: T,
): RulesDocument {
  return document as RulesDocument;
}

const typedPayload: RulesDocument = assignPayload(fullPayload);

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");
const validDir = path.join(repoRoot, "test-data/schema/valid");
const invalidDir = path.join(repoRoot, "test-data/schema/invalid");

type Fixture = { name: string; document: unknown };

async function loadFixtures(directory: string): Promise<Fixture[]> {
  let names: string[];
  try {
    names = await readdir(directory);
  } catch (error) {
    if (isMissingDirectory(error)) {
      return [];
    }
    throw error;
  }

  const files = names.filter((name) => name.endsWith(".json")).sort();
  const fixtures: Fixture[] = [];
  for (const name of files) {
    const text = await readFile(path.join(directory, name), "utf8");
    fixtures.push({ name, document: JSON.parse(text) as unknown });
  }
  return fixtures;
}

function isMissingDirectory(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

test("schema fixtures", async () => {
  const valid = await loadFixtures(validDir);
  const invalid = await loadFixtures(invalidDir);
  const total = valid.length + invalid.length;
  console.log(`${total} documents`);
  assert.equal(typedPayload.environmentId, "prod");

  for (const fixture of valid) {
    assert.equal(
      isValidPayload(fixture.document),
      true,
      `${fixture.name} should be accepted: ${schemaErrors(fixture.document)}`,
    );
  }

  for (const fixture of invalid) {
    assert.equal(
      isValidPayload(fixture.document),
      false,
      `${fixture.name} should be rejected`,
    );
  }
});
