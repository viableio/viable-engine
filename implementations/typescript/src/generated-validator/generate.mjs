import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import standaloneCode from "ajv/dist/standalone/index.js";
import { build } from "esbuild";

const schema = JSON.parse(readFileSync(new URL("../../../../schema/payload.schema.json", import.meta.url), "utf8"));
const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  allowUnionTypes: true,
  code: { source: true, lines: true },
});
addFormats(ajv);

const validate = ajv.compile(schema);
const licenses = ["ajv", "ajv-formats"].map((name) =>
  readFileSync(new URL("./LICENSE", import.meta.resolve(`${name}/package.json`)), "utf8").trim()
);

await build({
  stdin: {
    contents: standaloneCode(ajv, validate),
    resolveDir: fileURLToPath(new URL("./", import.meta.url)),
  },
  bundle: true,
  platform: "neutral",
  format: "cjs",
  target: "es2022",
  banner: { js: `/*!\n${licenses.join("\n\n")}\n*/` },
  outfile: fileURLToPath(new URL("./validator.cjs", import.meta.url)),
});
