import type { CodeLookup } from "../types";

// ASI manual, section 3.3.3: https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf#page=24
// OPC in MCA STK-5 list, row 4249: https://www.mca.gov.in/Ministry/pdf/STK5ListOfCOSearchable.pdf#page=79
// NPL in a Section 8 company CIN: https://bombayhighcourt.gov.in/bhc/libweb/legislation/acts/2021.15.pdf#page=4
const companyTypeLabels: ReadonlyMap<string, string> = new Map([
  ["FLC", "Public limited foreign company incorporated in India"],
  ["FTC", "Private limited foreign company incorporated in India"],
  ["GAP", "Public guarantee and association company"],
  ["GAT", "Private guarantee and association company"],
  ["GOI", "Union Government company"],
  ["NPL", "Not-for-profit company (Section 8 or legacy Section 25)"],
  ["OPC", "One Person Company"],
  ["PLC", "Public limited Indian non-government company"],
  ["PTC", "Private limited Indian non-government company"],
  ["SGC", "State Government company"],
  ["ULL", "Public unlimited-liability company"],
  ["ULT", "Private unlimited-liability company"],
]);

export function lookupCompanyType(code: string): CodeLookup {
  const label = companyTypeLabels.get(code);
  return label === undefined ? { status: "unrecognized", code } : { status: "recognized", code, label };
}
