import { lookupCompanyType } from "./reference/company-types";
import { lookupJurisdiction } from "./reference/jurisdictions";
import type { CinResult, ErrorCode, Issue, WarningCode } from "./types";

export function assertCurrentYear(currentYear: number): void {
  if (!Number.isInteger(currentYear) || currentYear < 1 || currentYear > 9999) {
    throw new RangeError("currentYear must be an integer from 1 to 9999.");
  }
}

/** Validates a normalized candidate. The caller supplies the current calendar year in India. */
export function validateCin(value: string, currentYear: number): CinResult {
  assertCurrentYear(currentYear);
  const characters = [...value];
  if (characters.length !== 21) {
    return {
      format: "invalid",
      candidateKind: "CIN",
      errors: [{ code: "CIN_LENGTH", message: `A CIN must contain 21 characters. Found ${characters.length}.` }],
    };
  }

  const listingCode = characters[0];
  const industryCode = characters.slice(1, 6).join("");
  const jurisdictionCode = characters.slice(6, 8).join("");
  const year = characters.slice(8, 12).join("");
  const companyTypeCode = characters.slice(12, 15).join("");
  const registrationNumber = characters.slice(15).join("");
  const errors: Issue<ErrorCode>[] = [];

  if (listingCode !== "L" && listingCode !== "U") {
    errors.push({ code: "CIN_LISTING_CODE", positions: [1, 1], message: "Position 1 must be L (listed) or U (unlisted)." });
  }
  if (/[^0-9]/.test(industryCode)) {
    errors.push({ code: "CIN_INDUSTRY_CODE", positions: [2, 6], message: "The industry code at positions 2–6 must contain five digits (0–9)." });
  }
  if (/[^A-Z]/.test(jurisdictionCode)) {
    errors.push({ code: "CIN_JURISDICTION_CODE", positions: [7, 8], message: "The state or union territory code at positions 7–8 must contain two letters (A–Z)." });
  }
  const incorporationYear = Number(year);
  if (/[^0-9]/.test(year)) {
    errors.push({ code: "CIN_YEAR_DIGITS", positions: [9, 12], message: "The incorporation year at positions 9–12 must contain four digits (0–9)." });
  } else if (incorporationYear === 0) {
    errors.push({ code: "CIN_YEAR_ZERO", positions: [9, 12], message: "The incorporation year at positions 9–12 cannot be 0000." });
  } else if (incorporationYear > currentYear) {
    errors.push({ code: "CIN_YEAR_FUTURE", positions: [9, 12], message: `The incorporation year ${year} is later than ${currentYear}.` });
  }
  if (/[^A-Z]/.test(companyTypeCode)) {
    errors.push({ code: "CIN_COMPANY_TYPE_CODE", positions: [13, 15], message: "The company classification code at positions 13–15 must contain three letters (A–Z)." });
  }
  if (/[^0-9]/.test(registrationNumber)) {
    errors.push({ code: "CIN_REGISTRATION_NUMBER", positions: [16, 21], message: "The RoC registration number at positions 16–21 must contain six digits (0–9)." });
  }

  const [firstError, ...additionalErrors] = errors;
  if (firstError) {
    return { format: "invalid", candidateKind: "CIN", errors: [firstError, ...additionalErrors] };
  }

  const jurisdiction = lookupJurisdiction(jurisdictionCode);
  const companyType = lookupCompanyType(companyTypeCode);
  const warnings: Issue<WarningCode>[] = [];
  if (jurisdiction.status === "unrecognized") {
    warnings.push({ code: "UNKNOWN_JURISDICTION_CODE", positions: [7, 8], message: `State or union territory code ${jurisdictionCode} is unrecognized by this checker.` });
  }
  if (companyType.status === "unrecognized") {
    warnings.push({ code: "UNKNOWN_COMPANY_TYPE_CODE", positions: [13, 15], message: `Company classification code ${companyTypeCode} is unrecognized by this checker.` });
  }

  return {
    format: "valid",
    kind: "CIN",
    metadata: {
      listing: listingCode === "L" ? { code: "L", value: "listed" } : { code: "U", value: "unlisted" },
      industryCode,
      jurisdiction,
      incorporationYear,
      companyType,
      registrationNumber,
    },
    warnings,
  };
}
