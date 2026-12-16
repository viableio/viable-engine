# Feature evaluation delta

## ADDED Requirements

### Requirement: Datetime context values are epoch milliseconds
A supplied `datetime` property MUST be a number representing Unix epoch milliseconds and an integer from −9007199254740991 through 9007199254740991, inclusive. An invalid value MUST invalidate the context before rule matching. A bucket using a valid datetime field MUST use the existing numeric bucket representation.

#### Scenario: Valid epoch timestamps
- **WHEN** a declared datetime property is zero or a signed integer within the allowed range
- **THEN** the context is valid

#### Scenario: Invalid supplied timestamp
- **WHEN** a datetime property is supplied as a date string, null, a fractional number, a non-finite number, or an integer outside the safe range
- **THEN** evaluation returns `enabled: false` with `ERROR` even if the property is unused

#### Scenario: Datetime used for bucketing
- **WHEN** a datetime field and a number field carry the same numeric value and are each used for bucketing with otherwise identical hash inputs
- **THEN** they produce the same bucket

### Requirement: Datetime conditions compare timestamps
Feature rule and segment conditions on datetime properties MUST use numeric equality, inequality, and ordering for comparison operators. Presence operators MUST test whether the property was supplied. When the property is omitted, only `notExists` MUST match.

#### Scenario: Equality boundary
- **WHEN** a datetime property and operand have equal timestamps
- **THEN** `eq`, `lte`, and `gte` match, and `neq`, `lt`, and `gt` fail

#### Scenario: Earlier or later timestamp
- **WHEN** a datetime property is earlier or later than the operand
- **THEN** `neq` matches, `eq` fails, and only the ordering operators for that direction match

#### Scenario: Presence at the epoch
- **WHEN** the datetime property is supplied with value zero
- **THEN** `exists` matches and `notExists` fails

#### Scenario: Omitted datetime
- **WHEN** the datetime property is omitted
- **THEN** only `notExists` matches
