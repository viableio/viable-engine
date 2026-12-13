# Feature Evaluation Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Evaluation returns a result
Evaluation MUST use the requested id to find a feature in the loaded payload. For a disabled feature it MUST return `enabled: false` immediately and MUST NOT evaluate its rules. For an enabled feature it MUST evaluate rules in array order and stop at the first match. The first match MUST be subject to its rollout percentage. A rollout that includes the context MUST return `enabled: true` and apply the variant selection and payload requirements. A rollout that excludes the context MUST return `enabled: false` and omit the payload. If no rule matches, it MUST return `enabled: false`. A false result MUST omit the payload.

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

### Requirement: Rollout hash calculation
For eligible attributes, SHA-1 MUST hash UTF-8 text `{featureId}:{salt}:{value}:{purpose}`. The feature salt is empty when absent or null, and rollout uses purpose `rollout`. Fields are joined verbatim with colons, without escaping or Unicode normalization. Strings are used as-is; booleans are `true` or `false`. Numbers MUST first be interpreted as IEEE 754 binary64, then expressed as the exact decimal value without exponent notation, rounding, leading zeros (except before a decimal point), or trailing fractional zeros. Negative zero is `0`. Non-finite numbers are ineligible. For example, binary64 0.1 becomes `0.1000000000000000055511151231257827021181583404541015625`, while 1.0 becomes `1`. Interpret the first six digest bytes as an unsigned big-endian integer and divide by 2^48. Enable exactly when the fraction is strictly less than `rolloutPercentage / 100`. Variant bucketing MUST use the same hash calculation and inputs with purpose `variant`.

#### Scenario: Threshold boundary
- **WHEN** the calculated fraction equals the rollout fraction
- **THEN** the feature is disabled

#### Scenario: Stable hash
- **WHEN** the same feature id and bucket attribute value are evaluated repeatedly
- **THEN** the same hash and rollout result are produced
