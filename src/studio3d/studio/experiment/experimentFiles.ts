import { documentShapeProblems, EXPERIMENT_FORMAT, type ExperimentDocument } from "../../experiment/document";
import { FILE_LIMITS, tooLargeToRead } from "../../experiment/fileLimits";
import { slugOf } from "./experimentEdits";

/**
 * Saving an experiment to a file and opening one from a file (stage S09 of the composable 3D plan, 2026-11-11). The
 * file is the experiment document as it is, the canvas's places included. Opening accepts documents only: a compiled
 * experiment or a technique is refused with what the file is and that Import… opens it, since experiment mode never
 * turns a list of steps into parts. Pure, so it is tested without a browser.
 */

/** The file a saved experiment downloads as: its title, then `.experiment.json`. */
export const experimentFileName = (document: ExperimentDocument): string => `${slugOf(document.title, document.id)}.experiment.json`;

export const experimentFileText = (document: ExperimentDocument): string => `${JSON.stringify(document, null, 2)}\n`;

export type ExperimentFileRead = { document: ExperimentDocument } | { refusal: string; problems: string[] };

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const titled = (raw: Record<string, unknown>) => (typeof raw.title === "string" && raw.title ? ` (“${raw.title}”)` : "");

/** Why a picked file is refused from its size alone, before it is read; undefined when it may be read (M10). */
export const experimentFileSizeRefusal = (file: { name: string; size: number }): string | undefined =>
  tooLargeToRead(file, FILE_LIMITS.experiment) ? `“${file.name}” is far larger than any experiment, so the Studio did not open it.` : undefined;

/**
 * A file's text as an experiment document, or why it is not one. A file with steps of its own is told apart the way
 * Import… tells them apart: with an audience it is a compiled experiment, without one a technique.
 */
export const readExperimentFile = (name: string, text: string): ExperimentFileRead => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { refusal: `“${name}” is not a JSON file, so the Studio cannot read it.`, problems: [] };
  }
  const problems = documentShapeProblems(raw);
  if (!problems.length) return { document: raw as ExperimentDocument };
  if (isObj(raw) && raw.format !== EXPERIMENT_FORMAT && isObj(raw.process) && Array.isArray(raw.process.nodes)) {
    return "audience" in raw
      ? { refusal: `“${name}” is a compiled experiment${titled(raw)}: a list of steps, not an experiment built from parts. Import…, in the More menu, opens it as the Studio's other draft.`, problems: [] }
      : { refusal: `“${name}” is a technique${titled(raw)}, not an experiment. Import…, in the More menu, opens it as a technique draft.`, problems: [] };
  }
  return { refusal: `“${name}” cannot be opened as an experiment built from parts.`, problems };
};
