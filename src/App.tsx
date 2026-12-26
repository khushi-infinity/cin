import { useEffect, useRef, useState } from "react";
import { BatchInput } from "./components/BatchInput";
import { Results } from "./components/Results";
import { validateBatch } from "./domain/batch";
import type { BatchResult } from "./domain/types";

const sampleInput = [
  "U00123MH2020PTC000042",
  "L00123DL2010PLC000117",
  "ABC-0007",
  "U00123ZZ2020PTC000042",
  "ABC0007",
  "X00123MH20O0PTC000042",
].join("\n");

const yearInIndia = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  numberingSystem: "latn",
});

export function App() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<BatchResult | null>(null);
  const [editorOpen, setEditorOpen] = useState(true);
  const [sample, setSample] = useState(false);
  const [changedSinceCheck, setChangedSinceCheck] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ lineNumber?: number } | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result?.status === "processed") resultsHeading.current?.focus();
  }, [result]);

  useEffect(() => {
    if (!focusRequest || !textarea.current) return;
    const field = textarea.current;
    field.focus();
    if (focusRequest.lineNumber === undefined) return;
    const lines = field.value.split("\n", focusRequest.lineNumber);
    const line = lines.pop() ?? "";
    const start = lines.reduce((offset, text) => offset + text.length + 1, 0);
    field.setSelectionRange(start, start + line.length);
  }, [focusRequest]);

  function changeInput(text: string, isSample = false, cleared = false) {
    setInput(text);
    setSample(isSample);
    if (cleared || isSample) setChangedSinceCheck(false);
    else if (result?.status === "processed") setChangedSinceCheck(true);
    setResult(null);
  }

  function checkInput() {
    const next = validateBatch({ text: input, currentYear: Number(yearInIndia.format(new Date())) });
    setResult(next);
    setChangedSinceCheck(false);
    if (next.status === "processed") setEditorOpen(false);
  }

  function openEditor(lineNumber?: number) {
    setEditorOpen(true);
    setFocusRequest(lineNumber === undefined ? {} : { lineNumber });
  }

  const summary = result?.status === "processed"
    ? `${result.rows.length} checked. ${result.rows.filter((row) => row.format === "invalid").length} invalid format.`
    : "";

  return (
    <>
      <header className="site-header">
        <div className="workspace header-inner">
          <span className="worksheet-mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="font-semibold">Corporate identifiers</span>
        </div>
      </header>
      <main className="workspace main-content">
        <div className="page-heading">
          <h1>CIN &amp; LLPIN checker</h1>
          <p>Check formats in bulk and read the details encoded in a CIN.</p>
        </div>
        <div className="sr-only" role="status">{summary}</div>
        {editorOpen && (
          <BatchInput
            input={input}
            textarea={textarea}
            error={result?.status === "rejected" ? result.error.message : undefined}
            sample={sample}
            onChange={(text) => changeInput(text)}
            onCheck={checkInput}
            onSample={() => { changeInput(sampleInput, true); openEditor(); }}
            onClear={() => { changeInput("", false, true); openEditor(); }}
          />
        )}
        {changedSinceCheck && <p role="status" className="change-notice">Input changed. Check identifiers again to see results for the new list.</p>}
        {result?.status === "processed" && (
          <Results rows={result.rows} heading={resultsHeading} editorOpen={editorOpen} onEdit={openEditor} />
        )}
        <footer className="page-footer">
          <p>Checks run in your browser. Pasted identifiers are not uploaded.</p>
          <a className="text-button" href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html">MCA Master Data</a>
        </footer>
      </main>
    </>
  );
}
