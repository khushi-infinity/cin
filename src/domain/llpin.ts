import type { ErrorCode, Issue, LlpinResult } from "./types";

/** Validates a normalized candidate with the separator in its displayed position. */
export function validateLlpin(value: string): LlpinResult {
  const characters = [...value];
  if (characters.length === 7 && /^[A-Z]{3}[0-9]{4}$/u.test(value)) {
    return {
      format: "invalid",
      candidateKind: "LLPIN",
      errors: [{
        code: "LLPIN_HYPHEN",
        positions: [4, 4],
        message: "Insert an ASCII hyphen after the first three letters.",
        suggestion: `${value.slice(0, 3)}-${value.slice(3)}`,
      }],
    };
  }
  if (characters.length !== 8) {
    return {
      format: "invalid",
      candidateKind: "LLPIN",
      errors: [{ code: "LLPIN_LENGTH", message: `An LLPIN must contain 8 characters including the hyphen. Found ${characters.length}.` }],
    };
  }

  const hyphenError: Issue<"LLPIN_HYPHEN"> = {
    code: "LLPIN_HYPHEN",
    positions: [4, 4],
    message: "Position 4 must be an ASCII hyphen (-).",
  };
  const hasHyphenAtPositionFour = characters[3] === "-";
  // A moved hyphen can shift the adjacent fields, making their positions unreliable.
  if (!hasHyphenAtPositionFour && value.includes("-")) {
    return { format: "invalid", candidateKind: "LLPIN", errors: [hyphenError] };
  }

  const errors: Issue<ErrorCode>[] = [];
  if (/[^A-Z]/.test(characters.slice(0, 3).join(""))) {
    errors.push({ code: "LLPIN_PREFIX", positions: [1, 3], message: "Positions 1–3 must contain three letters (A–Z)." });
  }
  if (!hasHyphenAtPositionFour) errors.push(hyphenError);
  if (/[^0-9]/.test(characters.slice(4).join(""))) {
    errors.push({ code: "LLPIN_SERIAL", positions: [5, 8], message: "Positions 5–8 must contain four digits (0–9)." });
  }
  const [firstError, ...additionalErrors] = errors;
  if (firstError) {
    return { format: "invalid", candidateKind: "LLPIN", errors: [firstError, ...additionalErrors] };
  }

  return {
    format: "valid",
    kind: "LLPIN",
    metadata: {
      listing: "not_encoded",
      jurisdiction: "not_encoded",
      incorporationYear: "not_encoded",
      companyType: "not_applicable",
    },
  };
}
