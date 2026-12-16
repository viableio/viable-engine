# Design

## Context

Context field declarations live in the payload registry. The shared JSON Schema checks condition shapes, and the TypeScript loader checks invariants that require reading across the document. During evaluation, context normalization uses the registry, and a common matcher serves feature rules and segment definitions. See [the proposal](proposal.md) for the motivation.

## Goals

- Keep condition dispatch based on the declared field type and use the same SemVer behavior across evaluation paths.
- Preserve the raw context strings used by rollout and variant hashing.
- Make the accepted syntax and comparison behavior reproducible in future language ports.

## Decisions

### Validate structure in the schema and field-specific rules in the loader

Add `semver` to the registry enum and allow either a numeric operand or a full SemVer string in the ordering condition schema. The condition shape names a field by ID, so the loader resolves that ID against the registry and checks the operator and operands for both feature rules and segments. It also rejects string ordering operands on fields outside the `semver` type. Reusing the existing wire operators lets numeric and version conditions share a common payload shape.

### Share validation and comparison across the two input boundaries

Use a single strict SemVer parser in TypeScript. Context normalization may append `.0` to a bare, valid `MAJOR.MINOR` string before strict parsing. The loader passes condition operands directly to the strict parser. Compare numeric identifiers exactly, for example by length and then ASCII digits, so versions beyond JavaScript's safe integer range sort correctly. Compare alphanumeric prerelease identifiers in ASCII order and exclude build metadata from precedence.

### Keep parsed versions separate from raw context properties

Retain each valid parsed version alongside the original context property. Use the parsed value in the shared condition matcher and the original string in the bucket serializer. This preserves the existing hash input contract and avoids interpreting a field declared as `string` as a version just because its value has version syntax. Preserve the existing early check for missing fields so only `notExists` matches an omission.

## Risks and trade-offs

- Version-shaped ordering strings can pass JSON Schema before field-aware validation. Cover the schema shape and loader rejection separately in tests.
- A minimum-version condition can admit prereleases of later versions. Test that case so the reference behavior follows SemVer precedence.
- Two strings can compare as the same version and still hash to different buckets. A shared hashing case should verify that shorthand and build metadata reach hashing verbatim.

## Migration

Publish payloads declaring `semver` after their SDK and remote evaluators support the new type. Earlier evaluators reject the new registry declaration during payload loading.
