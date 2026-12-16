# Spec Delta

## MODIFIED Requirements

### Requirement: Feature rule fields
Each feature rule MUST include a non-empty string `id`, an array of typed `conditions`, and an integer `rolloutWeight` from 0 through 10000 inclusive. A feature rule MAY also include `startTime` and `endTime`, each an integer Unix epoch timestamp in milliseconds. A rule with a pin MUST express it as `variantId` with a non-empty string or null. Each condition MUST declare `type` as `"CONTEXT"` or `"SEGMENT"`.

#### Scenario: Rule in range
- **WHEN** a feature rule has an `id`, `conditions`, and a `rolloutWeight` of 0, 1250, or 10000
- **THEN** the schema accepts the rule

#### Scenario: Rollout above 100
- **WHEN** `rolloutWeight` is greater than 10000
- **THEN** the schema rejects the document

#### Scenario: Rollout below 0
- **WHEN** `rolloutWeight` is negative
- **THEN** the schema rejects the document

#### Scenario: Rollout is a string
- **WHEN** `rolloutWeight` is a string
- **THEN** the schema rejects the document

#### Scenario: Fractional rollout weight
- **WHEN** `rolloutWeight` is 1250.5
- **THEN** the schema rejects the document

#### Scenario: Legacy rollout field
- **WHEN** a rule contains `rolloutPercentage`
- **THEN** the schema rejects the document

#### Scenario: Unexpected segments field on a feature rule
- **WHEN** a feature rule contains a top-level `segments` field, including an empty array
- **THEN** the schema rejects the document

#### Scenario: Missing or unknown condition type
- **WHEN** a feature rule condition omits `type` or uses an unsupported type
- **THEN** the schema rejects the document

#### Scenario: Optional rule bounds
- **WHEN** an otherwise valid rule supplies either or both bounds as integers, including zero or a negative timestamp
- **THEN** the schema accepts the rule

#### Scenario: Bounds with no active time
- **WHEN** otherwise valid integer bounds are equal or the start is later than the end
- **THEN** the schema accepts the rule

#### Scenario: Invalid rule bound
- **WHEN** a rule supplies either bound as null, a string, or a fractional number
- **THEN** the schema rejects the document

#### Scenario: Optional pin has a valid shape
- **WHEN** an otherwise valid rule omits `variantId` or supplies a non-empty string or null
- **THEN** the schema accepts the rule

#### Scenario: Pin has an invalid shape
- **WHEN** a rule supplies an empty string, number, boolean, array, or object as `variantId`
- **THEN** the schema rejects the document

## ADDED Requirements

### Requirement: A rule pin references a variant on its feature
Payload validation MUST resolve a present `variantId` against the containing feature's variant IDs using exact equality. It MUST reject an unresolved pin.

#### Scenario: Pin resolves on its feature
- **WHEN** a rule pins an ID present on a variant of its feature, including null
- **THEN** payload validation accepts the reference

#### Scenario: Pin is unresolved on its feature
- **WHEN** a rule pins an ID absent from its feature's variants, including an ID present only on another feature or null with no null-ID variant
- **THEN** payload validation rejects the document
