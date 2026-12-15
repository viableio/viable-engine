# Spec Delta

## MODIFIED Requirements

### Requirement: Condition identity
A context condition MUST have non-empty string `contextType` and `attribute` fields with caller-defined values. Its `operator` MUST be one of `eq`, `neq`, `in`, `notIn`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`, `lt`, `lte`, `exists`, or `notExists`. It MUST follow the operator's `value` rules. Feature rule context conditions MUST include `type: "CONTEXT"`. Segment context conditions MUST omit `type`. The schema MUST reject extra properties.

#### Scenario: Caller-defined context type
- **WHEN** a condition uses context type "device" or another non-empty string, with an attribute and a supported operator
- **THEN** the schema accepts the condition

#### Scenario: Unknown operator
- **WHEN** a condition uses an operator outside the supported set
- **THEN** the schema rejects the document

#### Scenario: Empty attribute
- **WHEN** a condition's `attribute` is an empty string
- **THEN** the schema rejects the document

#### Scenario: Typed and untyped context conditions
- **WHEN** a valid context condition carries `type: "CONTEXT"` in a feature rule or omits `type` inside a segment
- **THEN** the schema accepts the condition

#### Scenario: Typed condition inside a segment
- **WHEN** a condition inside a segment contains `type`, including `"CONTEXT"` or `"SEGMENT"`
- **THEN** the schema rejects the document

### Requirement: Condition value matches the operator
For context conditions using `eq` and `neq`, `value` MUST be a string, number, or boolean. For `in` and `notIn`, `value` MUST be an array of strings, numbers, or booleans. For `contains`, `startsWith`, and `endsWith`, `value` MUST be a string. For `gt`, `gte`, `lt`, and `lte`, `value` MUST be a number. For `exists` and `notExists`, the condition MUST omit `value`. The schema MUST reject null, invalid types, and a missing required value.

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

### Requirement: Feature rule fields
Each feature rule MUST include exactly a non-empty string `id`, an array of typed `conditions`, and an integer `rolloutWeight` from 0 through 10000 inclusive. Each condition MUST declare `type` as `"CONTEXT"` or `"SEGMENT"`.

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

### Requirement: Feature rule combination
The schema MUST accept an empty feature rule `conditions` array and any mix of valid context and segment conditions.

#### Scenario: Both filters present
- **WHEN** a feature rule contains a valid context condition and a valid segment condition
- **THEN** the schema accepts the rule

#### Scenario: Segment condition only
- **WHEN** a valid segment condition is the only condition in a feature rule
- **THEN** the schema accepts the rule

#### Scenario: Empty condition list
- **WHEN** a feature rule has an empty `conditions` array
- **THEN** the schema accepts the rule

#### Scenario: Duplicate segment references
- **WHEN** one segment condition lists the same ID more than once
- **THEN** the schema rejects the document

#### Scenario: Empty segment list
- **WHEN** a feature rule has a valid segment condition with an empty list
- **THEN** the schema accepts the rule

#### Scenario: Segment id not defined on the document
- **WHEN** a segment condition references an ID absent from the document's segments
- **THEN** the schema accepts the rule

#### Scenario: Segment id is not a string
- **WHEN** a segment condition lists a numeric segment ID
- **THEN** the schema rejects the document

## ADDED Requirements

### Requirement: Segment condition fields
A segment condition MUST have exactly `type: "SEGMENT"`, an `operator` of `"in"` or `"notIn"`, and a `value` array of non-empty segment ID strings. IDs MUST be unique within each array using exact string equality. Empty arrays and IDs absent from the payload MUST be accepted.

#### Scenario: Segment inclusion or exclusion
- **WHEN** a segment condition uses `in` or `notIn` with a list of distinct segment IDs
- **THEN** the schema accepts the condition

#### Scenario: Empty list or undefined segment
- **WHEN** a segment condition has an empty list or references a segment ID absent from the payload
- **THEN** the schema accepts the condition

#### Scenario: Invalid segment condition
- **WHEN** a segment condition contains an unsupported operator, an extra property, a missing or non-array value, a non-string or empty ID, or an exact duplicate ID
- **THEN** the schema rejects the document
