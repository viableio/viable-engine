import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import fixture from "../../../test-data/cases/variant-partial-included.json" with { type: "json" };

test("built engine runs without runtime dependencies or dynamic code generation", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "viable-engine-"));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const packageDirectory = join(directory, "node_modules", "viable-engine");
  await mkdir(packageDirectory, { recursive: true });
  await cp(new URL("../dist/", import.meta.url), join(packageDirectory, "dist"), { recursive: true });
  await cp(new URL("../package.json", import.meta.url), join(packageDirectory, "package.json"));

  const consumer = join(directory, "consumer.mjs");
  await writeFile(consumer, "export const load = (specifier) => import(specifier);\n");
  const { load } = await import(pathToFileURL(consumer).href);

  const api: typeof import("viable-engine") = await load("viable-engine");
  assert.deepEqual(Object.keys(api).sort(), ["EvaluationReason", "PayloadValidationCode", "PayloadValidationError", "createEngine"]);
  const { createEngine } = api;
  const engine = createEngine(fixture.payload);
  assert.deepEqual(engine.evaluate(fixture.featureId, fixture.context), fixture.expected);
  assert.deepEqual(engine.explain(fixture.featureId, fixture.context), fixture.expectedExplanation);
  assert.throws(() => createEngine({}));

  for (const module of ["engine", "validate", "hash", "evaluate", "rollout", "semver", "payload", "utils", "weights"]) {
    await assert.rejects(load(`viable-engine/dist/${module}.js`), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });
  }
});
