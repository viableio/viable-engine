# Feature Evaluation Spec Delta

## MODIFIED Requirements

### Requirement: Conditions match context attributes
Context conditions MUST resolve `field` by exact own key. The key `identifier` reads the built-in identifier and other keys read custom properties. If the field is missing, only `notExists` MUST match. A present value MUST match `exists` and fail `notExists`. Except on `semver` fields, equality and membership MUST compare by type and value, and ordering MUST compare numbers and fail for other types. Text operators MUST compare strings case-sensitively and fail for non-string values.

#### Scenario: Missing attribute
- **WHEN** the selected identifier or custom property is absent or inherited
- **THEN** `notExists` matches and every other condition fails, including `exists`, `neq`, and `notIn`

#### Scenario: Present null
- **WHEN** a custom property is present with a null value
- **THEN** evaluation rejects the context with `ERROR` before evaluating any condition

#### Scenario: Present falsy value
- **WHEN** a field has an empty string, zero, or false
- **THEN** `exists` matches and `notExists` fails

#### Scenario: Strict scalar comparison
- **WHEN** a condition compares the string `"2"` to the number `2`
- **THEN** `eq` and `in` with that number as the only list entry fail, and their negations match

#### Scenario: Numeric ordering
- **WHEN** `gte` checks for 2
- **THEN** a numeric field of 2 matches and a string field of `"2"` fails

#### Scenario: Suffix matching
- **WHEN** `endsWith` checks for `"@example.com"`
- **THEN** `"ada@example.com"` matches, while `"ada@EXAMPLE.COM"`, `"ada@example.com.au"`, and a non-string field fail

#### Scenario: Empty suffix
- **WHEN** `endsWith` checks for an empty string
- **THEN** any string field matches

### Requirement: Custom properties conform to the loaded registry
Each supplied custom property MUST be declared in `contextFields` and its value MUST match the declared type without coercion. Numeric values MUST be finite. Version values MUST follow the version context syntax. Declared fields MAY be omitted.

#### Scenario: Valid properties
- **WHEN** declared string, number, and boolean fields are supplied with matching values, including an empty string, zero, or false
- **THEN** the context is valid

#### Scenario: Invalid property
- **WHEN** a supplied property is undeclared or contains a wrong-type value, including null, an object, or an array
- **THEN** evaluation returns `enabled: false` and `ERROR`, even if the property is unused or selected for bucketing

## ADDED Requirements

### Requirement: Version context values accept minor shorthand
A supplied `semver` value MUST be a JSON string containing a full SemVer 2.0.0 version or bare `MAJOR.MINOR`. The shorthand MUST follow SemVer numeric component rules and compare as `MAJOR.MINOR.0`. A malformed supplied version MUST invalidate the context before rule matching. A bucket using a valid version field MUST hash the original string.

#### Scenario: Minor shorthand compares with patch zero
- **WHEN** the context supplies `"2.1"` and the condition compares it with `"2.1.0"` using `eq`
- **THEN** the condition matches

#### Scenario: Malformed supplied version
- **WHEN** a declared version property is supplied as `"2"`, `"v2.1.0"`, `"02.1"`, `"2.01.0"`, `"2.1-rc.1"`, `"2.1.0-rc.01"`, `" 2.1.0"`, or a JSON number
- **THEN** evaluation returns `enabled: false` and `ERROR` even if the property is unused

#### Scenario: Version bucket uses the supplied string
- **WHEN** a rollout or variant bucket selects a version property supplied as `"2.1"`
- **THEN** the hash input uses `2.1` as its value component

### Requirement: Version conditions compare by SemVer precedence
Feature rule and segment conditions on `semver` fields MUST use SemVer 2.0.0 precedence for ordering. Equality and membership MUST match versions with equal precedence. For a present valid value, `neq` and `notIn` MUST negate their positive counterparts.

#### Scenario: Version components sort numerically
- **WHEN** a feature rule checks whether `"2.10.0"` is greater than `"2.9.0"`
- **THEN** the condition matches

#### Scenario: Prerelease ordering
- **WHEN** a segment checks whether `"2.1.0-rc.2"` is less than `"2.1.0-rc.10"` and less than `"2.1.0"`
- **THEN** both conditions match

#### Scenario: Build metadata is ignored for comparison
- **WHEN** a field supplied as `"2.1.0+007"` is compared with `"2.1.0+008"` or a list containing that version
- **THEN** `eq` and `in` match, and `neq` and `notIn` fail

#### Scenario: Version property is omitted
- **WHEN** a feature rule or segment condition selects an omitted `semver` property
- **THEN** only `notExists` matches
