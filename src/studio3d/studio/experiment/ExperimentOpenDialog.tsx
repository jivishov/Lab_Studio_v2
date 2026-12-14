import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ExperimentDocument } from "../../experiment/document";
import { load3DExampleDocument, loadLab3DSummaries, type Lab3DSummary } from "../../labs3d";
import { libraryMeta } from "../../library";
import { exampleGroups, examplePartTitles } from "./exampleGroups";
import { Icon } from "../../ui/Icon";
import { Dialog } from "../StudioDialogs";
import { experimentFileSizeRefusal, readExperimentFile } from "./experimentFiles";
import { plural } from "./experimentFlowModel";

/**
 * Open… in experiment mode (stage S09 of the composable 3D plan, 2026-11-11): the experiment kept in this browser,
 * an experiment from a file, or a shipped 3D lab's document as an example to build on (`public/labs-3d/documents/`,
 * one for each lab in `labs-3d/index.json`). It opens experiment documents only; given a compiled experiment or a
 * technique, it says what the file is and that Import… opens it.
 *
 * Since S22-examples (2026-12-14) the examples are grouped by topic, in the home page library's order
 * (`libraryGroups`), and a search box narrows them. An example opens as the experiment in this browser, to change as
 * the teacher likes; the shipped document is only read.
 */

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const ExperimentOpenDialog = ({ current, other, onOpen, onClose }: {
  /** The experiment open now. */
  current: { title: string; parts: number };
  /** The technique draft kept in this browser (which may be an older, flat experiment), to switch to. */
  other: { title: string; kind: string; steps: number; readOnly: boolean; onOpen: () => void };
  /** Opens a document in place of the current one; `action` names the change, as "Open …". */
  onOpen: (document: ExperimentDocument, action: string) => void;
  onClose: () => void;
}) => {
  const [examples, setExamples] = useState<Lab3DSummary[]>();
  const [opening, setOpening] = useState<string>();
  const [refusal, setRefusal] = useState<{ text: string; problems: string[] }>();
  const [query, setQuery] = useState("");
  const searchId = useId();
  const groups = useMemo(() => exampleGroups(examples ?? [], query), [examples, query]);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let live = true;
    loadLab3DSummaries().then(
      (list) => { if (live) setExamples(list); },
      (error: unknown) => { if (live) { setExamples([]); setRefusal({ text: `The examples could not be read: ${messageOf(error)}`, problems: [] }); } },
    );
    return () => { live = false; };
  }, []);

  const openExample = async (example: Lab3DSummary) => {
    setOpening(example.id);
    setRefusal(undefined);
    let document: ExperimentDocument;
    try {
      document = await load3DExampleDocument(example.id);
    } catch (error) {
      setRefusal({ text: `“${example.title}” could not be opened: ${messageOf(error)}`, problems: [] });
      setOpening(undefined);
      return;
    }
    onOpen(document, `Open ${example.title}`);
  };
  const openFile = async (file: File) => {
    setRefusal(undefined);
    const tooLarge = experimentFileSizeRefusal(file);
    if (tooLarge) return void setRefusal({ text: tooLarge, problems: [] });
    let text: string;
    try {
      text = await file.text();
    } catch {
      return void setRefusal({ text: `“${file.name}” could not be read. Choose it again.`, problems: [] });
    }
    const read = readExperimentFile(file.name, text);
    if ("document" in read) onOpen(read.document, `Open ${file.name}`);
    else setRefusal({ text: read.refusal, problems: read.problems });
  };

  return (
    <Dialog eyebrow="Open" title="Open an experiment" onClose={onClose} wide
      footer={<button type="button" className="s3d-button" onClick={onClose}>Close</button>}>
      <section className="s3d-open-pack">
        <div className="s3d-eyebrow">Drafts</div>
        <div className="s3d-open-drafts">
          <div className="s3d-open-draft">
            <Icon name="flask" />
            <span><b>{current.title}</b><br /><span className="s3d-small">Experiment · {plural(current.parts, "part")} · open now, kept in this browser</span></span>
          </div>
          <div className="s3d-open-draft">
            <Icon name={other.kind === "technique" ? "cards" : "flask"} />
            <span><b>{other.title}</b><br /><span className="s3d-small">
              {other.readOnly ? "Published technique, read-only" : other.kind === "technique" ? "Technique draft" : "Older kind of experiment draft"} · {plural(other.steps, "step")}
            </span></span>
            <button type="button" className="s3d-button" onClick={other.onOpen}>Open</button>
          </div>
          <button type="button" className="s3d-button" onClick={() => fileRef.current?.click()}><Icon name="upload" />Open a file…</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden
            onChange={(event) => { const file = event.target.files?.[0]; if (file) void openFile(file); event.target.value = ""; }} />
        </div>
        {refusal ? (
          <div className="s3d-diag is-fail" role="alert">
            <Icon name="x" />
            <div>{refusal.text}{refusal.problems.length ? <ul className="s3d-errors">{refusal.problems.map((problem) => <li key={problem}>{problem}</li>)}</ul> : null}</div>
          </div>
        ) : null}
      </section>
      <div className="s3d-eyebrow">Examples</div>
      <p className="s3d-small">An example opens as your experiment in this browser, to change as you like. The shipped experiment is not changed.</p>
      {!examples ? <p className="s3d-small">Loading…</p> : (
        <>
          <div className="s3d-field s3d-open-search">
            <label htmlFor={searchId}>Search the examples</label>
            <span className="s3d-input">
              <Icon name="search" size={14} />
              <input id={searchId} type="search" value={query} placeholder="Title, part or topic"
                onChange={(event) => setQuery(event.target.value)} />
            </span>
          </div>
          {groups.length === 0 ? (
            <div className="s3d-open-none">
              <p className="s3d-small">No example matches “{query.trim()}”.</p>
              <button type="button" className="s3d-button" onClick={() => setQuery("")}>Show every example</button>
            </div>
          ) : groups.map((group) => (
            <section key={group.topic} className="s3d-open-topic" aria-label={group.topic}>
              <h3 className="s3d-open-topic__name">{group.topic} <span className="s3d-open-topic__count">{group.entries.length}</span></h3>
              <div className="s3d-open-grid">
                {group.entries.map((example) => {
                  const meta = libraryMeta(example);
                  return (
                    <button key={example.id} type="button" className="s3d-lib-card s3d-open-example" disabled={opening !== undefined} onClick={() => void openExample(example)}>
                      <span className="s3d-lib-card__name">{example.title}</span>
                      <span className="s3d-lib-card__detail">
                        {plural(examplePartTitles(example).length, "part")}{meta ? ` · ${meta}` : ""}{opening === example.id ? " · Opening…" : ""}
                      </span>
                      <span className="s3d-lib-card__detail">{example.description}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
    </Dialog>
  );
};
