# Tasks

## 1. Payload contract and loading

- [x] 1.1 Update the shared schema and TypeScript payload types for `contextFields`, condition `field`, and `bucket.field`. Update shared schema fixtures and check acceptance of the new shape and rejection of legacy selectors and malformed declarations.
- [x] 1.2 Add registry id uniqueness validation and retain a per-payload registry. Verify that loading rejects duplicate ids even when their types differ and accepts an empty registry.

## 2. Context validation and conditions

- [x] 2.1 Update the TypeScript evaluation entry points to validate the flat context and normalize the timestamp. Add coverage for explicit zero, clock default, invalid times, undeclared and wrong-type properties, and invalid contexts on disabled features. Verify error and explanation parity.
- [x] 2.2 Use shared field lookup for feature rule and segment conditions. Migrate shared evaluation fixtures and verify optional, inherited, and falsy values, operator behavior, and the exclusion of top-level time from lookup.

## 3. Bucketing and integration

- [x] 3.1 Apply `bucket.field` in rollout and variant allocation. Verify shared cases for identifier defaults, explicit string, number, and boolean custom fields, missing selected fields, and zero and full rollout. Verify the shared SHA-1 vectors and trace buckets.
- [x] 3.2 Update repository intent documentation for the flat context and registry. Verify TypeScript with `npm test` from `implementations/typescript` and run the same shared fixtures against any other implementations present.
