# Feature Evaluation Delta

## MODIFIED Requirements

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

### Requirement: Explanation reports the variant allocation bucket used

The trace MUST include `variantAllocationBucket` when the decision computes a variant bucket and omit the field otherwise. The value MUST equal the integer bucket used in the variant decision.

#### Scenario: Variant is selected after partial rollout

- **WHEN** the context passes a partial rollout and variant selection computes a bucket of 8750
- **THEN** `variantAllocationBucket` is 8750 and `rolloutBucket` reports the separate rollout bucket

#### Scenario: Variant allocation bypasses hashing

- **WHEN** rollout excludes the context, a required allocation bucket value is invalid, or a sole variant is assigned with or without a valid bucket value
- **THEN** the trace omits `variantAllocationBucket`

## RENAMED Requirements

- FROM: `### Requirement: Variant key is an optional string`
- TO: `### Requirement: Variant key identifies the selected variant`

- FROM: `### Requirement: Full rollout supports assignment without a bucket value`
- TO: `### Requirement: Variant count determines whether allocation needs a bucket`
