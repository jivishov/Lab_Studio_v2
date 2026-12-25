import teacherNotesJson from "./teacherNotes.json";

/**
 * Teacher notes for the shipped 3D experiments (S22-teacher-notes, 2026-12-14; `plan/GROWTH_PLAN.md`, section 6).
 * The text is data, one entry per experiment id, in `teacherNotes.json`. It holds only what the repository records:
 * what students do, written from the experiment's parts, and what the 3D version leaves out compared with the wet
 * lab, from the files each entry names. The time, the level and the classroom values are read from the experiment
 * itself (`Lab3DSummary`), so they cannot drift from it.
 */
export interface TeacherNote {
  /** What students do, in one or two sentences, from the experiment's parts. */
  studentsDo: string;
  /** What the 3D version leaves out compared with the wet lab; empty where the repository records nothing. */
  leftOut: string[];
  /** Repository-relative files the `leftOut` items come from; empty exactly when `leftOut` is. */
  sources: string[];
}

const notes: Record<string, TeacherNote> = teacherNotesJson.experiments;

/** The experiment ids that have a teacher note. */
export const teacherNoteIds = (): string[] => Object.keys(notes);

/** The teacher note for a shipped experiment, or nothing for one that has none (a teacher's own experiment). */
export const teacherNoteFor = (experimentId: string): TeacherNote | undefined =>
  Object.prototype.hasOwnProperty.call(notes, experimentId) ? notes[experimentId] : undefined;

/** What the page says when the repository has no record of what an experiment leaves out. */
export const NO_LEFT_OUT_RECORD =
  "No record yet of what this 3D version leaves out compared with a wet lab. Check the procedure before class.";
