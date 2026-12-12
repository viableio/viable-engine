# Spec Delta

## MODIFIED Requirements

### Requirement: Context is a map of context types
An evaluation context MUST map each key to one attribute object. Each attribute value MUST be a string, number, boolean, null, or an array containing only these values or other such arrays. Object values are invalid at any depth within an attribute. Evaluation of an invalid context MUST return `enabled: false` and `ERROR`. A key that starts with `_` MUST be accepted.

#### Scenario: Two context types
- **WHEN** the context maps `user` and `company` to attribute objects
- **THEN** the context is valid

#### Scenario: JSON attribute values
- **WHEN** an attribute object contains a string, a number, a boolean, null, and an array of supported values
- **THEN** the context is valid

#### Scenario: Object attribute value
- **WHEN** an attribute is an object or an array contains an object at any depth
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

### Requirement: Evaluation returns a result
Evaluation MUST use the requested id to find a feature in the loaded payload. For a disabled feature it MUST return `enabled: false` immediately and MUST NOT evaluate its rules. For an enabled feature it MUST evaluate rules in array order and stop at the first match. The first match MUST be subject to its rollout percentage. A rollout that includes the context MUST return `enabled: true` and the feature's payload if present. A rollout that excludes the context MUST return `enabled: false` and omit the payload. If no rule matches, it MUST return `enabled: false`. A false result MUST omit the payload.

#### Scenario: Disabled feature short-circuits
- **WHEN** a disabled feature has a payload and rules that would match
- **THEN** evaluation returns its id, `enabled: false`, and `FEATURE_DISABLED`, omits the payload, and evaluates no rules

#### Scenario: First matching rule wins
- **WHEN** an enabled feature has a non-matching rule followed by two matching rules and the first match has a 100 percent rollout
- **THEN** evaluation stops at the first matching rule, returns `enabled: true` and `RULE_MATCH` with the feature's payload if present, and does not evaluate the last rule

#### Scenario: No matching rules
- **WHEN** an enabled feature has no rules or every rule fails to match
- **THEN** evaluation returns its id, `enabled: false`, and `NO_RULE_MATCH` and omits the payload

#### Scenario: No feature payload
- **WHEN** an enabled feature has a matching rule with 100 percent rollout and no configured payload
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
- **WHEN** a rule matches, its rollout is partial, and its bucket attribute is missing or ineligible for hashing
- **THEN** evaluation returns `enabled: false` and `BUCKET_VALUE_INVALID`

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches. An empty array MUST match. Evaluation MUST determine rule matches from conditions alone and MUST omit `variantKey`.

#### Scenario: One condition fails
- **WHEN** one condition matches and another fails in the same rule
- **THEN** the rule does not match

#### Scenario: All conditions match
- **WHEN** every condition in a rule matches, including conditions on different context types
- **THEN** the rule matches

#### Scenario: Deferred rule fields
- **WHEN** an enabled feature has a rule with no conditions, a segment reference, and a zero rollout percentage, and the feature has variants
- **THEN** the rule matches but evaluation returns `enabled: false` and `ROLLOUT_EXCLUDED` with no payload or `variantKey`

## ADDED Requirements

### Requirement: Rollout selects a deterministic context bucket
For a matching rule, 100 percent MUST enable and 0 percent MUST disable without requiring a bucket attribute. For a partial percentage, evaluation MUST use the configured context type and attribute, defaulting empty or absent values to `user` and `id` respectively. Missing or ineligible attributes MUST disable the feature.

#### Scenario: Missing attribute at full rollout
- **WHEN** the matching rule has 100 percent rollout and the bucket attribute is missing
- **THEN** the feature is enabled

#### Scenario: Missing or ineligible attribute at partial rollout
- **WHEN** the matching rule has partial rollout and the bucket attribute is absent, null, or an array
- **THEN** the feature is disabled with reason `BUCKET_VALUE_INVALID` and no valid hash is produced

#### Scenario: Zero rollout without a bucket value
- **WHEN** the matching rule has 0 percent rollout and the bucket attribute is missing or ineligible
- **THEN** the feature is disabled with reason `ROLLOUT_EXCLUDED` without generating a hash

#### Scenario: Default bucket fields
- **WHEN** bucket configuration is absent or its fields are empty
- **THEN** the engine reads the `id` attribute of the `user` context type

### Requirement: Rollout hash calculation
For eligible attributes, SHA-1 MUST hash UTF-8 text formed as `{featureId}:{contextField}`. Strings are used as-is, booleans as `true` or `false`, and numbers use ECMAScript JSON number serialization. Interpret the first six digest bytes as an unsigned big-endian integer and divide by 2^48. Enable exactly when the fraction is strictly less than `rolloutPercentage / 100`.

#### Scenario: Threshold boundary
- **WHEN** the calculated fraction equals the rollout fraction
- **THEN** the feature is disabled

#### Scenario: Stable hash
- **WHEN** the same feature id and bucket attribute value are evaluated repeatedly
- **THEN** the same hash and rollout result are produced
