# payload-loading Specification

## Purpose

Loads one rules payload and retains the validated document so later evaluations share that same load.

## Requirements

### Requirement: Load accepts one rules document
Load MUST accept one rules payload as a JSON value. It MUST NOT read a file and MUST NOT fetch the document.

#### Scenario: Parsed document
- **WHEN** the caller supplies a rules payload as a JSON value
- **THEN** load uses that value as its document and does not read a file

#### Scenario: JSON text
- **WHEN** the supplied value is a string of JSON text
- **THEN** load fails and produces no loaded payload

### Requirement: Valid document loads
Load MUST succeed for a document the rules-payload checks accept, and the loaded payload MUST provide that retained document.

#### Scenario: Complete document
- **WHEN** load is given a document the rules-payload checks accept, with environment id `prod`
- **THEN** load succeeds and the loaded payload provides a document whose environment id is `prod`

#### Scenario: Empty segments and features
- **WHEN** load is given a document the rules-payload checks accept whose `segments` and `features` arrays are empty
- **THEN** load succeeds and the loaded payload provides those empty arrays

### Requirement: Invalid document does not load
Load MUST fail for a document the rules-payload checks reject, and MUST NOT produce a loaded payload. The evaluation engine MUST only be constructed through the validated load path.

#### Scenario: Schema rejects the document
- **WHEN** load is given a document the shared schema rejects
- **THEN** load fails and produces no loaded payload

#### Scenario: Collection rules fail
- **WHEN** load is given a document whose ids are not unique within a collection, or whose non-empty variant array has weights that do not sum to 10000
- **THEN** load fails and produces no loaded payload

#### Scenario: Pinned variant reference fails
- **WHEN** load is given a document with a pin that does not resolve to a variant of the rule's feature
- **THEN** load fails and produces no loaded payload

### Requirement: Retained document stays fixed
After a successful load, the document the loaded payload provides MUST stay the document accepted at load time.

#### Scenario: Caller changes the input
- **WHEN** a valid document is loaded and the caller then changes that input
- **THEN** the loaded payload still provides the document accepted at load time

#### Scenario: Caller tries to change the retained document
- **WHEN** a caller attempts to modify the loaded document, including nested objects and arrays
- **THEN** the document remains unchanged and subsequent evaluations use the accepted payload

#### Scenario: Two loads
- **WHEN** two different valid documents are loaded
- **THEN** each loaded payload provides its own document

### Requirement: One load serves multiple evaluations
A loaded payload MUST support more than one evaluation, and those evaluations MUST use that same load. Load itself MUST NOT return an evaluation result.

#### Scenario: Two evaluations
- **WHEN** a payload is loaded once and evaluation is invoked twice against that load
- **THEN** both invocations use that same loaded payload

#### Scenario: Load does not evaluate
- **WHEN** a valid document is loaded
- **THEN** load returns the loaded payload and no `enabled` value, `payload`, or `variantId`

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

### Requirement: Payload validation exposes structured issues
Load MUST reject an invalid payload with a typed payload validation error containing a non-empty list of issues. Each issue MUST contain a stable machine-readable code, a JSON Pointer path into the supplied document (empty string for the root), and a human-readable message. Missing and additional properties use their property path. Consumers MUST be able to inspect the code and path independently of the message. Structural validation runs before semantic validation.
