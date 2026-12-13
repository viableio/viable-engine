# Proposal

## Why

SDK and remote callers need to see how a context matches a feature's rules and where it lands in the rollout and variant allocation ranges. The current evaluation result reports the final decision and reason without that detail.

## What Changes

- Add `EvaluationEngine.explain(featureId, context)` returning an `EvaluationExplanation` with the effective evaluation result, including the selected payload when present.
- Report each feature rule's match and selection status in payload order.
- Report the calculated rollout and variant allocation bucket percentages when the decision computes them.

## Capabilities

### New Capabilities

### Modified Capabilities

- `feature-evaluation` gains a diagnostic API for explaining an evaluation of a loaded feature.

## Impact

The TypeScript reference engine gains a public method and result type. Shared evaluation fixtures define the same explanation behavior for future language implementations. The loaded payload schema stays compatible.
