import { documentShapeProblems, type ExperimentDocument } from "./document";

/**
 * The experiment a teacher is building, kept in this browser between visits (stage S07 of the composable 3D plan,
 * 2026-11-10; the Studio's experiment builder, S09, uses it). One draft, under its own key by the storage rules
 * (`UI_UX_HANDOFF.md`, section 3.8), apart from the 3D Studio's technique draft (`lab-studio:3d:v1:draft`,
 * `useStudio3DDraft.ts`), which it never writes.
 *
 * Neither function throws. A blocked, full or missing store does not save and reads as no draft. A stored value that
 * cannot be read as an experiment document (`documentShapeProblems`) reads as no draft; an unfinished one reads back
 * as it was, and the checks in `compose.ts` say what it still needs.
 */
export const EXPERIMENT_DRAFT_KEY = "lab-studio:3d:v1:experiment-draft";

/** Keeps the draft; false when the browser would not keep it. */
export const saveExperimentDraft = (document: ExperimentDocument): boolean => {
  try {
    globalThis.localStorage.setItem(EXPERIMENT_DRAFT_KEY, JSON.stringify(document));
    return true;
  } catch {
    return false;
  }
};

/** The kept draft, or undefined when there is none the page can read. */
export const loadExperimentDraft = (): ExperimentDocument | undefined => {
  try {
    const raw = globalThis.localStorage.getItem(EXPERIMENT_DRAFT_KEY);
    if (raw === null) return undefined;
    const draft: unknown = JSON.parse(raw);
    return documentShapeProblems(draft).length ? undefined : draft as ExperimentDocument;
  } catch {
    return undefined;
  }
};
