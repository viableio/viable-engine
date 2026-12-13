# Spec Delta

## ADDED Requirements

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
