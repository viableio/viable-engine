# Spec Delta

## MODIFIED Requirements

### Requirement: Invalid document does not load
Load MUST fail for a document the rules-payload checks reject, and MUST NOT produce a loaded payload.

#### Scenario: Schema rejects the document
- **WHEN** load is given a document the shared schema rejects
- **THEN** load fails and produces no loaded payload

#### Scenario: Collection rules fail
- **WHEN** load is given a document whose ids are not unique within a collection, or whose non-empty variant array has weights that do not sum to 10000
- **THEN** load fails and produces no loaded payload

#### Scenario: Pinned variant reference fails
- **WHEN** load is given a document with a pin that does not resolve to a variant of the rule's feature
- **THEN** load fails and produces no loaded payload
