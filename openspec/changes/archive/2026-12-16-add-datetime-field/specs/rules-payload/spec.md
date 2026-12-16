# Rules payload delta

## MODIFIED Requirements

### Requirement: Custom context field declarations
The schema MUST require `contextFields` as an array of objects containing exactly a non-empty string `id` and a `type` of `string`, `number`, `boolean`, `semver`, or `datetime`. The id `identifier` MUST be reserved for the built-in field.

#### Scenario: No custom fields
- **WHEN** a valid document includes an empty `contextFields` array
- **THEN** the schema accepts it

#### Scenario: Supported field types
- **WHEN** a document declares distinct custom fields using all five supported types
- **THEN** the schema accepts the declarations

#### Scenario: Invalid registry
- **WHEN** the document omits `contextFields`, supplies a non-array, or includes an entry with a missing member, an empty id, an extra member, an unsupported type, or the reserved id
- **THEN** the schema rejects the document

## ADDED Requirements

### Requirement: Datetime condition operands follow the declared field type
For feature rule and segment conditions on declared `datetime` fields, payload validation MUST allow only `eq`, `neq`, `lt`, `lte`, `gt`, `gte`, `exists`, and `notExists`. Comparison operands MUST be Unix epoch milliseconds encoded as JSON integers from −9007199254740991 through 9007199254740991, inclusive. Presence conditions MUST omit `value`.

#### Scenario: Signed epoch operands
- **WHEN** a rule compares a datetime field to zero and a segment compares it to a negative epoch timestamp
- **THEN** payload validation accepts both operands

#### Scenario: Invalid operand
- **WHEN** a datetime comparison uses a fractional number, an integer outside the safe range, a string, a boolean, or an omitted operand
- **THEN** payload validation rejects the document

#### Scenario: Unsupported operator or presence operand
- **WHEN** a datetime condition uses a membership or text operator, or supplies a value with a presence operator
- **THEN** payload validation rejects the document
