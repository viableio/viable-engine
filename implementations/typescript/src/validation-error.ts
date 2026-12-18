export const PayloadValidationCode = {
  REQUIRED_PROPERTY: "REQUIRED_PROPERTY",
  UNKNOWN_PROPERTY: "UNKNOWN_PROPERTY",
  INVALID_TYPE: "INVALID_TYPE",
  INVALID_VALUE: "INVALID_VALUE",
  OUT_OF_RANGE: "OUT_OF_RANGE",
  INVALID_LENGTH: "INVALID_LENGTH",
  INVALID_FORMAT: "INVALID_FORMAT",
  DUPLICATE_VALUE: "DUPLICATE_VALUE",
  SCHEMA_VIOLATION: "SCHEMA_VIOLATION",
  INVALID_DOCUMENT: "INVALID_DOCUMENT",
  DUPLICATE_ID: "DUPLICATE_ID",
  INVALID_VARIANT_TOTAL: "INVALID_VARIANT_TOTAL",
  UNKNOWN_VARIANT: "UNKNOWN_VARIANT",
  INVALID_BUCKET_FIELD: "INVALID_BUCKET_FIELD",
  UNKNOWN_CONTEXT_FIELD: "UNKNOWN_CONTEXT_FIELD",
  INCOMPATIBLE_OPERATOR: "INCOMPATIBLE_OPERATOR",
  INVALID_OPERAND: "INVALID_OPERAND",
  UNKNOWN_SEGMENT: "UNKNOWN_SEGMENT",
} as const;

export type PayloadValidationCode = (typeof PayloadValidationCode)[keyof typeof PayloadValidationCode];

export type PayloadValidationIssue = {
  readonly code: PayloadValidationCode;
  readonly path: string;
  readonly message: string;
};

export class PayloadValidationError extends Error {
  readonly issues: readonly PayloadValidationIssue[];

  constructor(issues: readonly PayloadValidationIssue[], options?: ErrorOptions) {
    super(issues.map(({ message }) => message).join(", "), options);
    this.name = "PayloadValidationError";
    this.issues = Object.freeze(issues.map((issue) => Object.freeze({ ...issue })));
  }
}
