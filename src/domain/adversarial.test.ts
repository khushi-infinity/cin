import { describe, expect, it } from "vitest";
import { validateBatch } from "./batch";
import { validateCin } from "./cin";
import type { ErrorCode, IdentifierKind, WarningCode } from "./types";

// Expectations are fixtures from the README's source-backed layout and batch
// policy. Synthetic identifiers do not imply allotment by the registry.
const year = 2026;
const cin = "U00123MH2020PTC000042";
const llpin = "ABC-0007";
const check = (text: string) => validateBatch({ text, currentYear: year });

function processed(text: string) {
  const result = check(text);
  if (result.status !== "processed") throw new Error(result.error.message);
  return result;
}

describe("source-backed CIN and LLPIN shapes", () => {
  it.each([
    ["U00123MH2020FLC000042", "unlisted", "FLC", "Public limited foreign company incorporated in India"],
    ["U00123MH2020FTC000042", "unlisted", "FTC", "Private limited foreign company incorporated in India"],
    ["U00123MH2020GAP000042", "unlisted", "GAP", "Public guarantee and association company"],
    ["U00123MH2020GAT000042", "unlisted", "GAT", "Private guarantee and association company"],
    ["U00123MH2020GOI000042", "unlisted", "GOI", "Union Government company"],
    ["U00123MH2020NPL000042", "unlisted", "NPL", "Not-for-profit company (Section 8 or legacy Section 25)"],
    ["U00123MH2020OPC000042", "unlisted", "OPC", "One Person Company"],
    ["U00123MH2020PLC000042", "unlisted", "PLC", "Public limited Indian non-government company"],
    ["L00123MH2020PLC000042", "listed", "PLC", "Public limited Indian non-government company"],
    ["U00123MH2020PTC000042", "unlisted", "PTC", "Private limited Indian non-government company"],
    ["U00123MH2020SGC000042", "unlisted", "SGC", "State Government company"],
    ["U00123MH2020ULL000042", "unlisted", "ULL", "Public unlimited-liability company"],
    ["U00123MH2020ULT000042", "unlisted", "ULT", "Private unlimited-liability company"],
  ])("decodes %s as %s / %s", (input, listing, code, label) => {
    expect(processed(input).rows).toMatchObject([{
      format: "valid",
      kind: "CIN",
      registryVerification: "not_checked",
      metadata: {
        listing: { value: listing },
        companyType: { status: "recognized", code, label },
        industryCode: "00123",
        registrationNumber: "000042",
      },
      warnings: [],
    }]);
  });

  it.each(["AAA-0025", llpin, "ZZZ-9999", "AAA-0000"])("validates the shape of %s", (input) => {
    expect(processed(input).rows).toEqual([{
      format: "valid",
      kind: "LLPIN",
      registryVerification: "not_checked",
      lineNumber: 1,
      raw: input,
      normalized: input,
      metadata: {
        listing: "not_encoded",
        incorporationYear: "not_encoded",
        jurisdiction: "not_encoded",
        companyType: "not_applicable",
      },
    }]);
  });

  it.each([
    ["U00123DN2001PTC000042", "DN", "Dadra and Nagar Haveli", 2001],
    ["U00123DD2001PTC000042", "DD", "Daman and Diu", 2001],
    ["U00123OR1900PTC000042", "OR", "Odisha", 1900],
    ["U00123AP2013PTC000042", "AP", "Andhra Pradesh", 2013],
    ["U00123TG2013PTC000042", "TG", "Telangana", 2013],
    ["U00123MH2026PTC000042", "MH", "Maharashtra", 2026],
  ])("decodes the jurisdiction and incorporation year of %s independently", (input, code, label, incorporationYear) => {
    expect(processed(input).rows).toMatchObject([{
      format: "valid",
      metadata: { jurisdiction: { status: "recognized", code, label }, incorporationYear },
      warnings: [],
    }]);
  });

  it.each<{ input: string; warnings: WarningCode[]; unknown: object }>([
    {
      input: "U00123ZZ2020PTC000042",
      warnings: ["UNKNOWN_JURISDICTION_CODE"],
      unknown: { jurisdiction: { status: "unrecognized", code: "ZZ" } },
    },
    {
      input: "U00123MH2020XYZ000042",
      warnings: ["UNKNOWN_COMPANY_TYPE_CODE"],
      unknown: { companyType: { status: "unrecognized", code: "XYZ" } },
    },
    {
      input: "U00123UA2020XYZ000042",
      warnings: ["UNKNOWN_JURISDICTION_CODE", "UNKNOWN_COMPANY_TYPE_CODE"],
      unknown: {
        jurisdiction: { status: "unrecognized", code: "UA" },
        companyType: { status: "unrecognized", code: "XYZ" },
      },
    },
  ])("keeps unknown codes in $input as metadata warnings", ({ input, warnings, unknown }) => {
    expect(processed(input).rows).toMatchObject([{
      format: "valid",
      registryVerification: "not_checked",
      warnings: warnings.map((code) => ({ code })),
      metadata: unknown,
    }]);
  });
});

type InvalidCase = [
  input: string,
  candidateKind: IdentifierKind | null,
  codes: readonly ErrorCode[],
  positions?: readonly number[],
];

describe("malformed and ambiguous inputs", () => {
  it.each<InvalidCase>([
    ["U00123MH2020PTC00004", "CIN", ["CIN_LENGTH"]],
    ["U00123MH2020PTC0000420", "CIN", ["CIN_LENGTH"]],
    ["ABC-007", "LLPIN", ["LLPIN_LENGTH"]],
    ["ABC-00007", "LLPIN", ["LLPIN_LENGTH"]],
    ["U00A23MH2020PTC000042", "CIN", ["CIN_INDUSTRY_CODE"], [2, 6]],
    ["U00123MH20O0PTC000042", "CIN", ["CIN_YEAR_DIGITS"], [9, 12]],
    ["U00123MH2020PTC000O42", "CIN", ["CIN_REGISTRATION_NUMBER"], [16, 21]],
    ["1" + cin.slice(1), "CIN", ["CIN_LISTING_CODE"], [1, 1]],
    ["U00123M12020PTC000042", "CIN", ["CIN_JURISDICTION_CODE"], [7, 8]],
    ["U00123MH2020P1C000042", "CIN", ["CIN_COMPANY_TYPE_CODE"], [13, 15]],
    ["A0C-0007", "LLPIN", ["LLPIN_PREFIX"], [1, 3]],
    ["ABC-00O7", "LLPIN", ["LLPIN_SERIAL"], [5, 8]],
    ["U00123MH0000PTC000042", "CIN", ["CIN_YEAR_ZERO"]],
    ["U00123MH2027PTC000042", "CIN", ["CIN_YEAR_FUTURE"]],
    ["ABC0007", "LLPIN", ["LLPIN_HYPHEN"], [4, 4]],
    ["ABC/0007", "LLPIN", ["LLPIN_HYPHEN"], [4, 4]],
    ["AB-C0007", "LLPIN", ["LLPIN_HYPHEN"], [4, 4]],
    ["ABC‑0007", "LLPIN", ["LLPIN_HYPHEN"], [4, 4]],
    ["ABC 0007", "LLPIN", ["LLPIN_HYPHEN"], [4, 4]],
    ["U00123M 2020PTC000042", "CIN", ["CIN_JURISDICTION_CODE"], [7, 8]],
    ["U00123 MH2020PTC000042", "CIN", ["CIN_LENGTH"]],
    ["ABC-0\u200B07", "LLPIN", ["LLPIN_SERIAL"], [5, 8]],
    ["AKC-0007", "LLPIN", ["LLPIN_PREFIX"], [1, 3]],
    ["ABC-０００７", "LLPIN", ["LLPIN_SERIAL"], [5, 8]],
    ["😀BC-0007", "LLPIN", ["LLPIN_PREFIX"], [1, 3]],
    ["U00123😀H2020PTC000042", "CIN", ["CIN_JURISDICTION_CODE"], [7, 8]],
    ["ABC-00\u00007", "LLPIN", ["LLPIN_SERIAL"], [5, 8]],
    ["A1C/00O7", "LLPIN", ["LLPIN_PREFIX", "LLPIN_HYPHEN", "LLPIN_SERIAL"]],
    ["X00A23M120O0P1C000O42", "CIN", [
      "CIN_LISTING_CODE", "CIN_INDUSTRY_CODE", "CIN_JURISDICTION_CODE",
      "CIN_YEAR_DIGITS", "CIN_COMPANY_TYPE_CODE", "CIN_REGISTRATION_NUMBER",
    ]],
    ["UNRECOGNIZABLELETTERS", null, ["UNRECOGNIZED_IDENTIFIER_FORMAT"]],
    ["123456789012345678901", null, ["UNRECOGNIZED_IDENTIFIER_FORMAT"]],
    ["PLEASE CALL US 123456", null, ["UNRECOGNIZED_IDENTIFIER_FORMAT"]],
    ["ABC-0007, XYZ-0012", null, ["UNRECOGNIZED_IDENTIFIER_FORMAT"]],
  ])("reports the expected diagnostics for %j", (input, candidateKind, codes, positions) => {
    const result = processed(input).rows[0];
    expect(result).toMatchObject({ format: "invalid", candidateKind, registryVerification: "not_checked" });
    if (result?.format !== "invalid") throw new Error("Expected an invalid row");
    expect(result.errors.map(({ code }) => code)).toEqual(codes);
    expect(result.errors.every(({ message }) => message.trim().length > 0)).toBe(true);
    if (positions) expect(result.errors[0].positions).toEqual(positions);
  });

  it("provides the missing-hyphen suggestion without modifying the submitted identifier", () => {
    expect(processed("abc0007").rows).toMatchObject([{
      raw: "abc0007", normalized: "ABC0007", format: "invalid",
      errors: [{ suggestion: "ABC-0007" }],
    }]);
  });

  it.each([NaN, Infinity, 0, 2026.5, 10000])("rejects an invalid calendar argument (%s) at both entry points", (currentYear) => {
    expect(() => validateBatch({ text: cin, currentYear })).toThrow(RangeError);
    expect(() => validateCin(cin, currentYear)).toThrow(RangeError);
  });
});

describe("batch normalization and limits", () => {
  it.each(["", "\r\n", " \t\n\u00a0"])("rejects a batch with no identifiers (%j)", (text) => {
    expect(check(text)).toMatchObject({ status: "rejected", error: { code: "EMPTY_BATCH" } });
  });

  it("keeps duplicate rows and physical line numbers in a mixed batch", () => {
    const raw = " \tabc-0007\u00a0";
    const result = processed(`${raw}\r\n\rabc/0007\n${cin.toLowerCase()} \r${llpin}\n`);
    expect(result.ignoredBlankLines).toBe(2);
    expect(result.rows).toMatchObject([
      { lineNumber: 1, raw, normalized: llpin, format: "valid", kind: "LLPIN" },
      { lineNumber: 3, normalized: "ABC/0007", format: "invalid", errors: [{ code: "LLPIN_HYPHEN" }] },
      { lineNumber: 4, normalized: cin, format: "valid", kind: "CIN" },
      { lineNumber: 5, raw: llpin, normalized: llpin, format: "valid", kind: "LLPIN" },
    ]);
  });

  it("processes 1,000 duplicate identifiers with thousands of intervening blank lines", () => {
    const result = processed(Array<string>(1_000).fill(llpin).join("\n\n\n\n"));
    expect(result.rows).toHaveLength(1_000);
    expect(result.ignoredBlankLines).toBe(2_997);
    expect(result.rows.at(-1)).toMatchObject({ lineNumber: 3_997, kind: "LLPIN", format: "valid" });
  });

  it.each([
    [1_001, llpin, "TOO_MANY_IDENTIFIERS"],
    [4_000, llpin, "TOO_MANY_IDENTIFIERS"],
    [3_000, cin, "BATCH_TOO_LARGE"],
  ])("rejects all %i rows when a batch exceeds a documented limit", (count, input, code) => {
    const result = check(Array<string>(count).fill(input).join("\n"));
    expect(result).toMatchObject({ status: "rejected", error: { code } });
    expect(result).not.toHaveProperty("rows");
  });

  it("honors the 65,536-byte limit even for multibyte input", () => {
    const padding = "é".repeat(32_763);
    expect(check(`${padding}a\n${llpin}`)).toMatchObject({ status: "processed" });
    expect(check(`${padding}aa\n${llpin}`)).toMatchObject({ status: "rejected", error: { code: "BATCH_TOO_LARGE" } });
  });
});
