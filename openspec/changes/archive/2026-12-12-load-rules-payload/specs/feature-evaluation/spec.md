# Spec Delta

## MODIFIED Requirements

### Requirement: Evaluation accepts a feature id and a context
Evaluation MUST be invoked on a loaded payload. The invocation MUST take two inputs: the feature flag id as a string, and one evaluation context. It MUST NOT require the feature object, the environment document, or the segment list.

#### Scenario: Feature id and context
- **WHEN** evaluation is invoked on a loaded payload
- **THEN** the invocation supplies the feature flag id and one evaluation context, and does not supply the feature's rules, payload, or variants

#### Scenario: No loaded payload
- **WHEN** the caller has not loaded a payload
- **THEN** evaluation cannot be invoked

### Requirement: Evaluation does not produce a result
Invoking evaluation MUST NOT match rules, resolve segments, apply a rollout, or choose a variant. The invocation MUST NOT return an evaluation result.

#### Scenario: No result is returned
- **WHEN** evaluation is invoked on a loaded payload with a feature and a valid context
- **THEN** the invocation fails and returns no `enabled` value, `payload`, or `variantKey`

#### Scenario: Second invocation
- **WHEN** evaluation is invoked a second time on the same loaded payload with a feature and a valid context
- **THEN** that invocation fails and returns no `enabled` value, `payload`, or `variantKey`
