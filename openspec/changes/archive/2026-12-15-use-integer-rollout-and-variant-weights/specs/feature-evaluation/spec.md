# Spec Delta

## MODIFIED Requirements

### Requirement: Evaluation returns a result
Evaluation MUST look up the requested feature id in the loaded payload. It MUST skip rules for a disabled feature. For an enabled feature, it MUST evaluate rules in array order and apply rollout only to the first match. An admitted context MUST return `enabled: true` and follow the variant selection and payload requirements. A disabled feature, no matching rule, or rollout exclusion MUST return `enabled: false`. Every false result MUST omit the payload.

#### Scenario: Disabled feature short-circuits
- **WHEN** a disabled feature has a payload and rules that would match
- **THEN** evaluation returns its id, `enabled: false`, and `FEATURE_DISABLED`, omits the payload, and evaluates no rules

#### Scenario: First matching rule wins
- **WHEN** an enabled feature without variants has a non-matching rule followed by two matching rules and the first match has a rollout weight of 10000
- **THEN** evaluation stops at the first matching rule, returns `enabled: true` and `RULE_MATCH` with the feature's payload if present, and does not evaluate the last rule

#### Scenario: No matching rules
- **WHEN** an enabled feature has no rules or every rule fails to match
- **THEN** evaluation returns its id, `enabled: false`, and `NO_RULE_MATCH` and omits the payload

#### Scenario: No feature payload
- **WHEN** an enabled feature without variants has a matching rule with a rollout weight of 10000 and no configured payload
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

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches and either its `segments` array is empty or at least one referenced segment applies to the context. An empty conditions array MUST match. An undefined segment reference MUST NOT apply.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including conditions on different context types, and the rule has no segment references
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule with no conditions, a segment reference that applies, and a zero rollout weight, and the feature has variants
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

### Requirement: Rollout selects a deterministic context bucket
For a matching rule, a weight of 10000 MUST enable and a weight of 0 MUST disable without requiring a bucket attribute. For a weight between 1 and 9999, evaluation MUST use the configured context type and attribute, defaulting empty or absent values to `user` and `id` respectively. Missing or ineligible attributes MUST disable the feature.

#### Scenario: Missing attribute at full rollout
- **WHEN** the matching rule has a rollout weight of 10000 and the bucket attribute is missing
- **THEN** the feature is enabled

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
Evaluation MUST consider variants only when a non-empty variants array is configured and the first matching rule's rollout admits the context. A disabled result MUST omit `variantKey`.

#### Scenario: No variants configured
- **WHEN** rollout admits a context and the variants array is omitted or empty
- **THEN** evaluation returns `RULE_MATCH` and the default feature payload if present, and omits `variantKey`

#### Scenario: Context excluded by partial rollout
- **WHEN** a feature has variants and the context falls outside the first matching rule's rollout weight of 4000
- **THEN** evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED`, omits the payload and `variantKey`, and stops before variant selection or any later rule

#### Scenario: Partial rollout requires a bucket value
- **WHEN** the matching rule has partial rollout, its bucket value is missing or null, and the feature has a sole variant with weight 10000
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`, and omits the payload and `variantKey`

### Requirement: Variants use stacked allocations
For an eligible context with a bucket value, evaluation MUST use the feature's rollout bucket context type and attribute, including their defaults. Evaluation MUST select the first variant in array order whose cumulative weight strictly exceeds the variant bucket. A zero weight MUST receive no assignments.

#### Scenario: Ordered allocations
- **WHEN** an eligible context has a variant bucket of 1250, 2500, 6250, 7500, or 9375 and variant weights are 2000, 5000, and 3000 in array order
- **THEN** the respective assignments are the first, second, second, third, and third variants

#### Scenario: Partial rollout uses the full variant bucket range
- **WHEN** a context is admitted by a rollout weight of 4000 and its variant bucket is 8750 for weights of 2000, 5000, and 3000
- **THEN** evaluation selects the third variant

#### Scenario: Zero allocation
- **WHEN** the weights are 2500, 0, and 7500 and the variant bucket is 2500
- **THEN** evaluation selects the third variant

### Requirement: Full rollout supports assignment without a bucket value
When a matching rule has full rollout and the bucket value is missing or null, evaluation MUST keep the feature enabled. It MUST select a sole variant with a weight of 10000. Otherwise it MUST return `RULE_MATCH` with the default feature payload if present and omit `variantKey`.

#### Scenario: Sole variant at full rollout
- **WHEN** the matching rule has a rollout weight of 10000, its bucket value is missing or null, and its sole variant has a weight of 10000
- **THEN** evaluation returns `enabled: true` and `VARIANT_MATCH` with that variant's id as `variantKey`

#### Scenario: Multiple variants at full rollout
- **WHEN** the matching rule has a rollout weight of 10000, its bucket value is missing or null, and the feature has multiple variants
- **THEN** evaluation returns `enabled: true` and `RULE_MATCH` with the default feature payload if present and omits `variantKey`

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

- **WHEN** rollout excludes the context, no variants are configured, or a sole variant is assigned without a bucket value
- **THEN** the trace omits `variantAllocationBucket`
