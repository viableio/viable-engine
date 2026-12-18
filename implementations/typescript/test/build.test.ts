import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import fixture from "../../../test-data/cases/variant-partial-included.json" with { type: "json" };

test("built engine runs without runtime dependencies or dynamic code generation", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "viable-engine-"));
  context.after(() => rm(directory, { recursive: true, force: true }));
  await cp(new URL("../dist/", import.meta.url), join(directory, "dist"), { recursive: true });
  await cp(new URL("../package.json", import.meta.url), join(directory, "package.json"));

  const { createEngine }: typeof import("../dist/engine.js") = await import(
    pathToFileURL(join(directory, "dist/engine.js")).href
  );
  const engine = createEngine(fixture.payload);
  assert.deepEqual(engine.evaluate(fixture.featureId, fixture.context), fixture.expected);
  assert.deepEqual(engine.explain(fixture.featureId, fixture.context), fixture.expectedExplanation);
  assert.throws(() => createEngine({}));
});
