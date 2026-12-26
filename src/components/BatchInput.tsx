import { useDeferredValue, useMemo } from "react";
import type { RefObject } from "react";
import { batchLimits, countIdentifiers } from "../domain/batch";

type Props = {
  input: string;
  textarea: RefObject<HTMLTextAreaElement | null>;
  error: string | undefined;
  sample: boolean;
  onChange: (text: string) => void;
  onCheck: () => void;
  onSample: () => void;
  onClear: () => void;
};

const identifierLimit = batchLimits.identifiers.toLocaleString("en-IN");

export function BatchInput({ input, textarea, error, sample, onChange, onCheck, onSample, onClear }: Props) {
  const deferredInput = useDeferredValue(input);
  const count = useMemo(() => countIdentifiers(deferredInput), [deferredInput]);
  const countText = count.toLocaleString("en-IN");

  return (
    <form className="panel" onSubmit={(event) => { event.preventDefault(); onCheck(); }}>
      <div className="panel-heading">
        <div>
          <label htmlFor="identifiers" className="section-title">Paste identifiers</label>
          <p id="input-help" className="text-muted">One CIN or LLPIN per line. You can paste a spreadsheet column.</p>
        </div>
        <button type="button" className="button secondary" onClick={onSample} disabled={input !== ""}>
          Try sample input
        </button>
      </div>
      <div className="px-4 pb-4 sm:px-6 sm:pb-6">
        {sample && <p className="sample-note">Sample batch for demonstration. It includes valid formats and deliberate errors.</p>}
        <textarea
          ref={textarea}
          id="identifiers"
          value={input}
          onChange={(event) => onChange(event.currentTarget.value)}
          className="identifier-editor"
          rows={8}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "input-help input-limit batch-error" : "input-help input-limit"}
          placeholder={"U00123MH2020PTC000042\nABC-0007"}
        />
        {error && <p id="batch-error" role="alert" className="mt-3 font-semibold text-invalid">{error}</p>}
      </div>
      <div className="editor-footer">
        <p id="input-limit" className="text-sm text-muted">
          <span className={count > batchLimits.identifiers ? "font-semibold text-invalid" : "font-semibold text-ink"}>
            {countText} {count === 1 ? "identifier" : "identifiers"}
          </span>
          <span className="ml-2">Up to {identifierLimit} per batch</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="button quiet" onClick={onClear} disabled={input === ""}>Clear input</button>
          <button type="submit" className="button primary">Check identifiers</button>
        </div>
      </div>
    </form>
  );
}
