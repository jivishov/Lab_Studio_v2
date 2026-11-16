import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { RuntimeState } from "../../domain/types";
import { attemptStep, autoPlay } from "../check/autoPlay";
import { checkExperiment, type ExperimentVerdict } from "../check/checkExperiment";
import { buildFromDocument, type BuiltExperiment } from "../experiment/build";
import { loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import type { ExperimentDocument } from "../experiment/document";

/**
 * Milestone B of the composable 3D plan (stage S12, 2026-11-15): "Determine Sulfate in Water", an experiment nobody
 * wrote code for, built in the Studio from an empty experiment by a script that drove its controls in the browser
 * (`S12_browser_build.mjs`). This test reads the experiment the Studio saved ("Save to file") from the plan's
 * evidence folder and holds it to the design Emil approved (`C3D_S12_MILESTONE_B_EVIDENCE.md`):
 *
 * - the check says students can complete it;
 * - the automatic player reaches the end, and the answer it gives is the design's 249.01 mg/L;
 * - an answer outside the 0.5 mg/L tolerance is marked wrong;
 * - another sample volume on the "Before you start" page changes the answer as the formula says.
 *
 * The numbers below are the design's, worked out by hand there: 0.0121 g of barium sulfate × 96.06 ÷ 233.39 ×
 * 1,000,000 ÷ the sample's volume in mL, to two decimal places.
 */
const SAVED = "S12_browser_build_after.experiment.json";
/** The calculating part's result and its answer step, as the build names them. */
const RESULT = "hard-water-calculation--hardness-mg-l";
const ANSWER_STEP = "hard-water-calculation--calculate-hardness";

const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

let catalogue: Catalogue;
let saved: ExperimentDocument;
let sulfate: BuiltExperiment;

const build = async (document: ExperimentDocument, values?: Record<string, string>): Promise<BuiltExperiment> => {
  const result = await buildFromDocument({
    document, resolvePart: (part, choices) => resolvePart(catalogue, part, choices), authority: "teacher", ...(values ? { values } : {}),
  });
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};

const resultOf = (state: RuntimeState) => state.calculations.find((entry) => entry.id === RESULT);
const findings = (verdict: ExperimentVerdict) => verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId}`);

beforeAll(async () => {
  catalogue = await loadCatalogue(readPublic);
  saved = JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", SAVED), "utf8")) as ExperimentDocument;
  sulfate = await build(saved);
});

describe("Milestone B: the sulfate experiment the Studio saved", () => {
  it("is the approved design: six parts from the parts library and the design's values", () => {
    expect(saved.title).toBe("Determine Sulfate in Water");
    expect(saved.parts.map((part) => part.part)).toEqual([
      "measuring-volume-3d", "transfer-3d", "hard-water-precipitation-3d", "filtration-3d", "drying-3d", "hard-water-calculation-3d",
    ]);
    expect(Object.fromEntries(saved.setup.filter((field) => field.kind === "number").map((field) => [field.label, field.defaultValue]))).toEqual({
      "Sample volume": 20,
      "Barium chloride working portion": 50,
      "Barium chloride solution added": 20,
      "Barium sulfate mass (the model's value)": 0.0121,
      "Dry filter paper's mass": 0.553,
      "Empty watch glass's mass": 30,
      "First drying stage": 12,
    });
  });

  it("can be completed, with only the wet-paper warning the shipped hard-water experiment has too", async () => {
    // The warning is decision C2, left for later: the filtration part's "Wet the paper" step names no receiver for
    // the 5 mL it rinses through. It is the part's, not this experiment's, so the shipped experiment has it as well.
    const verdict = checkExperiment(sulfate);
    expect(verdict.completes).toBe(true);
    expect(findings(verdict)).toEqual(["warning vanishes filtration--wet-paper-node"]);
    const shipped = await build(await readPublic("labs-3d/documents", "hard-water-demo.json") as ExperimentDocument);
    expect(findings(checkExperiment(shipped))).toEqual(findings(verdict));
  });

  it("names nothing from hard water in what students read or the run records", () => {
    // Gaps 1, 3, 4 and 5 in `C3D_S12_GAPS.md` were hard-water names left in the built experiment. Ids keep the parts
    // library's names (friction 2); students never see an id, so ids are left out here: a field named as one, or a
    // compiled id ("part--name", no spaces) wherever it is kept, as in the list of completed steps.
    const words: string[] = [];
    const walk = (value: unknown, key = ""): void => {
      if (typeof value === "string") { if (!/(^id|Id|Ids)$/.test(key) && !/^[a-z0-9-]+--[a-z0-9-]+$/.test(value)) words.push(value); return; }
      if (Array.isArray(value)) value.forEach((entry) => walk(entry, key));
      else if (value && typeof value === "object") Object.entries(value).forEach(([name, entry]) => walk(entry, name));
    };
    walk(sulfate.lab);
    walk(autoPlay(sulfate.lab).state);
    expect(words.filter((word) => /calcium|carbonate|hardness|CaCO3|hard water/i.test(word))).toEqual([]);
  });

  it("plays to the end, and the answer is the design's 249.01 mg/L", () => {
    const played = autoPlay(sulfate.lab);
    expect(played.stop).toBeUndefined();
    expect(played.completes).toBe(true);
    expect(played.state.completedNodes).toHaveLength(sulfate.lab.process.nodes.length);
    expect(resultOf(played.state)).toMatchObject({ value: 249.01, expected: 249.01, passed: true, unit: "mg/L", tolerance: 0.5 });
  });

  it("marks an answer outside the tolerance wrong, and takes one inside it", () => {
    // The design's rounding cases: rounding the molar-mass ratio to 0.41 gives 248.05, which is wrong; rounding it to
    // 0.412 gives 249.26, which is right; a periodic table with S 32.07 and O 16.00 gives 249.02, which is right.
    const before = autoPlay(sulfate.lab, { untilActionId: ANSWER_STEP }).state;
    const answer = (value: string) => attemptStep(sulfate.lab, before, { answers: { [ANSWER_STEP]: value } }).state;
    const wrong = answer("248.05");
    expect(resultOf(wrong)).toMatchObject({ expected: 249.01, passed: false });
    expect(wrong.completedNodes).toHaveLength(before.completedNodes.length);
    for (const right of ["249.26", "249.02"]) {
      const state = answer(right);
      expect(resultOf(state)).toMatchObject({ expected: 249.01, passed: true });
      expect(state.completedNodes).toHaveLength(before.completedNodes.length + 1);
    }
  });

  it.each([
    ["25", 199.21],
    ["10", 498.02],
  ])("follows the sample volume set before class: %s mL gives %s mg/L", async (volume, expected) => {
    // The barium sulfate's mass is the model's value and does not follow the volume, as the design says.
    const field = saved.setup.find((entry) => entry.label === "Sample volume")!;
    const played = autoPlay((await build(saved, { [field.id]: volume })).lab);
    expect(played.stop).toBeUndefined();
    expect(resultOf(played.state)).toMatchObject({ expected, passed: true });
  });
});
