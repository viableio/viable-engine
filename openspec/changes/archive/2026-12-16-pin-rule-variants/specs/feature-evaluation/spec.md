# Spec Delta

## MODIFIED Requirements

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
After rollout admits the context through an unpinned rule, evaluation MUST select a sole variant directly and MUST compute a variant allocation bucket only when the feature has multiple variants. If the value needed for allocation is missing or ineligible, evaluation MUST return `enabled: false` with `BUCKET_VALUE_INVALID` and omit both payload and `variantKey`.

#### Scenario: Sole variant at full rollout
- **WHEN** the matching rule has full rollout and no pin, the bucket attribute is missing or ineligible, and the feature has one variant
- **THEN** evaluation selects the sole variant and returns `enabled: true` with `RULE_MATCH`

#### Scenario: Multiple variants at full rollout
- **WHEN** the matching rule has full rollout and no pin, the feature has multiple variants, and the bucket attribute is missing
- **THEN** evaluation returns `enabled: false` with `BUCKET_VALUE_INVALID` and omits both payload and `variantKey`

### Requirement: Explanation reports the variant allocation bucket used

The trace MUST include `variantAllocationBucket` when the decision computes a variant bucket and omit the field otherwise. The value MUST equal the integer bucket used in the variant decision.

#### Scenario: Variant is selected after partial rollout

- **WHEN** the context passes a partial rollout and variant selection computes a bucket of 8750
- **THEN** `variantAllocationBucket` is 8750 and `rolloutBucket` reports the separate rollout bucket

#### Scenario: Variant allocation bypasses hashing

- **WHEN** rollout excludes the context, a required allocation bucket value is invalid, a sole variant is assigned with or without a valid bucket value, or a pin assigns the variant
- **THEN** the trace omits `variantAllocationBucket`

## ADDED Requirements

### Requirement: A rule can pin a variant
After rollout admits the context through the first matching rule, evaluation MUST select that rule's pinned variant if the pin is present, regardless of allocation weight. A pin MUST bypass variant bucket lookup and hashing. The selected variant MUST follow the ordinary result contract.

#### Scenario: Internal testers get the pinned variant
- **WHEN** an internal tester matches a full-rollout rule that pins variant B and variant B has zero allocation weight
- **THEN** evaluation returns `enabled: true`, `RULE_MATCH`, `variantKey: "B"`, and B's payload if configured, without a variant allocation bucket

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
- **THEN** evaluation returns `ROLLOUT_EXCLUDED` with no variant key or payload and assigns no variant through later rules

#### Scenario: Partial rollout still requires a bucket value
- **WHEN** the first matching rule pins a variant and its partial rollout requires a bucket value that is missing or ineligible
- **THEN** evaluation returns `BUCKET_VALUE_INVALID` with no variant key or payload

#### Scenario: Null variant ID can be pinned
- **WHEN** the first matching rule has an explicit null pin that resolves to its feature's null-ID variant and rollout admits the context
- **THEN** evaluation returns `variantKey: null` with the selected variant's payload if configured
