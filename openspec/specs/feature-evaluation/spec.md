# feature-evaluation Specification

## Purpose

Defines the inputs and result for evaluating one feature against a context of context types and their attributes, before any rule is matched.

## Requirements

### Requirement: Evaluation accepts a feature id and a context
Evaluation MUST be invoked on a loaded payload. The invocation MUST take two inputs: the feature flag id as a string, and one evaluation context. It MUST NOT require the feature object, the environment document, or the segment list.

#### Scenario: Feature id and context
- **WHEN** evaluation is invoked on a loaded payload
- **THEN** the invocation supplies the feature flag id and one evaluation context, and does not supply the feature's rules, payload, or variants

#### Scenario: No loaded payload
- **WHEN** the caller has not loaded a payload
- **THEN** evaluation cannot be invoked

### Requirement: Context is a map of context types
An evaluation context MUST map each key to one attribute object. Each attribute value MUST be a JSON value: string, number, boolean, null, array, or object. A key that starts with `_` MUST be accepted.

#### Scenario: Two context types
- **WHEN** the context maps `user` and `company` to attribute objects
- **THEN** the context is valid

#### Scenario: JSON attribute values
- **WHEN** an attribute object contains a string, a number, a boolean, null, an array, and an object
- **THEN** the context is valid

#### Scenario: Empty attribute object
- **WHEN** a context type maps to an empty object
- **THEN** the context is valid

#### Scenario: No context types
- **WHEN** the context maps no names
- **THEN** the context is valid

#### Scenario: Context type value is not an object
- **WHEN** a context type's value is a string, number, boolean, array, or null
- **THEN** the context is not valid

#### Scenario: Underscore later in the name
- **WHEN** a context type is named `user_id` and maps to an attribute object
- **THEN** the context is valid

#### Scenario: Leading underscore key
- **WHEN** the context maps `_user` to an attribute object
- **THEN** the context is valid

#### Scenario: Underscore key beside a context type
- **WHEN** the context maps `user` to attributes and also has a `_company` entry
- **THEN** the context is valid

### Requirement: Result carries featureId and enabled
An evaluation result MUST include `featureId` and `enabled`. `featureId` MUST be the feature's id. `enabled` MUST be a boolean.

#### Scenario: Feature id and enabled
- **WHEN** a result describes the feature `new-checkout`
- **THEN** the result `featureId` is `new-checkout` and `enabled` is a boolean

### Requirement: Payload is optional
An evaluation result's `payload` is optional. When present, `payload` MUST be a JSON object. A result that omits `payload` is valid. A string, number, boolean, array, or null is not a valid `payload`.

#### Scenario: Payload omitted
- **WHEN** a result omits `payload`
- **THEN** the result is valid

#### Scenario: Object payload
- **WHEN** a result includes a JSON object as `payload`
- **THEN** the result is valid

#### Scenario: Payload is not an object
- **WHEN** a result's `payload` is a string, number, boolean, array, or null
- **THEN** the result is not valid

### Requirement: Variant key is an optional string
An evaluation result's `variantKey` is optional. When present, it MUST be a string, and that string is the selected variant's `id`. A result that omits `variantKey` is valid.

#### Scenario: Variant key omitted
- **WHEN** a result omits `variantKey`
- **THEN** the result is valid

#### Scenario: Variant key is a string
- **WHEN** a result includes `variantKey`
- **THEN** the value is a string

#### Scenario: Variant key is not a string
- **WHEN** a result's `variantKey` is a number, boolean, or object
- **THEN** the result is not valid

### Requirement: Evaluation does not produce a result
Invoking evaluation MUST NOT match rules, resolve segments, apply a rollout, or choose a variant. The invocation MUST NOT return an evaluation result.

#### Scenario: No result is returned
- **WHEN** evaluation is invoked on a loaded payload with a feature and a valid context
- **THEN** the invocation fails and returns no `enabled` value, `payload`, or `variantKey`

#### Scenario: Second invocation
- **WHEN** evaluation is invoked a second time on the same loaded payload with a feature and a valid context
- **THEN** that invocation fails and returns no `enabled` value, `payload`, or `variantKey`
