// @vitest-environment node
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ProcessNode, RuntimeState } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import { loadCatalogue, type Catalogue } from "../experiment/catalogue";
import type { ExperimentDocument } from "../experiment/document";
import {
  collectResults,
  matchResults,
  NAME_LENGTH_LIMIT,
  readResults,
  readResultsText,
  resultsCounts,
  resultsFileName,
  resultsFileText,
  type ResultsSource,
  type StudentResults,
} from "../experiment/results";
import { openShared, packShared } from "../experiment/share";

/**
 * A student's results file (stage S13): what the results sheet shows, collected from the runtime state, written as a
 * file, and read back by the teacher's Studio as untrusted input.
 */

const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

let catalogue: Catalogue;
let document: ExperimentDocument;
let source: ResultsSource;

beforeAll(async () => {
  catalogue = await loadCatalogue(readPublic);
  document = await readPublic("labs-3d/documents", "intro-filtration-demo.json") as ExperimentDocument;
  const shared = packShared(document, catalogue);
  source = { experimentId: document.id, title: document.title, catalogueVersion: catalogue.version, fingerprint: shared.fingerprint };
});

/** A step with only what the results read: its id, title and type. */
const node = (id: string, title: string, type: ProcessNode["type"] = "action"): ProcessNode =>
  ({ id, type, title, description: "" }) as unknown as ProcessNode;

/** A run in assessment mode, made by hand: one refused attempt on the first step, a marked and an unmarked calculation. */
const handMade = (): { nodes: ProcessNode[]; state: Parameters<typeof collectResults>[0]["state"] } => ({
  nodes: [node("weigh", "Weigh the paper"), node("note", "For the teacher", "teacherNote"), node("calc", "Work out the yield"), node("tidy", "Tidy up")],
  state: {
    completedNodes: ["weigh", "calc"],
    attemptHistory: [
      { id: "a1", timestamp: "2026-11-16T09:00:00.000Z", nodeId: "weigh", actionId: "w", verb: "record", mode: "assessment", success: false, message: "Tare the balance first." },
      { id: "a2", timestamp: "2026-11-16T09:01:00.000Z", nodeId: "weigh", actionId: "w", verb: "record", mode: "assessment", success: true, message: "" },
      { id: "a3", timestamp: "2026-11-16T09:02:00.000Z", nodeId: "calc", actionId: "c", verb: "calculate", mode: "guided", success: false, message: "Not yet." },
      { id: "a4", timestamp: "2026-11-16T09:03:00.000Z", nodeId: "calc", actionId: "c", verb: "calculate", mode: "assessment", success: true, message: "" },
    ],
    measurements: [{ id: "m1", label: "Mass of filter paper", value: 0.912, unit: "g", nodeId: "weigh", equipmentInstanceId: "balance-1" }],
    calculations: [
      { id: "c1", label: "Percent yield", value: 87.5, unit: "%", expected: 88, tolerance: 1, passed: true, nodeId: "calc" },
      { id: "c2", label: "Moles of product", value: 0.4, unit: "mol", expected: 0.2, tolerance: 0.01, passed: false, nodeId: "calc" },
      { id: "c3", label: "Rough estimate", value: 3, unit: "g", nodeId: "calc" },
    ],
    dataSeries: [{ id: "s1", label: "Cooling", xUnit: "s", yUnit: "°C", points: [{ x: 0, y: 80 }, { x: 60, y: 61 }], sourceActionId: "t", nodeId: "calc" }],
    notebook: [{ id: "n1", timestamp: "2026-11-16T09:02:30.000Z", nodeId: "calc", type: "reflection", label: "Why filter warm?", value: "It runs faster.", tags: [] }],
  } as unknown as RuntimeState,
});

const SAVED = new Date("2026-11-16T09:10:00.000Z");

describe("collecting a run's results", () => {
  it("holds a real run of the intro filtration experiment, every step completed, and reads back unchanged", async () => {
    const opened = await openShared(packShared(document, catalogue), catalogue);
    if (!opened.ok) throw new Error(opened.message);
    const run = autoPlay(opened.built.lab);
    expect(run.completes).toBe(true);
    const results = collectResults({ source, nodes: opened.built.lab.process.nodes, state: run.state, mode: "guided", studentName: "Sam Lee", savedAt: SAVED });
    const learnerSteps = opened.built.lab.process.nodes.filter((n) => n.type !== "teacherNote");
    expect(results.steps.map((s) => s.id)).toEqual(learnerSteps.map((n) => n.id));
    expect(results.steps.every((s) => s.completed && s.completedAt)).toBe(true);
    expect(results.measurements.length).toBe(run.state.measurements.length);
    expect(results.experiment).toEqual({ id: document.id, title: document.title, catalogueVersion: catalogue.version, fingerprint: source.fingerprint });
    expect(readResultsText(resultsFileText(results))).toEqual({ ok: true, results });
  });

  it("holds only what the results list names: no equipment, positions, contents or anything else", async () => {
    const opened = await openShared(packShared(document, catalogue), catalogue);
    if (!opened.ok) throw new Error(opened.message);
    const run = autoPlay(opened.built.lab);
    const text = resultsFileText(collectResults({ source, nodes: opened.built.lab.process.nodes, state: run.state, mode: "guided", savedAt: SAVED }));
    const keys = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === "object") for (const [key, inner] of Object.entries(value)) { keys.add(key); walk(inner); }
    };
    walk(JSON.parse(text));
    const allowed = ["format", "formatVersion", "experiment", "id", "title", "catalogueVersion", "fingerprint", "studentName", "mode", "startedAt",
      "finishedAt", "savedAt", "steps", "completed", "completedAt", "refusedAttempts", "measurements", "label", "value", "unit", "calculations",
      "mark", "series", "xUnit", "yUnit", "points", "x", "y", "notebook", "kind", "at"];
    expect([...keys].filter((key) => !allowed.includes(key))).toEqual([]);
  });

  it("marks each calculation right, wrong or not marked, and counts refused attempts as the sheet does", () => {
    const { nodes, state } = handMade();
    const results = collectResults({ source, nodes, state, mode: "assessment", savedAt: SAVED });
    expect(results.steps).toEqual([
      { id: "weigh", title: "Weigh the paper", completed: true, completedAt: "2026-11-16T09:01:00.000Z", refusedAttempts: 1 },
      { id: "calc", title: "Work out the yield", completed: true, completedAt: "2026-11-16T09:03:00.000Z", refusedAttempts: 0 },
      { id: "tidy", title: "Tidy up", completed: false, refusedAttempts: 0 },
    ]);
    expect(results.calculations.map((c) => c.mark)).toEqual(["right", "wrong", "not marked"]);
    expect(results.measurements).toEqual([{ label: "Mass of filter paper", value: 0.912, unit: "g" }]);
    expect(results.notebook).toEqual([{ label: "Why filter warm?", kind: "reflection", value: "It runs faster.", at: "2026-11-16T09:02:30.000Z" }]);
    expect(results).toMatchObject({ startedAt: "2026-11-16T09:00:00.000Z", finishedAt: "2026-11-16T09:03:00.000Z", savedAt: "2026-11-16T09:10:00.000Z" });
    expect(resultsCounts(results)).toEqual({ steps: 3, completed: 2, right: 1, wrong: 1, notMarked: 1 });
  });

  it("keeps the name the student typed, trimmed and cut short, and nothing when they typed none", () => {
    const { nodes, state } = handMade();
    expect(collectResults({ source, nodes, state, mode: "guided", studentName: "  Sam Lee ", savedAt: SAVED }).studentName).toBe("Sam Lee");
    expect(collectResults({ source, nodes, state, mode: "guided", studentName: "x".repeat(200), savedAt: SAVED }).studentName).toHaveLength(NAME_LENGTH_LIMIT);
    expect("studentName" in collectResults({ source, nodes, state, mode: "guided", studentName: "   ", savedAt: SAVED })).toBe(false);
  });

  it("names the file after the experiment and the student", () => {
    const { nodes, state } = handMade();
    const named = collectResults({ source, nodes, state, mode: "guided", studentName: "Sam Lee", savedAt: SAVED });
    expect(resultsFileName(named)).toMatch(/-results-sam-lee\.json$/);
    expect(resultsFileName({ ...named, studentName: undefined })).toMatch(/-results\.json$/);
    expect(resultsFileName({ ...named, studentName: "李雷" })).toMatch(/-results\.json$/);
  });
});

describe("reading a results file", () => {
  const sample = (): StudentResults => {
    const { nodes, state } = handMade();
    return collectResults({ source, nodes, state, mode: "assessment", studentName: "Sam Lee", savedAt: SAVED });
  };

  it("refuses what is not a results file", () => {
    for (const value of [null, [], "text", {}, document, packShared(document, catalogue)]) {
      expect(readResults(value)).toEqual({ ok: false, message: "This file is not a results file from Lab Studio." });
    }
    expect(readResultsText("{ nope")).toEqual({ ok: false, message: "This file is not a results file from Lab Studio." });
  });

  it("refuses a newer format version, and a version it does not know", () => {
    expect(readResults({ ...sample(), formatVersion: 2 })).toEqual({
      ok: false, message: "This results file was made by a newer version of Lab Studio than this one, so it cannot be read here.",
    });
    expect(readResults({ ...sample(), formatVersion: "1" })).toMatchObject({ ok: false, message: expect.stringMatching(/version this app does not know/) });
  });

  it("refuses a damaged file", () => {
    const damaged = "This results file is incomplete or damaged, so it cannot be read.";
    expect(readResults({ ...sample(), experiment: { id: "x" } })).toEqual({ ok: false, message: damaged });
    expect(readResults({ ...sample(), mode: "practice" })).toEqual({ ok: false, message: damaged });
    expect(readResults({ ...sample(), steps: [{ id: "a", title: "A", completed: "yes", refusedAttempts: 0 }] })).toEqual({ ok: false, message: damaged });
    expect(readResults({ ...sample(), calculations: [{ label: "x", value: 1, unit: "g", mark: "excellent" }] })).toEqual({ ok: false, message: damaged });
    const { measurements: _gone, ...noMeasurements } = sample();
    expect(readResults(noMeasurements)).toEqual({ ok: false, message: damaged });
  });

  it("drops fields it does not know", () => {
    const read = readResults({ ...sample(), webcam: "frames", steps: sample().steps.map((s) => ({ ...s, handPosition: [1, 2, 3] })) });
    expect(read).toEqual({ ok: true, results: sample() });
  });
});

describe("matching results to the experiment open in the Studio", () => {
  it("says the same version, the same experiment changed, another experiment, or nothing open", () => {
    const { nodes, state } = handMade();
    const results = collectResults({ source, nodes, state, mode: "guided", savedAt: SAVED });
    expect(matchResults(results, { id: document.id, fingerprint: source.fingerprint })).toBe("same");
    expect(matchResults(results, { id: document.id, fingerprint: "experiment-other" })).toBe("changed");
    expect(matchResults(results, { id: "hard-water-demo", fingerprint: "experiment-other" })).toBe("other");
    expect(matchResults(results, undefined)).toBe("nothing open");
  });
});
