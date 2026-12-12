import type { RulesDocument } from "./payload.ts";
import { isValidPayload, schemaErrors } from "./validate.ts";
import type { EvaluationContext, EvaluationResult } from "./evaluate.ts";

export class EvaluationEngine {
  readonly document: RulesDocument;

  constructor(document: RulesDocument) {
    this.document = document;
  }

  evaluate(
    featureId: string,
    context: EvaluationContext,
  ): EvaluationResult {
    throw new Error("Evaluation is not implemented");
  }
}

export function createEngine(document: unknown): EvaluationEngine {
  if (isValidPayload(document) !== true) {
    throw new Error(schemaErrors(document));
  }

  return new EvaluationEngine(structuredClone(document) as RulesDocument);
}
