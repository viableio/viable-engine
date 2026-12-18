import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as engineModule from "viable-engine";
import { createEngine, PayloadValidationError, PayloadValidationCode } from "viable-engine";
import expectedIssues from "../../../test-data/schema/expected-issues.json" with { type: "json" };
import fullPayload from "../../../test-data/schema/valid/full-payload.json" with { type: "json" };
import variantCase from "../../../test-data/cases/variant-partial-included.json" with { type: "json" };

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
  assert.equal("variantId" in completeEngine, false);

  const full = fixtureNamed(valid, "full-payload.json");
  const fullEngine = createEngine(full.document);
  assert.deepEqual(completeEngine.document, complete.document);
  assert.deepEqual(fullEngine.document, full.document);

  const invalidNames = new Set(invalid.map((fixture) => fixture.name));
  assert.ok(invalidNames.has("payload-is-not-an-object.json"));
  assert.ok(invalidNames.has("duplicate-feature-ids.json"));
  for (const fixture of invalid) {
    assert.throws(() => createEngine(fixture.document), (error) => {
      assert.ok(error instanceof PayloadValidationError, fixture.name);
      assert.ok(error.issues.length > 0, fixture.name);
      for (const issue of error.issues) {
        assert.ok(Object.values(PayloadValidationCode).includes(issue.code));
        assert.ok(issue.path === "" || issue.path.startsWith("/"));
        assert.ok(issue.message.length > 0);
      }
      return true;
    });
  }

  const input = structuredClone(complete.document) as { environmentId: string };
  const retained = createEngine(input);
  input.environmentId = "other";
  assert.equal(retained.document.environmentId, "prod");

  assert.throws(() => createEngine(JSON.stringify(complete.document)));
});

test("shared payload validation issue codes and paths", async () => {
  const fixtures = await loadFixtures(invalidDir);
  for (const [name, expected] of Object.entries(expectedIssues)) {
    const { document } = fixtureNamed(fixtures, name);
    assert.throws(() => createEngine(document), (error) => {
      assert.ok(error instanceof PayloadValidationError);
      assert.deepEqual(error.issues.map(({ code, path }) => ({ code, path })), expected, name);
      return true;
    });
  }
});

test("validation reports multiple independent structural issues", () => {
  assert.throws(() => createEngine({}), (error) => {
    assert.ok(error instanceof PayloadValidationError);
    assert.equal(error.issues.length, 7);
    assert.ok(error.issues.every(({ code }) => code === PayloadValidationCode.REQUIRED_PROPERTY));
    return true;
  });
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

test("createEngine is the only construction method", () => {
  const engine = createEngine(fullPayload);
  assert.equal("EvaluationEngine" in engineModule, false);
  assert.throws(() => Reflect.construct(engine.constructor, [fullPayload]), /Use createEngine/);
});

test("the retained document and all its nested objects and arrays are immutable", () => {
  const input = structuredClone(fullPayload);
  const engine = createEngine(input);
  const { document } = engine;
  const [feature] = document.features;
  const [rule] = feature.rules;
  const [segment] = document.segments;

  assert.throws(() => {
    // @ts-expect-error the document property is readonly
    engine.document = document;
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error nested feature properties are readonly
    feature.enabled = false;
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error nested rule arrays are readonly
    feature.rules.pop();
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error condition arrays are readonly
    rule.conditions.pop();
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error variant payload properties are readonly
    feature.variants[0].payload!.theme = "changed";
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error segment properties are readonly
    segment.id = "changed";
  }, TypeError);

  function assertFrozen(value: unknown): void {
    if (typeof value !== "object" || value === null) return;
    assert.ok(Object.isFrozen(value));
    for (const child of Object.values(value)) assertFrozen(child);
  }
  assertFrozen(document);
  assert.deepEqual(document, fullPayload);
  input.features[0].enabled = false;
  assert.equal(feature.enabled, true);
  assert.equal(Object.isFrozen(input), false);
  assert.equal(Object.isFrozen(input.features[0]), false);
});

test("attempted document mutations cannot affect later evaluations", () => {
  const { payload, featureId, context, expected, expectedExplanation } = variantCase;
  const engine = createEngine(payload);
  const [feature] = engine.document.features;
  assert.deepEqual(engine.evaluate(featureId, context), expected);
  assert.equal(Reflect.set(feature.rules[0], "rolloutWeight", 0), false);
  assert.equal(Reflect.set(feature.variants[2].payload!, "theme", "changed"), false);
  assert.equal(Reflect.set(engine.document.contextFields[0], "type", "number"), false);
  assert.deepEqual(engine.evaluate(featureId, context), expected);
  assert.deepEqual(engine.explain(featureId, context), expectedExplanation);
});
