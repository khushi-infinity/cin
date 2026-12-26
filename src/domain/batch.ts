import { assertCurrentYear, validateCin } from "./cin";
import { validateLlpin } from "./llpin";
import type { BatchInput, BatchResult, IdentifierKind, RowResult } from "./types";

export const batchLimits = { bytes: 64 * 1024, identifiers: 1_000 } as const;
const lineBreak = /\r\n|\n|\r/;

export function normalizeLine(raw: string): string {
  return raw.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase());
}

export function countIdentifiers(text: string): number {
  return text.split(lineBreak).reduce((count, line) => count + Number(line.trim() !== ""), 0);
}

function detectCandidate(value: string): IdentifierKind | null {
  // Even two UTF-16 units per character cannot bring longer input into range.
  if (value.length > 46) return null;
  const characters = [...value];

  if (characters.length >= 6 && characters.length <= 10) {
    const separator = characters[3] ?? "";
    if (separator === "-" || /^[A-Z]{2,4}-/.test(value)) return "LLPIN";
    const hasSeparatorAtPositionFour = /[^A-Z0-9]/.test(separator);
    const hasLetterPrefixOrDigitSuffix = /^[A-Z]{3}/.test(value) || /[0-9]{4}$/.test(value);
    const hasMostlyAlignedFields =
      characters.slice(0, 3).filter((character) => /[A-Z]/.test(character)).length >= 2 &&
      characters.slice(4).filter((character) => /[0-9]/.test(character)).length >= 3;
    if (
      characters.length === 8 &&
      hasSeparatorAtPositionFour &&
      (hasLetterPrefixOrDigitSuffix || hasMostlyAlignedFields)
    ) return "LLPIN";
    if (/^[A-Z]{3}.?[0-9]{3,6}$/u.test(value)) return "LLPIN";
    if (value.includes("-") && /^[A-Z]{3}[0-9]{4}$/.test(value.replace("-", ""))) return "LLPIN";
  }

  if (characters.length >= 19 && characters.length <= 23) {
    // Require evidence of both letter and digit fields. Digit-heavy segments
    // still point to a CIN when more than one segment contains a typo.
    const stateField = characters.slice(6, 8).join("");
    const classField = characters.slice(12, 15).join("");
    const letterFields = [/^[LU]/.test(value), /^[A-Z]{2}$/.test(stateField), /^[A-Z]{3}$/.test(classField)];
    const digitSegments = [
      characters.slice(1, 6),
      characters.slice(8, 12),
      characters.slice(-6),
    ];
    const digitFields = digitSegments.filter((segment) =>
      segment.filter((character) => /[0-9]/.test(character)).length >= segment.length - 1,
    );
    if (digitFields.length >= 2 && /[A-Z]/.test(value)) return "CIN";
    if (digitFields.length === 1 && letterFields.filter(Boolean).length >= 2) return "CIN";
  }

  return null;
}

export function validateBatch({ text, currentYear }: BatchInput): BatchResult {
  assertCurrentYear(currentYear);
  if (text.length > batchLimits.bytes || new TextEncoder().encode(text).byteLength > batchLimits.bytes) {
    return { status: "rejected", error: { code: "BATCH_TOO_LARGE", message: "The pasted text exceeds 64 KiB. Split it into smaller batches." } };
  }

  const lines = text.split(lineBreak);
  const entries = lines.flatMap((raw, index) => {
    const normalized = normalizeLine(raw);
    return normalized === "" ? [] : [{ raw, normalized, lineNumber: index + 1 }];
  });

  if (entries.length === 0) {
    return { status: "rejected", error: { code: "EMPTY_BATCH", message: "Paste at least one CIN or LLPIN, one per line." } };
  }
  if (entries.length > batchLimits.identifiers) {
    return { status: "rejected", error: { code: "TOO_MANY_IDENTIFIERS", message: "Enter at most 1,000 nonblank lines per batch." } };
  }

  const rows = entries.map((entry): RowResult => {
    const context = { ...entry, registryVerification: "not_checked" as const };
    switch (detectCandidate(entry.normalized)) {
      case "CIN":
        return { ...context, ...validateCin(entry.normalized, currentYear) };
      case "LLPIN":
        return { ...context, ...validateLlpin(entry.normalized) };
      default:
        return {
          ...context,
          format: "invalid",
          candidateKind: null,
          errors: [{
            code: "UNRECOGNIZED_IDENTIFIER_FORMAT",
            message: "Expected one 21-character CIN or an LLPIN in the form AAA-1234 on this line.",
          }],
        };
    }
  });

  return { status: "processed", rows, ignoredBlankLines: lines.length - entries.length };
}
