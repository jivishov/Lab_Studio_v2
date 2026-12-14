import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { RuntimeState } from "../../domain/types";
import { attemptStep, autoPlay } from "../check/autoPlay";
import { checkExperiment, type ExperimentVerdict } from "../check/checkExperiment";
import { buildFromDocument, type BuiltExperiment } from "../experiment/build";
import { loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import type { ExperimentDocument } from "../experiment/document";
import { lab3DDefaults } from "../labs3dSetup";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { readPublic } from "./support/publicFiles";

/**
 * Milestone B of the composable 3D plan (stage S12, 2026-11-15): "Determine Sulfate in Water", an experiment nobody
 * wrote code for, built in the Studio from an empty experiment by a script that drove its controls in the browser
 * (`S12_browser_build.mjs`). This test reads the experiment the Studio saved ("Save to file") from the plan's
 * evidence folder and holds it to the design Emil approved (`C3D_S12_MILESTONE_B_EVIDENCE.md`):
 *
 * - the check says students can complete it;
 * - the automatic player reaches the end, and the answer it gives is the design's 249.01 mg/L;
 * - an answer outside the 0.5 mg/L tolerance is marked wrong;
 * - another sample volume on the "Before you start" page changes the answer as the formula says;
 * - the filtrate goes into the waste beaker labelled "Barium waste", never down the sink (decision C4);
 * - it ships, its id aside, as the Studio saved it, and the student route plays it to the same answer (decision C5);
 *   since the fidelity review of S00-S20 (2026-11-27), the shipped copy also has the review's text, a closing
 *   "Barium waste" step, and the barium sulfate's mass worked out from the sample (M12).
 *
 * The numbers below are the design's, worked out by hand there: 0.0121 g of barium sulfate × 96.06 ÷ 233.39 ×
 * 1,000,000 ÷ the sample's volume in mL, to two decimal places.
 *
 * The build read here is the one made after Emil said yes to the waste-container action (2026-11-15). The earlier
 * build, `S12_browser_build_after`, pours the filtrate down the sink and stays in the folder as the record of gap 2.
 */
const SAVED = "S12_browser_build_waste.experiment.json";
/** Its id as it ships in `public/labs-3d/` (decision C5). */
const SHIPPED = "determine-sulfate-in-water";
/** The calculating part's result and its answer step, as the build names them. */
const RESULT = "hard-water-calculation--hardness-mg-l";
const ANSWER_STEP = "hard-water-calculation--calculate-hardness";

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

/**
 * Every piece of text in the values given, apart from ids. Ids keep the parts library's names (friction 2); students
 * never see an id, so they are left out: a field named as one, or a compiled id ("part--name", no spaces) wherever
 * it is kept, as in the list of completed steps.
 */
const wordsIn = (...values: unknown[]): string[] => {
  const words: string[] = [];
  const walk = (value: unknown, key = ""): void => {
    if (typeof value === "string") { if (!/(^id|Id|Ids)$/.test(key) && !/^[a-z0-9-]+--[a-z0-9-]+$/.test(value)) words.push(value); return; }
    if (Array.isArray(value)) value.forEach((entry) => walk(entry, key));
    else if (value && typeof value === "object") Object.entries(value).forEach(([name, entry]) => walk(entry, name));
  };
  values.forEach((value) => walk(value));
  return words;
};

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

  it("can be completed with no warning, as the shipped hard-water experiment is", async () => {
    // The filtration part's "Wet the paper" step used to lose its 5 mL; since C2 it drains into the flask.
    const verdict = checkExperiment(sulfate);
    expect(verdict.completes).toBe(true);
    expect(findings(verdict)).toEqual([]);
    const shipped = await build(await readPublic("labs-3d/documents", "hard-water-demo.json") as ExperimentDocument);
    expect(findings(checkExperiment(shipped))).toEqual(findings(verdict));
  });

  it("names nothing from hard water in what students read or the run records", () => {
    // Gaps 1, 3, 4 and 5 in `C3D_S12_GAPS.md` were hard-water names left in the built experiment.
    const words = wordsIn(sulfate.lab, autoPlay(sulfate.lab).state);
    expect(words.filter((word) => /calcium|carbonate|hardness|CaCO3|hard water/i.test(word))).toEqual([]);
  });

  it("collects the filtrate in the barium waste, not down the sink", () => {
    // Gap 2, closed after decision C4: the drying part's filtrate job is done by a waste beaker carrying the safety
    // notes' label, under the shared action for a filtrate that must not go down the sink. No sink is on the bench.
    const drying = saved.parts.find((part) => part.instanceId === "drying")!;
    expect(saved.bench.find((item) => item.id === drying.items["lab-sink-1"])).toMatchObject({ definitionId: "waste-beaker", label: "Barium waste" });
    expect(saved.bench.filter((item) => item.definitionId === "lab-sink")).toEqual([]);
    const pours = sulfate.lab.actions.filter((action) => action.atomId === "atom.transfer.filtrate-to-waste-container");
    expect(pours.map((action) => action.label)).toEqual(["Pour the filtrate into the barium waste"]);
    expect(sulfate.lab.actions.filter((action) => action.atomId === "atom.transfer.filtrate-to-drain")).toEqual([]);
    // Only the safety notes and the learning goals speak of the sink, and both say that nothing goes down it. The
    // step keeps its parts-library id, "filtrate-to-sink" (friction 2), and its check is labelled with that id
    // ("Action filtrate-to-sink was completed."), as every such check is; the label is kept only in the run's record
    // of passed checks, which the player never shows. So step ids are taken out first, as `specialise.test.ts` does.
    const { safetyNotes: _safety, learningGoals: _goals, ...steps } = sulfate.lab;
    const ids = sulfate.lab.actions.map((action) => action.id.split("--").pop()!).sort((a, b) => b.length - a.length);
    const withoutIds = (word: string) => ids.reduce((text, id) => text.split(id).join(""), word);
    expect(wordsIn(steps, autoPlay(sulfate.lab).state).map(withoutIds).filter((word) => /\bsink\b/i.test(word))).toEqual([]);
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

  it("ships as the fourth 3D experiment, and the student route plays it as the Studio built it", async () => {
    // Decision C5 ("Yes, ship it"): the document ships unchanged but for its id, the name the Studio gave its file;
    // the Studio then gave every new experiment the id "untitled-experiment" (friction 10; each has its own since the
    // fidelity review of S00-S20, M1).
    const index = await readPublic("labs-3d", "index.json") as Array<{ id: string; title: string }>;
    // Fourth in the list; the experiments the growth plan ships (S21, 2026-12-14) follow it.
    expect(index[3]).toMatchObject({ id: SHIPPED, title: "Determine Sulfate in Water" });
    // The fidelity review of S00-S20 (2026-11-27) changed the shipped copy, and the Studio's saved copy stays as the
    // record. The description says what the classroom method leaves out, the molar masses cite the 3D chemistry
    // tables, the drying help no longer cites Investigation 3 (M5, M12), a closing step puts the barium waste away
    // (M12), and the first rule names the receiving flask and adds what the run puts in it (M7). The barium sulfate's
    // mass is worked out from the sulfate level, the sample volume and 0.10 mol/L barium chloride (S17's amounts),
    // in place of the typed model value (M12, the sourced strength, 2026-11-27). The library's topic, minutes and
    // level (S22-library, 2026-12-14) were added to every shipped document. Nothing else differs.
    const shippedDocument = (await readPublic("labs-3d/documents", `${SHIPPED}.json`)) as ExperimentDocument;
    const MASS_FIELDS = new Set(["precipitateMassG", "sampleMgL"]);
    const unreviewed = (document: ExperimentDocument) => JSON.parse(JSON.stringify(
      {
        ...document, id: SHIPPED, description: "", steps: [], topic: undefined, minutes: undefined, level: undefined,
        rules: document.rules.map(({ plus: _plus, vessel: _vessel, ...rule }) => rule),
        setup: document.setup.filter((field) => !MASS_FIELDS.has(field.id)),
        parts: document.parts.map(({ amounts: _amounts, ...part }) => ({
          ...part, values: Object.fromEntries(Object.entries(part.values).filter(([slot]) => slot !== "precipitateMassG")),
        })),
      },
      (key, value) => (key === "source" || key === "help" ? undefined : value),
    ));
    expect(unreviewed(shippedDocument)).toEqual(unreviewed(saved));
    expect(shippedDocument.rules.map((rule) => [rule.plus, rule.vessel])).toEqual([[37.25, "erlenmeyer-flask-250ml-1"], [1, undefined]]);
    expect(shippedDocument.description).toContain("This is a simplified version of the standard method");
    expect(shippedDocument.steps?.map((group) => [group.after, group.steps.map((step) => step.id)])).toEqual([["hard-water-calculation", ["barium-waste"]]]);
    const precipitation = shippedDocument.parts.find((part) => part.instanceId === "hard-water-precipitation")!;
    expect(precipitation.amounts).toEqual({ sampleMgL: { setup: "sampleMgL" }, reagentMolL: 0.1, sampleVolumeMl: { setup: "targetVolumeMl" } });
    expect(precipitation.values).not.toHaveProperty("precipitateMassG");
    // The sulfate level's field stands where the typed mass's field stood.
    expect(shippedDocument.setup.map((field) => field.id)).toEqual(saved.setup.map((field) => (field.id === "precipitateMassG" ? "sampleMgL" : field.id)));
    expect(shippedDocument.setup.find((field) => field.id === "sampleMgL")).toMatchObject({ kind: "number", defaultValue: 250, unit: "mg/L" });
    // `#/3d/play/<labId>` builds the shipped copy under the bundled policy, making the parts the document specialises
    // from the document (gap 6). It must give the Studio build's steps and answer.
    const { labs3d } = await useBundledFiles();
    try {
      const summary = (await labs3d.loadLab3DSummaries()).find((entry) => entry.id === SHIPPED)!;
      const { lab } = await labs3d.loadLab3D(summary, lab3DDefaults(summary));
      expect(lab.process.nodes.map((node) => node.id)).toEqual([...sulfate.lab.process.nodes.map((node) => node.id), "barium-waste-node"]);
      expect(lab.process.nodes.at(-1)!.description).toContain("into the container labelled \"Barium waste\"");
      const played = autoPlay(lab);
      expect(played.completes).toBe(true);
      expect(resultOf(played.state)).toMatchObject({ value: 249.01, expected: 249.01, passed: true });
      // Worked out, the mass follows the sample volume, so the answer stays near the sample's 250 mg/L; the mass is
      // rounded to the analytical balance's 0.0001 g (0.0152 g at 25 mL, 0.0061 g at 10 mL).
      for (const [volume, expected] of [["25", 250.24], ["10", 251.07]] as const) {
        const other = await labs3d.loadLab3D(summary, { ...lab3DDefaults(summary), targetVolumeMl: volume });
        expect(resultOf(autoPlay(other.lab).state), `${volume} mL`).toMatchObject({ expected, passed: true });
      }
    } finally {
      releaseBundledFiles();
    }
  });
});
