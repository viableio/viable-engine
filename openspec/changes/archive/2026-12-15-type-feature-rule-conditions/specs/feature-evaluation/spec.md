# Spec Delta

## MODIFIED Requirements

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches. Both context and segment conditions contribute to the conjunction. An empty conditions array MUST match.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including context conditions on different context types and any segment conditions
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule whose only condition is a matching segment condition, the rule has zero rollout weight, and the feature has variants
- **THEN** the rule matches but evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED` with no payload or `variantKey`

#### Scenario: Any referenced segment applies
- **WHEN** all other rule conditions match and at least one ID in an inclusion condition refers to a segment that applies
- **THEN** the rule matches

#### Scenario: Undefined references
- **WHEN** an inclusion condition includes an undefined ID and an ID of a segment that applies, and all other rule conditions match
- **THEN** the rule matches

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
- **WHEN** a feature rule has an empty `conditions` array
- **THEN** the rule matches

#### Scenario: Later feature rule matches
- **WHEN** an earlier feature rule fails a segment condition and a later feature rule matches
- **THEN** evaluation applies the later rule's rollout

### Requirement: Conditions match context attributes
Context conditions MUST look up the named context type and attribute by exact own key. If either is missing, only `notExists` MUST match. For any present JSON value, including null, `exists` MUST match and `notExists` MUST fail. Equality and membership MUST compare scalars by type and value. Text operators MUST match strings case-sensitively. Ordering MUST compare numbers. Text and ordering operators MUST fail for attributes of other types.

#### Scenario: Missing attribute
- **WHEN** the context type or attribute is missing
- **THEN** `notExists` matches and every other condition fails, including `exists`, `neq`, and `notIn`

#### Scenario: Present null
- **WHEN** an attribute exists with the value null
- **THEN** `exists` matches and `notExists`, equality, and membership operators fail

#### Scenario: Strict scalar comparison
- **WHEN** a condition compares the string `"2"` to the number `2`
- **THEN** `eq` and `in` with that number as the only list entry fail, and their negations match

#### Scenario: Numeric ordering
- **WHEN** `gte` checks for 2
- **THEN** a numeric attribute of 2 matches and a string attribute of `"2"` fails

#### Scenario: Suffix matching
- **WHEN** `endsWith` checks for `"@example.com"`
- **THEN** `"ada@example.com"` matches, while `"ada@EXAMPLE.COM"`, `"ada@example.com.au"`, and a non-string attribute fail

#### Scenario: Empty suffix
- **WHEN** `endsWith` checks for an empty string
- **THEN** any string attribute matches

## ADDED Requirements

### Requirement: Segment membership conditions
A segment condition MUST resolve segment IDs by exact string equality. An undefined ID MUST contribute no membership. The `in` operator MUST match if any listed segment applies. The `notIn` operator MUST match if none applies.

#### Scenario: One listed segment applies
- **WHEN** at least one listed segment applies and other IDs refer to segments that do not apply or are undefined
- **THEN** `in` matches and `notIn` fails

#### Scenario: No listed segment applies
- **WHEN** every listed ID is undefined or refers to a segment that does not apply
- **THEN** `in` fails and `notIn` matches

#### Scenario: Empty segment list
- **WHEN** a segment condition has an empty `value` array
- **THEN** `in` fails and `notIn` matches
