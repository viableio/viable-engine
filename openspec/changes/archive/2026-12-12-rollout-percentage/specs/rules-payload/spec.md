# Spec Delta

## MODIFIED Requirements

### Requirement: Feature shape
Each feature MUST have a non-empty string `id` a boolean `enabled`, and a `rules` array. The only optional properties are `payload`, `variants`, and `bucket`. The schema MUST accept an empty `features` array and a feature whose `rules` array is empty. The schema MUST reject a missing or non-boolean `enabled`.

#### Scenario: Valid feature
- **WHEN** a feature has id "new-checkout", either boolean value for `enabled`, and a `rules` array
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

## ADDED Requirements

### Requirement: Feature bucket configuration
A feature MAY include `bucket`, an object containing optional string fields `contextType` and `attribute`. Empty strings are accepted. The schema MUST reject other bucket properties and non-string field values.

#### Scenario: Bucket configuration
- **WHEN** a feature supplies `bucket` with string `contextType` and `attribute` fields, including empty strings
- **THEN** the schema accepts the document

#### Scenario: Invalid bucket configuration
- **WHEN** a bucket field is non-string or the bucket has an unknown property
- **THEN** the schema rejects the document
