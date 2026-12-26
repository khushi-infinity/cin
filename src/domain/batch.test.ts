import { describe, expect, it } from "vitest";
import { countIdentifiers, normalizeLine, validateBatch } from "./batch";

const check = (text: string) => validateBatch({ text, currentYear: 2026 });

describe("normalizeLine", () => {
  it("trims surrounding whitespace and uppercases ASCII letters only", () => {
    expect(normalizeLine("  ab Kıß–１２  ")).toBe("AB Kıß–１２");
  });
});

describe("validateBatch", () => {
  it("counts the same nonblank source lines shown in the live input count", () => {
    const input = "\r\n abc-0007 \n\u00a0\rabc-0007\rgarbage";
    const result = check(input);
    expect(countIdentifiers(input)).toBe(3);
    expect(result).toMatchObject({ status: "processed", ignoredBlankLines: 2 });
    if (result.status === "processed") expect(result.rows).toHaveLength(countIdentifiers(input));
  });

  it("preserves source lines, raw input, duplicate order, and verification status", () => {
    const result = check(" u12345mh2020ptc000005 \r\n\r\naaa-0025\rAAA-0025\n");
    expect(result).toMatchObject({
      status: "processed",
      ignoredBlankLines: 2,
      rows: [
        { lineNumber: 1, raw: " u12345mh2020ptc000005 ", normalized: "U12345MH2020PTC000005", kind: "CIN", registryVerification: "not_checked" },
        { lineNumber: 3, raw: "aaa-0025", normalized: "AAA-0025", kind: "LLPIN", registryVerification: "not_checked" },
        { lineNumber: 4, raw: "AAA-0025", normalized: "AAA-0025", kind: "LLPIN", registryVerification: "not_checked" },
      ],
    });
  });

  it("processes mixed results and leaves ambiguous or malformed text unchanged after normalization", () => {
    const result = check("X12345MH20A0PTC12B456\nABC1234\nABC1234-\nABC–1234\nABC-1234, DEF-5678\nU12345MH2020PTC12345\nAAA-0025");
    expect(result).toMatchObject({
      status: "processed",
      rows: [
        { candidateKind: "CIN", errors: [{ code: "CIN_LISTING_CODE" }, { code: "CIN_YEAR_DIGITS" }, { code: "CIN_REGISTRATION_NUMBER" }] },
        { normalized: "ABC1234", candidateKind: "LLPIN", errors: [{ code: "LLPIN_HYPHEN", suggestion: "ABC-1234" }] },
        { normalized: "ABC1234-", candidateKind: "LLPIN", errors: [{ code: "LLPIN_HYPHEN" }] },
        { normalized: "ABC–1234", candidateKind: "LLPIN", errors: [{ code: "LLPIN_HYPHEN" }] },
        { candidateKind: null, errors: [{ code: "UNRECOGNIZED_IDENTIFIER_FORMAT" }] },
        { candidateKind: "CIN", errors: [{ code: "CIN_LENGTH" }] },
        { format: "valid", kind: "LLPIN", registryVerification: "not_checked" },
      ],
    });
  });

  it("rejects whitespace-only input", () => {
    expect(check(" \r\n \t")).toMatchObject({ status: "rejected", error: { code: "EMPTY_BATCH" } });
  });

  it("keeps an internal space and an en dash as distinct separator errors", () => {
    expect(check("AB1 1234\nABC–12B4")).toMatchObject({
      status: "processed",
      rows: [
        { normalized: "AB1 1234", errors: [{ code: "LLPIN_PREFIX" }, { code: "LLPIN_HYPHEN" }] },
        { normalized: "ABC–12B4", errors: [{ code: "LLPIN_HYPHEN" }, { code: "LLPIN_SERIAL" }] },
      ],
    });
  });

  it("accepts exactly 1,000 rows and rejects 1,001 without truncation", () => {
    const lines = Array<string>(1_000).fill("AAA-0025").join("\n");
    const result = check(lines);
    expect(result.status).toBe("processed");
    if (result.status === "processed") expect(result.rows).toHaveLength(1_000);
    expect(check(`${lines}\nAAA-0025`)).toMatchObject({ status: "rejected", error: { code: "TOO_MANY_IDENTIFIERS" } });
  });

  it("measures the size limit in UTF-8 bytes", () => {
    const atLimit = "é".repeat(32_768);
    expect(check(atLimit)).toMatchObject({ status: "processed" });
    expect(check(`${atLimit}a`)).toMatchObject({ status: "rejected", error: { code: "BATCH_TOO_LARGE" } });
  });

  it("rejects an invalid caller-supplied current year", () => {
    expect(() => validateBatch({ text: "AAA-0025", currentYear: NaN })).toThrow(RangeError);
  });
});
