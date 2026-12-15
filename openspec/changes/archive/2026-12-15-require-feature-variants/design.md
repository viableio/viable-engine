# Design

## Context

See [proposal.md](proposal.md). Today the TypeScript loader combines JSON Schema shape checks with semantic validation for weight totals and unique IDs. The evaluator and explanation share a decision path, including trace fields for hashes computed during evaluation.

## Goals / Non-Goals

Use one assignment path for all eligible flags and preserve deterministic allocation for existing valid multivariant configurations. Scope the change to the evaluator, its payload contract, and shared test data. Payload production and storage remain in the main Viable app.

## Decisions

- Use the shared JSON Schema to require a non-empty variants array, reject feature-level payloads, and allow explicit null variant IDs. Enforce the 10000 total in existing semantic validation, where the sum can be checked consistently for arrays of any length. Preserve per-feature ID uniqueness, treating null as one distinct admissible ID.
- Keep first-match and rollout precedence. A sole variant bypasses variant hashing with either a valid or invalid bucket value. Partial rollout still needs its own hash. Multiple variants reuse the existing bucket lookup and SHA-1 allocation in array order, and an unusable bucket value returns the existing `BUCKET_VALUE_INVALID` result.
- Keep the existing result mapping from variant ID to `variantKey`, widening it to carry explicit null. Copy the selected variant's object payload as before. An absent or null variant payload yields an omitted result payload.
- Use the shared evaluator decision for `evaluate` and `explain`. The explanation reports `variantAllocationBucket` only when allocation computes one.

## Risks / Trade-offs

The input contract rejects old payloads that omit variants, supply an empty list, or carry feature-level payloads. Result consumers that branch on `VARIANT_MATCH`, assume a present key is always a string, or depend on a single-variant trace bucket need coordinated updates.

## Migration Plan

Represent an old standard flag with one variant, ID null, weight 10000, and its former feature payload if present. For a multivariant flag, keep variant order, weights, and existing IDs. Move the former feature payload into variants whose null or missing payload previously inherited it. Update result consumers to handle `RULE_MATCH` and a nullable `variantKey` as part of the same rollout.
