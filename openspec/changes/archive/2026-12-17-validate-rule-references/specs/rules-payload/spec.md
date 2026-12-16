# Spec Delta

## MODIFIED Requirements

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
- **WHEN** a structurally valid segment condition references an ID absent from the payload
- **THEN** the schema accepts its shape and payload validation rejects the reference

#### Scenario: Segment id is not a string
- **WHEN** a segment condition lists a numeric segment ID
- **THEN** the schema rejects the document

### Requirement: Segment condition fields
A segment condition MUST have exactly `type: "SEGMENT"`, an `operator` of `"in"` or `"notIn"`, and a `value` array of non-empty segment ID strings. IDs MUST be unique within each array using exact string equality. The schema MUST accept empty arrays. Payload validation MUST resolve every listed ID by exact equality against the payload segment IDs for both operators.

#### Scenario: Segment inclusion or exclusion
- **WHEN** a segment condition uses `in` or `notIn` with a list of distinct segment IDs
- **THEN** the schema accepts the condition

#### Scenario: Empty list or undefined segment
- **WHEN** a segment condition has an empty list
- **THEN** the schema and payload validation accept the condition
- **WHEN** an otherwise valid segment condition references an undefined ID
- **THEN** payload validation rejects the condition

#### Scenario: Invalid segment condition
- **WHEN** a segment condition contains an unsupported operator, an extra property, a missing or non-array value, a non-string or empty ID, or an exact duplicate ID
- **THEN** the schema rejects the document

#### Scenario: Mixed segment references
- **WHEN** an `in` or `notIn` list includes both a defined segment ID and a missing segment ID
- **THEN** payload validation rejects the payload regardless of the order of the IDs

## ADDED Requirements

### Requirement: Context conditions select a defined field
Payload validation MUST resolve every context condition in every feature rule and segment to the built-in string field `identifier` or to a declared field by exact ID. Both presence operators MUST resolve a field and omit `value`.

#### Scenario: Undeclared field in a presence check
- **WHEN** a feature rule or segment uses `exists` or `notExists` on an undeclared field
- **THEN** payload validation rejects the document

#### Scenario: Built-in selector or declared property
- **WHEN** a condition uses `identifier` or a declared property with a compatible operator and operand shape
- **THEN** payload validation accepts the condition

### Requirement: Scalar condition operands match the field type
On string, number, and boolean fields, payload validation MUST require `eq` and `neq` operands and every `in` or `notIn` list entry to have the selected field's type. It MUST allow text operators only on string fields and scalar ordering only on number fields. SemVer and datetime conditions follow their dedicated rules.

#### Scenario: Incompatible equality or membership operand
- **WHEN** a number field is compared with a string or a string field is checked against a membership list containing a boolean
- **THEN** payload validation rejects the document for either the positive or negative operator

#### Scenario: Incompatible text or ordering operator
- **WHEN** a text operator selects a number or boolean field, or an ordering operator selects a string or boolean field
- **THEN** payload validation rejects the document

#### Scenario: Compatible scalar operands
- **WHEN** a rule checks string identifier membership, a segment compares a boolean for equality, and a rule orders a number against a numeric operand
- **THEN** payload validation accepts all three conditions
