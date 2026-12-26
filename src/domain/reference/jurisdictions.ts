import type { CodeLookup } from "../types";

// Baseline: https://ofinlegal.com/tools-calculators/cin-llpin-lookup/#state-codes-in-a-cin
// TG: https://www.mca.gov.in/Ministry/pdf/Monthly_Newsletter_June_2014.pdf#page=2
// LH: https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2023/09/20230927302296646.pdf#page=1
const jurisdictionLabels: ReadonlyMap<string, string> = new Map([
  ["AN", "Andaman and Nicobar Islands"],
  ["AP", "Andhra Pradesh"],
  ["AR", "Arunachal Pradesh"],
  ["AS", "Assam"],
  ["BR", "Bihar"],
  ["CH", "Chandigarh"],
  ["CT", "Chhattisgarh"],
  ["DD", "Daman and Diu"],
  ["DL", "Delhi"],
  ["DN", "Dadra and Nagar Haveli"],
  ["GA", "Goa"],
  ["GJ", "Gujarat"],
  ["HP", "Himachal Pradesh"],
  ["HR", "Haryana"],
  ["JH", "Jharkhand"],
  ["JK", "Jammu and Kashmir"],
  ["KA", "Karnataka"],
  ["KL", "Kerala"],
  ["LD", "Lakshadweep"],
  ["LH", "Ladakh"],
  ["MH", "Maharashtra"],
  ["ML", "Meghalaya"],
  ["MN", "Manipur"],
  ["MP", "Madhya Pradesh"],
  ["MZ", "Mizoram"],
  ["NL", "Nagaland"],
  ["OR", "Odisha"],
  ["PB", "Punjab"],
  ["PY", "Puducherry"],
  ["RJ", "Rajasthan"],
  ["SK", "Sikkim"],
  ["TG", "Telangana"],
  ["TN", "Tamil Nadu"],
  ["TR", "Tripura"],
  ["UP", "Uttar Pradesh"],
  ["UR", "Uttarakhand"],
  ["WB", "West Bengal"],
]);

export function lookupJurisdiction(code: string): CodeLookup {
  const label = jurisdictionLabels.get(code);
  return label === undefined ? { status: "unrecognized", code } : { status: "recognized", code, label };
}
