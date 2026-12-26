import { describe, expect, it } from "vitest";
import { validateCin } from "./cin";

describe("validateCin", () => {
  it("decodes all six segments and preserves leading zeros", () => {
    expect(validateCin("L00123MH1980PLC000042", 2026)).toEqual({
      format: "valid",
      kind: "CIN",
      metadata: {
        listing: { code: "L", value: "listed" },
        industryCode: "00123",
        jurisdiction: { status: "recognized", code: "MH", label: "Maharashtra" },
        incorporationYear: 1980,
        companyType: { status: "recognized", code: "PLC", label: "Public limited Indian non-government company" },
        registrationNumber: "000042",
      },
      warnings: [],
    });
  });

  it("returns unknown reference fields as warnings on a well-formed CIN", () => {
    const result = validateCin("U12345ZZ2026XYZ123456", 2026);
    expect(result).toMatchObject({
      format: "valid",
      kind: "CIN",
      metadata: {
        listing: { code: "U", value: "unlisted" },
        jurisdiction: { status: "unrecognized", code: "ZZ" },
        companyType: { status: "unrecognized", code: "XYZ" },
      },
      warnings: [
        { code: "UNKNOWN_JURISDICTION_CODE", positions: [7, 8] },
        { code: "UNKNOWN_COMPANY_TYPE_CODE", positions: [13, 15] },
      ],
    });
  });

  it("reports independently detectable errors in all six segments", () => {
    const result = validateCin("X12A451H20X0P1C12A456", 2026);
    expect(result.format).toBe("invalid");
    if (result.format === "invalid") {
      expect(result.errors.map(({ code, positions }) => [code, positions])).toEqual([
        ["CIN_LISTING_CODE", [1, 1]],
        ["CIN_INDUSTRY_CODE", [2, 6]],
        ["CIN_JURISDICTION_CODE", [7, 8]],
        ["CIN_YEAR_DIGITS", [9, 12]],
        ["CIN_COMPANY_TYPE_CODE", [13, 15]],
        ["CIN_REGISTRATION_NUMBER", [16, 21]],
      ]);
      expect(result.errors.every(({ message }) => message.length > 0)).toBe(true);
    }
  });

  it.each([
    ["U12345MH0000PTC123456", "CIN_YEAR_ZERO"],
    ["U12345MH2027PTC123456", "CIN_YEAR_FUTURE"],
    ["U12345MH2020PTC12345", "CIN_LENGTH"],
    ["U12345MH2020PTC12345\n", "CIN_REGISTRATION_NUMBER"],
  ])("reports the expected error for %j", (input, code) => {
    expect(validateCin(input, 2026)).toMatchObject({
      format: "invalid",
      candidateKind: "CIN",
      errors: [{ code }],
    });
  });

  it("parses OPC in a published MCA notice without attaching registry information", () => {
    expect(validateCin("U51909AP2014OPC095157", 2026)).toMatchObject({
      format: "valid",
      metadata: { companyType: { status: "recognized", code: "OPC", label: "One Person Company" } },
      warnings: [],
    });
  });
});
