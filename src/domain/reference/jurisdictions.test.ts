import { expect, it } from "vitest";
import { lookupJurisdiction } from "./jurisdictions";

it.each([
  ["AP", "Andhra Pradesh"],
  ["TG", "Telangana"],
  ["CT", "Chhattisgarh"],
  ["OR", "Odisha"],
  ["UR", "Uttarakhand"],
  ["DN", "Dadra and Nagar Haveli"],
  ["DD", "Daman and Diu"],
  ["LH", "Ladakh"],
])("looks up the literal CIN code %s", (code, label) => {
  expect(lookupJurisdiction(code)).toEqual({ status: "recognized", code, label });
});

it.each(["TS", "LA", "UA", "ZZ"])("preserves unconfirmed code %s without guessing an alias", (code) => {
  expect(lookupJurisdiction(code)).toEqual({ status: "unrecognized", code });
});
