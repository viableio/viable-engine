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
An evaluation context MUST map each key to one attribute object. Each attribute value MUST be a string, number, boolean, or null. Arrays and objects are invalid attribute values. Evaluation of an invalid context MUST return `enabled: false` and `ERROR`, except where the only invalid attribute is the bucket value needed for variant allocation after full rollout. A key that starts with `_` MUST be accepted.

#### Scenario: Two context types
- **WHEN** the context maps `user` and `company` to attribute objects
- **THEN** the context is valid

#### Scenario: JSON attribute values
- **WHEN** an attribute object contains a string, a number, a boolean, and null
- **THEN** the context is valid

#### Scenario: Object attribute value
- **WHEN** an attribute other than the bucket value needed for variant allocation after full rollout is an object or an array, including an empty array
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

### Requirement: Variant key identifies the selected variant
A successful result MUST return `variantKey` equal to the selected variant's ID, including null. A disabled result MUST omit `variantKey`.

#### Scenario: Variant key omitted
- **WHEN** evaluation returns `enabled: false`
- **THEN** the result omits `variantKey`

#### Scenario: Variant key is a string
- **WHEN** the selected variant has a string ID
- **THEN** the result includes that string as `variantKey`

#### Scenario: Variant key is not a string
- **WHEN** an evaluation result includes a number, boolean, array, or object as its variant key
- **THEN** the result violates the result contract

#### Scenario: Null variant ID
- **WHEN** the selected variant has a null ID
- **THEN** the result includes `variantKey: null`

### Requirement: Evaluation returns a result
Evaluation MUST look up the requested feature id in the loaded payload. It MUST skip rules for a disabled feature. For an enabled feature, it MUST evaluate rules in array order and apply rollout only to the first match. An admitted context proceeds to variant selection and MUST return `enabled: true` only after successful assignment. A disabled feature, no matching rule, or rollout exclusion MUST return `enabled: false`. Every false result MUST omit the payload.

#### Scenario: Disabled feature short-circuits
- **WHEN** a disabled feature has a variant with a payload and rules that would match
- **THEN** evaluation returns its id, `enabled: false`, and `FEATURE_DISABLED`, omits the payload, and evaluates no rules

#### Scenario: First matching rule wins
- **WHEN** an enabled feature with one variant has a non-matching rule followed by two matching rules and the first match has a rollout weight of 10000
- **THEN** evaluation stops at the first matching rule, returns `enabled: true` and `RULE_MATCH` with the selected variant's payload if present, and does not evaluate the last rule

#### Scenario: No matching rules
- **WHEN** an enabled feature has no rules or every rule fails to match
- **THEN** evaluation returns its id, `enabled: false`, and `NO_RULE_MATCH` and omits the payload

#### Scenario: No feature payload
- **WHEN** an enabled feature has a matching rule with a rollout weight of 10000 and a sole variant with no configured payload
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
Every evaluation result MUST include a `reason` from `FEATURE_NOT_FOUND`, `FEATURE_DISABLED`, `FEATURE_ENABLED`, `RULE_MATCH`, `NO_RULE_MATCH`, `ROLLOUT_EXCLUDED`, `BUCKET_VALUE_INVALID`, and `ERROR`. Evaluation MUST return a result even when an exception occurs. `FEATURE_ENABLED` is reserved for a future outcome that enables a feature independently of a rule match.

#### Scenario: Evaluation encounters an exception
- **WHEN** evaluation encounters an exception while evaluating a feature
- **THEN** evaluation returns the requested id, `enabled: false`, and `ERROR` and omits the payload

#### Scenario: Rule matches but rollout excludes the context
- **WHEN** a rule matches and its valid bucket hash falls outside the partial rollout
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`

#### Scenario: Bucket value cannot be hashed
- **WHEN** a rule matches, its rollout or variant allocation requires a bucket, and its bucket attribute is missing or ineligible for hashing
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`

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

### Requirement: Segment conditions determine membership
A segment MUST apply exactly when all conditions in its `conditions` array match, using the same condition semantics as feature rules. A segment with an empty conditions array MUST apply.

#### Scenario: All conditions match
- **WHEN** a segment has multiple conditions and each condition matches
- **THEN** the segment applies

#### Scenario: One condition fails
- **WHEN** any condition fails
- **THEN** the segment does not apply

#### Scenario: Empty conditions
- **WHEN** a segment has an empty conditions array
- **THEN** the segment applies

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

### Requirement: Rollout selects a deterministic context bucket
For a matching rule, a weight of 10000 MUST admit the context to variant selection and a weight of 0 MUST exclude the context without requiring a bucket attribute. For a weight between 1 and 9999, evaluation MUST use the configured context type and attribute, defaulting empty or absent values to `user` and `id` respectively. Missing or ineligible attributes MUST disable the feature.

#### Scenario: Missing attribute at full rollout
- **WHEN** the matching rule has a rollout weight of 10000 and the bucket attribute is missing
- **THEN** rollout admits the context to variant selection without computing a rollout bucket

#### Scenario: Missing or ineligible attribute at partial rollout
- **WHEN** the matching rule has partial rollout and the bucket attribute is absent or null
- **THEN** the feature is disabled with reason `BUCKET_VALUE_INVALID` and no valid hash is produced

#### Scenario: Zero rollout without a bucket value
- **WHEN** the matching rule has a rollout weight of 0 and the bucket attribute is missing or ineligible
- **THEN** the feature is disabled with reason `ROLLOUT_EXCLUDED` without generating a hash

#### Scenario: Default bucket fields
- **WHEN** bucket configuration is absent or its fields are empty
- **THEN** the engine reads the `id` attribute of the `user` context type

### Requirement: Rollout hash calculation
SHA-1 MUST hash UTF-8 `{featureId}:{salt}:{value}:{purpose}`, joining fields verbatim with colons, without escaping or Unicode normalization. Absent or null salt MUST use an empty string. Purpose MUST be `rollout` or `variant` for its corresponding bucket. Read the first six digest bytes as unsigned big-endian `prefix`. The bucket MUST equal `floor(prefix × 10000 / 2^48)` and range from 0 through 9999. Rollout MUST admit exactly when the bucket is below `rolloutWeight`.

#### Scenario: Threshold boundary
- **WHEN** the calculated bucket equals the rollout weight
- **THEN** the feature is disabled

#### Scenario: Stable hash
- **WHEN** the same feature id and bucket attribute value are evaluated repeatedly
- **THEN** the same hash and rollout result are produced

#### Scenario: Bucket range endpoints
- **WHEN** the unsigned digest prefix is 0 or 2^48 − 1
- **THEN** the bucket is 0 or 9999, respectively

### Requirement: Variant selection follows rollout eligibility
Evaluation MUST select a variant only after the first matching rule's rollout admits the context. A disabled result MUST omit `variantKey`.

#### Scenario: No variants configured
- **WHEN** a feature omits its variants or has an empty variants array
- **THEN** payload validation rejects it before evaluation

#### Scenario: Context excluded by partial rollout
- **WHEN** a feature has variants and the context falls outside the first matching rule's rollout weight of 4000
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload and `variantKey`, and stops before variant selection or any later rule

#### Scenario: Partial rollout requires a bucket value
- **WHEN** the matching rule has partial rollout, its bucket value is missing or null, and the feature has a sole variant with weight 10000
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`, and omits the payload and `variantKey`

### Requirement: Variants use stacked allocations
For an eligible context and multiple variants, evaluation MUST use the feature's rollout bucket context type and attribute, including their defaults. Evaluation MUST select the first variant in array order whose cumulative weight strictly exceeds the variant bucket. A zero weight MUST receive no assignments.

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
- **WHEN** the matching rule has full rollout, the feature has multiple variants, and the bucket attribute is missing, null, an array, or an object
- **THEN** evaluation returns `enabled: false` with `BUCKET_VALUE_INVALID` and omits both payload and `variantKey`

### Requirement: Selected variant determines the result
When a variant is selected, evaluation MUST return `enabled: true`, reason `RULE_MATCH`, and the variant's ID as `variantKey`. The result MUST use the selected variant's object payload if present. It MUST omit the payload if the variant's payload is omitted or null.

#### Scenario: Variant payload overrides feature payload
- **WHEN** a formerly feature-level object payload, including an empty object, is configured on the selected variant
- **THEN** evaluation returns that object unchanged in content as the entire result payload

#### Scenario: Variant falls back to the feature payload
- **WHEN** a legacy feature relies on an omitted or null variant payload to inherit a feature-level payload
- **THEN** payload validation rejects the feature-level payload

#### Scenario: Neither definition supplies a payload
- **WHEN** the selected variant's payload is omitted or null
- **THEN** evaluation returns `RULE_MATCH` and the selected variant's ID as `variantKey` and omits the payload

### Requirement: Bucket attribute serialization
For bucketing, strings MUST be used verbatim and booleans MUST use `true` or `false`. Finite numbers MUST be interpreted as IEEE 754 binary64 and written as exact decimals without rounding, exponent notation, leading zeros (except before a decimal point), or trailing fractional zeros. Negative zero MUST use `0`. Non-finite numbers MUST be ineligible.

#### Scenario: Binary64 decimal encoding
- **WHEN** the bucket value is the binary64 number 0.1 or 1.0
- **THEN** the hash input uses `0.1000000000000000055511151231257827021181583404541015625` or `1`, respectively

### Requirement: Explanation returns the evaluation decision

On a loaded payload, `explain` MUST accept the same feature id and context as `evaluate` and return an `EvaluationExplanation`. Its `result` MUST equal the corresponding `EvaluationResult`. Its `trace` MUST contain the rule entries and any calculated integer buckets.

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

The trace MUST include `rolloutBucket` when the decision computes a rollout bucket and omit the field otherwise. The value MUST equal the integer bucket used in the rollout decision.

#### Scenario: Partial rollout excludes the context

- **WHEN** the selected rule has a rollout weight of 4000 and the rollout bucket is 7500
- **THEN** `rolloutBucket` is 7500 and the feature is disabled

#### Scenario: Rollout bypasses hashing or has no eligible bucket value

- **WHEN** the selected rule has a rollout weight of 0 or 10000, or a partial rollout has no eligible bucket value
- **THEN** the trace omits `rolloutBucket`

### Requirement: Explanation reports the variant allocation bucket used

The trace MUST include `variantAllocationBucket` when the decision computes a variant bucket and omit the field otherwise. The value MUST equal the integer bucket used in the variant decision.

#### Scenario: Variant is selected after partial rollout

- **WHEN** the context passes a partial rollout and variant selection computes a bucket of 8750
- **THEN** `variantAllocationBucket` is 8750 and `rolloutBucket` reports the separate rollout bucket

#### Scenario: Variant allocation bypasses hashing

- **WHEN** rollout excludes the context, a required allocation bucket value is invalid, or a sole variant is assigned with or without a valid bucket value
- **THEN** the trace omits `variantAllocationBucket`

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
