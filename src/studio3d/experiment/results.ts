import type { NotebookEntry, ProcessNode, RuntimeMode, RuntimeState } from "../../domain/types";
import { slugOf } from "./document";
import { FILE_LIMITS } from "./fileLimits";

/**
 * A student's results from a shared experiment (stage S13): what the results sheet shows, as a file the student
 * downloads and hands to the teacher. Nothing is sent anywhere and nothing is kept in the browser. The file holds
 * only what this module lists: the experiment it came from, the name the student typed (if any), each step's
 * outcome, each recorded value and calculation with its mark, and the times. No camera data, hand positions or
 * anything else is read.
 *
 * A results file is made in the student's browser, so a student can edit it before handing it in. It is the
 * student's report, not proof; a signed or server-checked result would be a different product decision.
 */

export const RESULTS_FORMAT = "lab-studio-results" as const;

/** What the results file says about the experiment; the shared experiment's page supplies it. */
export interface ResultsSource {
  experimentId: string;
  title: string;
  /** The parts library the student's app built the experiment with. */
  catalogueVersion: string;
  /** The shared experiment's fingerprint (`experimentFingerprint`): which version of the experiment was played. */
  fingerprint: string;
}

export interface ResultsStep {
  id: string;
  title: string;
  completed: boolean;
  /** When the step's last accepted attempt was made. */
  completedAt?: string;
  /** Refused attempts made in assessment mode, as the results sheet counts them. */
  refusedAttempts: number;
}

/** A calculation's mark: within the step's tolerance, outside it, or a calculation the step does not mark. */
export type ResultsMark = "right" | "wrong" | "not marked";

export interface StudentResults {
  format: typeof RESULTS_FORMAT;
  formatVersion: 1;
  experiment: { id: string; title: string; catalogueVersion: string; fingerprint: string };
  /** Only when the student typed one. */
  studentName?: string;
  mode: RuntimeMode;
  /** The first and last attempts of the run. */
  startedAt?: string;
  finishedAt?: string;
  /** When the file was made. */
  savedAt: string;
  steps: ResultsStep[];
  measurements: { label: string; value: number; unit: string }[];
  calculations: { label: string; value: number; unit: string; mark: ResultsMark }[];
  series: { label: string; xUnit: string; yUnit: string; points: { x: number; y: number }[] }[];
  notebook: { label: string; kind: NotebookEntry["type"]; value: string; at: string }[];
}

/** The longest name kept, so a pasted paragraph does not become a file name. */
export const NAME_LENGTH_LIMIT = 80;

const markOf = (passed: boolean | undefined): ResultsMark => (passed === true ? "right" : passed === false ? "wrong" : "not marked");

/**
 * The results of a run, from the runtime state the results sheet reads. Teacher notes are not learner steps, as on
 * the sheet.
 */
export const collectResults = ({ source, nodes, state, mode, studentName, savedAt }: {
  source: ResultsSource;
  nodes: readonly ProcessNode[];
  state: Pick<RuntimeState, "completedNodes" | "attemptHistory" | "measurements" | "calculations" | "dataSeries" | "notebook">;
  mode: RuntimeMode;
  studentName?: string;
  savedAt: Date;
}): StudentResults => {
  const attempts = state.attemptHistory;
  const name = (studentName ?? "").trim().slice(0, NAME_LENGTH_LIMIT);
  return {
    format: RESULTS_FORMAT,
    formatVersion: 1,
    experiment: { id: source.experimentId, title: source.title, catalogueVersion: source.catalogueVersion, fingerprint: source.fingerprint },
    ...(name ? { studentName: name } : {}),
    mode,
    ...(attempts.length ? { startedAt: attempts[0].timestamp, finishedAt: attempts[attempts.length - 1].timestamp } : {}),
    savedAt: savedAt.toISOString(),
    steps: nodes.filter((node) => node.type !== "teacherNote").map((node) => {
      const completedAt = attempts.filter((attempt) => attempt.nodeId === node.id && attempt.success).at(-1)?.timestamp;
      const completed = state.completedNodes.includes(node.id);
      return {
        id: node.id,
        title: node.title,
        completed,
        ...(completed && completedAt ? { completedAt } : {}),
        refusedAttempts: attempts.filter((attempt) => attempt.nodeId === node.id && !attempt.success && attempt.mode === "assessment").length,
      };
    }),
    measurements: state.measurements.map((m) => ({ label: m.label, value: m.value, unit: m.unit })),
    calculations: state.calculations.map((c) => ({ label: c.label, value: c.value, unit: c.unit, mark: markOf(c.passed) })),
    series: state.dataSeries.map((s) => ({ label: s.label, xUnit: s.xUnit, yUnit: s.yUnit, points: s.points.map(({ x, y }) => ({ x, y })) })),
    notebook: state.notebook.map((e) => ({ label: e.label, kind: e.type, value: e.value, at: e.timestamp })),
  };
};

/** "Intro filtration" by Sam Lee: `intro-filtration-results-sam-lee.json`. */
export const resultsFileName = (results: StudentResults): string => {
  const who = results.studentName ? slugOf(results.studentName, "") : "";
  return `${slugOf(results.experiment.title, results.experiment.id)}-results${who ? `-${who}` : ""}.json`;
};

export const resultsFileText = (results: StudentResults): string => `${JSON.stringify(results, null, 2)}\n`;

export type ResultsRead = { ok: true; results: StudentResults } | { ok: false; message: string };

/** The largest results file read; a run's results are a few kilobytes. */
const MAX_RESULTS_CHARACTERS = FILE_LIMITS.results;

/** Also what a picked file too big to be a results file is told, before it is read. */
export const NOT_RESULTS = "This file is not a results file from Lab Studio.";
const DAMAGED = "This results file is incomplete or damaged, so it cannot be read.";

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const optionalText = (value: unknown): value is string | undefined => value === undefined || isText(value);
const NOTEBOOK_KINDS: readonly string[] = ["observation", "measurement", "calculation", "reflection"];
const MARKS: readonly string[] = ["right", "wrong", "not marked"];

/** Each entry read by `read`, or undefined when any entry is not what it should be. */
const listOf = <T>(value: unknown, read: (entry: Record<string, unknown>) => T | undefined): T[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const out: T[] = [];
  for (const entry of value) {
    const got = isObj(entry) ? read(entry) : undefined;
    if (got === undefined) return undefined;
    out.push(got);
  }
  return out;
};

/**
 * A results file, read as untrusted input: the format and version first, then every field this module writes.
 * Anything else is refused with one sentence; fields it does not know are dropped.
 */
export const readResults = (value: unknown): ResultsRead => {
  if (!isObj(value) || value.format !== RESULTS_FORMAT) return { ok: false, message: NOT_RESULTS };
  if (value.formatVersion !== 1) {
    return {
      ok: false,
      message: isNumber(value.formatVersion) && value.formatVersion > 1
        ? "This results file was made by a newer version of Lab Studio than this one, so it cannot be read here."
        : "This results file has a version this app does not know, so it cannot be read.",
    };
  }
  const experiment = value.experiment;
  if (!isObj(experiment) || !isText(experiment.id) || !isText(experiment.title) || !isText(experiment.catalogueVersion)
    || !isText(experiment.fingerprint)) {
    return { ok: false, message: DAMAGED };
  }
  if ((value.mode !== "guided" && value.mode !== "assessment") || !isText(value.savedAt)
    || ![value.studentName, value.startedAt, value.finishedAt].every(optionalText)) {
    return { ok: false, message: DAMAGED };
  }
  const steps = listOf(value.steps, (s) => (isText(s.id) && isText(s.title) && typeof s.completed === "boolean"
    && optionalText(s.completedAt) && isNumber(s.refusedAttempts)
    ? { id: s.id, title: s.title, completed: s.completed, ...(isText(s.completedAt) ? { completedAt: s.completedAt } : {}), refusedAttempts: s.refusedAttempts }
    : undefined));
  const measurements = listOf(value.measurements, (m) => (isText(m.label) && isNumber(m.value) && isText(m.unit)
    ? { label: m.label, value: m.value, unit: m.unit } : undefined));
  const calculations = listOf(value.calculations, (c) => (isText(c.label) && isNumber(c.value) && isText(c.unit) && MARKS.includes(c.mark as string)
    ? { label: c.label, value: c.value, unit: c.unit, mark: c.mark as ResultsMark } : undefined));
  const series = listOf(value.series, (s) => {
    const points = listOf(s.points, (p) => (isNumber(p.x) && isNumber(p.y) ? { x: p.x, y: p.y } : undefined));
    return isText(s.label) && isText(s.xUnit) && isText(s.yUnit) && points ? { label: s.label, xUnit: s.xUnit, yUnit: s.yUnit, points } : undefined;
  });
  const notebook = listOf(value.notebook, (e) => (isText(e.label) && NOTEBOOK_KINDS.includes(e.kind as string) && isText(e.value) && isText(e.at)
    ? { label: e.label, kind: e.kind as NotebookEntry["type"], value: e.value, at: e.at } : undefined));
  if (!steps || !measurements || !calculations || !series || !notebook) return { ok: false, message: DAMAGED };
  const name = isText(value.studentName) ? value.studentName.trim().slice(0, NAME_LENGTH_LIMIT) : "";
  return {
    ok: true,
    results: {
      format: RESULTS_FORMAT,
      formatVersion: 1,
      experiment: { id: experiment.id, title: experiment.title, catalogueVersion: experiment.catalogueVersion, fingerprint: experiment.fingerprint },
      ...(name ? { studentName: name } : {}),
      mode: value.mode,
      ...(isText(value.startedAt) ? { startedAt: value.startedAt } : {}),
      ...(isText(value.finishedAt) ? { finishedAt: value.finishedAt } : {}),
      savedAt: value.savedAt,
      steps,
      measurements,
      calculations,
      series,
      notebook,
    },
  };
};

/** A results file's text, read as `readResults` reads its JSON. */
export const readResultsText = (text: string): ResultsRead => {
  if (text.length > MAX_RESULTS_CHARACTERS) return { ok: false, message: NOT_RESULTS };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, message: NOT_RESULTS };
  }
  return readResults(value);
};

/**
 * How a results file stands against the experiment open in the Studio: the same version the student played
 * (same fingerprint), the same experiment changed since it was shared, another experiment, or nothing open.
 */
export type ResultsMatch = "same" | "changed" | "other" | "nothing open";

export const matchResults = (results: StudentResults, open?: { id: string; fingerprint: string }): ResultsMatch => {
  if (!open) return "nothing open";
  if (results.experiment.fingerprint === open.fingerprint) return "same";
  return results.experiment.id === open.id ? "changed" : "other";
};

/** The counts a teacher reads first. */
export const resultsCounts = (results: StudentResults) => ({
  steps: results.steps.length,
  completed: results.steps.filter((step) => step.completed).length,
  right: results.calculations.filter((c) => c.mark === "right").length,
  wrong: results.calculations.filter((c) => c.mark === "wrong").length,
  notMarked: results.calculations.filter((c) => c.mark === "not marked").length,
});
