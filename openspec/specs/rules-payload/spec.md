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
Each segment MUST contain exactly two properties, a non-empty string `id` and a `conditions` array of conditions. The schema MUST accept an empty `segments` array and an empty `conditions` array.

#### Scenario: Valid segment
- **WHEN** a segment has id "beta-users" and a `conditions` array containing valid conditions
- **THEN** the schema accepts the segment

#### Scenario: Empty conditions
- **WHEN** a segment has a valid id and an empty `conditions` array
- **THEN** the schema accepts the segment

#### Scenario: Missing segment field
- **WHEN** a segment omits either `id` or `conditions`
- **THEN** the schema rejects the document

#### Scenario: Empty segment id
- **WHEN** a segment id is an empty string
- **THEN** the schema rejects the document

#### Scenario: Legacy rules or a combiner
- **WHEN** a segment includes a `rules` property or a combiner property
- **THEN** the schema rejects the document

#### Scenario: No segments configured
- **WHEN** `segments` is an empty array and the rest of the document is valid
- **THEN** the schema accepts the document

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
Each feature rule MUST include a non-empty string `id`, an array of typed `conditions`, and an integer `rolloutWeight` from 0 through 10000 inclusive. A feature rule MAY also include `startTime` and `endTime`, each an integer Unix epoch timestamp in milliseconds. A rule with a pin MUST express it as `variantId` with a non-empty string or null. Each condition MUST declare `type` as `"CONTEXT"` or `"SEGMENT"`.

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

#### Scenario: Optional rule bounds
- **WHEN** an otherwise valid rule supplies either or both bounds as integers, including zero or a negative timestamp
- **THEN** the schema accepts the rule

#### Scenario: Bounds with no active time
- **WHEN** otherwise valid integer bounds are equal or the start is later than the end
- **THEN** the schema accepts the rule

#### Scenario: Invalid rule bound
- **WHEN** a rule supplies either bound as null, a string, or a fractional number
- **THEN** the schema rejects the document

#### Scenario: Optional pin has a valid shape
- **WHEN** an otherwise valid rule omits `variantId` or supplies a non-empty string or null
- **THEN** the schema accepts the rule

#### Scenario: Pin has an invalid shape
- **WHEN** a rule supplies an empty string, number, boolean, array, or object as `variantId`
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
- **WHEN** a structurally valid segment condition references an ID absent from the payload
- **THEN** the schema accepts its shape and payload validation rejects the reference

#### Scenario: Segment id is not a string
- **WHEN** a segment condition lists a numeric segment ID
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
A feature MAY include `bucket`, an object whose only property is optional string `field`. An omitted or empty `field` MUST default to `identifier`. The schema MUST reject unknown bucket properties and non-string field values. Payload validation MUST reject explicit selectors other than `identifier`, the empty string, or a declared `string` context field.

#### Scenario: Bucket configuration
- **WHEN** a feature selects `identifier` or a declared `string` field, supplies an empty field selector, or supplies an empty bucket object
- **THEN** the schema accepts the document

#### Scenario: Invalid bucket configuration
- **WHEN** `field` is non-string or the bucket contains an unknown property, including `contextType` or `attribute`
- **THEN** the schema rejects the document

#### Scenario: Ineligible bucket selector
- **WHEN** a feature selects an undeclared context field or a field declared as `number`, `boolean`, `semver`, or `datetime`
- **THEN** payload validation rejects the document even if evaluation would bypass hashing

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

### Requirement: Custom field ids are unique
Payload validation MUST reject repeated custom field ids using exact string equality.

#### Scenario: Duplicate ids with different types
- **WHEN** two `contextFields` entries share an id and declare different types
- **THEN** payload validation rejects the document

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

### Requirement: A rule pin references a variant on its feature
Payload validation MUST resolve a present `variantId` against the containing feature's variant IDs using exact equality. It MUST reject an unresolved pin.

#### Scenario: Pin resolves on its feature
- **WHEN** a rule pins an ID present on a variant of its feature, including null
- **THEN** payload validation accepts the reference

#### Scenario: Pin is unresolved on its feature
- **WHEN** a rule pins an ID absent from its feature's variants, including an ID present only on another feature or null with no null-ID variant
- **THEN** payload validation rejects the document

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
