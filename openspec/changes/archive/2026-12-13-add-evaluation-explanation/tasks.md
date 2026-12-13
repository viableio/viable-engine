# Tasks

## 1. TypeScript reference

- [x] 1.1 Add `EvaluationExplanation` and `EvaluationEngine.explain(featureId, context)` over the shared decision path. Verify that the existing suite passes and that shared cases assert the same decision fields for both methods, including variant payload selection, payload fallback, unknown features, and invalid contexts.
- [x] 1.2 Capture visited rule results and complete the trace in payload order using the existing matcher. Verify shared cases for segment matching, later matching rules after rollout exclusion, disabled features, and no matching rules. Add a TypeScript test that exercises an unreadable diagnostic rule and checks that the original decision and subsequent trace entries are preserved.
- [x] 1.3 Report rollout and variant allocation percentages from the fractions used by the decision. Verify shared cases for partial rollout admission and exclusion, distinct rollout and variant hashes, zero and full rollout, missing bucket values, and sole-variant assignment without a hash.

## 2. Verification

- [x] 2.1 Run `npm test` from `implementations/typescript` to verify the combined reference behavior, shared fixtures, and existing schema and hashing tests.
