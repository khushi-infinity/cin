import type { CodeLookup, IdentifierKind, RowResult } from "./domain/types";

export function identifierKind(row: RowResult): IdentifierKind | null {
  return row.format === "valid" ? row.kind : row.candidateKind;
}

export function codeLabel(value: CodeLookup): string {
  return value.status === "recognized" ? value.label : `Unrecognized code (${value.code})`;
}

export function identifierPreview(value: string): string {
  if (value.length <= 64) return value;
  const characters = Array.from(value);
  return characters.length > 64 ? `${characters.slice(0, 64).join("")}…` : value;
}

export function rowMetadata(row: RowResult) {
  if (row.format === "invalid") {
    return { listing: "—", state: "—", year: "—", companyType: "—" };
  }
  if (row.kind === "LLPIN") {
    return {
      listing: "Not encoded in LLPIN",
      state: "Not encoded in LLPIN",
      year: "Not encoded in LLPIN",
      companyType: "Not applicable",
    };
  }
  return {
    listing: row.metadata.listing.value === "listed" ? "Listed" : "Unlisted",
    state: codeLabel(row.metadata.jurisdiction),
    year: String(row.metadata.incorporationYear).padStart(4, "0"),
    companyType: codeLabel(row.metadata.companyType),
  };
}

export function rowWarnings(row: RowResult) {
  return row.format === "valid" && row.kind === "CIN" ? row.warnings : [];
}

function csvCell(value: string | number): string {
  const text = String(value);
  // Force text for formula-like values, including those with leading whitespace.
  const safe = /^[\s\u200b\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resultsCsv(rows: readonly RowResult[]): string {
  const header = [
    "Source line", "Original input", "Normalized identifier", "Identifier type",
    "Format", "Encoded listing", "Encoded state / UT", "Encoded incorporation year",
    "Encoded company classification", "MCA registration", "Validation details",
  ];
  const records = rows.map((row) => {
    const metadata = rowMetadata(row);
    const issues = row.format === "invalid" ? row.errors : rowWarnings(row);
    return [
      row.lineNumber, row.raw, row.normalized, identifierKind(row) ?? "Unknown",
      row.format === "valid" ? "Format valid" : "Invalid format",
      ...Object.values(metadata), "Not checked",
      issues.map((issue) => issue.suggestion ? `${issue.message} Suggested input: ${issue.suggestion}` : issue.message).join(" | "),
    ];
  });
  return [header, ...records].map((record) => record.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function downloadResults(rows: readonly RowResult[]): void {
  const url = URL.createObjectURL(new Blob(["\uFEFF", resultsCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "identifier-check-results.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
