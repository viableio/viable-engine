# Viable Engine

Viable Engine is the feature flag evaluation engine for Viable, a feature flag and runtime release management platform. It provides consistent evaluation for SDKs running locally in applications and for remote evaluation in the Viable app.

The engine receives a JSON rules payload and an evaluation context. It returns a decision for each requested feature, including its enabled state, the reason for the decision, and the selected variant and payload when applicable.

## Capabilities

- Single-feature, selected-feature, and all-feature evaluation.
- Rule and segment matching against custom context properties.
- String, number, boolean, semantic version, and datetime conditions.
- Time-based rule activation and expiry.
- Deterministic percentage rollouts and weighted variant allocation using SHA-1.
- Pinned variants and variant-specific JSON payloads.
- Payload and context validation.
- Decision explanations with rule matches and calculated buckets.

Batch evaluation shares context validation, evaluation time, and segment matches across features.

## Implementations

| Language | Documentation |
| --- | --- |
| TypeScript (reference) | [API reference, usage, and development](implementations/typescript/README.md) |

Each implementation provides equivalent evaluation behavior using the shared payload schema and test data.

## Evaluation

Load a rules payload into an engine and reuse the engine for subsequent evaluations. The engine retains an immutable snapshot of the payload.

Supply an evaluation context containing the attributes relevant to the decision.

```json
{
  "identifier": "user-123",
  "properties": {
    "plan": "pro",
    "seats": 10
  }
}
```

The payload must declare custom context fields and their types. A context can also supply an evaluation timestamp in Unix epoch milliseconds.

An enabled feature can return a result such as:

```json
{
  "featureId": "new-checkout",
  "enabled": true,
  "reason": "RULE_MATCH",
  "variantId": "treatment",
  "payload": {
    "theme": "dark"
  }
}
```

Disabled decisions include the feature ID, enabled state, and reason. Evaluation results are consistent for the same payload, context, and timestamp.

## Repository layout

| Path | Description |
| --- | --- |
| [implementations/](implementations/) | Language-specific engines and tests. |
| [schema/](schema/) | Shared [JSON Schema](schema/payload.schema.json) for rules payloads. |
| [test-data/cases/](test-data/cases/) | Shared evaluation inputs and expected results. |
| [test-data/hashing/](test-data/hashing/) | Shared SHA-1 hash and bucket test vectors. |
| [test-data/schema/](test-data/schema/) | Valid and invalid payload fixtures. |
| [openspec/specs/](openspec/specs/) | Evaluation, payload loading, and payload specification. |

## Development

The TypeScript implementation defines the reference behavior. Evaluation changes include updates to the shared test cases. All implementations run against these cases to verify consistent decisions, validation, and hash buckets.

See the relevant implementation's documentation for build and test commands. The [evaluation specification](openspec/specs/feature-evaluation/spec.md) defines the shared evaluation contract.

## License

Viable Engine is licensed under the [Apache License 2.0](LICENSE).
