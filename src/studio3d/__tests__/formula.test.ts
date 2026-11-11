import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import type { ActionFormulaContract, FormulaNode, LabDefinition, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { evaluateFormula } from "../../runtime/formula";
import { attemptStep, autoPlay } from "../check/autoPlay";
import { buildExperiment } from "../experiment/build";
import type * as Labs3D from "../labs3d";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";

/**
 * Calculations whose arithmetic is declared as data (composable 3D plan, stage S06, 2026-11-10; B3 item 2): the
 * evaluator works a tree of the four operations out, and refuses in a sentence what it cannot work out. A calculate
 * step with `parameters.template: "formula"` carries the tree in its `formula` field; the runtime marks and records
 * its answer as the named templates mark and record theirs.
 */
const n = (value: number): FormulaNode => ({ number: value });
const input = (name: string): FormulaNode => ({ input: name });
const constant = (name: string): FormulaNode => ({ constant: name });
const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), ...path.split("/")), "utf8"));

describe("evaluateFormula", () => {
  it("works out the four operations", () => {
    expect(evaluateFormula({ op: "add", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: 5 });
    expect(evaluateFormula({ op: "sub", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: -1 });
    expect(evaluateFormula({ op: "mul", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: 6 });
    expect(evaluateFormula({ op: "div", args: [n(3), n(2)] }, {}, {})).toEqual({ ok: true, value: 1.5 });
  });

  it("works a run of additions or multiplications left to right", () => {
    expect(evaluateFormula({ op: "add", args: [n(0.1), n(0.2), n(0.3)] }, {}, {})).toEqual({ ok: true, value: (0.1 + 0.2) + 0.3 });
    expect(evaluateFormula({ op: "mul", args: [n(0.1), n(3), n(7)] }, {}, {})).toEqual({ ok: true, value: (0.1 * 3) * 7 });
  });

  it("reads inputs and constants by name", () => {
    const hardness: FormulaNode = { op: "div", args: [{ op: "mul", args: [input("mass"), n(1_000_000)] }, input("volume")] };
    expect(evaluateFormula(hardness, { mass: 0.0075, volume: 20 }, {})).toEqual({ ok: true, value: 375 });
    const sulfate: FormulaNode = { op: "mul", args: [input("mass"), constant("factor")] };
    expect(evaluateFormula(sulfate, { mass: 2 }, { factor: 0.5 })).toEqual({ ok: true, value: 1 });
  });

  it("refuses, in a sentence, what it cannot work out", () => {
    expect(evaluateFormula({ op: "div", args: [n(1), { op: "sub", args: [n(2), n(2)] }] }, {}, {}))
      .toEqual({ ok: false, message: "The formula divides by zero." });
    expect(evaluateFormula(input("mass"), {}, {})).toEqual({ ok: false, message: "The formula needs \"mass\", which has no value yet." });
    expect(evaluateFormula(input("mass"), { mass: Number.NaN }, {})).toEqual({ ok: false, message: "The formula needs \"mass\", which has no value yet." });
    expect(evaluateFormula(constant("factor"), {}, {})).toEqual({ ok: false, message: "The formula uses \"factor\", which is not one of its constants." });
    expect(evaluateFormula({ op: "mul", args: [n(1e308), n(10)] }, {}, {}))
      .toEqual({ ok: false, message: "The formula's result is too large to be a number." });
  });

  it("reads only the names it was given, not ones every object has", () => {
    expect(evaluateFormula(input("constructor"), {}, {}).ok).toBe(false);
    expect(evaluateFormula(constant("toString"), {}, {}).ok).toBe(false);
  });

  it("refuses a malformed tree instead of guessing", () => {
    const malformed = { ok: false, message: "This step's formula is not well formed." };
    const cases: unknown[] = [
      null,
      "mass × 2",
      { op: "pow", args: [n(2), n(3)] },
      { op: "add", args: [n(2)] },
      { op: "sub", args: [n(5), n(2), n(1)] },
      { op: "div", args: [n(5)] },
      { op: "mul", args: "2, 3" },
      { number: Number.POSITIVE_INFINITY },
      { number: "2" },
      {},
    ];
    for (const tree of cases) expect(evaluateFormula(tree as FormulaNode, {}, {}), JSON.stringify(tree)).toEqual(malformed);
  });
});

/**
 * The hardness `hardnessMgLAsCaCO3` works out (`calculateHardnessMgLAsCaCO3`: mass × 1,000,000 ÷ volume, to two
 * decimal places), written as a formula in the same order. The template also divides by a preconcentration factor;
 * the calculating part never declares one, so it is 1 and dividing by it changes nothing.
 */
const hardnessFormula = (massId: string, volumeId: string): ActionFormulaContract => ({
  tree: { op: "div", args: [{ op: "mul", args: [input("mass"), n(1_000_000)] }, input("volume")] },
  inputs: {
    mass: { sourceCalculationId: massId, label: "the precipitate mass" },
    volume: { sourceMeasurementId: volumeId, label: "the sample volume" },
  },
  decimalPlaces: 2,
});

/** A copy whose hardness step uses the formula template, reading what the template read, with its id, unit and tolerance. */
const asFormula = (technique: TechniqueDefinition): TechniqueDefinition => {
  const copy = structuredClone(technique);
  const step = copy.actions.find((action) => action.id === "calculate-hardness")!;
  const { sampleVolumeMeasurementId, precipitateMassCalculationId, ...kept } = step.parameters;
  step.parameters = { ...kept, template: "formula" };
  step.formula = hardnessFormula(String(precipitateMassCalculationId), String(sampleVolumeMeasurementId));
  return copy;
};

describe("the formula template against hardnessMgLAsCaCO3", () => {
  const raw = read("public/techniques-3d/hard-water-calculation-practice.json") as TechniqueDefinition;
  const base = { sampleVolumeMl: "20", watchGlassMassG: "30", paperMassG: "0.553", combinedMassG: "30.5605", calculationTolerance: "0.5" };
  /** Each setup, with the hardness worked out by hand: the mass by difference × 1,000,000 ÷ the volume. */
  const SETUPS: Array<{ setup: Partial<typeof base>; hardness: number }> = [
    { setup: {}, hardness: 375 },
    { setup: { sampleVolumeMl: "25", combinedMassG: "30.5680" }, hardness: 600 },
    { setup: { sampleVolumeMl: "30", combinedMassG: "30.5541" }, hardness: 36.67 },
    { setup: { sampleVolumeMl: "45", combinedMassG: "30.6123" }, hardness: 1317.78 },
    { setup: { sampleVolumeMl: "100", combinedMassG: "30.5532" }, hardness: 2 },
    { setup: { sampleVolumeMl: "35", watchGlassMassG: "29.1234", paperMassG: "0.5", combinedMassG: "29.6311" }, hardness: 220 },
    { setup: { sampleVolumeMl: "20", combinedMassG: "30.5605", calculationTolerance: "0" }, hardness: 375 },
  ];
  const stopped = (technique: TechniqueDefinition): RuntimeState => {
    const played = autoPlay(technique, { untilActionId: "calculate-hardness" });
    expect(played.stop).toBeUndefined();
    return played.state;
  };
  /** The whole result, with the two things that differ on every run blanked: the clock, and the random part of a message's id. */
  const comparable = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (key, item) =>
    key === "timestamp" ? "(time)" : typeof item === "string" ? item.replace(/-\d{13}-[0-9a-f]+$/, "-(time)-(random)") : item));

  it("is a valid technique, configured and as written", () => {
    expect(validateTechniqueDefinition(asFormula(raw)).errors ?? []).toEqual([]);
    expect(validateTechniqueDefinition(applyTechniqueConfiguration(asFormula(raw), base)).errors ?? []).toEqual([]);
  });

  it("refuses a formula the runtime could not work out, or a step that would not say what it is", () => {
    type Step = TechniqueDefinition["actions"][number];
    const errorsFor = (change: (step: Step) => void): string[] => {
      const technique = asFormula(raw);
      change(technique.actions.find((action) => action.id === "calculate-hardness")!);
      return validateTechniqueDefinition(technique).errors ?? [];
    };
    const at = "technique.actions[5]";
    const CASES: Array<[string, (step: Step) => void, string]> = [
      ["no formula", (step) => { delete step.formula; }, `${at} uses the formula template but declares no formula.`],
      ["another template", (step) => { step.parameters.template = "hardnessMgLAsCaCO3"; }, `${at}.formula requires parameters.template "formula".`],
      ["no unit", (step) => { delete step.parameters.unit; }, `${at}.parameters.unit`],
      ["no tolerance", (step) => { delete step.parameters.tolerance; }, `${at}.parameters.tolerance must be a non-negative number or a "{{config.<slot>}}" reference.`],
      ["a negative tolerance", (step) => { step.parameters.tolerance = -1; }, `${at}.parameters.tolerance must be a non-negative number`],
      ["an input reading two records", (step) => { step.formula!.inputs.mass = { sourceCalculationId: "a", sourceMeasurementId: "b" } as never; },
        `${at}.formula.inputs.mass must name exactly one of sourceMeasurementId and sourceCalculationId.`],
      ["an unused input", (step) => { step.formula!.inputs.extra = { sourceMeasurementId: "x" }; }, `${at}.formula.inputs.extra is declared but the formula does not use it.`],
      ["an undeclared name", (step) => { step.formula!.tree = { op: "div", args: [input("mass"), input("volum")] }; },
        `${at}.formula.tree.args[1].input "volum" is not one of the formula's inputs.`],
      ["a constant with no source", (step) => {
        step.formula!.constants = { k: { value: 2, label: "two" } as never };
        step.formula!.tree = { op: "mul", args: [step.formula!.tree, constant("k")] };
      }, `${at}.formula.constants.k.source`],
      ["a constant named as an input", (step) => {
        step.formula!.constants = { mass: { value: 2, label: "two", source: "a test" } };
      }, `${at}.formula.constants.mass has the same name as an input.`],
      ["three numbers to subtract", (step) => { step.formula!.tree = { op: "sub", args: [input("mass"), input("volume"), n(1)] }; },
        `${at}.formula.tree.args must hold exactly 2 arguments for "sub".`],
      ["an operation it does not know", (step) => { step.formula!.tree = { op: "pow", args: [input("mass"), input("volume")] } as never; },
        `${at}.formula.tree.op must be one of add, sub, mul, div.`],
      ["too many decimal places", (step) => { step.formula!.decimalPlaces = 13; }, `${at}.formula.decimalPlaces must be a whole number from 0 to 12.`],
      ["an unknown field", (step) => { (step.formula as unknown as Record<string, unknown>).rounding = "half-up"; }, `${at}.formula contains unsupported field "rounding".`],
    ];
    for (const [name, change, message] of CASES) {
      expect(errorsFor(change).some((error) => error.startsWith(message)), `${name}: ${errorsFor(change).join(" | ")}`).toBe(true);
    }
  });

  it.each(SETUPS)("expects $hardness and marks every answer as the template does ($setup)", ({ setup, hardness }) => {
    const values = { ...base, ...setup };
    const template = applyTechniqueConfiguration(raw, values);
    const formula = applyTechniqueConfiguration(asFormula(raw), values);
    const before = stopped(template);
    expect(comparable(stopped(formula))).toEqual(comparable(before));
    const tolerance = Number(values.calculationTolerance);
    const answers = [hardness, hardness + tolerance, hardness - tolerance, hardness + tolerance + 0.01, hardness - tolerance - 0.01,
      hardness + 0.004, Math.round(hardness), hardness * 10, 0].map(String);
    for (const answer of answers) {
      const marked = attemptStep(template, before, { answers: { "calculate-hardness": answer } });
      const formulaMarked = attemptStep(formula, before, { answers: { "calculate-hardness": answer } });
      expect(comparable(formulaMarked), answer).toEqual(comparable(marked));
      expect(marked.state.calculations.find((entry) => entry.id === "hardness-mg-l")?.expected, answer).toBe(hardness);
    }
  });

  it.each(SETUPS)("is answered by the automatic player, unaided, with $hardness ($setup)", ({ setup, hardness }) => {
    const formula = applyTechniqueConfiguration(asFormula(raw), { ...base, ...setup });
    const played = autoPlay(formula);
    expect(played.stop).toBeUndefined();
    expect(played.state.completedNodes).toHaveLength(formula.process.nodes.length);
    expect(played.state.calculations.find((entry) => entry.id === "hardness-mg-l")).toMatchObject({ value: hardness, expected: hardness, passed: true });
  });

  it("refuses the step, in the input's own words, until its inputs are recorded", () => {
    const formula = applyTechniqueConfiguration(asFormula(raw), base);
    const before = stopped(formula);
    const withoutMass = { ...before, calculations: before.calculations.filter((entry) => entry.id !== "precipitate-mass") };
    expect(attemptStep(formula, withoutMass, { answers: { "calculate-hardness": "375" } }).refusal)
      .toBe("The precipitate mass has not been recorded yet.");
  });
});

/**
 * A formula whose inputs another part produces (B3 item 5's per-part names): the six-part hard-water experiment with
 * its calculating part's hardness step written as a formula. The part reads the sample volume and the precipitate
 * mass through its configuration slots, which the experiment binds to Measure Volume's and Dry and Weigh's results.
 */
describe("a formula reading another part's results", () => {
  let labs3d: typeof Labs3D;
  beforeEach(async () => { ({ labs3d } = await useBundledFiles()); });
  afterEach(releaseBundledFiles);

  const compile = async (calculatingPart: (technique: TechniqueDefinition) => TechniqueDefinition): Promise<LabDefinition> => {
    const summary = (await labs3d.loadLab3DSummaries()).find((entry) => entry.id === "hard-water-demo")!;
    const result = await buildExperiment({
      source: await labs3d.loadLab3DSource(summary),
      summary,
      values: Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)])),
      resolveTechnique: async (id) => {
        const technique = await labs3d.resolve3DTechnique(id);
        return id === "hard-water-calculation-3d" ? calculatingPart(technique) : technique;
      },
      authority: "teacher",
    });
    if (!result.ok) throw new Error(result.diagnostics.map((diagnostic) => diagnostic.message).join("\n"));
    return result.built.lab;
  };
  const hardnessStep = (lab: LabDefinition) => lab.actions.find((action) => action.id === "hard-water-calculation--calculate-hardness")!;

  it("compiles each input to the name its producer gave it, not a name of the part that reads it", async () => {
    const step = hardnessStep(await compile(asFormula));
    expect(step.parameters).toMatchObject({ template: "formula", calculationId: "hard-water-calculation--hardness-mg-l", tolerance: 0.5 });
    expect(step.formula).toEqual(hardnessFormula("drying--precipitate-mass", "measuring-volume--sample-volume"));
  });

  it("plays to the end, the automatic player working out 375 mg/L itself", async () => {
    const lab = await compile(asFormula);
    const played = autoPlay(lab);
    expect(played.stop).toBeUndefined();
    expect(played.state.completedNodes).toHaveLength(lab.process.nodes.length);
    expect(played.state.calculations.find((entry) => entry.id === "hard-water-calculation--hardness-mg-l"))
      .toMatchObject({ value: 375, expected: 375, passed: true, unit: "mg/L as CaCO3", tolerance: 0.5 });
  });

  it("gives an input written as a plain name the reading part's own prefix, as every other measurement name", async () => {
    const step = hardnessStep(await compile((technique) => {
      const copy = asFormula(technique);
      copy.actions.find((action) => action.id === "calculate-hardness")!.formula!.inputs.volume = { sourceMeasurementId: "sample-volume" };
      return copy;
    }));
    expect(step.formula!.inputs.volume).toEqual({ sourceMeasurementId: "hard-water-calculation--sample-volume" });
  });
});
