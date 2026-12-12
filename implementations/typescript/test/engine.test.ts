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
