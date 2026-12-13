# feature-evaluation Specification

## Purpose

Defines the inputs and result for evaluating one feature against a context of context types and their attributes, before any rule is matched.

## Requirements

### Requirement: Evaluation accepts a feature id and a context
Evaluation MUST be invoked on a loaded payload. The invocation MUST take two inputs: the feature flag id as a string, and one evaluation context. It MUST NOT require the feature object, the environment document, or the segment list.

#### Scenario: Feature id and context
- **WHEN** evaluation is invoked on a loaded payload
- **THEN** the invocation supplies the feature flag id and one evaluation context, and does not supply the feature's rules, payload, or variants

#### Scenario: No loaded payload
- **WHEN** the caller has not loaded a payload
- **THEN** evaluation cannot be invoked

### Requirement: Context is a map of context types
An evaluation context MUST map each key to one attribute object. Each attribute value MUST be a string, number, boolean, or null. Arrays and objects are invalid attribute values. Evaluation of an invalid context MUST return `enabled: false` and `ERROR`. A key that starts with `_` MUST be accepted.

#### Scenario: Two context types
- **WHEN** the context maps `user` and `company` to attribute objects
- **THEN** the context is valid

#### Scenario: JSON attribute values
- **WHEN** an attribute object contains a string, a number, a boolean, and null
- **THEN** the context is valid

#### Scenario: Object attribute value
- **WHEN** an attribute is an object or an array, including an empty array
- **THEN** the context is invalid and evaluation returns `enabled: false` and `ERROR`

#### Scenario: Empty attribute object
- **WHEN** a context type maps to an empty object
- **THEN** the context is valid

#### Scenario: No context types
- **WHEN** the context maps no names
- **THEN** the context is valid

#### Scenario: Context type value is not an object
- **WHEN** a context type's value is a string, number, boolean, array, or null
- **THEN** the context is not valid

#### Scenario: Underscore later in the name
- **WHEN** a context type is named `user_id` and maps to an attribute object
- **THEN** the context is valid

#### Scenario: Leading underscore key
- **WHEN** the context maps `_user` to an attribute object
- **THEN** the context is valid

#### Scenario: Underscore key beside a context type
- **WHEN** the context maps `user` to attributes and also has a `_company` entry
- **THEN** the context is valid

### Requirement: Result carries featureId and enabled
An evaluation result MUST include `featureId` and `enabled`. `featureId` MUST be the feature's id. `enabled` MUST be a boolean.

#### Scenario: Feature id and enabled
- **WHEN** a result describes the feature `new-checkout`
- **THEN** the result `featureId` is `new-checkout` and `enabled` is a boolean

### Requirement: Payload is optional
An evaluation result's `payload` is optional. When present, `payload` MUST be a JSON object. A result that omits `payload` is valid. A string, number, boolean, array, or null is not a valid `payload`.

#### Scenario: Payload omitted
- **WHEN** a result omits `payload`
- **THEN** the result is valid

#### Scenario: Object payload
- **WHEN** a result includes a JSON object as `payload`
- **THEN** the result is valid

#### Scenario: Payload is not an object
- **WHEN** a result's `payload` is a string, number, boolean, array, or null
- **THEN** the result is not valid

### Requirement: Variant key is an optional string
An evaluation result's `variantKey` is optional. When present, it MUST be a string, and that string is the selected variant's `id`. A result that omits `variantKey` is valid.

#### Scenario: Variant key omitted
- **WHEN** a result omits `variantKey`
- **THEN** the result is valid

#### Scenario: Variant key is a string
- **WHEN** a result includes `variantKey`
- **THEN** the value is a string

#### Scenario: Variant key is not a string
- **WHEN** a result's `variantKey` is a number, boolean, or object
- **THEN** the result is not valid

### Requirement: Evaluation returns a result
Evaluation MUST look up the requested feature id in the loaded payload. It MUST skip rules for a disabled feature. For an enabled feature, it MUST evaluate rules in array order and apply rollout only to the first match. An admitted context MUST return `enabled: true` and follow the variant selection and payload requirements. A disabled feature, no matching rule, or rollout exclusion MUST return `enabled: false`. Every false result MUST omit the payload.

#### Scenario: Disabled feature short-circuits
- **WHEN** a disabled feature has a payload and rules that would match
- **THEN** evaluation returns its id, `enabled: false`, and `FEATURE_DISABLED`, omits the payload, and evaluates no rules

#### Scenario: First matching rule wins
- **WHEN** an enabled feature without variants has a non-matching rule followed by two matching rules and the first match has a 100 percent rollout
- **THEN** evaluation stops at the first matching rule, returns `enabled: true` and `RULE_MATCH` with the feature's payload if present, and does not evaluate the last rule

#### Scenario: No matching rules
- **WHEN** an enabled feature has no rules or every rule fails to match
- **THEN** evaluation returns its id, `enabled: false`, and `NO_RULE_MATCH` and omits the payload

#### Scenario: No feature payload
- **WHEN** an enabled feature without variants has a matching rule with 100 percent rollout and no configured payload
- **THEN** evaluation returns `enabled: true` and `RULE_MATCH` and omits the payload

#### Scenario: Unknown feature id
- **WHEN** the requested feature id is absent from the loaded payload
- **THEN** evaluation returns the requested id, `enabled: false`, and `FEATURE_NOT_FOUND`

#### Scenario: Repeated evaluations
- **WHEN** the same feature is evaluated twice against the same loaded payload and context
- **THEN** both invocations return the same result

#### Scenario: Rollout excludes a matching rule
- **WHEN** the first matching rule has zero rollout or a valid bucket hash outside the partial rollout
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload, and does not evaluate later rules

### Requirement: Evaluation reports a reason without throwing
Every evaluation result MUST include a `reason` from `FEATURE_NOT_FOUND`, `FEATURE_DISABLED`, `FEATURE_ENABLED`, `RULE_MATCH`, `VARIANT_MATCH`, `NO_RULE_MATCH`, `ROLLOUT_EXCLUDED`, `BUCKET_VALUE_INVALID`, and `ERROR`. Evaluation MUST return a result even when an exception occurs. `FEATURE_ENABLED` is reserved for a future outcome that enables a feature independently of a rule match.

#### Scenario: Evaluation encounters an exception
- **WHEN** evaluation encounters an exception while evaluating a feature
- **THEN** evaluation returns the requested id, `enabled: false`, and `ERROR` and omits the payload

#### Scenario: Rule matches but rollout excludes the context
- **WHEN** a rule matches and its valid bucket hash falls outside the partial rollout
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`

#### Scenario: Bucket value cannot be hashed
- **WHEN** a rule matches, its rollout is partial, and its bucket attribute is missing or ineligible for hashing
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches and either its `segments` array is empty or at least one referenced segment applies to the context. An empty conditions array MUST match. An undefined segment reference MUST NOT apply.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including conditions on different context types, and the rule has no segment references
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule with no conditions, a segment reference that applies, and a zero rollout percentage, and the feature has variants
- **THEN** the rule matches but evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED` with no payload or `variantKey`

#### Scenario: Any referenced segment applies
- **WHEN** all feature rule conditions match and at least one of its referenced segments applies
- **THEN** the rule matches

#### Scenario: No referenced segment applies
- **WHEN** all feature rule conditions match but none of its referenced segments applies
- **THEN** the rule does not match

#### Scenario: Segment applies but a feature condition fails
- **WHEN** a referenced segment applies but any feature rule condition fails
- **THEN** the rule does not match

#### Scenario: Undefined references
- **WHEN** a referenced segment id is absent from the document
- **THEN** that reference does not apply, while another referenced segment can still make the segment filter match

#### Scenario: No conditions or segment references
- **WHEN** a feature rule has empty `conditions` and `segments` arrays
- **THEN** the rule matches

#### Scenario: Later feature rule matches
- **WHEN** an earlier feature rule fails its segment filter and a later feature rule matches
- **THEN** evaluation applies the later rule's rollout

### Requirement: Segment rules determine membership
A segment MUST apply when at least one of its rules matches. A segment rule MUST match when all of its conditions match using the same condition semantics as feature rules. A segment with no rules MUST NOT apply, and a segment rule with no conditions MUST match.

#### Scenario: No rules
- **WHEN** a segment has no rules
- **THEN** the segment does not apply

#### Scenario: Any rule matches
- **WHEN** a segment has multiple rules and at least one rule has all conditions match
- **THEN** the segment applies

#### Scenario: No rule matches
- **WHEN** every segment rule has at least one failing condition
- **THEN** the segment does not apply

#### Scenario: Empty conditions
- **WHEN** a segment has a rule with no conditions
- **THEN** that rule matches and the segment applies

#### Scenario: Missing or mismatched attribute
- **WHEN** a segment rule condition names a missing attribute or fails under the existing condition semantics
- **THEN** that rule does not match

### Requirement: Conditions match context attributes
Conditions MUST look up the named context type and attribute by exact own key. If either is missing, only `notExists` MUST match. For any present JSON value, including null, `exists` MUST match and `notExists` MUST fail. Equality and membership MUST compare scalars by type and value. Text operators MUST match strings case-sensitively. Ordering MUST compare numbers. Text and ordering operators MUST fail for attributes of other types.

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

### Requirement: Rollout selects a deterministic context bucket
For a matching rule, 100 percent MUST enable and 0 percent MUST disable without requiring a bucket attribute. For a partial percentage, evaluation MUST use the configured context type and attribute, defaulting empty or absent values to `user` and `id` respectively. Missing or ineligible attributes MUST disable the feature.

#### Scenario: Missing attribute at full rollout
- **WHEN** the matching rule has 100 percent rollout and the bucket attribute is missing
- **THEN** the feature is enabled

#### Scenario: Missing or ineligible attribute at partial rollout
- **WHEN** the matching rule has partial rollout and the bucket attribute is absent or null
- **THEN** the feature is disabled with reason `BUCKET_VALUE_INVALID` and no valid hash is produced

#### Scenario: Zero rollout without a bucket value
- **WHEN** the matching rule has 0 percent rollout and the bucket attribute is missing or ineligible
- **THEN** the feature is disabled with reason `ROLLOUT_EXCLUDED` without generating a hash

#### Scenario: Default bucket fields
- **WHEN** bucket configuration is absent or its fields are empty
- **THEN** the engine reads the `id` attribute of the `user` context type

### Requirement: Rollout hash calculation
SHA-1 MUST hash the UTF-8 encoding of `{featureId}:{salt}:{value}:{purpose}`. Absent or null salt MUST become an empty string. The fields MUST be joined verbatim with colons, without escaping or Unicode normalization. Use `rollout` for rollout and `variant` for variant bucketing. The first six digest bytes MUST be read as an unsigned big-endian integer and divided by 2^48. Rollout MUST admit the context exactly when the fraction is below `rolloutPercentage / 100`.

#### Scenario: Threshold boundary
- **WHEN** the calculated fraction equals the rollout fraction
- **THEN** the feature is disabled

#### Scenario: Stable hash
- **WHEN** the same feature id and bucket attribute value are evaluated repeatedly
- **THEN** the same hash and rollout result are produced

### Requirement: Variant selection follows rollout eligibility
Evaluation MUST consider variants only when a non-empty variants array is configured and the first matching rule's rollout admits the context. A disabled result MUST omit `variantKey`.

#### Scenario: No variants configured
- **WHEN** rollout admits a context and the variants array is omitted or empty
- **THEN** evaluation returns `RULE_MATCH` and the default feature payload if present, and omits `variantKey`

#### Scenario: Context excluded by partial rollout
- **WHEN** a feature has variants and the context falls outside the first matching rule's 40 percent rollout
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload and `variantKey`, and stops before variant selection or any later rule

#### Scenario: Partial rollout requires a bucket value
- **WHEN** the matching rule has partial rollout, its bucket value is missing or null, and the feature has a sole variant allocated 100 percent
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`, and omits the payload and `variantKey`

### Requirement: Variants use stacked allocations
For an eligible context with a bucket value, evaluation MUST use the feature's rollout bucket context type and attribute, including their defaults. Evaluation MUST select the first variant in array order whose cumulative allocation divided by 100 strictly exceeds the variant hash fraction. Allocation totals MUST preserve hundredths of a percent. A zero allocation MUST receive no assignments.

#### Scenario: Ordered allocations
- **WHEN** an eligible context has a variant hash fraction of 0.125, 0.25, 0.625, 0.75, or 0.9375 and variant allocations are 20, 50, and 30 percent in array order
- **THEN** the respective assignments are the first, second, second, third, and third variants

#### Scenario: Partial rollout uses the full variant bucket range
- **WHEN** a context is admitted by a 40 percent rollout and its variant hash fraction is 0.875 for allocations of 20, 50, and 30 percent
- **THEN** evaluation selects the third variant

#### Scenario: Zero allocation
- **WHEN** the allocations are 25, 0, and 75 percent and the variant hash fraction equals 0.25
- **THEN** evaluation selects the third variant

### Requirement: Full rollout supports assignment without a bucket value
When a matching rule has full rollout and the bucket value is missing or null, evaluation MUST keep the feature enabled. It MUST select a sole variant with 100 percent allocation. Otherwise it MUST return `RULE_MATCH` with the default feature payload if present and omit `variantKey`.

#### Scenario: Sole variant at full rollout
- **WHEN** the matching rule has 100 percent rollout, its bucket value is missing or null, and its sole variant has 100 percent allocation
- **THEN** evaluation returns `enabled: true` and `VARIANT_MATCH` with that variant's id as `variantKey`

#### Scenario: Multiple variants at full rollout
- **WHEN** the matching rule has 100 percent rollout, its bucket value is missing or null, and the feature has multiple variants
- **THEN** evaluation returns `enabled: true` and `RULE_MATCH` with the default feature payload if present and omits `variantKey`

### Requirement: Selected variant determines the result
When a variant is selected, evaluation MUST return `enabled: true`, reason `VARIANT_MATCH`, and the variant's id as `variantKey`. An object variant payload MUST replace the feature payload. If the variant payload is omitted or null, evaluation MUST use the feature payload if present and otherwise omit the result payload.

#### Scenario: Variant payload overrides feature payload
- **WHEN** the selected variant has an object payload, including an empty object
- **THEN** evaluation returns the variant payload unchanged in content as the entire result payload

#### Scenario: Variant falls back to the feature payload
- **WHEN** the selected variant payload is missing or null and the feature has a payload
- **THEN** evaluation returns the feature payload and still uses `VARIANT_MATCH`

#### Scenario: Neither definition supplies a payload
- **WHEN** the selected variant payload is missing or null and the feature has no payload
- **THEN** evaluation returns `VARIANT_MATCH` and `variantKey` and omits the payload

### Requirement: Bucket attribute serialization
For bucketing, strings MUST be used verbatim and booleans MUST use `true` or `false`. Finite numbers MUST be interpreted as IEEE 754 binary64 and written as exact decimals without rounding, exponent notation, leading zeros (except before a decimal point), or trailing fractional zeros. Negative zero MUST use `0`. Non-finite numbers MUST be ineligible.

#### Scenario: Binary64 decimal encoding
- **WHEN** the bucket value is the binary64 number 0.1 or 1.0
- **THEN** the hash input uses `0.1000000000000000055511151231257827021181583404541015625` or `1`, respectively

### Requirement: Explanation returns the evaluation decision

On a loaded payload, `explain` MUST accept the same feature id and context as `evaluate` and return an `EvaluationExplanation`. Its `result` MUST equal the corresponding `EvaluationResult`. Its `trace` MUST contain the rule entries and any calculated bucket percentages.

#### Scenario: Variant payload is selected

- **WHEN** evaluation selects a variant with a payload
- **THEN** the explanation reports the same enabled state, reason, variant key, and variant payload

#### Scenario: Feature is unknown

- **WHEN** the loaded payload has no feature with the requested id
- **THEN** the explanation returns `FEATURE_NOT_FOUND`, `enabled: false`, and an empty `trace.rules` array

#### Scenario: Context is invalid

- **WHEN** evaluation rejects the context
- **THEN** the explanation returns `ERROR`, `enabled: false`, and an empty `trace.rules` array

### Requirement: Explanation reports feature rules in payload order

For a known feature and valid context, `trace.rules` MUST contain one entry per feature rule in payload order. Each entry MUST include `ruleId`, `matched` using the existing conditions and segment semantics, and boolean `selected`. Only the rule that controls rollout MUST have `selected: true`. An unreadable rule match MUST be represented as `matched: null`.

#### Scenario: A later rule also matches

- **WHEN** the first rule fails to match, the second rule matches but its rollout excludes the context, and the third rule also matches
- **THEN** the trace lists all three rules with `matched` values false, true, and true, and only the second has `selected: true`

#### Scenario: Disabled feature has matching rules

- **WHEN** an explanation is requested for a disabled feature with rules that match
- **THEN** the explanation reports those matches with `selected: false` and returns `FEATURE_DISABLED`

#### Scenario: A diagnostic-only match throws

- **WHEN** reading a context attribute throws while checking a rule outside the decision path
- **THEN** that rule reports `matched: null` and `selected: false`, and the evaluation decision is preserved

### Requirement: Explanation reports the rollout bucket used

The trace MUST include `rolloutBucketPercentage` when the decision computes a rollout hash fraction and omit the field otherwise. The value MUST equal the fraction multiplied by 100 without rounding to a display precision.

#### Scenario: Partial rollout excludes the context

- **WHEN** the selected rule has a 40 percent rollout and the rollout hash fraction is 0.75
- **THEN** `rolloutBucketPercentage` is 75 and the feature is disabled

#### Scenario: Rollout bypasses hashing or has no eligible bucket value

- **WHEN** the selected rule has 0 or 100 percent rollout, or a partial rollout has no eligible bucket value
- **THEN** the trace omits `rolloutBucketPercentage`

### Requirement: Explanation reports the variant allocation bucket used

The trace MUST include `variantAllocationBucketPercentage` when the decision computes a variant hash fraction and omit the field otherwise. The value MUST equal the fraction multiplied by 100 without rounding to a display precision.

#### Scenario: Variant is selected after partial rollout

- **WHEN** the context passes a partial rollout and variant selection computes a hash fraction of 0.875
- **THEN** `variantAllocationBucketPercentage` is 87.5 and `rolloutBucketPercentage` reports the separate rollout bucket

#### Scenario: Variant allocation bypasses hashing

- **WHEN** rollout excludes the context, no variants are configured, or a sole variant is assigned without a bucket value
- **THEN** the trace omits `variantAllocationBucketPercentage`
