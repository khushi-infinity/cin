import { describe, expect, it } from "vitest";
import { validateLlpin } from "./llpin";

describe("validateLlpin", () => {
  it("recognizes the canonical shape and returns explicit metadata statuses", () => {
    expect(validateLlpin("AAA-0025")).toEqual({
      format: "valid",
      kind: "LLPIN",
      metadata: {
        listing: "not_encoded",
        incorporationYear: "not_encoded",
        jurisdiction: "not_encoded",
        companyType: "not_applicable",
      },
    });
  });

  it("suggests a missing hyphen without accepting the identifier", () => {
    expect(validateLlpin("ABC1234")).toMatchObject({
      format: "invalid",
      errors: [{ code: "LLPIN_HYPHEN", suggestion: "ABC-1234" }],
    });
  });

  it.each([
    ["ABCD-1234", ["LLPIN_LENGTH"]],
    ["AB-C1234", ["LLPIN_HYPHEN"]],
    ["ABC1234-", ["LLPIN_HYPHEN"]],
    ["ABC–1234", ["LLPIN_HYPHEN"]],
    ["A1C-12B4", ["LLPIN_PREFIX", "LLPIN_SERIAL"]],
    ["ＡBC–12３4", ["LLPIN_PREFIX", "LLPIN_HYPHEN", "LLPIN_SERIAL"]],
  ] as const)("reports reliably detectable errors for %s", (input, codes) => {
    const result = validateLlpin(input);
    expect(result.format).toBe("invalid");
    if (result.format === "invalid") {
      expect(result.errors.map(({ code }) => code)).toEqual(codes);
    }
  });
});
