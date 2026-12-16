# Spec Delta

## ADDED Requirements

### Requirement: Custom context field declarations
The schema MUST require `contextFields` as an array of objects containing exactly a non-empty string `id` and a `type` of `string`, `number`, or `boolean`. The id `identifier` MUST be reserved for the built-in field.

#### Scenario: No custom fields
- **WHEN** a valid document includes an empty `contextFields` array
- **THEN** the schema accepts it

#### Scenario: Supported field types
- **WHEN** a document declares distinct custom fields using the three supported types
- **THEN** the schema accepts the declarations

#### Scenario: Invalid registry
- **WHEN** the document omits `contextFields`, supplies a non-array, or includes an entry with a missing member, an empty id, an extra member, an unsupported type, or the reserved id
- **THEN** the schema rejects the document

### Requirement: Custom field ids are unique
Payload validation MUST reject repeated custom field ids using exact string equality.

#### Scenario: Duplicate ids with different types
- **WHEN** two `contextFields` entries share an id and declare different types
- **THEN** payload validation rejects the document

## MODIFIED Requirements

### Requirement: Document is one environment
The payload MUST be a JSON object for a single environment. It MUST include `environmentId` as a non-empty string, `segments` as an array, `features` as an array, and `contextFields` as an array. The schema MUST reject a missing property, an empty `environmentId`, a non-string `environmentId`, or a payload that is not an object.

#### Scenario: Complete document
- **WHEN** the document has a non-empty string `environmentId`, document metadata, and arrays for `segments`, `features`, and `contextFields`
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

### Requirement: Condition identity
A context condition MUST have a non-empty string `field`. Its `operator` MUST be one of `eq`, `neq`, `in`, `notIn`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`, `lt`, `lte`, `exists`, or `notExists`. It MUST follow the operator's `value` rules. Feature rule context conditions MUST include `type: "CONTEXT"`. Segment context conditions MUST omit `type`. The schema MUST reject extra properties.

#### Scenario: Caller-defined context type
- **WHEN** a condition includes a legacy `contextType` property
- **THEN** the schema rejects the document

#### Scenario: Field selector
- **WHEN** a condition uses `field: "identifier"` or a custom field id, with a supported operator
- **THEN** the schema accepts the condition

#### Scenario: Unknown operator
- **WHEN** a condition uses an operator outside the supported set
- **THEN** the schema rejects the document

#### Scenario: Empty attribute
- **WHEN** a condition includes a legacy `attribute` property, even if empty
- **THEN** the schema rejects the document

#### Scenario: Empty field
- **WHEN** a condition's `field` is an empty string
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
- **WHEN** an `exists` condition has `field` and `operator`, and no `value`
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

### Requirement: Feature bucket configuration
A feature MAY include `bucket`, an object whose only property is optional string `field`. An omitted or empty `field` MUST default to `identifier`. The schema MUST reject unknown bucket properties and non-string field values.

#### Scenario: Bucket configuration
- **WHEN** a feature supplies a bucket with a string `field`, including the empty string, or an empty bucket object
- **THEN** the schema accepts the document

#### Scenario: Invalid bucket configuration
- **WHEN** `field` is non-string or the bucket contains an unknown property, including `contextType` or `attribute`
- **THEN** the schema rejects the document
