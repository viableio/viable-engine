# Spec Delta

## ADDED Requirements

### Requirement: Evaluation context carries request fields
An evaluation context MUST be an object with optional `identifier` (string), `currentTime` (integer Unix epoch milliseconds), and `properties` (object of custom field values). Evaluation MUST reject an invalid context with `enabled: false` and `ERROR`.

#### Scenario: Empty context
- **WHEN** the caller supplies an empty object or an empty `properties` object
- **THEN** the context is valid

#### Scenario: Valid identifier and time
- **WHEN** the caller supplies a string identifier and an integer time, including zero or a negative timestamp
- **THEN** the context is valid

#### Scenario: Invalid request shape
- **WHEN** a supplied field has an invalid type, time is fractional or non-finite, or the context has an unknown top-level field such as a legacy context type or `remoteAddress`
- **THEN** evaluation returns `enabled: false` with `ERROR`

#### Scenario: Validation before feature evaluation
- **WHEN** the context is invalid even if the feature is unknown or disabled, or a selected rule would bypass hashing
- **THEN** evaluation returns `enabled: false` with `ERROR`

### Requirement: Custom properties conform to the loaded registry
Each supplied custom property MUST be declared in `contextFields` and its value MUST match the declared type without coercion. Numeric values MUST be finite. Declared fields MAY be omitted.

#### Scenario: Valid properties
- **WHEN** declared string, number, and boolean fields are supplied with matching values, including an empty string, zero, or false
- **THEN** the context is valid

#### Scenario: Invalid property
- **WHEN** a supplied property is undeclared or contains a wrong-type value, including null, an object, or an array
- **THEN** evaluation returns `enabled: false` and `ERROR`, even if the property is unused or selected for bucketing

### Requirement: Omitted request time uses the evaluation clock
Evaluation MUST resolve an omitted `currentTime` from the evaluating runtime's current Unix epoch milliseconds once per invocation. A supplied valid timestamp MUST be used as-is. The timestamp MUST have no effect on condition matching or bucketing.

#### Scenario: Local and remote defaults
- **WHEN** time is omitted from a request
- **THEN** remote evaluation uses the server clock and local evaluation uses the SDK runtime clock

#### Scenario: Request metadata is outside field lookup
- **WHEN** a condition uses `field: "currentTime"` and the request provides time but has no custom property with that id
- **THEN** the condition treats the field as missing

## MODIFIED Requirements

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches. Both context and segment conditions contribute to the conjunction. An empty conditions array MUST match.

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
Context conditions MUST resolve `field` by exact own key. The key `identifier` reads the built-in identifier and other keys read custom properties. If the field is missing, only `notExists` MUST match. A present value MUST match `exists` and fail `notExists`. Equality and membership MUST compare by type and value. Text operators MUST compare strings case-sensitively. Ordering MUST compare numbers. Text and ordering MUST fail for other types.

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

### Requirement: Rollout selects a deterministic context bucket
For a matching rule, a weight of 10000 MUST admit the context to variant selection and a weight of 0 MUST exclude the context without requiring a bucket attribute. For a weight between 1 and 9999, evaluation MUST use the field selected by `bucket.field`, defaulting an empty or absent selector to `identifier`. Missing or ineligible attributes MUST disable the feature.

#### Scenario: Missing attribute at full rollout
- **WHEN** the matching rule has a rollout weight of 10000 and the bucket attribute is missing
- **THEN** rollout admits the context to variant selection without computing a rollout bucket

#### Scenario: Missing or ineligible attribute at partial rollout
- **WHEN** the matching rule has partial rollout and the bucket attribute is absent
- **THEN** the feature is disabled with reason `BUCKET_VALUE_INVALID` and no valid hash is produced

#### Scenario: Zero rollout without a bucket value
- **WHEN** the matching rule has a rollout weight of 0 and the bucket attribute is missing or ineligible
- **THEN** the feature is disabled with reason `ROLLOUT_EXCLUDED` without generating a hash

#### Scenario: Default bucket fields
- **WHEN** bucket configuration is absent or its field selector is absent or empty
- **THEN** the engine reads the built-in `identifier` when a bucket is needed

#### Scenario: Explicit custom bucket field is missing
- **WHEN** partial rollout selects a custom field and that property is missing even though the identifier is present
- **THEN** evaluation returns `BUCKET_VALUE_INVALID`

### Requirement: Variant selection follows rollout eligibility
Evaluation MUST select a variant only after the first matching rule's rollout admits the context. A disabled result MUST omit `variantKey`.

#### Scenario: No variants configured
- **WHEN** a feature omits its variants or has an empty variants array
- **THEN** payload validation rejects it before evaluation

#### Scenario: Context excluded by partial rollout
- **WHEN** a feature has variants and the context falls outside the first matching rule's rollout weight of 4000
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload and `variantKey`, and stops before variant selection or any later rule

#### Scenario: Partial rollout requires a bucket value
- **WHEN** the matching rule has partial rollout, its bucket value is missing, and the feature has a sole variant with weight 10000
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`, and omits the payload and `variantKey`

### Requirement: Variants use stacked allocations
For an eligible context and multiple variants, evaluation MUST use the same field selection and default as rollout. Evaluation MUST select the first variant in array order whose cumulative weight strictly exceeds the variant bucket. A zero weight MUST receive no assignments.

#### Scenario: Ordered allocations
- **WHEN** an eligible context has a variant bucket of 1250, 2500, 6250, 7500, or 9375 and variant weights are 2000, 5000, and 3000 in array order
- **THEN** the respective assignments are the first, second, second, third, and third variants

#### Scenario: Partial rollout uses the full variant bucket range
- **WHEN** a context is admitted by a rollout weight of 4000 and its variant bucket is 8750 for weights of 2000, 5000, and 3000
- **THEN** evaluation selects the third variant

#### Scenario: Zero allocation
- **WHEN** the weights are 2500, 0, and 7500 and the variant bucket is 2500
- **THEN** evaluation selects the third variant

### Requirement: Variant count determines whether allocation needs a bucket
After rollout admits the context, evaluation MUST select a sole variant directly and MUST compute a variant allocation bucket only when the feature has multiple variants. If the value needed for allocation is missing or ineligible, evaluation MUST return `enabled: false` with `BUCKET_VALUE_INVALID` and omit both payload and `variantKey`.

#### Scenario: Sole variant at full rollout
- **WHEN** the matching rule has full rollout, the bucket attribute is missing or ineligible, and the feature has one variant
- **THEN** evaluation selects the sole variant and returns `enabled: true` with `RULE_MATCH`

#### Scenario: Multiple variants at full rollout
- **WHEN** the matching rule has full rollout, the feature has multiple variants, and the bucket attribute is missing
- **THEN** evaluation returns `enabled: false` with `BUCKET_VALUE_INVALID` and omits both payload and `variantKey`

## REMOVED Requirements

### Requirement: Context is a map of context types
**Reason**: Evaluation uses a request with a single identifier and a custom property map.
**Migration**: Move the subject id to `identifier` and map the other attributes to declared ids under `properties`.
