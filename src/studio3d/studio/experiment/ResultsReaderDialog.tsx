import { useRef, useState } from "react";
import { formatEvidenceValue } from "../../../player/evidenceFormatting";
import { FILE_LIMITS, tooLargeToRead } from "../../experiment/fileLimits";
import { matchResults, NOT_RESULTS, readResultsText, resultsCounts, type ResultsMark, type ResultsMatch, type StudentResults } from "../../experiment/results";
import { readingText, recordedPlaces } from "../../player/readingText";
import { Icon } from "../../ui/Icon";
import { Dialog } from "../StudioDialogs";
import { plural } from "./experimentFlowModel";

/**
 * Open a student's results (stage S13): one results file at a time, shown against the experiment open in the
 * Studio: which steps the student completed, and which answers were right. The file is read as untrusted input
 * (`experiment/results.ts`) and kept only while the dialog is open. A class view is later work.
 */

const MATCH_WORDS: Record<ResultsMatch, string> = {
  same: "From this experiment, the version open now.",
  changed: "From this experiment, but it has changed since this version was shared. Steps that were renamed, added or removed may not line up.",
  other: "From another experiment, not the one open now.",
  "nothing open": "No experiment is open, so the results are shown on their own.",
};

const MARK_CHIP: Record<ResultsMark, string> = { right: "ok", wrong: "err", "not marked": "neutral" };

/** A time from the file, in this browser's words; the file's own text when it is not a time. */
const when = (iso: string | undefined): string => {
  if (!iso) return "not recorded";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
};

const Results = ({ results, match }: { results: StudentResults; match: ResultsMatch }) => {
  const counts = resultsCounts(results);
  const assessment = results.mode === "assessment";
  return (
    <>
      <div className={`s3d-diag ${match === "same" ? "" : "is-warning"}`} role="status">
        <Icon name={match === "same" ? "check" : "info"} />
        <div>
          <b>{results.experiment.title}</b> · {MATCH_WORDS[match]}
        </div>
      </div>
      <p>
        <b>{results.studentName ?? "No name given"}</b>
        <span className="s3d-small"> · {assessment ? "Assessment" : "Guided"} · started {when(results.startedAt)} · saved {when(results.savedAt)}</span>
      </p>
      <p className="s3d-results-reader__chips">
        <span className={`s3d-chip s3d-chip--${counts.completed === counts.steps ? "ok" : "neutral"}`}>{counts.completed} of {plural(counts.steps, "step")} completed</span>
        {counts.right + counts.wrong ? <span className={`s3d-chip s3d-chip--${counts.wrong ? "err" : "ok"}`}>{counts.right} of {counts.right + counts.wrong} answers right</span> : null}
        {counts.notMarked ? <span className="s3d-chip s3d-chip--neutral">{plural(counts.notMarked, "calculation")} not marked</span> : null}
      </p>
      <table className="s3d-table">
        <thead><tr><th>Step</th><th>Completed</th>{assessment ? <th>Refused attempts</th> : null}</tr></thead>
        <tbody>{results.steps.map((step, index) => (
          <tr key={`${step.id}-${index}`}>
            <td>{index + 1} · {step.title}</td>
            <td>{step.completed ? <><Icon name="check" size={12} /> Yes</> : "No"}</td>
            {assessment ? <td>{step.refusedAttempts || "—"}</td> : null}
          </tr>
        ))}</tbody>
      </table>
      {results.calculations.length ? (
        <section className="s3d-results-reader__list" aria-label="Answers">
          <div className="s3d-eyebrow">Answers</div>
          {results.calculations.map((c, index) => (
            <div key={index} className="s3d-nb-row">
              <span className="s3d-nb-row__label">{c.label}</span>
              <span className="s3d-nb-row__value s3d-mono">{formatEvidenceValue(c.value, c.unit)}</span>
              <span className={`s3d-chip s3d-chip--${MARK_CHIP[c.mark]}`}>{c.mark === "right" ? "Right" : c.mark === "wrong" ? "Wrong" : "Not marked"}</span>
            </div>
          ))}
        </section>
      ) : null}
      {results.measurements.length || results.series.length || results.notebook.length ? (
        <section className="s3d-results-reader__list" aria-label="Recorded">
          <div className="s3d-eyebrow">Recorded</div>
          {results.measurements.map((m, index) => (
            <div key={`m${index}`} className="s3d-nb-row">
              <span className="s3d-nb-row__label">{m.label}</span>
              {/* The file has the value without the step that took it, so its places come from the number (H5). */}
              <span className="s3d-nb-row__value s3d-mono">{readingText(m.value, m.unit, recordedPlaces(m.value))}</span>
            </div>
          ))}
          {results.series.map((s, index) => (
            <div key={`s${index}`} className="s3d-nb-row">
              <span className="s3d-nb-row__label">{s.label}</span>
              <span className="s3d-nb-row__value s3d-mono">{plural(s.points.length, "reading")}</span>
            </div>
          ))}
          {results.notebook.map((e, index) => (
            <div key={`n${index}`} className="s3d-nb-row">
              <span className="s3d-nb-row__label">{e.label}</span>
              <span className="s3d-nb-row__value">{e.value}</span>
            </div>
          ))}
        </section>
      ) : null}
    </>
  );
};

export const ResultsReaderDialog = ({ open, onClose }: {
  /** The experiment open in the Studio: its id and the fingerprint its share would carry. */
  open?: { id: string; fingerprint: string };
  onClose: () => void;
}) => {
  const [results, setResults] = useState<StudentResults>();
  const [refusal, setRefusal] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const openFile = async (file: File) => {
    if (tooLargeToRead(file, FILE_LIMITS.results)) {
      setRefusal(NOT_RESULTS);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setRefusal("This file could not be read. Choose it again.");
      return;
    }
    const read = readResultsText(text);
    if (read.ok) {
      setResults(read.results);
      setRefusal(undefined);
    } else {
      setRefusal(read.message);
    }
  };

  return (
    <Dialog eyebrow="Results" title="A student's results" onClose={onClose} wide
      footer={<button type="button" className="s3d-button" onClick={onClose}>Close</button>}>
      <div className="s3d-share__row">
        <button type="button" className="s3d-button" onClick={() => fileRef.current?.click()}><Icon name="upload" />{results ? "Open another results file…" : "Open a results file…"}</button>
        <span className="s3d-small">One file at a time. It is read here and not kept.</span>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden
          onChange={(event) => { const file = event.target.files?.[0]; if (file) void openFile(file); event.target.value = ""; }} />
      </div>
      {refusal ? <div className="s3d-diag is-fail" role="alert"><Icon name="x" /><div>{refusal}</div></div> : null}
      {results ? <Results results={results} match={matchResults(results, open)} /> : null}
      <p className="s3d-small">
        A results file is made in the student&apos;s browser, so it can be edited before it reaches you. Read it as the student&apos;s report, not as proof.
      </p>
    </Dialog>
  );
};
