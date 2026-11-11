import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TechniqueDefinition } from "../../../domain/types";
import { checkExperiment, type ExperimentVerdict } from "../../check/checkExperiment";
import { buildFromDocument, type BuildDiagnostic, type BuildResult, type BuiltExperiment } from "../../experiment/build";
import { catalogueTechnique, resolvePart, type Catalogue } from "../../experiment/catalogue";
import { resolveDocumentParts } from "../../experiment/compose";
import { declaredIn } from "../../experiment/connections";
import type { ExperimentDocument } from "../../experiment/document";
import { loadExperimentDraft, saveExperimentDraft } from "../../experiment/draftStore";
import type { PartChoices, ResolvePart } from "../../experiment/partChoices";
import { load3DCatalogue } from "../../labs3d";
import type { SaveStatus } from "../useStudio3DDraft";
import { addPart, blankExperiment, EditRefused, newPartId } from "./experimentEdits";

/**
 * The experiment a teacher builds from parts in the 3D Studio (stage S09 of the composable 3D plan, 2026-11-10):
 * an experiment document (`experiment/document.ts`), changed only through the pure changes in `experimentEdits.ts`,
 * each one labelled and undoable, and kept in this browser by `draftStore.ts`, never under the technique draft's key.
 *
 * While the experiment mode is showing, a short pause after each change builds the document as a teacher's
 * experiment (`buildFromDocument`) and plays it with the automatic player (`checkExperiment`). Building takes tens of
 * milliseconds, so there is no Check button. A document that does not build keeps the last build that did, marked
 * out of date, for the bench and the preview.
 */

export type ExperimentSelection =
  | { kind: "part"; id: string }
  /** A group of lab steps. */
  | { kind: "group"; id: string }
  /** A bench item, by its id in the document's bench. */
  | { kind: "item"; id: string }
  | undefined;

interface Snapshot {
  document: ExperimentDocument;
  label: string;
  selection: ExperimentSelection;
}

/** What the last finished check found, for one revision of the document. */
export interface ExperimentCheck {
  revision: number;
  /** Each part as its technique, by instance id; a part the library would not make is in `refusals` instead. */
  techniques: Map<string, TechniqueDefinition>;
  refusals: Map<string, string>;
  /** The document check's, the compiler's and the validator's own words; empty when it built cleanly. */
  diagnostics: BuildDiagnostic[];
  /** Present when this revision built. */
  built?: BuiltExperiment;
  verdict?: ExperimentVerdict;
}

/** The last revision that built, which the bench and the preview show while a later one does not. */
export interface GoodBuild {
  revision: number;
  built: BuiltExperiment;
  verdict: ExperimentVerdict;
}

/** How long after the last change the experiment is built and played. */
const CHECK_PAUSE_MS = 300;
const SAVE_PAUSE_MS = 400;

/**
 * The library's techniques, each made once per part and choices. Every caller gets its own copy, since the compiler
 * is given the techniques it builds from.
 */
const madeParts = new Map<string, Promise<TechniqueDefinition>>();
const resolverFor = (catalogue: Catalogue): ResolvePart => (part: string, choices: PartChoices) => {
  const key = `${part}\u0000${JSON.stringify(choices)}`;
  let made = madeParts.get(key);
  if (!made) {
    made = resolvePart(catalogue, part, choices);
    madeParts.set(key, made);
    made.catch(() => { if (madeParts.get(key) === made) madeParts.delete(key); });
  }
  return made.then((technique) => structuredClone(technique));
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const useExperimentDraft = (active: boolean) => {
  const initial = useMemo(loadExperimentDraft, []);
  const [document, setDocument] = useState<ExperimentDocument>(() => initial ?? blankExperiment());
  const [revision, setRevision] = useState(0);
  const [savedRevision, setSavedRevision] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [redoStack, setRedoStack] = useState<Snapshot[]>([]);
  const [lastChange, setLastChange] = useState<string | undefined>(initial ? "Opened the saved experiment" : undefined);
  const [selection, setSelection] = useState<ExperimentSelection>();
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>();
  const [catalogue, setCatalogue] = useState<Catalogue>();
  const [libraryError, setLibraryError] = useState<string>();
  const [check, setCheck] = useState<ExperimentCheck>();
  const [good, setGood] = useState<GoodBuild>();

  // The parts library, once the mode is first shown.
  useEffect(() => {
    if (!active || catalogue) return undefined;
    let current = true;
    load3DCatalogue().then(
      (loaded) => { if (current) { setCatalogue(loaded); setLibraryError(undefined); } },
      (error: unknown) => { if (current) setLibraryError(`The parts library could not be read: ${messageOf(error)}`); },
    );
    return () => { current = false; };
  }, [active, catalogue]);

  const resolve = useMemo(() => (catalogue ? resolverFor(catalogue) : undefined), [catalogue]);
  const declared = useMemo(() => (catalogue ? declaredIn(catalogue) : undefined), [catalogue]);

  // The document and selection as the last change left them, so a change made after an await, or two in one
  // event, builds on the one before it rather than on what the last render saw.
  const latest = useRef({ document, selection });
  latest.current = { document, selection };
  // The stacks as the last render left them, for the same reason: the Undo on a "Removed" toast is the undo of the
  // render before the removal, and must still undo the removal.
  const stacks = useRef({ undoStack, redoStack });
  stacks.current = { undoStack, redoStack };

  const record = (label: string, next: ExperimentDocument, nextSelection: ExperimentSelection) => {
    const before = latest.current;
    latest.current = { document: next, selection: nextSelection };
    setUndoStack((stack) => [...stack, { document: before.document, label, selection: before.selection }]);
    setRedoStack([]);
    setDocument(next);
    setRevision((value) => value + 1);
    setSelection(nextSelection);
    setLastChange(label);
    setMessage(undefined);
  };

  /**
   * One labelled change. A change the edits refuse leaves the document as it was and says why in the teacher's
   * words; a change that gives back the same document is not a step to undo.
   */
  const edit = (label: string, change: (current: ExperimentDocument) => ExperimentDocument, options: { selection?: ExperimentSelection } = {}): boolean => {
    const current = latest.current.document;
    let next: ExperimentDocument;
    try {
      next = change(current);
    } catch (error) {
      if (!(error instanceof EditRefused)) throw error;
      setMessage({ text: error.message, tone: "error" });
      return false;
    }
    if (next === current) return true;
    record(label, next, "selection" in options ? options.selection : latest.current.selection);
    return true;
  };

  /** A whole document in place of the open one (New, Open): undoable like any change. */
  const replace = (label: string, next: ExperimentDocument) => record(label, next, undefined);

  /**
   * A library entry, made with nothing chosen and added where the teacher put it (at the end by default). It shares
   * the vessel the part before it hands on, and its results are connected as the library suggests (S10).
   */
  const addFromLibrary = async (entryId: string, index?: number): Promise<string | undefined> => {
    const entry = catalogue && catalogueTechnique(catalogue, entryId);
    if (!entry || !resolve) return undefined;
    let technique: TechniqueDefinition;
    try {
      technique = await resolve(entry.id, {});
    } catch (error) {
      setMessage({ text: `"${entry.part.title}" could not be made: ${messageOf(error)}`, tone: "error" });
      return undefined;
    }
    const added = newPartId(latest.current.document, entry);
    return edit(`Add ${technique.title}`, (current) => addPart(current, { entry, technique }, index, catalogue),
      { selection: { kind: "part", id: added } }) ? added : undefined;
  };

  const restore = (from: Snapshot[], to: (update: (stack: Snapshot[]) => Snapshot[]) => void, drop: (update: (stack: Snapshot[]) => Snapshot[]) => void, verb: string) => {
    const entry = from.at(-1);
    if (!entry) return;
    const before = latest.current;
    latest.current = { document: entry.document, selection: entry.selection };
    to((stack) => [...stack, { document: before.document, label: entry.label, selection: before.selection }]);
    drop((stack) => stack.slice(0, -1));
    setDocument(entry.document);
    setRevision((value) => value + 1);
    setSelection(entry.selection);
    setLastChange(`${verb} ${entry.label}`);
    setMessage(undefined);
  };
  const undo = () => restore(stacks.current.undoStack, setRedoStack, setUndoStack, "Undid");
  const redo = () => restore(stacks.current.redoStack, setUndoStack, setRedoStack, "Redid");

  // Saving: automatic, in this browser only, and only once the teacher has changed something.
  useEffect(() => {
    if (revision === savedRevision) return undefined;
    setSaveStatus("saving");
    const timer = window.setTimeout(() => {
      if (saveExperimentDraft(document)) {
        setSavedRevision(revision);
        setSaveStatus("saved");
      } else {
        setSaveStatus("unavailable");
      }
    }, SAVE_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [document, revision, savedRevision]);

  // Building and playing, a short pause after the last change, only while the mode is showing. A result that
  // arrives after a later change is dropped.
  const runs = useRef(0);
  useEffect(() => {
    if (!active || !resolve || check?.revision === revision) return undefined;
    const run = ++runs.current;
    const timer = window.setTimeout(() => {
      void (async () => {
        const { techniques, refusals } = await resolveDocumentParts(document, resolve);
        let result: BuildResult;
        try {
          result = await buildFromDocument({ document, resolvePart: resolve, ...(declared ? { declared } : {}), authority: "teacher" });
        } catch (error) {
          result = { ok: false, diagnostics: [{ severity: "error", message: `The experiment could not be built: ${messageOf(error)}` }] };
        }
        if (run !== runs.current) return;
        if (!result.ok) {
          setCheck({ revision, techniques, refusals, diagnostics: result.diagnostics });
          return;
        }
        let verdict: ExperimentVerdict;
        try {
          verdict = checkExperiment(result.built, { answers: document.modelAnswers ?? {} });
        } catch (error) {
          verdict = { completes: false, steps: 0, findings: [{ severity: "error", kind: "no-build", message: `The automatic player could not play the experiment: ${messageOf(error)}` }] };
        }
        setCheck({ revision, techniques, refusals, diagnostics: result.diagnostics, built: result.built, verdict });
        setGood({ revision, built: result.built, verdict });
      })();
    }, CHECK_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [active, check?.revision, declared, document, resolve, revision]);

  const clearMessage = useCallback(() => setMessage(undefined), []);

  return {
    document,
    revision,
    selection,
    setSelection,
    edit,
    replace,
    addFromLibrary,
    undo,
    redo,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    lastChange,
    saveStatus,
    message,
    setMessage,
    clearMessage,
    catalogue,
    libraryError,
    resolve,
    /** The last finished check, which may be for an earlier revision while the next one runs. */
    check,
    /** True from a change until its check has finished. */
    checking: check?.revision !== revision,
    /** The last build that worked; `good.revision !== revision` means it is out of date. */
    good,
    /** Nothing in it yet: no parts, no lab steps and nothing on the bench. */
    isEmpty: document.parts.length === 0 && !document.steps?.length && document.bench.length === 0,
  };
};

export type ExperimentController = ReturnType<typeof useExperimentDraft>;
