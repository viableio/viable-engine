# Rules Payload Spec Delta

## MODIFIED Requirements

### Requirement: Variants
A feature's `variants` array is optional. Each variant MUST have a non-empty string `id` and an `allocationPercentage` from 0 through 100 inclusive, in increments of 0.01, and no properties other than `id`, `allocationPercentage`, and `payload`. A variant `payload`, when present, MUST be a JSON object or null. An object overrides the feature payload. A null or omitted variant payload uses the feature payload if present. The schema MUST accept a feature that omits `variants` and a variant that omits `payload`.

#### Scenario: Variant with payload
- **WHEN** a variant has an id, an allocation percentage in range, and an object `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant without payload
- **WHEN** a variant has an id and an allocation percentage in range, and omits `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant with explicit null payload
- **WHEN** a variant has an id, an allocation percentage in range, and a null `payload`
- **THEN** the schema accepts the variant

#### Scenario: Variant with non-object and non-null payload
- **WHEN** a variant otherwise meets the schema and its `payload` is an array, string, number, or boolean
- **THEN** the schema rejects the variant

#### Scenario: Variants omitted
- **WHEN** a feature omits `variants`
- **THEN** the schema accepts the feature

#### Scenario: Variant allocation out of range
- **WHEN** a variant `allocationPercentage` is outside 0 through 100
- **THEN** the schema rejects the document

#### Scenario: Extra property on a variant
- **WHEN** a variant includes a property other than `id`, `allocationPercentage`, and `payload`
- **THEN** the schema rejects the document
