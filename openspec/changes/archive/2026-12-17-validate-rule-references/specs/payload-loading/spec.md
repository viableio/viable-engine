# Spec Delta

## ADDED Requirements

### Requirement: Condition validation failures identify their location
When a condition fails payload validation, load MUST reject the document and report a diagnostic identifying the containing feature and rule or the containing segment, the condition position, and the reason. For a list entry failure, the diagnostic MUST identify the missing segment ID or incompatible entry position.

#### Scenario: Invalid condition in a feature rule
- **WHEN** a rule contains a segment condition with an unresolved ID
- **THEN** load fails and identifies the feature, rule, condition position, and unresolved ID

#### Scenario: Invalid condition in a segment
- **WHEN** a segment contains a context condition with an undeclared field or an incompatible operator or operand
- **THEN** load fails and identifies the segment, condition position, and reason

#### Scenario: Presence value fails structural validation
- **WHEN** a feature rule or segment presence condition supplies a value
- **THEN** load fails and identifies the condition location and the requirement to omit the value
