# rules-payload Specification

## Purpose

Defines the shared JSON rules payload for one environment, and the schema every implementation uses to accept or reject that document.

## Requirements

### Requirement: One shared schema
The rules payload MUST be validated by one JSON Schema shared by every implementation. A document that schema rejects MUST be rejected the same way everywhere. The schema MUST reject a value that contains a property it does not define.

#### Scenario: Unknown property
- **WHEN** a payload includes a property the schema does not define
- **THEN** the schema rejects the document

#### Scenario: Same document across implementations
- **WHEN** two implementations validate the same payload
- **THEN** both accept it or both reject it

### Requirement: Document is one environment
The payload MUST be a JSON object for a single environment. It MUST include `environmentId` as a non-empty string, `segments` as an array, and `features` as an array. The schema MUST reject a missing property, an empty `environmentId`, a non-string `environmentId`, or a payload that is not an object.

#### Scenario: Complete document
- **WHEN** the document has a non-empty string `environmentId`, document metadata, and arrays for `segments` and `features`
- **THEN** the schema accepts the document

#### Scenario: Missing environment id
- **WHEN** the document omits `environmentId`
- **THEN** the schema rejects the document

#### Scenario: Empty environment id
- **WHEN** `environmentId` is an empty string
- **THEN** the schema rejects the document

#### Scenario: Payload is not an object
- **WHEN** the payload is an array, string, number, or null
- **THEN** the schema rejects the document

### Requirement: Document metadata
The payload MUST include `schemaVersion` as an integer from 1 through 9007199254740991, `revision` as an integer from 0 through 9007199254740991, and `revisionDate` as an RFC 3339 date-time string. Validators MUST enforce the date-time format. The schema MUST reject a missing field, an integer outside its range, a non-integer `schemaVersion` or `revision`, or a `revisionDate` that is not a valid date-time.

#### Scenario: Metadata present
- **WHEN** `schemaVersion` is 1, `revision` is 0, and `revisionDate` is an RFC 3339 date-time
- **THEN** the schema accepts the document

#### Scenario: Missing schema version
- **WHEN** the document omits `schemaVersion`
- **THEN** the schema rejects the document

#### Scenario: Schema version below 1
- **WHEN** `schemaVersion` is 0
- **THEN** the schema rejects the document

#### Scenario: Schema version is not an integer
- **WHEN** `schemaVersion` is a string or a fractional number
- **THEN** the schema rejects the document

#### Scenario: Missing revision
- **WHEN** the document omits `revision`
- **THEN** the schema rejects the document

#### Scenario: Revision below 0
- **WHEN** `revision` is negative
- **THEN** the schema rejects the document

#### Scenario: Revision is not an integer
- **WHEN** `revision` is a string
- **THEN** the schema rejects the document

#### Scenario: Missing revision date
- **WHEN** the document omits `revisionDate`
- **THEN** the schema rejects the document

#### Scenario: Revision date is not a date-time
- **WHEN** `revisionDate` is a calendar date without a time, or is not a date
- **THEN** the schema rejects the document

### Requirement: Segment shape
Each segment MUST have a non-empty string `id` and a `rules` array, and no other properties. The schema MUST accept an empty `segments` array and a segment whose `rules` array is empty. An empty `rules` array means the segment does not apply.

#### Scenario: Valid segment
- **WHEN** a segment has id "beta-users" and a `rules` array
- **THEN** the schema accepts the segment

#### Scenario: Segment missing an id
- **WHEN** a segment has `rules` and no `id`
- **THEN** the schema rejects the document

#### Scenario: Empty segment id
- **WHEN** a segment id is an empty string
- **THEN** the schema rejects the document

#### Scenario: No segments configured
- **WHEN** `segments` is an empty array and the rest of the document is valid
- **THEN** the schema accepts the document

### Requirement: Segment rule is a conjunction
Each segment rule MUST have a non-empty string `id` and a `conditions` array and no other properties. Every condition in that array has to match for the rule to match. The schema MUST accept a rule whose `conditions` array is empty. An empty `conditions` array means that rule matches.

#### Scenario: Several conditions in one rule
- **WHEN** a segment rule contains an `id` and two conditions
- **THEN** the schema accepts the rule as one conjunction

#### Scenario: Extra property on a segment rule
- **WHEN** a segment rule includes a property other than `id` and `conditions`
- **THEN** the schema rejects the document

#### Scenario: Rule with no conditions
- **WHEN** a segment rule has an empty `conditions` array
- **THEN** the schema accepts the rule

### Requirement: Segment matches any rule
A segment applies when at least one of its rules matches. The schema MUST represent that as the segment's `rules` array and MUST reject a combiner property on the segment.

#### Scenario: Several rules on one segment
- **WHEN** a segment has two rules
- **THEN** the schema accepts the segment as a disjunction of those rules

#### Scenario: Combiner on a segment
- **WHEN** a segment includes a property other than `id` and `rules`
- **THEN** the schema rejects the document

### Requirement: Condition identity
Each condition MUST include a non-empty string `contextType`, a non-empty string `attribute`, and an `operator`. `contextType` and `attribute` are caller-defined. The operator MUST be one of `eq`, `neq`, `in`, `notIn`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`, `lt`, `lte`, `exists`, and `notExists`. The schema MUST reject any other operator, an empty `contextType` or `attribute`, or any property other than `contextType`, `attribute`, `operator`, and `value`.

#### Scenario: Caller-defined context type
- **WHEN** a condition uses context type "device" or another non-empty string, with an attribute and a supported operator
- **THEN** the schema accepts the condition

#### Scenario: Unknown operator
- **WHEN** a condition uses an operator outside the supported set
- **THEN** the schema rejects the document

#### Scenario: Empty attribute
- **WHEN** a condition's `attribute` is an empty string
- **THEN** the schema rejects the document

### Requirement: Condition value matches the operator
For `eq` and `neq`, `value` MUST be a string, number, or boolean. For `in` and `notIn`, `value` MUST be an array of strings, numbers, or booleans. For `contains`, `startsWith`, and `endsWith`, `value` MUST be a string. For `gt`, `gte`, `lt`, and `lte`, `value` MUST be a number. For `exists` and `notExists`, the condition MUST omit `value`. The schema MUST reject a null value, a missing value on every other operator, and a value whose type does not match its operator.

#### Scenario: Equality value
- **WHEN** an `eq` or `neq` condition has a string, number, or boolean `value`
- **THEN** the schema accepts the condition

#### Scenario: Membership value
- **WHEN** an `in` or `notIn` condition has an array of strings, numbers, or booleans
- **THEN** the schema accepts the condition

#### Scenario: String operator value
- **WHEN** a `contains` or `startsWith` condition has a string `value`
- **THEN** the schema accepts the condition

#### Scenario: Ordering value
- **WHEN** a `gt`, `gte`, `lt`, or `lte` condition has a number `value`
- **THEN** the schema accepts the condition

#### Scenario: Exists omits value
- **WHEN** an `exists` condition has `contextType`, `attribute`, and `operator`, and no `value`
- **THEN** the schema accepts the condition

#### Scenario: Exists includes value
- **WHEN** an `exists` condition includes `value`
- **THEN** the schema rejects the document

#### Scenario: Ordering value is a string
- **WHEN** a `gte` condition has a string `value`
- **THEN** the schema rejects the document

#### Scenario: Equality omits value
- **WHEN** an `eq` condition omits `value`
- **THEN** the schema rejects the document

#### Scenario: Suffix value is a number
- **WHEN** an `endsWith` condition has a number `value`
- **THEN** the schema rejects the document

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

### Requirement: Feature salt
A feature MAY include `salt` as a string, including an empty string. The schema MUST reject a non-string salt. The salt is reserved for future hashing behavior and does not affect evaluation yet.

#### Scenario: String salt
- **WHEN** a feature has a string `salt`
- **THEN** the schema accepts the document

#### Scenario: Non-string salt
- **WHEN** a feature has a non-string `salt`
- **THEN** the schema rejects the document

### Requirement: Feature bucket configuration
A feature MAY include `bucket`, an object containing optional string fields `contextType` and `attribute`. Their schema defaults are `user` and `id`, respectively. Empty strings are accepted. The schema MUST reject other bucket properties and non-string field values.

#### Scenario: Bucket configuration
- **WHEN** a feature supplies `bucket` with string `contextType` and `attribute` fields, including empty strings
- **THEN** the schema accepts the document

#### Scenario: Invalid bucket configuration
- **WHEN** a bucket field is non-string or the bucket has an unknown property
- **THEN** the schema rejects the document
