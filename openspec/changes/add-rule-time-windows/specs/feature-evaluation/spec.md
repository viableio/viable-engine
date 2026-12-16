# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Evaluation context carries request fields
An evaluation context MUST be an object with optional `identifier` (string), `currentTime` (integer Unix epoch milliseconds, null, or undefined), and `properties` (object of custom field values). Evaluation MUST reject an invalid context with `enabled: false` and `ERROR`.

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

### Requirement: Omitted request time uses the evaluation clock
Evaluation MUST resolve a null, undefined, or omitted `currentTime` from the evaluating runtime's current Unix epoch milliseconds once per invocation. A supplied valid timestamp MUST be used as-is. The same resolved timestamp MUST be used for all rule windows, including in explanation traces. Request time MUST remain outside condition field lookup and bucketing.

#### Scenario: Local and remote defaults
- **WHEN** time is null, undefined, or omitted from a request
- **THEN** remote evaluation uses the server clock and local evaluation uses the SDK runtime clock

#### Scenario: Request metadata is outside field lookup
- **WHEN** a condition uses `field: "currentTime"` and the request provides time but has no custom property with that id
- **THEN** the condition treats the field as missing
