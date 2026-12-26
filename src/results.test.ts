import { expect, it } from "vitest";
import { validateBatch } from "./domain/batch";
import { identifierPreview, resultsCsv, rowMetadata } from "./results";

const validate = (text: string) => {
  const result = validateBatch({ text, currentYear: 2026 });
  if (result.status !== "processed") throw new Error(result.error.message);
  return result.rows;
};

it("quotes raw input and protects spreadsheet cells beginning with formulas", () => {
  const csv = resultsCsv(validate(' =HYPERLINK("https://example.com","x")\nABC-0007'));
  expect(csv).toContain(`"1","' =HYPERLINK(""https://example.com"",""x"")","'=HYPERLINK(""HTTPS://EXAMPLE.COM"",""X"")"`);
  expect(csv).toContain('"2","ABC-0007","ABC-0007","LLPIN","Format valid","Not encoded in LLPIN","Not encoded in LLPIN","Not encoded in LLPIN","Not applicable","Not checked",""\r\n');
});

it("exports source lines, warning labels, and unverified registration separately", () => {
  const csv = resultsCsv(validate("\n U12345ZZ2020PTC000042 \nABC0007"));
  expect(csv).toContain('"2"," U12345ZZ2020PTC000042 ","U12345ZZ2020PTC000042","CIN","Format valid","Unlisted","Unrecognized code (ZZ)"');
  expect(csv).toContain('"Not checked","State or union territory code ZZ is unrecognized by this checker."');
  expect(csv).toContain('Suggested input: ABC-0007');
});

it("retains the four-digit year from a structurally valid CIN in the UI", () => {
  const row = validate("U12345MH0001PTC000042")[0];
  if (!row) throw new Error("Expected a row");
  expect(rowMetadata(row).year).toBe("0001");
});

it("shortens only long display values and keeps complete Unicode characters", () => {
  expect(identifierPreview("ABC-0007")).toBe("ABC-0007");
  expect(identifierPreview("X".repeat(63) + "😀42")).toBe("X".repeat(63) + "😀…");
});
