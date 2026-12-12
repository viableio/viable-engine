# Feature Evaluation Delta

## ADDED Requirements

### Requirement: Evaluation returns a result
Evaluation MUST use the requested id to find a feature in the loaded payload. For a disabled feature it MUST return `enabled: false` immediately and MUST NOT evaluate its rules. For an enabled feature it MUST evaluate rules in array order and stop at the first match. A match MUST return `enabled: true` and the feature's payload if present. If no rule matches, it MUST return `enabled: false`. A false result MUST omit the payload.

#### Scenario: Disabled feature short-circuits
- **WHEN** a disabled feature has a payload and rules that would match
- **THEN** evaluation returns its id, `enabled: false`, and `FEATURE_DISABLED`, omits the payload, and evaluates no rules

#### Scenario: First matching rule wins
- **WHEN** an enabled feature has a non-matching rule followed by two matching rules
- **THEN** evaluation stops at the first matching rule, returns `enabled: true` and `RULE_MATCH` with the feature's payload if present, and does not evaluate the last rule

#### Scenario: No matching rules
- **WHEN** an enabled feature has no rules or every rule fails to match
- **THEN** evaluation returns its id, `enabled: false`, and `NO_RULE_MATCH` and omits the payload

#### Scenario: No feature payload
- **WHEN** an enabled feature has a matching rule and no configured payload
- **THEN** evaluation returns `enabled: true` and `RULE_MATCH` and omits the payload

#### Scenario: Unknown feature id
- **WHEN** the requested feature id is absent from the loaded payload
- **THEN** evaluation returns the requested id, `enabled: false`, and `FEATURE_NOT_FOUND`

#### Scenario: Repeated evaluations
- **WHEN** the same feature is evaluated twice against the same loaded payload and context
- **THEN** both invocations return the same result

### Requirement: Evaluation reports a reason without throwing
Every evaluation result MUST include a `reason` from `FEATURE_NOT_FOUND`, `FEATURE_DISABLED`, `FEATURE_ENABLED`, `RULE_MATCH`, `NO_RULE_MATCH`, and `ERROR`. Evaluation MUST return a result even when an exception occurs. `FEATURE_ENABLED` is reserved for a future outcome that enables a feature independently of a rule match.

#### Scenario: Evaluation encounters an exception
- **WHEN** evaluation encounters an exception while evaluating a feature
- **THEN** evaluation returns the requested id, `enabled: false`, and `ERROR` and omits the payload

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
- **THEN** the rule matches and evaluation returns `enabled: true` and `RULE_MATCH` with the feature payload if present and no `variantKey`

### Requirement: Conditions match context attributes
Conditions MUST read the named attribute from the named context type using exact, own-key lookup. A missing context type or attribute MUST fail any condition. `exists` MUST match any present JSON value. Equality and membership operators MUST compare scalar values by type and value. Text operators MUST use case-sensitive string matching. Ordering operators MUST compare numbers. Text and numeric ordering operators MUST fail for attributes of other types.

#### Scenario: Missing attribute
- **WHEN** the context type or attribute is missing
- **THEN** its condition fails, including for `exists`, `neq`, and `notIn`

#### Scenario: Present null
- **WHEN** an attribute exists with the value null
- **THEN** `exists` matches and equality and membership operators fail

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

## REMOVED Requirements

### Requirement: Evaluation does not produce a result

**Reason** The loaded engine now evaluates feature rules and returns results.
**Migration** Use the existing evaluation method and handle its result for known features.
