# Spec Delta

## MODIFIED Requirements

### Requirement: Feature rule fields
Each feature rule MUST include a non-empty string `id`, `segments` as an array of non-empty strings, `conditions` as an array of conditions, and `rolloutWeight` as an integer from 0 through 10000 inclusive. The schema MUST reject a missing field, a rollout outside that range or with a fractional value, a non-numeric rollout, an empty segment id, or any other property.

#### Scenario: Rule in range
- **WHEN** a feature rule has an `id`, `segments`, `conditions`, and a `rolloutWeight` of 0, 1250, or 10000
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

### Requirement: Feature rule combination
The schema MUST accept a rule with either array empty, and MUST accept a segment id that does not appear in `segments` on the document. Segment references within a feature rule MUST be unique using exact string equality.

#### Scenario: Duplicate segment references
- **WHEN** a feature rule references the same segment id more than once
- **THEN** the schema rejects the document

#### Scenario: Both filters present
- **WHEN** a feature rule lists two segment ids and one condition, with a rollout weight in range
- **THEN** the schema accepts the rule

#### Scenario: Empty segment list
- **WHEN** a feature rule has an empty `segments` array, a non-empty `conditions` array, and a rollout weight in range
- **THEN** the schema accepts the rule

#### Scenario: Empty condition list
- **WHEN** a feature rule lists a segment id, has an empty `conditions` array, and a rollout weight in range
- **THEN** the schema accepts the rule

#### Scenario: Segment id not defined on the document
- **WHEN** a feature rule lists a segment id that is absent from the document's `segments` array
- **THEN** the schema accepts the document

#### Scenario: Segment id is not a string
- **WHEN** a feature rule lists a numeric segment id
- **THEN** the schema rejects the document

### Requirement: Variants
The schema MUST accept omitted `variants`. Each variant MUST have a non-empty string `id` and a required integer `weight` from 0 through 10000 inclusive. Its only optional property is `payload`, which MUST be an object or null when present. An object overrides the feature payload. A null or omitted payload uses the feature payload if present.

#### Scenario: Variant with payload
- **WHEN** a variant has an id, a weight in range, and an object `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant without payload
- **WHEN** a variant has an id and a weight in range, and omits `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant with explicit null payload
- **WHEN** a variant has an id, a weight in range, and a null `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant with non-object and non-null payload
- **WHEN** a variant otherwise meets the schema and its `payload` is an array, string, number, or boolean
- **THEN** the schema rejects the variant

#### Scenario: Variants omitted
- **WHEN** a feature omits `variants`
- **THEN** the schema accepts the feature

#### Scenario: Variant allocation out of range
- **WHEN** a variant `weight` is outside 0 through 10000
- **THEN** the schema rejects the document

#### Scenario: Extra property on a variant
- **WHEN** a variant includes a property other than `id`, `weight`, and `payload`
- **THEN** the schema rejects the document

#### Scenario: Fractional or non-numeric variant weight
- **WHEN** a variant weight is 1250.5 or a string
- **THEN** the schema rejects the document

#### Scenario: Legacy variant field
- **WHEN** a variant contains `allocationPercentage`
- **THEN** the schema rejects the document

### Requirement: Variant percentages sum to 100
When a feature includes a non-empty `variants` array, its `weight` values MUST sum to exactly 10000. Payload validation MUST accept a feature that omits `variants` or has an empty `variants` array; an empty array is equivalent to no variants. It MUST reject a non-empty array whose weights do not sum to 10000.

#### Scenario: Percentages sum to 100
- **WHEN** a feature's variant allocation weights sum to 10000
- **THEN** payload validation accepts the document

#### Scenario: Percentages do not sum to 100
- **WHEN** a feature's variant allocation weights sum to a number other than 10000
- **THEN** payload validation rejects the document

#### Scenario: Empty variants array
- **WHEN** a feature includes an empty `variants` array
- **THEN** payload validation accepts the document and treats the feature as having no variants
