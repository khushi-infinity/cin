export type IdentifierKind = "CIN" | "LLPIN";

export type ErrorCode =
  | "EMPTY_BATCH"
  | "BATCH_TOO_LARGE"
  | "TOO_MANY_IDENTIFIERS"
  | "UNRECOGNIZED_IDENTIFIER_FORMAT"
  | "CIN_LENGTH"
  | "CIN_LISTING_CODE"
  | "CIN_INDUSTRY_CODE"
  | "CIN_JURISDICTION_CODE"
  | "CIN_YEAR_DIGITS"
  | "CIN_YEAR_ZERO"
  | "CIN_YEAR_FUTURE"
  | "CIN_COMPANY_TYPE_CODE"
  | "CIN_REGISTRATION_NUMBER"
  | "LLPIN_LENGTH"
  | "LLPIN_PREFIX"
  | "LLPIN_HYPHEN"
  | "LLPIN_SERIAL";

export type WarningCode = "UNKNOWN_JURISDICTION_CODE" | "UNKNOWN_COMPANY_TYPE_CODE";

export type Issue<Code extends ErrorCode | WarningCode> = {
  code: Code;
  message: string;
  positions?: readonly [start: number, end: number]; // 1-based, inclusive code points in normalized input
  suggestion?: string;
};

export type CodeLookup =
  | { status: "recognized"; code: string; label: string }
  | { status: "unrecognized"; code: string };

export type CinMetadata = {
  listing: { code: "L"; value: "listed" } | { code: "U"; value: "unlisted" };
  industryCode: string;
  jurisdiction: CodeLookup;
  incorporationYear: number;
  companyType: CodeLookup;
  registrationNumber: string;
};

export type LlpinMetadata = {
  listing: "not_encoded";
  jurisdiction: "not_encoded";
  incorporationYear: "not_encoded";
  companyType: "not_applicable";
};

export type InvalidIdentifier<Kind extends IdentifierKind | null = IdentifierKind | null> = {
  format: "invalid";
  candidateKind: Kind;
  errors: readonly [Issue<ErrorCode>, ...Issue<ErrorCode>[]];
};

export type CinResult =
  | InvalidIdentifier<"CIN">
  | { format: "valid"; kind: "CIN"; metadata: CinMetadata; warnings: readonly Issue<WarningCode>[] };

export type LlpinResult =
  | InvalidIdentifier<"LLPIN">
  | { format: "valid"; kind: "LLPIN"; metadata: LlpinMetadata };

export type RowResult = (CinResult | LlpinResult | InvalidIdentifier<null>) & {
  lineNumber: number;
  raw: string;
  normalized: string;
  registryVerification: "not_checked";
};

export type BatchInput = { text: string; currentYear: number };

export type BatchResult =
  | { status: "processed"; rows: readonly RowResult[]; ignoredBlankLines: number }
  | { status: "rejected"; error: Issue<"EMPTY_BATCH" | "BATCH_TOO_LARGE" | "TOO_MANY_IDENTIFIERS"> };
