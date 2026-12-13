# Viable Engine

Viable Engine evaluates feature flag rules for Viable, a feature flag and runtime release management platform. Read `intent.md` before changing evaluation behavior. The directories below are in place. Implementation code, the schema, and the test data are not.

## Layout

| Path | What it is |
|---|---|
| `implementations/typescript` | Reference implementation. Behavior is defined here first. |
| `implementations/<language>` | A later language, added only after the TypeScript behavior it ports already exists. Use `csharp` and `python` when those languages are added. |
| `schema` | JSON Schema for the evaluation payload. One schema, shared by every language. |
| `test-data/cases` | Evaluation cases. Each case is the payload, the context, and the expected result. |
| `test-data/hashing` | Hash vectors for rollout percentages and variant buckets. |
| `test-data/schema` | Payloads used to verify the JSON Schema, including documents the schema rejects. |

Language-specific tests load these shared files. They do not keep a private copy of the cases.

## What this repository does

A caller supplies a JSON payload and an evaluation context. The engine evaluates the payload against that context and returns the result.

The payload carries the configuration: rules, segments, variants, and the rest of the flag definition. The engine receives that document. It does not load flags from a database or from the management API.

The context is a set of context types and their attributes. A context type names a kind of subject, such as `user`, `org`, or `device`. Attributes are the values on that subject that rules and segments match against.

Two callers use this engine, and both must get the same result for the same payload and context:

- **SDKs** evaluate locally, inside the running application.
- **The main Viable app** evaluates remotely.

## Reference implementation

TypeScript is the reference implementation. Specify and implement a behavior there first, with tests.

Add C#, Python, or any other language only after that TypeScript behavior exists. Each language implements the same functionality. A result, error, or bucket that disagrees with the TypeScript reference is a defect in the language that disagrees.

## Hashing

Rollout percentages and variant buckets use SHA-1. Each language uses the SHA-1 from its standard library, and every language produces the same hash for the same input. Keep the hash inputs in `test-data/hashing`. Do not substitute a different algorithm or a language's generic hash function.

## Parity

`test-data/cases` drives every implementation. A case records the payload, the context, and the expected result. When a language is added, run that same data and match the reference output, including hash buckets.

A behavior change updates the TypeScript reference and the shared cases together. Then bring every existing implementation into line with those cases.

## JSON Schema

A JSON Schema in `schema/` verifies the payload. The schema is shared by every language. Keep the schema, the TypeScript types, and `test-data/schema` in agreement. A payload that fails the schema is rejected the same way everywhere.

## Working in this repo

- Use named constants for protocol values and other strings that control behavior. Keep literal wire values in JSON Schema and shared JSON fixtures.
- Before editing a language implementation, read its local `AGENTS.md` if present. TypeScript conventions live in `implementations/typescript/AGENTS.md`.
- Change evaluation behavior in TypeScript first. Port it after the reference and its tests exist.
- Add or update a shared test case for every behavior change, and run the shared data against every implementation that already exists.
- Keep hashing identical across languages. Rollout percentages and variant buckets use SHA-1. Specify a bucket by its hash inputs.
- Use the payload's names: rules, segments, variants, context types, attributes.
- Keep this repository to evaluation. Flag editing, storage, and the management API stay in the main Viable app.
- Keep the root `.gitignore` limited to files that are not specific to one language. Put build output, dependencies, and tool caches in that implementation's `.gitignore`.
- Do not commit, push, or edit git config unless asked.
