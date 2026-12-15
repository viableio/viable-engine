# Rules Payload Delta

## MODIFIED Requirements

### Requirement: Feature shape
Each feature MUST have a non-empty string `id`, a boolean `enabled`, a `rules` array, and a non-empty `variants` array. The only optional properties are `bucket` and `salt`. The schema MUST accept an empty `features` array and a feature whose `rules` array is empty. The schema MUST reject a missing or non-boolean `enabled`.

#### Scenario: Valid feature
- **WHEN** a feature has id "new-checkout", either boolean value for `enabled`, a `rules` array, and a valid `variants` array
- **THEN** the schema accepts the feature

#### Scenario: Features omitted
- **WHEN** the document omits `features`
- **THEN** the schema rejects the document

#### Scenario: Enabled field omitted
- **WHEN** a feature omits `enabled`
- **THEN** the schema rejects the document

#### Scenario: Enabled flag
- **WHEN** a feature has a non-boolean `enabled`
- **THEN** the schema rejects the document

#### Scenario: Feature with no rules
- **WHEN** a feature's `rules` array is empty
- **THEN** the schema accepts the feature

#### Scenario: Feature-level payload
- **WHEN** an otherwise valid feature includes a feature-level `payload`
- **THEN** the schema rejects the document

### Requirement: Variants
The schema MUST require a non-empty `variants` array. Each variant MUST have an `id` that is null or a non-empty string, and an integer `weight` from 0 through 10000 inclusive. Its only optional property is `payload`, which MUST be an object or null when present. A sole variant conventionally uses a null ID. Both allowed ID forms are valid for any variant count.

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
- **THEN** the schema rejects the document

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

#### Scenario: Empty variants array
- **WHEN** a feature includes an empty `variants` array
- **THEN** the schema rejects the document

#### Scenario: Sole variant ID
- **WHEN** a sole variant with weight 10000 has an explicit null or non-empty string `id`
- **THEN** the schema accepts either form

#### Scenario: Invalid variant ID
- **WHEN** a variant omits its `id` or uses an empty string or a non-string, non-null value
- **THEN** the schema rejects the document

### Requirement: Variant percentages sum to 100
The variant weights for each feature MUST sum to exactly 10000. Payload validation MUST reject any other total.

#### Scenario: Percentages sum to 100
- **WHEN** a feature's variant allocation weights sum to 10000
- **THEN** payload validation accepts the document

#### Scenario: Percentages do not sum to 100
- **WHEN** a feature's variant allocation weights sum to a number other than 10000
- **THEN** payload validation rejects the document

#### Scenario: Empty variants array
- **WHEN** a feature has an empty variants array
- **THEN** payload validation rejects the feature

#### Scenario: Sole variant has insufficient weight
- **WHEN** the sole variant on a feature has a weight of 9999
- **THEN** payload validation rejects the document

### Requirement: Ids are unique within each collection
Segment ids MUST be unique among segments. Feature ids MUST be unique among features. Variant ids MUST be unique among that feature's variants. String IDs use exact string equality, and a feature can have at most one null variant ID. Payload validation MUST reject a document that repeats an id inside one of those collections.

#### Scenario: Duplicate segment ids
- **WHEN** two segments share an id
- **THEN** payload validation rejects the document

#### Scenario: Duplicate feature ids
- **WHEN** two features share an id
- **THEN** payload validation rejects the document

#### Scenario: Duplicate variant ids on one feature
- **WHEN** two variants on the same feature share an id
- **THEN** payload validation rejects the document

#### Scenario: Same id on a segment and a feature
- **WHEN** a segment id equals a feature id
- **THEN** payload validation accepts the document

#### Scenario: Same variant id on two features
- **WHEN** two features each include a variant with the same id
- **THEN** payload validation accepts the document

#### Scenario: Duplicate null variant IDs on one feature
- **WHEN** two variants on the same feature both have a null ID
- **THEN** payload validation rejects the document

## REMOVED Requirements

### Requirement: Feature payload
**Reason**: The selected variant supplies the evaluation payload.
**Migration**: Move the feature payload into the sole variant for a standard flag. For a multivariant flag, copy any previously inherited payload into each applicable variant.
