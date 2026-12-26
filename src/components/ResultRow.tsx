import { Fragment, useId, useState } from "react";
import type { CinMetadata, RowResult } from "../domain/types";
import { codeLabel, identifierKind, identifierPreview, rowMetadata, rowWarnings } from "../results";

type Props = { row: RowResult; onEdit: (lineNumber: number) => void };

function FormatStatus({ row }: { row: RowResult }) {
  const valid = row.format === "valid";
  return (
    <span className={valid ? "format-status text-valid" : "format-status text-invalid"}>
      <span aria-hidden="true" className="status-icon">{valid ? "✓" : "×"}</span>
      {valid ? "Format valid" : "Invalid format"}
    </span>
  );
}

function Breakdown({ metadata }: { metadata: CinMetadata }) {
  const segments = [
    ["Listing", metadata.listing.code, metadata.listing.value === "listed" ? "Listed" : "Unlisted"],
    ["Industry", metadata.industryCode, "Industry code"],
    ["State / UT", metadata.jurisdiction.code, codeLabel(metadata.jurisdiction)],
    ["Year", String(metadata.incorporationYear).padStart(4, "0"), "Incorporation year"],
    ["Company type", metadata.companyType.code, codeLabel(metadata.companyType)],
    ["Registration no.", metadata.registrationNumber, "RoC registration number"],
  ];
  return (
    <dl className="breakdown">
      {segments.map(([label, code, description]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-mono font-medium">{code}</dd>
          <dd className="text-sm text-muted">{description}</dd>
        </div>
      ))}
    </dl>
  );
}

function RowDetails({ row, onEdit }: Props) {
  const warnings = rowWarnings(row);
  const showFullInput = identifierPreview(row.normalized) !== row.normalized;
  return (
    <div className="grid gap-3">
      {!showFullInput && row.raw !== row.normalized && (
        <p className="text-sm text-muted">Original input <code className="code-value whitespace-pre-wrap">{row.raw}</code></p>
      )}
      {row.format === "invalid" ? (
        <>
          <ul className="list-disc space-y-1 pl-5">
            {row.errors.map((error) => (
              <li key={error.code}>
                {error.message}
                {error.suggestion && <span className="block text-sm text-muted">Suggested input <code className="code-value">{error.suggestion}</code></span>}
              </li>
            ))}
          </ul>
          {showFullInput && (
            <div className="grid gap-1">
              <p className="text-sm font-semibold">Original input</p>
              <pre className="full-identifier" tabIndex={0} aria-label={`Original input for line ${row.lineNumber}`}>
                <code>{row.raw}</code>
              </pre>
            </div>
          )}
          <button type="button" className="text-button justify-self-start" onClick={() => onEdit(row.lineNumber)}>
            Edit line {row.lineNumber}
          </button>
        </>
      ) : row.kind === "CIN" ? (
        <>
          <Breakdown metadata={row.metadata} />
          {warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              {warnings.map((warning) => <li key={warning.code}>{warning.message}</li>)}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}

function EntityLabel({ row }: { row: RowResult }) {
  const kind = identifierKind(row);
  if (!kind) return <span className="text-muted">Undetermined</span>;
  if (row.format === "invalid") return <span className="text-muted">{kind} candidate</span>;
  return kind === "CIN" ? "Company" : "LLP";
}

export function DesktopResultRow({ row, onEdit }: Props) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const metadata = rowMetadata(row);
  const warnings = rowWarnings(row);
  const invalid = row.format === "invalid";
  const hasDetails = invalid || row.kind === "CIN" || row.raw !== row.normalized;
  const detailsLabel = invalid ? "Error details" : row.kind === "CIN" ? "CIN breakdown" : "Original input";

  return (
    <Fragment>
      <tr className={invalid ? "invalid-row" : undefined}>
        <th scope="row" className="line-number"><span className="sr-only">Line </span>{row.lineNumber}</th>
        <td>
          <code className="code-value">{identifierPreview(row.normalized)}</code>
          {hasDetails && (
            <button
              type="button"
              className="text-button mt-1 block"
              aria-label={`${detailsLabel} for line ${row.lineNumber}`}
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={() => setExpanded(!expanded)}
            >
              <span aria-hidden="true" className="mr-1">{expanded ? "▾" : "▸"}</span>{detailsLabel}
            </button>
          )}
        </td>
        <td>
          <FormatStatus row={row} />
          {invalid && !expanded && <p className="mt-1 text-sm text-muted">{row.errors[0].message}</p>}
          {warnings.length > 0 && <p className="mt-1 text-sm text-muted">Unrecognized {warnings.length === 1 ? "code" : "codes"}</p>}
        </td>
        <td><EntityLabel row={row} /></td>
        <td>{metadata.listing}</td>
        <td>{metadata.state}</td>
        <td className="tabular-nums">{metadata.year}</td>
        <td>{metadata.companyType}</td>
      </tr>
      {hasDetails && (
        <tr id={detailsId} className="detail-row" hidden={!expanded}>
          <td colSpan={8}>{expanded && <RowDetails row={row} onEdit={onEdit} />}</td>
        </tr>
      )}
    </Fragment>
  );
}

export function MobileResultRow({ row, onEdit }: Props) {
  const metadata = rowMetadata(row);
  const warnings = rowWarnings(row);
  return (
    <li className={row.format === "invalid" ? "invalid-row" : undefined}>
      <details className="mobile-result">
        <summary>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="line-number">Line {row.lineNumber}</span>
              <FormatStatus row={row} />
            </span>
            <code className="code-value mt-1 block">{identifierPreview(row.normalized)}</code>
            {row.format === "invalid" && <span className="collapsed-error mt-1 block text-sm text-muted">{row.errors[0].message}</span>}
            {warnings.length > 0 && <span className="mt-1 block text-sm text-muted">Unrecognized metadata</span>}
          </span>
          <span aria-hidden="true" className="chevron">⌄</span>
        </summary>
        <div className="px-4 pt-1 pb-4">
          {row.format === "valid" && (
            <dl className="mobile-metadata mb-4">
              <div><dt>Entity kind</dt><dd><EntityLabel row={row} /></dd></div>
              <div><dt>Listing</dt><dd>{metadata.listing}</dd></div>
              <div><dt>State / UT</dt><dd>{metadata.state}</dd></div>
              <div><dt>Incorporation year</dt><dd>{metadata.year}</dd></div>
              <div><dt>Company type</dt><dd>{metadata.companyType}</dd></div>
            </dl>
          )}
          <RowDetails row={row} onEdit={onEdit} />
        </div>
      </details>
    </li>
  );
}
