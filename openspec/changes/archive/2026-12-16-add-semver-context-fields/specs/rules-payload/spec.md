# Rules Payload Spec Delta

## MODIFIED Requirements

### Requirement: Condition value matches the operator
For context conditions using `eq` and `neq`, `value` MUST be a string, number, or boolean. For `in` and `notIn`, `value` MUST be an array of strings, numbers, or booleans. For `contains`, `startsWith`, and `endsWith`, `value` MUST be a string. For `gt`, `gte`, `lt`, and `lte`, `value` MUST be a number or a full SemVer 2.0.0 string. For `exists` and `notExists`, the condition MUST omit `value`. The schema MUST reject null, invalid types, and a missing required value.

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
- **WHEN** an `exists` condition has `field` and `operator`, and no `value`
- **THEN** the schema accepts the condition

#### Scenario: Exists includes value
- **WHEN** an `exists` condition includes `value`
- **THEN** the schema rejects the document

#### Scenario: Ordering value is a string
- **WHEN** a `gte` condition has a string `value` that is not a full SemVer 2.0.0 version
- **THEN** the schema rejects the document

#### Scenario: Equality omits value
- **WHEN** an `eq` condition omits `value`
- **THEN** the schema rejects the document

#### Scenario: Suffix value is a number
- **WHEN** an `endsWith` condition has a number `value`
- **THEN** the schema rejects the document

### Requirement: Custom context field declarations
The schema MUST require `contextFields` as an array of objects containing exactly a non-empty string `id` and a `type` of `string`, `number`, `boolean`, or `semver`. The id `identifier` MUST be reserved for the built-in field.

#### Scenario: No custom fields
- **WHEN** a valid document includes an empty `contextFields` array
- **THEN** the schema accepts it

#### Scenario: Supported field types
- **WHEN** a document declares distinct custom fields using the four supported types
- **THEN** the schema accepts the declarations

#### Scenario: Invalid registry
- **WHEN** the document omits `contextFields`, supplies a non-array, or includes an entry with a missing member, an empty id, an extra member, an unsupported type, or the reserved id
- **THEN** the schema rejects the document

## ADDED Requirements

### Requirement: Version condition operands follow the declared field type
For feature rule and segment context conditions on a declared `semver` field, payload validation MUST allow only `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `exists`, and `notExists`. Every comparison operand and membership list entry MUST be a full SemVer 2.0.0 string. Payload validation MUST reject string ordering operands for any other field.

#### Scenario: Version conditions load for rules and segments
- **WHEN** a feature rule orders a declared `semver` field against `"2.1.0"` and a segment checks that field against a list of full versions
- **THEN** payload validation accepts both conditions

#### Scenario: Invalid version operand
- **WHEN** a comparison operand or membership entry for a `semver` field is `"2.1"`, `"2"`, `"02.1.0"`, `"v2.1.0"`, or a JSON number
- **THEN** payload validation rejects the document

#### Scenario: Text operator on a version field
- **WHEN** a context condition on a `semver` field uses `contains`, `startsWith`, or `endsWith`
- **THEN** payload validation rejects the document

#### Scenario: Version ordering operand on another field
- **WHEN** a context condition uses `gte` with `"2.1.0"` on a non-`semver` field, the identifier, or an undeclared field
- **THEN** payload validation rejects the document
