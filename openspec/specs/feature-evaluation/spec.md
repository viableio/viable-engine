# feature-evaluation Specification

## Purpose

Defines the inputs and results for evaluating features against a context of context types and their attributes.

## Requirements

### Requirement: Evaluation accepts a feature id and a context
Evaluation MUST be invoked on a loaded payload. The invocation MUST take two inputs: the feature flag id as a string, and one evaluation context. It MUST NOT require the feature object, the environment document, or the segment list.

#### Scenario: Feature id and context
- **WHEN** evaluation is invoked on a loaded payload
- **THEN** the invocation supplies the feature flag id and one evaluation context, and does not supply the feature's rules, payload, or variants

#### Scenario: No loaded payload
- **WHEN** the caller has not loaded a payload
- **THEN** evaluation cannot be invoked

### Requirement: Batch evaluation accepts feature IDs and a shared context
Batch evaluation MUST accept a list of feature IDs and one evaluation context. It MUST return one result per requested ID in input order, including duplicate IDs. Each result MUST match individual evaluation at the batch timestamp. For a nonempty batch, the evaluator MUST validate the context once, resolve the evaluation time once, and reuse completed segment matches within that invocation.

#### Scenario: Mixed results
- **WHEN** a batch requests an enabled feature, an unknown feature, a disabled feature, or the same feature multiple times
- **THEN** results follow the individual evaluation contract in the requested order

#### Scenario: Invalid shared context
- **WHEN** the context fails validation
- **THEN** every requested ID has a disabled result with reason `INVALID_CONTEXT`

#### Scenario: Unexpected shared context failure
- **WHEN** context preparation throws
- **THEN** every requested ID has a disabled result with reason `ERROR`

#### Scenario: Empty batch
- **WHEN** the feature ID list is empty
- **THEN** evaluation returns an empty result list without validating the context or reading the clock

### Requirement: Evaluation of all features accepts a shared context
Evaluation of all features MUST accept one evaluation context and apply batch evaluation to every feature in the loaded payload, in payload order, including disabled features.

#### Scenario: All features
- **WHEN** evaluation of all features is requested on a payload containing features
- **THEN** one result is returned for every feature in payload order using the shared context and evaluation timestamp

#### Scenario: Payload without features
- **WHEN** evaluation of all features is requested on an empty feature list
- **THEN** an empty result list is returned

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

### Requirement: Variant ID identifies the selected variant
A successful result MUST return `variantId` equal to the selected variant's ID, including null. A disabled result MUST omit `variantId`.

#### Scenario: Variant ID omitted
- **WHEN** evaluation returns `enabled: false`
- **THEN** the result omits `variantId`

#### Scenario: Variant ID is a string
- **WHEN** the selected variant has a string ID
- **THEN** the result includes that string as `variantId`

#### Scenario: Variant ID is not a string
- **WHEN** an evaluation result includes a number, boolean, array, or object as its variant ID
- **THEN** the result violates the result contract

#### Scenario: Null variant ID
- **WHEN** the selected variant has a null ID
- **THEN** the result includes `variantId: null`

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
An enabled evaluation result MUST have reason `RULE_MATCH`. A disabled evaluation result MUST have one of the reasons `FEATURE_NOT_FOUND`, `FEATURE_DISABLED`, `NO_RULE_MATCH`, `ROLLOUT_EXCLUDED`, `BUCKET_VALUE_INVALID`, `INVALID_CONTEXT`, or `ERROR`. Evaluation MUST return a result even when an exception occurs. `ERROR` indicates an unexpected evaluation failure. `INVALID_CONTEXT` indicates that context validation failed. `FEATURE_ENABLED` is reserved for a future outcome that enables a feature independently of a rule match.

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
A feature rule MUST match exactly when it is within its active window and every condition in its `conditions` array matches. Both context and segment conditions contribute to the conjunction. An empty conditions array MUST satisfy the condition check.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including context conditions on different fields and any segment conditions
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule whose only condition is a matching segment condition, the rule has zero rollout weight, and the feature has variants
- **THEN** the rule matches but evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED` with no payload or `variantId`

#### Scenario: Any referenced segment applies
- **WHEN** all other rule conditions match and at least one ID in an inclusion condition refers to a segment that applies
- **THEN** the rule matches

#### Scenario: Undefined references
- **WHEN** an inclusion condition includes an undefined ID and an ID of a defined segment
- **THEN** load rejects the payload before evaluation can match the rule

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
- **WHEN** a feature rule has an empty `conditions` array and is within its active window
- **THEN** the rule matches

#### Scenario: Later feature rule matches
- **WHEN** an earlier feature rule fails a segment condition and a later feature rule matches
- **THEN** evaluation applies the later rule's rollout

#### Scenario: Later rule follows an inactive rule
- **WHEN** an earlier rule is outside its active window and a later rule matches
- **THEN** evaluation applies the later rule's rollout

#### Scenario: All rules are inactive
- **WHEN** an enabled feature has rules and every rule is outside its active window
- **THEN** evaluation returns `enabled: false` and `NO_RULE_MATCH`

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
Context conditions MUST resolve `field` by exact own key. The key `identifier` reads the built-in identifier and other keys read custom properties. If the field is missing, only `notExists` MUST match. A present value MUST match `exists` and fail `notExists`. Except on `semver` fields, equality and membership MUST compare by type and value, and ordering MUST compare numbers and fail for other types. Text operators MUST compare strings case-sensitively and fail for non-string values.

#### Scenario: Missing attribute
- **WHEN** the selected identifier or declared custom property is absent or inherited
- **THEN** `notExists` matches and every other condition fails, including `exists`, `neq`, and `notIn`

#### Scenario: Present null
- **WHEN** a custom property is present with a null value
- **THEN** evaluation rejects the context with `INVALID_CONTEXT` before evaluating any condition

#### Scenario: Present falsy value
- **WHEN** a field has an empty string, zero, or false
- **THEN** `exists` matches and `notExists` fails

#### Scenario: Strict scalar comparison
- **WHEN** a string condition compares the value `"02"` to the operand `"2"`
- **THEN** `eq` and `in` with that string as the only list entry fail, and their negations match

#### Scenario: Numeric ordering
- **WHEN** `gte` checks for 2
- **THEN** a numeric field of 2 matches and a numeric field of 1 fails

#### Scenario: Suffix matching
- **WHEN** `endsWith` checks for `"@example.com"`
- **THEN** `"ada@example.com"` matches, while `"ada@EXAMPLE.COM"` and `"ada@example.com.au"` fail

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
Evaluation MUST select a variant only after the first matching rule's rollout admits the context. A disabled result MUST omit `variantId`.

#### Scenario: No variants configured
- **WHEN** a feature omits its variants or has an empty variants array
- **THEN** payload validation rejects it before evaluation

#### Scenario: Context excluded by partial rollout
- **WHEN** a feature has variants and the context falls outside the first matching rule's rollout weight of 4000
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload and `variantId`, and stops before variant selection or any later rule

#### Scenario: Partial rollout requires a bucket value
- **WHEN** the matching rule has partial rollout, its bucket value is missing, and the feature has a sole variant with weight 10000
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`, and omits the payload and `variantId`

### Requirement: Variants use stacked allocations
For an eligible context with multiple variants and an unpinned rule, evaluation MUST use the same field selection and default as rollout. Evaluation MUST select the first variant in array order whose cumulative weight strictly exceeds the variant bucket. A zero weight MUST receive no weighted assignments.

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
After rollout admits the context through an unpinned rule, evaluation MUST select a sole variant directly and MUST compute a variant allocation bucket only when the feature has multiple variants. If the value needed for allocation is missing or ineligible, evaluation MUST return `enabled: false` with `BUCKET_VALUE_INVALID` and omit both payload and `variantId`.

#### Scenario: Sole variant at full rollout
- **WHEN** the matching rule has full rollout and no pin, the bucket attribute is missing or ineligible, and the feature has one variant
- **THEN** evaluation selects the sole variant and returns `enabled: true` with `RULE_MATCH`

#### Scenario: Multiple variants at full rollout
- **WHEN** the matching rule has full rollout and no pin, the feature has multiple variants, and the bucket attribute is missing
- **THEN** evaluation returns `enabled: false` with `BUCKET_VALUE_INVALID` and omits both payload and `variantId`

### Requirement: Selected variant determines the result
When a variant is selected, evaluation MUST return `enabled: true`, reason `RULE_MATCH`, and the variant's ID as `variantId`. The result MUST use the selected variant's object payload if present. It MUST omit the payload if the variant's payload is omitted or null.

#### Scenario: Variant payload overrides feature payload
- **WHEN** a formerly feature-level object payload, including an empty object, is configured on the selected variant
- **THEN** evaluation returns that object unchanged in content as the entire result payload

#### Scenario: Variant falls back to the feature payload
- **WHEN** a legacy feature relies on an omitted or null variant payload to inherit a feature-level payload
- **THEN** payload validation rejects the feature-level payload

#### Scenario: Neither definition supplies a payload
- **WHEN** the selected variant's payload is omitted or null
- **THEN** evaluation returns `RULE_MATCH` and the selected variant's ID as `variantId` and omits the payload

### Requirement: Bucket attribute serialization
The selected identifier or string property MUST be hashed verbatim.

#### Scenario: String is used verbatim
- **WHEN** a bucket selects the string value `"001"`
- **THEN** the hash input uses `001` as its value component

### Requirement: Explanation returns the evaluation decision

On a loaded payload, `explain` MUST accept the same feature id and context as `evaluate` and return an `EvaluationExplanation`. Its `result` MUST equal the corresponding `EvaluationResult`. Its `trace` MUST contain the rule entries and any calculated integer buckets.

#### Scenario: Variant payload is selected

- **WHEN** evaluation selects a variant with a payload
- **THEN** the explanation reports the same enabled state, reason, variant ID, and variant payload

#### Scenario: Feature is unknown

- **WHEN** the loaded payload has no feature with the requested id
- **THEN** the explanation returns `FEATURE_NOT_FOUND`, `enabled: false`, and an empty `trace.rules` array

#### Scenario: Context is invalid

- **WHEN** evaluation rejects the context
- **THEN** the explanation returns `INVALID_CONTEXT`, `enabled: false`, and an empty `trace.rules` array

### Requirement: Explanation reports feature rules in payload order

For a known feature and valid context, `trace.rules` MUST contain one entry per feature rule in payload order. Each entry MUST include `ruleId`, `matched` using the rule’s active window and conditions, and boolean `selected`. Only the rule that controls rollout MUST have `selected: true`. An unreadable rule match MUST be represented as `matched: null`.

#### Scenario: A later rule also matches

- **WHEN** the first rule fails to match, the second rule matches but its rollout excludes the context, and the third rule also matches
- **THEN** the trace lists all three rules with `matched` values false, true, and true, and only the second has `selected: true`

#### Scenario: Disabled feature has matching rules

- **WHEN** an explanation is requested for a disabled feature with rules that match
- **THEN** the explanation reports those matches with `selected: false` and returns `FEATURE_DISABLED`

#### Scenario: A diagnostic-only match throws

- **WHEN** reading a context attribute throws while checking a rule outside the decision path
- **THEN** that rule reports `matched: null` and `selected: false`, and the evaluation decision is preserved

#### Scenario: Explanation includes inactive rules
- **WHEN** a rule outside its active window precedes or follows the selected rule
- **THEN** its trace entry reports `matched: false` and `selected: false`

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

- **WHEN** rollout excludes the context, a required allocation bucket value is invalid, a sole variant is assigned with or without a valid bucket value, or a pin assigns the variant
- **THEN** the trace omits `variantAllocationBucket`

### Requirement: Segment membership conditions
A segment condition MUST resolve segment IDs by exact string equality. The `in` operator MUST match if any listed segment applies. The `notIn` operator MUST match if none applies.

#### Scenario: One listed segment applies
- **WHEN** at least one listed segment applies and other IDs refer to segments that do not apply
- **THEN** `in` matches and `notIn` fails

#### Scenario: No listed segment applies
- **WHEN** every listed ID refers to a segment that does not apply
- **THEN** `in` fails and `notIn` matches

#### Scenario: Empty segment list
- **WHEN** a segment condition has an empty `value` array
- **THEN** `in` fails and `notIn` matches
### Requirement: Evaluation context carries request fields
An evaluation context MUST be an object with optional `identifier` (string), `currentTime` (integer Unix epoch milliseconds, null, or undefined), and `properties` (object of custom field values). Evaluation MUST reject an invalid context with `enabled: false` and `INVALID_CONTEXT`.

#### Scenario: Empty context
- **WHEN** the caller supplies an empty object or an empty `properties` object
- **THEN** the context is valid

#### Scenario: Valid identifier and time
- **WHEN** the caller supplies a string identifier and an integer time, including zero or a negative timestamp
- **THEN** the context is valid

#### Scenario: Invalid request shape
- **WHEN** a supplied field has an invalid type, time is fractional or non-finite, or the context has an unknown top-level field such as a legacy context type or `remoteAddress`
- **THEN** evaluation returns `enabled: false` with `INVALID_CONTEXT`

#### Scenario: Validation before feature evaluation
- **WHEN** the context is invalid even if the feature is unknown or disabled, or a selected rule would bypass hashing
- **THEN** evaluation returns `enabled: false` with `INVALID_CONTEXT`

### Requirement: Custom properties conform to the loaded registry
Each supplied custom property MUST be declared in `contextFields` and its value MUST match the declared type without coercion. Numeric values MUST be finite. Version values MUST follow the version context syntax. Declared fields MAY be omitted.

#### Scenario: Valid properties
- **WHEN** declared string, number, and boolean fields are supplied with matching values, including an empty string, zero, or false
- **THEN** the context is valid

#### Scenario: Invalid property
- **WHEN** a supplied property is undeclared or contains a wrong-type value, including null, an object, or an array
- **THEN** evaluation returns `enabled: false` and `INVALID_CONTEXT`, even if the property is unused or selected for bucketing

### Requirement: Omitted request time uses the evaluation clock
Evaluation MUST resolve a null, undefined, or omitted `currentTime` from the evaluating runtime's current Unix epoch milliseconds once per invocation. A supplied valid timestamp MUST be used as-is. The same resolved timestamp MUST be used for all rule windows, including in explanation traces. Request time MUST remain outside condition field lookup and bucketing.

#### Scenario: Local and remote defaults
- **WHEN** time is null, undefined, or omitted from a request
- **THEN** remote evaluation uses the server clock and local evaluation uses the SDK runtime clock

#### Scenario: Request metadata is outside field lookup
- **WHEN** a condition uses `field: "currentTime"` and the request provides time but has no custom property with that id
- **THEN** the condition treats the field as missing

### Requirement: Feature rule active window
A rule MUST be within its active window when each supplied bound is satisfied. The start bound requires `startTime <= currentTime`. The end bound requires `currentTime < endTime`. An omitted bound MUST impose no restriction.

#### Scenario: Inclusive start
- **WHEN** request time is exactly a rule's start and the rule has no end
- **THEN** the rule is within its active window

#### Scenario: Before the start
- **WHEN** request time is one millisecond before a rule's start
- **THEN** the rule is outside its active window

#### Scenario: Immediately before the end
- **WHEN** request time is one millisecond before a rule's end and the rule has no start
- **THEN** the rule is within its active window

#### Scenario: Exclusive end
- **WHEN** request time is exactly a rule's end or later
- **THEN** the rule is outside its active window

#### Scenario: Two bounds
- **WHEN** a rule supplies both bounds and request time is strictly between them
- **THEN** the rule is within its active window

#### Scenario: No bounds
- **WHEN** a rule omits both bounds
- **THEN** the rule is within its active window at any request time

#### Scenario: Empty window
- **WHEN** a rule's start is equal to or later than its end
- **THEN** the rule is outside its active window at any request time

### Requirement: Version context values accept minor shorthand
A supplied `semver` value MUST be a JSON string containing a full SemVer 2.0.0 version or bare `MAJOR.MINOR`. The shorthand MUST follow SemVer numeric component rules and compare as `MAJOR.MINOR.0`. A malformed supplied version MUST invalidate the context before rule matching.

#### Scenario: Minor shorthand compares with patch zero
- **WHEN** the context supplies `"2.1"` and the condition compares it with `"2.1.0"` using `eq`
- **THEN** the condition matches

#### Scenario: Malformed supplied version
- **WHEN** a declared version property is supplied as `"2"`, `"v2.1.0"`, `"02.1"`, `"2.01.0"`, `"2.1-rc.1"`, `"2.1.0-rc.01"`, `" 2.1.0"`, or a JSON number
- **THEN** evaluation returns `enabled: false` and `INVALID_CONTEXT` even if the property is unused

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

### Requirement: Datetime context values are epoch milliseconds
A supplied `datetime` property MUST be a number representing Unix epoch milliseconds and an integer from −9007199254740991 through 9007199254740991, inclusive. An invalid value MUST invalidate the context before rule matching.

#### Scenario: Valid epoch timestamps
- **WHEN** a declared datetime property is zero or a signed integer within the allowed range
- **THEN** the context is valid

#### Scenario: Invalid supplied timestamp
- **WHEN** a datetime property is supplied as a date string, null, a fractional number, a non-finite number, or an integer outside the safe range
- **THEN** evaluation returns `enabled: false` with `INVALID_CONTEXT` even if the property is unused

### Requirement: Datetime conditions compare timestamps
Feature rule and segment conditions on datetime properties MUST use numeric equality, inequality, and ordering for comparison operators. Presence operators MUST test whether the property was supplied. When the property is omitted, only `notExists` MUST match.

#### Scenario: Equality boundary
- **WHEN** a datetime property and operand have equal timestamps
- **THEN** `eq`, `lte`, and `gte` match, and `neq`, `lt`, and `gt` fail

#### Scenario: Earlier or later timestamp
- **WHEN** a datetime property is earlier or later than the operand
- **THEN** `neq` matches, `eq` fails, and only the ordering operators for that direction match

#### Scenario: Presence at the epoch
- **WHEN** the datetime property is supplied with value zero
- **THEN** `exists` matches and `notExists` fails

#### Scenario: Omitted datetime
- **WHEN** the datetime property is omitted
- **THEN** only `notExists` matches

### Requirement: A rule can pin a variant
After rollout admits the context through the first matching rule, evaluation MUST select that rule's pinned variant if the pin is present, regardless of allocation weight. A pin MUST bypass variant bucket lookup and hashing. The selected variant MUST follow the ordinary result contract.

#### Scenario: Internal testers get the pinned variant
- **WHEN** an internal tester matches a full-rollout rule that pins variant B and variant B has zero allocation weight
- **THEN** evaluation returns `enabled: true`, `RULE_MATCH`, `variantId: "B"`, and B's payload if configured, without a variant allocation bucket

#### Scenario: Customers use weighted allocation
- **WHEN** a customer skips the internal tester rule and matches a later unpinned rule with full rollout and multiple variants
- **THEN** evaluation selects a variant according to the feature's weights and the customer's variant bucket

#### Scenario: Full rollout pin needs no bucket value
- **WHEN** a matching rule pins a variant on a feature with multiple variants, its rollout is full, and the selected bucket attribute is missing
- **THEN** evaluation assigns the pinned variant without computing either bucket

#### Scenario: Partial rollout admits a pinned rule
- **WHEN** a matching pinned rule has partial rollout and the context's rollout bucket is below its rollout weight
- **THEN** evaluation assigns the pinned variant and the trace reports only the rollout bucket

#### Scenario: Pinned rule excludes the context
- **WHEN** the first matching rule pins a variant and has zero rollout or the context falls outside its partial rollout
- **THEN** evaluation returns `ROLLOUT_EXCLUDED` with no variant ID or payload and assigns no variant through later rules

#### Scenario: Partial rollout still requires a bucket value
- **WHEN** the first matching rule pins a variant and its partial rollout requires a bucket value that is missing or ineligible
- **THEN** evaluation returns `BUCKET_VALUE_INVALID` with no variant ID or payload

#### Scenario: Null variant ID can be pinned
- **WHEN** the first matching rule has an explicit null pin that resolves to its feature's null-ID variant and rollout admits the context
- **THEN** evaluation returns `variantId: null` with the selected variant's payload if configured
