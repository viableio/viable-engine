import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createEngine } from "../src/engine.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");
const validDir = path.join(repoRoot, "test-data/schema/valid");
const invalidDir = path.join(repoRoot, "test-data/schema/invalid");

type Fixture = { name: string; document: unknown };

async function loadFixtures(directory: string): Promise<Fixture[]> {
  const names = await readdir(directory);
  const files = names.filter((name) => name.endsWith(".json")).sort();
  const fixtures: Fixture[] = [];
  for (const name of files) {
    const text = await readFile(path.join(directory, name), "utf8");
    fixtures.push({ name, document: JSON.parse(text) as unknown });
  }
  return fixtures;
}

function fixtureNamed(fixtures: Fixture[], name: string): Fixture {
  const fixture = fixtures.find((item) => item.name === name);
  assert.ok(fixture, `missing fixture ${name}`);
  return fixture;
}

test("load schema fixtures", async () => {
  const valid = await loadFixtures(validDir);
  const invalid = await loadFixtures(invalidDir);

  for (const fixture of valid) {
    const engine = createEngine(fixture.document);
    assert.deepEqual(engine.document, fixture.document, fixture.name);
  }

  const complete = fixtureNamed(valid, "complete-document.json");
  const completeEngine = createEngine(complete.document);
  assert.equal(completeEngine.document.environmentId, "prod");
  assert.deepEqual(completeEngine.document.segments, []);
  assert.deepEqual(completeEngine.document.features, []);
  assert.equal("enabled" in completeEngine, false);
  assert.equal("payload" in completeEngine, false);
  assert.equal("variantKey" in completeEngine, false);

  const full = fixtureNamed(valid, "full-payload.json");
  const fullEngine = createEngine(full.document);
  assert.deepEqual(completeEngine.document, complete.document);
  assert.deepEqual(fullEngine.document, full.document);

  const invalidNames = new Set(invalid.map((fixture) => fixture.name));
  assert.ok(invalidNames.has("payload-is-not-an-object.json"));
  assert.ok(invalidNames.has("duplicate-feature-ids.json"));
  for (const fixture of invalid) {
    assert.throws(() => createEngine(fixture.document), fixture.name);
  }

  const input = structuredClone(complete.document) as { environmentId: string };
  const retained = createEngine(input);
  input.environmentId = "other";
  assert.equal(retained.document.environmentId, "prod");

  assert.throws(() => createEngine(JSON.stringify(complete.document)));
});

test("condition load errors identify the owner, position, and reason", async () => {
  const fixtures = await loadFixtures(invalidDir);
  const rule = /feature "flag" rule "00000000-0000-4000-8000-000000000001" condition\[0\]/;
  const verifyError = (name: string, location: RegExp, reason: RegExp): void => {
    const { document } = fixtureNamed(fixtures, name);
    assert.throws(() => createEngine(document), (error: Error) => {
      assert.match(error.message, location);
      assert.match(error.message, reason);
      return true;
    });
  };

  verifyError("segment-not-in-mixed-missing.json", rule, /unknown segment ID "missing"/);
  verifyError("undeclared-rule-presence-field.json", rule, /unknown context field "currentTime"/);
  verifyError("undeclared-segment-presence-field.json", /segment "audience" condition\[0\]/, /unknown context field "misspelled"/);
  verifyError("ordering-on-string-field.json", rule, /operator gte is incompatible with string field/);
  verifyError("identifier-numeric-operand.json", /segment "audience" condition\[0\]/, /requires a string operand/);
  verifyError("mixed-membership-operands.json", rule, /requires a string operand.*value\[0\]/);
  verifyError("exists-includes-value.json", /segment "beta-users" condition\[0\]/, /must omit value/);
  verifyError("not-exists-includes-value.json", rule, /must omit value/);
});
