# Rules Payload Delta

## MODIFIED Requirements

### Requirement: Condition identity
Each condition MUST include a non-empty string `contextType`, a non-empty string `attribute`, and an `operator`. `contextType` and `attribute` are caller-defined. The operator MUST be one of `eq`, `neq`, `in`, `notIn`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`, `lt`, `lte`, and `exists`. The schema MUST reject any other operator, an empty `contextType` or `attribute`, or any property other than `contextType`, `attribute`, `operator`, and `value`.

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
For `eq` and `neq`, `value` MUST be a string, number, or boolean. For `in` and `notIn`, `value` MUST be an array of strings, numbers, or booleans. For `contains`, `startsWith`, and `endsWith`, `value` MUST be a string. For `gt`, `gte`, `lt`, and `lte`, `value` MUST be a number. For `exists`, the condition MUST omit `value`. The schema MUST reject a null value, a missing value on every operator except `exists`, and a value whose type does not match its operator.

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
Each feature MUST have a non-empty string `id` a boolean `enabled`, and a `rules` array. The only optional properties are `payload` and `variants`. The schema MUST accept an empty `features` array and a feature whose `rules` array is empty. The schema MUST reject a missing or non-boolean `enabled`.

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

### Requirement: Feature rule combination
The schema MUST accept a rule with either array empty, and MUST accept a segment id that does not appear in `segments` on the document.

#### Scenario: Both filters present
- **WHEN** a feature rule lists two segment ids and one condition, with a rollout percentage in range
- **THEN** the schema accepts the rule

#### Scenario: Empty segment list
- **WHEN** a feature rule has an empty `segments` array, a non-empty `conditions` array, and a rollout percentage in range
- **THEN** the schema accepts the rule

#### Scenario: Empty condition list
- **WHEN** a feature rule lists a segment id, has an empty `conditions` array, and a rollout percentage in range
- **THEN** the schema accepts the rule

#### Scenario: Segment id not defined on the document
- **WHEN** a feature rule lists a segment id that is absent from the document's `segments` array
- **THEN** the schema accepts the document

#### Scenario: Segment id is not a string
- **WHEN** a feature rule lists a numeric segment id
- **THEN** the schema rejects the document
