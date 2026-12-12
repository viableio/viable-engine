# Spec Delta

## MODIFIED Requirements

### Requirement: Feature rules match all conditions
A feature rule MUST match exactly when every condition in its `conditions` array matches and either its `segments` array is empty or at least one referenced segment applies to the context. An empty conditions array MUST match. An undefined segment reference MUST NOT apply. Evaluation MUST omit `variantKey`.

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

## ADDED Requirements

### Requirement: Segment rules determine membership
A segment MUST apply when at least one of its rules matches. A segment rule MUST match when all of its conditions match using the same condition semantics as feature rules. A segment with no rules MUST NOT apply, and a segment rule with no conditions MUST match.

#### Scenario: No rules
- **WHEN** a segment has no rules
- **THEN** the segment does not apply

#### Scenario: Any rule matches
- **WHEN** a segment has multiple rules and at least one rule has all conditions match
- **THEN** the segment applies

#### Scenario: No rule matches
- **WHEN** every segment rule has at least one failing condition
- **THEN** the segment does not apply

#### Scenario: Empty conditions
- **WHEN** a segment has a rule with no conditions
- **THEN** that rule matches and the segment applies

#### Scenario: Missing or mismatched attribute
- **WHEN** a segment rule condition names a missing attribute or fails under the existing condition semantics
- **THEN** that rule does not match
