import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import type { RowResult } from "../domain/types";
import { downloadResults, identifierKind, rowWarnings } from "../results";
import { DesktopResultRow, MobileResultRow } from "./ResultRow";

const pageSize = 50;
const validityOptions = [
  { value: "all", label: "All formats" },
  { value: "valid", label: "Format valid" },
  { value: "invalid", label: "Invalid format" },
  { value: "warnings", label: "Unknown codes" },
] as const;
const entityOptions = [
  { value: "all", label: "All types" },
  { value: "CIN", label: "CIN" },
  { value: "LLPIN", label: "LLPIN" },
  { value: "unknown", label: "Undetermined" },
] as const;

type Props = {
  rows: readonly RowResult[];
  heading: RefObject<HTMLHeadingElement | null>;
  editorOpen: boolean;
  onEdit: (lineNumber?: number) => void;
};

export function Results({ rows, heading, editorOpen, onEdit }: Props) {
  const [validity, setValidity] = useState("all");
  const [entity, setEntity] = useState("all");
  const [page, setPage] = useState(0);
  const resultRows = useRef<HTMLDivElement>(null);
  const validCount = rows.filter((row) => row.format === "valid").length;
  const warningCount = rows.filter((row) => rowWarnings(row).length > 0).length;
  const filtered = useMemo(() => rows.filter((row) => {
    const matchesType = entity === "all" || (identifierKind(row) ?? "unknown") === entity;
    const matchesValidity = validity === "all" || row.format === validity ||
      (validity === "warnings" && rowWarnings(row).length > 0);
    return matchesType && matchesValidity;
  }), [rows, entity, validity]);
  const first = page * pageSize;
  const visible = filtered.slice(first, first + pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const count = (value: number) => value.toLocaleString("en-IN");
  const filtering = validity !== "all" || entity !== "all";

  function changePage(next: number) {
    setPage(next);
    resultRows.current?.focus({ preventScroll: true });
    resultRows.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="panel" aria-labelledby="results-heading">
      <div className="panel-heading">
        <div className="min-w-0">
          <h2 id="results-heading" className="section-title" tabIndex={-1} ref={heading}>Validation results</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
            <span>{count(rows.length)} checked</span>
            <span className="text-valid"><span className="mr-1" aria-hidden="true">✓</span>{count(validCount)} format valid</span>
            <span className="text-invalid"><span className="mr-1" aria-hidden="true">×</span>{count(rows.length - validCount)} invalid format</span>
          </div>
          {warningCount > 0 && <p className="mt-1 text-sm text-muted">Valid rows with unrecognized codes: {count(warningCount)}</p>}
        </div>
        {!editorOpen && <button type="button" className="button secondary" onClick={() => onEdit()}>Edit input</button>}
      </div>

      <div className="result-scope">
        <p className="font-semibold">MCA registration: not checked</p>
        <p className="text-muted">Company details shown here are decoded from the CIN.</p>
      </div>

      <div className="result-toolbar">
        <div className="filters">
          <label className="filter-label">
            Format status
            <select value={validity} onChange={(event) => { setValidity(event.currentTarget.value); setPage(0); }}>
              {validityOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="filter-label">
            Identifier type
            <select value={entity} onChange={(event) => { setEntity(event.currentTarget.value); setPage(0); }}>
              {entityOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filtering && (
            <button
              type="button"
              className="button quiet"
              onClick={() => {
                setValidity("all");
                setEntity("all");
                setPage(0);
                resultRows.current?.focus({ preventScroll: true });
              }}
            >
              Reset filters
            </button>
          )}
          <button
            type="button"
            className="button secondary"
            disabled={filtered.length === 0}
            aria-label={`Export CSV for ${count(filtered.length)} matching ${filtered.length === 1 ? "row" : "rows"}`}
            onClick={() => downloadResults(filtered)}
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="result-list" role="group" tabIndex={-1} aria-label="Result rows" ref={resultRows}>
        {visible.length === 0 ? (
        <p className="border-t border-line px-4 py-8 text-muted sm:px-6">No identifiers match these filters.</p>
      ) : (
        <>
          <div className="desktop-results">
            <table className="result-table">
              <caption className="sr-only">Identifier results in source line order</caption>
              <colgroup>
                <col className="w-[6%]" />
                <col className="w-[23%]" />
                <col className="w-[19%]" />
                <col className="w-[9%]" />
                <col className="w-[11%]" />
                <col className="w-[11%]" />
                <col className="w-[7%]" />
                <col className="w-[14%]" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Line</th><th scope="col">Identifier</th><th scope="col">Format</th>
                  <th scope="col">Entity kind</th><th scope="col">Listing</th><th scope="col">State / UT</th>
                  <th scope="col">Year</th><th scope="col">Company type</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => <DesktopResultRow key={row.lineNumber} row={row} onEdit={onEdit} />)}
              </tbody>
            </table>
          </div>
          <ul className="mobile-results" aria-label="Identifier results in source line order">
            {visible.map((row) => <MobileResultRow key={row.lineNumber} row={row} onEdit={onEdit} />)}
          </ul>
        </>
        )}
      </div>

      <div className="result-footer">
        <p className="text-sm text-muted" role="status">
          {visible.length > 0
            ? `${count(first + 1)}–${count(first + visible.length)} of ${count(filtered.length)} results`
            : "0 matching results"}
        </p>
        {totalPages > 1 && (
          <nav className="flex flex-wrap items-center gap-2" aria-label="Results pagination">
            <button type="button" className="button secondary" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
            <span className="px-1 text-sm text-muted">Page {page + 1} of {totalPages}</span>
            <button type="button" className="button secondary" disabled={page + 1 >= totalPages} onClick={() => changePage(page + 1)}>Next</button>
          </nav>
        )}
      </div>
    </section>
  );
}
