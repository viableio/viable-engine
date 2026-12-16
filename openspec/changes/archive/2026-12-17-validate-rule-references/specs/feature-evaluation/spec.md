# Spec Delta

## MODIFIED Requirements

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when it is within its active window and every condition in its `conditions` array matches. Both context and segment conditions contribute to the conjunction. An empty conditions array MUST satisfy the condition check.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including context conditions on different fields and any segment conditions
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule whose only condition is a matching segment condition, the rule has zero rollout weight, and the feature has variants
- **THEN** the rule matches but evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED` with no payload or `variantKey`

#### Scenario: Any referenced segment applies
- **WHEN** all other rule conditions match and at least one ID in an inclusion condition refers to a segment that applies
- **THEN** the rule matches

#### Scenario: Undefined references
- **WHEN** an inclusion condition includes an undefined ID and an ID of a defined segment
- **THEN** load rejects the payload before evaluation can match the rule

#### Scenario: No referenced segment applies
- **WHEN** every context condition matches but a segment condition fails
- **THEN** the rule does not match

#### Scenario: Segment applies but a feature condition fails
- **WHEN** a segment condition matches but any context condition fails
- **THEN** the rule does not match

#### Scenario: Multiple segment conditions
- **WHEN** an inclusion condition matches but an exclusion condition in the same rule fails
- **THEN** the rule does not match

#### Scenario: No conditions or segment references
- **WHEN** a feature rule has an empty `conditions` array and is within its active window
- **THEN** the rule matches

#### Scenario: Later feature rule matches
- **WHEN** an earlier feature rule fails a segment condition and a later feature rule matches
- **THEN** evaluation applies the later rule's rollout

#### Scenario: Later rule follows an inactive rule
- **WHEN** an earlier rule is outside its active window and a later rule matches
- **THEN** evaluation applies the later rule's rollout

#### Scenario: All rules are inactive
- **WHEN** an enabled feature has rules and every rule is outside its active window
- **THEN** evaluation returns `enabled: false` and `NO_RULE_MATCH`

### Requirement: Conditions match context attributes
Context conditions MUST resolve `field` by exact own key. The key `identifier` reads the built-in identifier and other keys read custom properties. If the field is missing, only `notExists` MUST match. A present value MUST match `exists` and fail `notExists`. Except on `semver` fields, equality and membership MUST compare by type and value, and ordering MUST compare numbers and fail for other types. Text operators MUST compare strings case-sensitively and fail for non-string values.

#### Scenario: Missing attribute
- **WHEN** the selected identifier or declared custom property is absent or inherited
- **THEN** `notExists` matches and every other condition fails, including `exists`, `neq`, and `notIn`

#### Scenario: Present null
- **WHEN** a custom property is present with a null value
- **THEN** evaluation rejects the context with `ERROR` before evaluating any condition

#### Scenario: Present falsy value
- **WHEN** a field has an empty string, zero, or false
- **THEN** `exists` matches and `notExists` fails

#### Scenario: Strict scalar comparison
- **WHEN** a string condition compares the value `"02"` to the operand `"2"`
- **THEN** `eq` and `in` with that string as the only list entry fail, and their negations match

#### Scenario: Numeric ordering
- **WHEN** `gte` checks for 2
- **THEN** a numeric field of 2 matches and a numeric field of 1 fails

#### Scenario: Suffix matching
- **WHEN** `endsWith` checks for `"@example.com"`
- **THEN** `"ada@example.com"` matches, while `"ada@EXAMPLE.COM"` and `"ada@example.com.au"` fail

#### Scenario: Empty suffix
- **WHEN** `endsWith` checks for an empty string
- **THEN** any string field matches

### Requirement: Segment membership conditions
A segment condition MUST resolve segment IDs by exact string equality. The `in` operator MUST match if any listed segment applies. The `notIn` operator MUST match if none applies.

#### Scenario: One listed segment applies
- **WHEN** at least one listed segment applies and other IDs refer to segments that do not apply
- **THEN** `in` matches and `notIn` fails

#### Scenario: No listed segment applies
- **WHEN** every listed ID refers to a segment that does not apply
- **THEN** `in` fails and `notIn` matches

#### Scenario: Empty segment list
- **WHEN** a segment condition has an empty `value` array
- **THEN** `in` fails and `notIn` matches
