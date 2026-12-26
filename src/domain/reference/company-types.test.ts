import { expect, it } from "vitest";
import { lookupCompanyType } from "./company-types";

it.each(["FLC", "FTC", "GAP", "GAT", "GOI", "NPL", "OPC", "PLC", "PTC", "SGC", "ULL", "ULT"])(
  "recognizes documented company classification %s",
  (code) => expect(lookupCompanyType(code)).toMatchObject({ status: "recognized", code, label: expect.any(String) }),
);

it("leaves an unknown classification unresolved", () => {
  expect(lookupCompanyType("ZZZ")).toEqual({ status: "unrecognized", code: "ZZZ" });
});
