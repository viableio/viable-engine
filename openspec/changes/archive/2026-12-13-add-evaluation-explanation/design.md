# Design

## Context

The TypeScript engine looks up a feature and stops at the first rule whose conditions and segments match. Rollout and variant selection use separate SHA-1 fractions. The result carries the effective payload when enabled. See [proposal.md](proposal.md) for the motivation.

## Goals / Non-Goals

**Goals**

- Keep the decision and its explanation on one evaluation path.
- Capture the exact fractions consumed by that path for display as percentages.

**Non-Goals**

- Condition-level and segment-rule traces.
- Changes to the loaded payload format or bucket algorithms.

## Decisions

- Use an optional trace accumulator in the shared decision path. Capture the feature, rule index and match outcome as the decision visits each rule, including which rule it selects. This preserves the order of context reads and the short-circuit behavior of ordinary evaluation. Running two independent passes would repeat context reads and could produce inconsistent results.
- Complete the explanation after the decision returns. For a known feature and valid context, check each remaining rule with the existing matcher and no additional rollout or variant decisions. Record the rule that actually controlled rollout by array position. Preserve the existing error outcome for reads that fail during the decision. If a diagnostic match throws, record a null match for that entry and continue.
- Capture each bucket from the fraction already computed for its respective decision. Multiply it by 100 for the explanation and keep all existing comparisons in fraction units. Computing extra hashes at rollout endpoints would produce values that were never used in the decision.
- Extend shared evaluation fixtures with an optional expected explanation. Assert the original evaluation result and the full explanation against the same inputs. Keep cases involving throwing JavaScript getters in TypeScript unit tests because shared JSON cannot represent them.

## Risks / Trade-offs

- Explanation work grows with the number of feature rules and their segment references. Only callers invoking `explain` incur the full trace traversal.
- Bucket reporting exposes precision near allocation boundaries. Using the same fractions for decisions and reports keeps the two consistent.

## Migration Plan

The method is additive. Existing callers continue to use `evaluate`. Callers can adopt `explain` individually after deployment.
