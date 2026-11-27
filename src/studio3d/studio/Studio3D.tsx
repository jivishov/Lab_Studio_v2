import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LabDefinition, TechniqueDefinition } from "../../domain/types";
import { downloadJson, parseImportedJson } from "../../studio/importExport";
import { labDraftFromTechnique, serializeStudioArtifact, studioArtifactFilename, type StudioArtifactKind } from "../../studio/studioArtifact";
import { isRunnableReadiness } from "../../studio/studioReadiness";
import { studioTemplates } from "../../studio/studioState";
import { collectStudioEquipmentIds } from "../../studio/studioValidation";
import { workflowSourceId } from "../../studio/workflowConfiguration";
import { equipment3dReadiness } from "../equipment3d/readiness";
import type { ExperimentDocument } from "../experiment/document";
import { FILE_LIMITS, tooLargeToRead } from "../experiment/fileLimits";
import { experimentFingerprint } from "../experiment/share";
import { Icon } from "../ui/Icon";
import { THEME_LABELS, useStudio3DTheme } from "../ui/theme";
import { addStartingItem, StartingBench, StartingInventory, StartingItemInspector, startingState, techniqueBench } from "./BenchSetupView";
import { removeConnection } from "./draftEdits";
import { EquipmentTurntable } from "./EquipmentTurntable";
import { useExperimentBench } from "./experiment/experimentBench";
import { ExperimentFlow } from "./experiment/ExperimentFlow";
import { ExperimentInspector } from "./experiment/ExperimentInspector";
import { experimentFileName, experimentFileText } from "./experiment/experimentFiles";
import { checkItems, runCards, runVerdict } from "./experiment/experimentFlowModel";
import { ExperimentOpenDialog } from "./experiment/ExperimentOpenDialog";
import { ExperimentPreview, type PreviewFrom } from "./experiment/ExperimentPreview";
import { ResultsReaderDialog } from "./experiment/ResultsReaderDialog";
import { ShareDialog } from "./experiment/ShareDialog";
import { blankExperiment, setExperimentInfo } from "./experiment/experimentEdits";
import { usePartFamilies } from "./experiment/partsLibrary";
import { useExperimentDraft } from "./experiment/useExperimentDraft";
import { FlowView } from "./FlowView";
import { isFlattenedDraft } from "./flowModel";
import { Inspector, type DragPreview, type InspectorTab } from "./Inspector";
import { LibraryPanel } from "./LibraryPanel";
import type { LibraryDrag } from "./libraryDrag";
import { PreviewView } from "./PreviewView";
import { ConfigureWorkflowDialog, Dialog, HelpDialog, ImportErrorsDialog, OpenDialog, OriginalStudioDialog, ReplaceDraftDialog } from "./StudioDialogs";
import { readStudioUi, updateStudioUi, type StageView, type StudioEditing } from "./studioUi";
import { needsTeacherSetup, useTechniqueCatalogue } from "./techniqueCatalog";
import { useStudio3DDraft } from "./useStudio3DDraft";

/**
 * Studio 3D (handoff §4; plan §4.6): the original Studio's mechanism with a new face. Find on the
 * left, make in the centre, understand and adjust on the right (clarity rule 1). Every edit is one
 * Studio transaction; the draft lives under its own storage key. Stage preferences are kept under
 * `lab-studio:3d:v1:studio-ui` (§3.8), never with the draft.
 *
 * It edits two kinds of thing (stage S09, 2026-11-10): the draft it has always kept, a technique or
 * an older flat experiment, unchanged; and an experiment built from parts, a document of its own
 * (`experiment/useExperimentDraft.ts`) that the Studio builds and plays as the teacher works. One
 * shell shows either; the experiment's own regions live in `experiment/`.
 */
type Pill = { label: string; tone: "ok" | "warn" | "neutral" | "err"; icon: string };
type DialogState =
  | { kind: "open" } | { kind: "help" } | { kind: "original" } | { kind: "import-errors"; errors: string[] }
  | { kind: "configure"; technique: TechniqueDefinition; pack?: number } | { kind: "inspect-equipment"; instanceId: string }
  | { kind: "replace"; action: string; run: () => void; experiment?: boolean } | { kind: "open-experiment" } | { kind: "share" }
  | { kind: "results" };

/** The split Preview view (§4.6) appears from 1600 px; the value follows the window. */
const SPLIT_FROM = 1600;
const useWindowWidth = () => {
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 0 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return width;
};

export const Studio3D = () => {
  const studio = useStudio3DDraft();
  const { draft, artifactKind, readiness, selection, setSelection, readOnly, commit } = studio;
  const { techniques, loading } = useTechniqueCatalogue();
  const initialUi = useMemo(readStudioUi, []);
  const [view, setViewState] = useState<StageView>(initialUi.view);
  const [editing, setEditingState] = useState<StudioEditing>(initialUi.editing);
  const experiment = useExperimentDraft(editing === "experiment");
  const inExperiment = editing === "experiment";
  const partFamilies = usePartFamilies(experiment.catalogue, experiment.resolve);
  const [tab, setTab] = useState<InspectorTab>("selected");
  const [expanded, setExpanded] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [sheet, setSheet] = useState(initialUi.sheet);
  const [dialog, setDialog] = useState<DialogState>();
  const [newOpen, setNewOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, setTheme] = useStudio3DTheme();
  const otherTheme = theme === "hud" ? "light" : "hud";
  const [toast, setToast] = useState<{ text: string; action?: { label: string; run: () => void }; tone?: "error" }>();
  const [focus, setFocus] = useState<{ nodeId?: string; version: number }>({ version: 0 });
  const [partPreview, setPartPreview] = useState<PreviewFrom>();
  const [flowFocusVersion, setFlowFocusVersion] = useState(0);
  const [dragItem, setDragItem] = useState<LibraryDrag>();
  const [hotEdge, setHotEdge] = useState<number>();
  const [lastRunnable, setLastRunnable] = useState<LabDefinition>();
  const fileRef = useRef<HTMLInputElement>(null);
  const width = useWindowWidth();

  const setView = (next: StageView) => { setViewState(next); updateStudioUi({ view: next }); };
  const setEditing = (next: StudioEditing) => { setEditingState(next); updateStudioUi({ editing: next }); };
  const setSheetHeight = (share: number) => { setSheet(share); updateStudioUi({ sheet: share }); };
  const showToast = useCallback((text: string, action?: { label: string; run: () => void }) => setToast({ text, ...(action ? { action } : {}) }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(undefined), toast.tone === "error" ? 8000 : 4000);
    return () => window.clearTimeout(t);
  }, [toast]);
  useEffect(() => { if (studio.message) setToast({ text: studio.message.text, ...(studio.message.tone === "error" ? { tone: "error" as const } : {}) }); }, [studio.message]);
  useEffect(() => { if (experiment.message) setToast({ text: experiment.message.text, ...(experiment.message.tone === "error" ? { tone: "error" as const } : {}) }); }, [experiment.message]);

  // Status (clarity rule 4): the readiness chip, the stage badge and the inspector footer.
  const failures = readiness.diagnostics.filter((d) => d.severity === "fail").length;
  const warnings = readiness.diagnostics.filter((d) => d.severity === "warning").length;
  const issues = failures + warnings;
  const runnable = isRunnableReadiness(readiness);
  const models = equipment3dReadiness(collectStudioEquipmentIds(draft));
  // Only a draft of copied steps is flattened; an imported experiment carrying a technique is not (fidelity review, 2026-11-27).
  const flattened = artifactKind === "lab" && isFlattenedDraft(draft);
  const needsSetup = draft.techniques.some((t) => needsTeacherSetup(t)) || readiness.diagnostics.some((d) => d.id.startsWith("unresolved-configuration"));
  const catalogueOf = (id: string) => techniques.find((t) => t.id === id);
  const publishedPack = readOnly ? catalogueOf(readOnly.techniqueId)?.pack : undefined;
  const pill: Pill = readOnly ? { label: "Read-only", tone: "neutral", icon: "lock" }
    : draft.compositionManifest?.status === "detached" ? { label: "Detached from compiler", tone: "warn", icon: "link" }
      : flattened ? { label: "Flattened", tone: "neutral", icon: "cards" }
        : draft.techniques.some((t) => catalogueOf(workflowSourceId(t))?.status === "host") ? { label: "Host-bound", tone: "warn", icon: "lock" }
          : !models.ready ? { label: "Not yet in 3D", tone: "neutral", icon: "cube" }
            : needsSetup ? { label: "Needs setup", tone: "warn", icon: "clip" }
              // "3D-ready" claims the draft runs; until it does, the pill names the Studio's own level.
              : !runnable ? { label: readiness.label, tone: "neutral", icon: "pencil" }
                : { label: "3D-ready", tone: "ok", icon: "check" };
  const eyebrow = artifactKind === "technique"
    ? `Technique / ${readOnly ? (publishedPack ? `Pack ${publishedPack}` : "Published") : draft.id.endsWith("-copy") ? "Draft copy" : "Draft"}`
    : "Experiment / Draft";
  const saveText = readOnly ? "Published technique · not saved" : studio.saveStatus === "saving" ? "Saving…" : studio.saveStatus === "unavailable" ? "Not saved: storage is unavailable" : "Saved in this browser";

  // The preview keeps the last runnable draft while the current one is not (as the 2D PreviewPanel).
  useEffect(() => { if (runnable) setLastRunnable(draft); }, [draft, runnable]);

  // ------------------------------------------------------------------ replacing the draft
  /**
   * Studio 3D keeps one draft in this browser, so New, Open and Import confirm before replacing
   * one with content (undo also brings it back during the session).
   */
  const hasContent = !readOnly && (draft.process.nodes.length > 0 || (draft.initialState?.equipment.length ?? 0) > 0);
  const guardReplace = (action: string, run: () => void) => {
    if (hasContent) setDialog({ kind: "replace", action, run });
    else run();
  };

  // ------------------------------------------------------------------ adding from the library
  const selectedNodeId = selection?.kind === "node" ? selection.id : undefined;
  const addFromLibrary = (item: LibraryDrag, anchor?: { anchorNodeId: string; placement: "after" }) => {
    if (readOnly) { showToast("This published technique is read-only. Choose “Edit a copy” to change it."); return; }
    if (item.kind === "equipment") {
      if (view !== "bench") setView("bench");
      addStartingItem(studio, item.id);
      return;
    }
    if (item.kind === "technique") {
      const entry = catalogueOf(item.id);
      if (!entry?.definition) { showToast(entry?.error ?? "That technique has not loaded yet."); return; }
      setDialog({ kind: "configure", technique: entry.definition, ...(entry.pack ? { pack: entry.pack } : {}) });
      return;
    }
    const template = studioTemplates.find((t) => t.id === item.id);
    if (!template) return;
    const before = new Set(draft.process.nodes.map((n) => n.id));
    const target = anchor ?? (selectedNodeId ? { anchorNodeId: selectedNodeId, placement: "after" as const } : undefined);
    const label = target ? `Insert ${template.title}` : `Add ${template.title}`;
    const result = commit(label, [{ type: "appendTemplateStep", templateId: template.id, ...(target ? { options: target } : {}) }]);
    if (result.ok) {
      const inserted = result.draft.process.nodes.find((n) => !before.has(n.id));
      if (inserted) setSelection({ kind: "node", id: inserted.id });
    }
  };
  /** An experiment's part from the library: at `index` among the parts, else after the selected part, else at the end. */
  const addPart = (entryId: string, index?: number) => {
    const selected = experiment.selection?.kind === "part" ? experiment.selection.id : undefined;
    const after = selected ? experiment.document.parts.findIndex((part) => part.instanceId === selected) : -1;
    void experiment.addFromLibrary(entryId, index ?? (after >= 0 ? after + 1 : undefined));
  };
  const addToExperiment = (item: LibraryDrag) => {
    if (item.kind === "part") addPart(item.id);
  };
  const appendWorkflow = (technique: TechniqueDefinition, values: Record<string, string>, approved: boolean): string | undefined => {
    const before = new Set(draft.process.nodes.map((n) => n.id));
    const result = commit(`Append workflow · ${technique.title}`, [{ type: "appendConfiguredWorkflow", technique, values, approved }]);
    if (!result.ok) return result.error;
    const first = result.draft.process.nodes.find((n) => !before.has(n.id));
    if (first) setSelection({ kind: "node", id: first.id });
    setDialog(undefined);
    setFlowFocusVersion((v) => v + 1);
    return undefined;
  };

  // Frame S2: while a library step is dragged over the Flow, the inspector names the operation.
  const dragTemplate = dragItem?.kind === "template" ? studioTemplates.find((t) => t.id === dragItem.id) : undefined;
  const dragPreview: DragPreview | undefined = dragTemplate && view === "flow" ? (() => {
    const edge = hotEdge !== undefined ? draft.process.edges[hotEdge] : undefined;
    const anchorId = edge?.from ?? selectedNodeId;
    const titleOf = (id?: string) => (id ? draft.process.nodes.find((n) => n.id === id)?.title : undefined);
    return { title: dragTemplate.title, ...(dragTemplate.verb ? { verb: dragTemplate.verb } : {}),
      ...(titleOf(anchorId) ? { anchorTitle: titleOf(anchorId) } : {}), ...(edge ? { nextTitle: titleOf(edge.to) } : {}) };
  })() : undefined;

  // ------------------------------------------------------------------ open, import and export
  const openPublished = (technique: TechniqueDefinition) => {
    setDialog(undefined);
    guardReplace(`Open ${technique.title}`, () => {
      studio.openPublished(technique);
      setDialog(undefined);
      setView("flow");
      setFlowFocusVersion((v) => v + 1);
    });
  };
  /**
   * New (§4.8). A technique replaces the technique draft. An experiment is always one built from parts (S09): it
   * replaces the experiment kept in this browser and never touches the technique draft, so nothing in the Studio
   * starts a flat experiment any more; one already in the technique draft still opens there.
   */
  const createNew = (kind: "technique" | "experiment") => {
    if (kind === "technique") {
      guardReplace("Start a new technique", () => {
        studio.createNew("technique");
        setDialog(undefined);
        setEditing("draft");
        setView("flow");
      });
      return;
    }
    const run = () => {
      const blank = blankExperiment();
      // Each blank has its own id (M1), so an experiment that is already blank is compared with the id set aside.
      if (JSON.stringify({ ...experiment.document, id: blank.id }) !== JSON.stringify(blank)) experiment.replace("New experiment", blank);
      setPartPreview(undefined);
      setEditing("experiment");
      setView("flow");
    };
    if (experiment.isEmpty) run();
    else setDialog({ kind: "replace", action: "Start a new experiment", run, experiment: true });
  };
  /** The other draft kept in this browser: the experiment built from parts, or the technique draft. */
  const switchTo = (next: StudioEditing) => {
    setDialog(undefined);
    setEditing(next);
    setView("flow");
    setTab("selected");
    setFlowFocusVersion((v) => v + 1);
  };
  const exportDraft = () => {
    try {
      downloadJson(studioArtifactFilename(artifactKind, draft), serializeStudioArtifact(artifactKind, draft));
      showToast(`Exported ${studioArtifactFilename(artifactKind, draft)}.`);
    } catch (error) {
      setDialog({ kind: "import-errors", errors: (error instanceof Error ? error.message : String(error)).split("\n") });
    }
  };
  const importFile = async (file: File) => {
    if (tooLargeToRead(file, FILE_LIMITS.studioImport)) {
      setDialog({ kind: "import-errors", errors: [`“${file.name}” is far larger than any experiment or technique, so it was not imported.`] });
      return;
    }
    const parsed = parseImportedJson(await file.text());
    if (!parsed.ok || !parsed.value) { setDialog({ kind: "import-errors", errors: parsed.errors }); return; }
    const value = parsed.value;
    const kind: StudioArtifactKind = "audience" in value ? "lab" : "technique";
    const next: LabDefinition = "audience" in value ? value : labDraftFromTechnique(value);
    guardReplace(`Import ${file.name}`, () => {
      commit(`Import ${file.name}`, [{ type: "replaceDraft", draft: next }], { artifactKind: kind, selection: undefined, readOnly: null });
      setDialog(undefined);
      if (inExperiment) { setEditing("draft"); setView("flow"); }
      setFlowFocusVersion((v) => v + 1);
    });
  };

  // ------------------------------------------------------------------ the experiment's file and examples
  const saveExperimentFile = () => {
    const name = experimentFileName(experiment.document);
    downloadJson(name, experimentFileText(experiment.document));
    showToast(`Saved ${name}.`);
  };
  /** An example or a file in place of the experiment: undoable, and confirmed first when it has anything in it. */
  const openExperiment = (next: ExperimentDocument, action: string) => {
    const run = () => {
      experiment.replace(action, next);
      setPartPreview(undefined);
      setView("flow");
      setFlowFocusVersion((v) => v + 1);
    };
    setDialog(undefined);
    if (experiment.isEmpty) run();
    else setDialog({ kind: "replace", action, run, experiment: true });
  };
  const openDialog = () => setDialog({ kind: inExperiment ? "open-experiment" : "open" });

  // Undo and redo everywhere but in text fields (§4.9); Esc leaves expanded mode.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement | null)?.closest?.("input, textarea, select")) return;
      if (event.key === "Escape" && expanded && !dialog) { setExpanded(false); return; }
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      const history = inExperiment ? experiment : studio;
      if (key === "z" && !event.shiftKey) { event.preventDefault(); history.undo(); }
      else if (key === "y" || (key === "z" && event.shiftKey)) { event.preventDefault(); history.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const previewFrom = (nodeId: string) => {
    setFocus((f) => ({ nodeId, version: f.version + 1 }));
    setView("preview");
  };
  const previewPart = (instanceId: string, firstStepId?: string) => {
    setPartPreview((from) => ({ instanceId, ...(firstStepId !== undefined ? { firstStepId } : {}), version: (from?.version ?? 0) + 1 }));
    setView("preview");
  };
  // In the Preview view the preview follows the selected step (§4.6).
  useEffect(() => {
    if (view === "preview" && selectedNodeId) setFocus((f) => (f.nodeId === selectedNodeId ? f : { nodeId: selectedNodeId, version: f.version + 1 }));
  }, [selectedNodeId, view]);

  // The badge counts what the learner starts with, including items the runtime adds (§4.5).
  const techBench = techniqueBench(studio, showToast);
  const experimentBench = useExperimentBench(experiment);
  const benchLab = inExperiment ? experimentBench.lab : draft;
  const benchCounts = useMemo(() => {
    try {
      const instances = benchLab ? startingState(benchLab).equipmentInstances : [];
      return { bench: instances.filter((i) => i.location === "workbench" || i.location === "snapZone").length, shelf: instances.filter((i) => i.location === "shelf").length };
    } catch {
      return { bench: 0, shelf: 0 };
    }
  }, [benchLab]);
  const experimentSteps = experiment.good?.built.lab.process.nodes.length;
  const badge = inExperiment
    ? view === "bench" ? `Starting bench · ${benchCounts.bench} on bench · ${benchCounts.shelf} on shelf`
      : view === "preview" ? `Preview${experimentSteps !== undefined ? ` · ${experimentSteps} steps` : ""}`
        : `Experiment · ${experiment.document.parts.length} part${experiment.document.parts.length === 1 ? "" : "s"}${experimentSteps !== undefined ? ` · ${experimentSteps} steps` : ""}`
    : view === "bench"
    ? `Starting bench · ${benchCounts.bench} on bench · ${benchCounts.shelf} on shelf`
    : view === "preview" ? `Preview · ${readiness.label}`
      : flattened ? `Experiment · Flattened · ${draft.process.nodes.length} steps`
        : `Process · ${draft.process.nodes.length} step${draft.process.nodes.length === 1 ? "" : "s"} · ${issues} issue${issues === 1 ? "" : "s"}`;

  const selectedEquipment = selection?.kind === "equipment" ? selection.id : undefined;

  // The experiment's verdict in words (§4.2), with the part or group it points at.
  const experimentCards = useMemo(() => runCards(experiment.document, experiment.catalogue, experiment.check), [experiment.catalogue, experiment.check, experiment.document]);
  const verdict = runVerdict(experiment.document, experiment.check, experimentCards);
  const verdictCard = experimentCards.find((card) => card.id === verdict.owner);
  // Share (stage S13) only what the check, finished for this very revision, says students can complete.
  const canShare = !experiment.checking && verdict.tone === "ok" && Boolean(experiment.catalogue);
  const experimentIssues = checkItems(experiment.document, experiment.check).length;
  const selectCard = (id: string) => {
    const card = experimentCards.find((candidate) => candidate.id === id);
    if (!card) return;
    experiment.setSelection({ kind: card.kind, id });
    setTab("selected");
  };
  const topSaveStatus = inExperiment ? experiment.saveStatus : studio.saveStatus;
  const topSaveText = !inExperiment ? saveText
    : topSaveStatus === "saving" ? "Saving…" : topSaveStatus === "unavailable" ? "Not saved: storage is unavailable" : "Saved in this browser";

  const flowView = inExperiment
    ? <ExperimentFlow experiment={experiment} onInspect={() => setTab("selected")} onToast={showToast} onAddPart={addPart} focusVersion={flowFocusVersion} onOpen={openDialog} />
    : <FlowView studio={studio} onInspect={() => setTab("selected")} onAddFromLibrary={addFromLibrary} onToast={showToast} onHotEdge={setHotEdge} focusVersion={flowFocusVersion} />;
  const empty = draft.process.nodes.length === 0;
  const splitPreview = view === "preview" && width >= SPLIT_FROM;
  const stage = (
    <section className={`s3d-stage${view !== "flow" ? " is-dark" : ""}`} aria-label="Stage">
      <div className="s3d-gbadge"><span className={`s3d-gbadge__t${issues && view === "flow" && !inExperiment ? " is-warn" : ""}`}>{badge}</span></div>
      <div className="s3d-seg" role="tablist" aria-label="Stage view">
        {(["flow", "bench", "preview"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? "is-on" : ""} onClick={() => setView(id)}>
            {id === "flow" ? "Flow" : id === "bench" ? "Starting bench" : "Preview"}
          </button>
        ))}
      </div>
      <button type="button" className="s3d-stage__expand" aria-label={expanded ? "Leave expanded view" : "Expand the stage"} aria-pressed={expanded} onClick={() => setExpanded((v) => !v)}><Icon name="expand" /></button>
      {inExperiment ? null : readOnly ? (
        <div className="s3d-banner" role="status"><Icon name="lock" /><span><b>Published technique · read-only.</b></span>
          <button type="button" className="s3d-button s3d-button--primary" onClick={() => { studio.editCopy(); setTab("selected"); }}>Edit a copy</button></div>
      ) : draft.compositionManifest?.status === "detached" ? (
        <div className="s3d-banner" role="status"><Icon name="link" /><span><b>Detached from the compiler.</b> Edits are not compiled until the compiler runs again.</span></div>
      ) : null}
      {inExperiment ? (
        view === "flow" ? flowView
          : view === "bench" ? <StartingBench source={experimentBench} onInspect={(id) => { experiment.setSelection({ kind: "item", id }); setTab("selected"); }} />
            : <ExperimentPreview experiment={experiment} from={partPreview} onFromStart={() => setPartPreview(undefined)} expanded={expanded} onExpand={setExpanded} />
      ) : view === "flow" ? (
        empty ? (
          <div className="s3d-stage-empty">
            <div className="s3d-glass-card">
              <div className="s3d-empty-title">{artifactKind === "technique" ? "Build your technique" : "Build your experiment"}</div>
              <p>{artifactKind === "technique" ? "Drag a step from the library, or open a published technique." : "Add a published technique from the library, or drag a step onto the flow."}</p>
              <button type="button" className="s3d-button s3d-button--primary" onClick={() => setDialog({ kind: "open" })}>Open a published technique</button>
            </div>
            {flowView}
          </div>
        ) : flowView
      ) : view === "bench" ? (
        <StartingBench source={techBench} onInspect={(instanceId) => setDialog({ kind: "inspect-equipment", instanceId })} />
      ) : (
        <PreviewView studio={studio} lastRunnable={lastRunnable} focusNodeId={focus.nodeId} focusVersion={focus.version}
          onFocus={(nodeId) => { setSelection({ kind: "node", id: nodeId }); setFocus((f) => ({ nodeId, version: f.version + 1 })); }}
          expanded={expanded} onExpand={setExpanded} />
      )}
    </section>
  );

  return (
    <div className={`s3d-studio${expanded ? " is-expanded" : ""}${libraryOpen ? " is-library-open" : ""}`} style={{ ["--s3d-sheet" as string]: `${Math.round(sheet * 100)}%` }}>
      <header className="s3d-studio-top">
        <button type="button" className="s3d-button s3d-button--icon s3d-studio-top__library" aria-label="Library" aria-expanded={libraryOpen} onClick={() => setLibraryOpen((v) => !v)}><Icon name="menu" /></button>
        <div className="s3d-brand"><span className="s3d-mark"><Icon name="flask" size={18} /></span>Lab Studio</div>
        <span className="s3d-divider" />
        <span className="s3d-context">Studio 3D</span>
        {inExperiment ? (
          <>
            <span className="s3d-divider" />
            <span className={`s3d-verdict is-${verdict.tone}${experiment.checking ? " is-checking" : ""}`} role="status" title={verdict.text}>
              <Icon name={verdict.tone === "ok" ? "check" : verdict.tone === "err" ? "x" : "info"} size={14} />
              <span className="s3d-verdict__text">{verdict.text}</span>
              {verdictCard ? <button type="button" className="s3d-link" onClick={() => selectCard(verdictCard.id)}>Select {verdictCard.kind === "part" ? "the part" : "the lab steps"}</button> : null}
            </span>
          </>
        ) : null}
        <span className="s3d-grow" />
        <span className={`s3d-save${topSaveStatus === "unavailable" ? " is-warn" : readOnly && !inExperiment ? " is-off" : ""}`} role="status">{topSaveText}</span>
        {inExperiment ? (
          <button type="button" className={`s3d-chip s3d-chip-button s3d-chip--${!experiment.check ? "neutral" : experimentIssues ? "err" : "ok"}`} onClick={() => setTab("checks")} title="Open Checks">
            {!experiment.check ? "Checking…" : <><Icon name={experimentIssues ? "x" : "check"} size={12} />{experimentIssues ? `${experimentIssues} issue${experimentIssues === 1 ? "" : "s"}` : "Ready"}</>}
          </button>
        ) : (
          <button type="button" className={`s3d-chip s3d-chip-button s3d-chip--${issues ? "err" : "ok"}`} onClick={() => setTab("checks")} title="Open Checks">
            <Icon name={issues ? "x" : "check"} size={12} />{issues ? `${issues} issue${issues === 1 ? "" : "s"}` : "Ready"}
          </button>
        )}
        <button type="button" className="s3d-button s3d-button--primary" onClick={() => setView("preview")}><Icon name="play" />Preview</button>
        {inExperiment
          ? (
            <>
              <button type="button" className="s3d-button" onClick={saveExperimentFile}>Save to file</button>
              <button type="button" className="s3d-button" disabled={!canShare} onClick={() => setDialog({ kind: "share" })}
                title={canShare ? "Share with students as a link or a file" : "Share when the check says students can complete this experiment."}><Icon name="link" />Share</button>
            </>
          )
          : <button type="button" className="s3d-button" onClick={exportDraft}>Export</button>}
        <button type="button" className="s3d-button s3d-button--icon s3d-button--quiet" aria-label="Help" onClick={() => setDialog({ kind: "help" })}><Icon name="help" /></button>
        <span className="s3d-popover-anchor">
          <button type="button" className="s3d-button s3d-button--icon s3d-button--quiet" aria-label="More" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}><Icon name="dots" /></button>
          {moreOpen ? (
            <div className="s3d-popmenu s3d-popmenu--right" role="menu" onClick={() => setMoreOpen(false)}>
              <button type="button" role="menuitem" onClick={() => fileRef.current?.click()}><Icon name="upload" />Import…</button>
              {inExperiment ? <button type="button" role="menuitem" onClick={() => setDialog({ kind: "results" })}><Icon name="check" />Open a student’s results…</button> : null}
              {inExperiment ? null : <button type="button" role="menuitem" onClick={() => setDialog({ kind: "original" })}><Icon name="link" />Open in the original Studio…</button>}
              <button type="button" role="menuitem" onClick={() => setDialog({ kind: "help" })}><Icon name="help" />Keyboard shortcuts</button>
              <button type="button" role="menuitem" onClick={() => setTheme(otherTheme)}><Icon name="eye" />Use the {THEME_LABELS[otherTheme]} theme</button>
            </div>
          ) : null}
        </span>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ""; }} />
      </header>
      <div className="s3d-studio-head">
        <div className="s3d-studio-head__text">
          {inExperiment ? (
            <>
              <div className="s3d-eyebrow">Experiment / Draft</div>
              <h1>
                <TitleField value={experiment.document.title} disabled={false}
                  onCommit={(title) => experiment.edit(`Rename to ${title}`, (current) => setExperimentInfo(current, { title }))} />
                <span className="s3d-chip s3d-chip--neutral s3d-pill"><Icon name="cards" size={12} />Built from parts</span>
              </h1>
              <p>{experiment.document.learningGoals[0] ?? experiment.document.description}</p>
            </>
          ) : (
            <>
              <div className="s3d-eyebrow">{eyebrow}</div>
              <h1>
                <TitleField value={draft.title} disabled={Boolean(readOnly)} onCommit={(title) => commit(`Rename to ${title}`, [{ type: "updateLabSettings", patch: { title } }])} />
                <span className={`s3d-chip s3d-chip--${pill.tone} s3d-pill`}><Icon name={pill.icon} size={12} />{pill.label}</span>
              </h1>
              <p>{draft.techniques[0]?.learningGoal && artifactKind === "technique" ? draft.techniques[0].learningGoal : draft.learningGoals[0] ?? draft.description}</p>
            </>
          )}
        </div>
        <div className="s3d-row">
          <button type="button" className="s3d-button" onClick={openDialog}>Open…</button>
          <span className="s3d-popover-anchor">
            <button type="button" className="s3d-button" aria-expanded={newOpen} onClick={() => setNewOpen((v) => !v)}>New<Icon name="chev" /></button>
            {newOpen ? (
              <div className="s3d-popmenu s3d-popmenu--right" role="menu" onClick={() => setNewOpen(false)}>
                <button type="button" role="menuitem" onClick={() => createNew("technique")}><Icon name="cards" />Technique</button>
                <button type="button" role="menuitem" onClick={() => createNew("experiment")}><Icon name="flask" />Experiment</button>
              </div>
            ) : null}
          </span>
        </div>
      </div>
      <div className={`s3d-studio-work${splitPreview ? " is-split" : ""}`}>
        <LibraryPanel artifactKind={artifactKind} view={view} techniques={techniques} loading={loading} readOnly={!inExperiment && Boolean(readOnly)}
          parts={inExperiment ? { families: partFamilies, ...(experiment.libraryError ? { error: experiment.libraryError } : {}) } : undefined}
          onAdd={(item) => { if (inExperiment) addToExperiment(item); else addFromLibrary(item); setLibraryOpen(false); }}
          onDragItem={(item) => { setDragItem(item); if (!item) setHotEdge(undefined); }}
          onRailOpen={() => setLibraryOpen(true)} />
        {splitPreview ? (
          <div className="s3d-split">
            <section className="s3d-stage" aria-label="Flow">{flowView}</section>
            {stage}
          </div>
        ) : stage}
        {inExperiment ? <ExperimentInspector experiment={experiment} tab={tab} onTab={setTab} onToast={showToast} onPreview={previewPart}
          bench={experimentBench} showInventory={view === "bench"} files={{ onSave: saveExperimentFile, onOpen: openDialog }} onSheetHeight={setSheetHeight} /> : <Inspector studio={studio} tab={tab} onTab={setTab} onPreview={previewFrom} onImport={() => fileRef.current?.click()} onExport={exportDraft}
          onToast={showToast} dragPreview={dragPreview} onSheetHeight={setSheetHeight}
          onDeleteEdge={(index) => { if (removeConnection(studio, index)) showToast("Connection deleted.", { label: "Undo", run: studio.undo }); }}
          benchSelected={selectedEquipment ? (
            <StartingItemInspector source={techBench} instanceId={selectedEquipment} />
          ) : undefined}
          benchNothing={view === "bench" ? <StartingInventory source={techBench} /> : undefined} />}
      </div>
      <footer className="s3d-studio-foot">
        <span>Lab Studio 3D · Studio{publishedPack ? ` · Pack ${publishedPack}` : ""}</span>
        <span>Positions are stored in the 2D player's units.</span>
      </footer>

      {toast ? (
        <div className={`s3d-toast s3d-toast--studio${toast.tone === "error" ? " is-error" : ""}`} role={toast.tone === "error" ? "alert" : "status"}>
          <Icon name={toast.tone === "error" ? "warn" : "check"} />{toast.text}
          {toast.action ? <button type="button" className="s3d-link" onClick={() => { toast.action!.run(); setToast(undefined); }}>{toast.action.label}</button> : null}
          <button type="button" className="s3d-button s3d-button--icon s3d-button--quiet" aria-label="Dismiss" onClick={() => { setToast(undefined); studio.clearMessage(); }}><Icon name="x" /></button>
        </div>
      ) : null}

      {dialog?.kind === "open" ? (
        <OpenDialog techniques={techniques} loading={loading} onOpen={openPublished} onImport={() => fileRef.current?.click()} onClose={() => setDialog(undefined)}
          {...(!readOnly ? { draft: { title: draft.title, kind: artifactKind, steps: draft.process.nodes.length } } : {})}
          experiment={{ title: experiment.document.title, parts: experiment.document.parts.length, onOpen: () => switchTo("experiment") }} />
      ) : null}
      {dialog?.kind === "help" ? <HelpDialog onClose={() => setDialog(undefined)} /> : null}
      {dialog?.kind === "original" ? <OriginalStudioDialog onExport={exportDraft} onClose={() => setDialog(undefined)} /> : null}
      {dialog?.kind === "import-errors" ? <ImportErrorsDialog errors={dialog.errors} onClose={() => setDialog(undefined)} /> : null}
      {dialog?.kind === "replace" ? (
        <ReplaceDraftDialog title={dialog.experiment ? experiment.document.title : draft.title} action={dialog.action} experiment={dialog.experiment}
          onExport={dialog.experiment ? saveExperimentFile : exportDraft} onClose={() => setDialog(undefined)}
          onConfirm={() => { const run = dialog.run; setDialog(undefined); run(); }} />
      ) : null}
      {dialog?.kind === "open-experiment" ? (
        <ExperimentOpenDialog current={{ title: experiment.document.title, parts: experiment.document.parts.length }} onOpen={openExperiment} onClose={() => setDialog(undefined)}
          other={{ title: draft.title, kind: artifactKind, steps: draft.process.nodes.length, readOnly: Boolean(readOnly), onOpen: () => switchTo("draft") }} />
      ) : null}
      {dialog?.kind === "share" && experiment.catalogue ? (
        <ShareDialog document={experiment.document} catalogue={experiment.catalogue} onSaved={(name) => showToast(`Saved ${name}.`)} onClose={() => setDialog(undefined)} />
      ) : null}
      {dialog?.kind === "results" ? (
        <ResultsReaderDialog open={{ id: experiment.document.id, fingerprint: experimentFingerprint(experiment.document) }} onClose={() => setDialog(undefined)} />
      ) : null}
      {dialog?.kind === "configure" ? (
        <ConfigureWorkflowDialog technique={dialog.technique} pack={dialog.pack} onClose={() => setDialog(undefined)}
          onAdd={(values, approved) => appendWorkflow(dialog.technique, values, approved)} />
      ) : null}
      {dialog?.kind === "inspect-equipment" ? <EquipmentDialog studio={studio} instanceId={dialog.instanceId} onClose={() => setDialog(undefined)} /> : null}
    </div>
  );
};

/** The heading title, edited inline (§4.2): one transaction when it is left. */
const TitleField = ({ value, disabled, onCommit }: { value: string; disabled: boolean; onCommit: (value: string) => void }) => {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input className="s3d-title-input" aria-label="Title" value={text} disabled={disabled} size={Math.max(8, text.length)}
      onChange={(e) => setText(e.target.value)} onBlur={() => { if (text.trim() && text !== value) onCommit(text.trim()); else setText(value); }}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { setText(value); (e.target as HTMLInputElement).blur(); } }} />
  );
};

/** Equipment inspection (§4.8): the model turning, its zones and capacities, and its provenance. */
const EquipmentDialog = ({ studio, instanceId, onClose }: { studio: ReturnType<typeof useStudio3DDraft>; instanceId: string; onClose: () => void }) => {
  // The runtime's starting state names items it adds for required equipment too.
  const label = useMemo(() => {
    try { return startingState(studio.draft).equipmentInstances.find((i) => i.id === instanceId)?.label; } catch { return undefined; }
  }, [instanceId, studio.draft]);
  return (
    <Dialog eyebrow="Equipment" title={label ?? instanceId} onClose={onClose} wide footer={<button type="button" className="s3d-button" onClick={onClose}>Close</button>}>
      <EquipmentTurntable studio={studio} instanceId={instanceId} />
    </Dialog>
  );
};
