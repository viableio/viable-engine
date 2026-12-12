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
An evaluation context MUST map each key to one attribute object. Each attribute value MUST be a JSON value: string, number, boolean, null, array, or object. A key that starts with `_` MUST be accepted.

#### Scenario: Two context types
- **WHEN** the context maps `user` and `company` to attribute objects
- **THEN** the context is valid

#### Scenario: JSON attribute values
- **WHEN** an attribute object contains a string, a number, a boolean, null, an array, and an object
- **THEN** the context is valid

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
