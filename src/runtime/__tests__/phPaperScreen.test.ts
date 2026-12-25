/**
 * The pH paper screen (Lab Studio 3D, approved by Emil on 2026-12-24; `planning/2026-09-23_lab-studio-3d/plan/designs/
 * gap-ph-paper-atom.md`). A `dip-ph-paper` bench operation dips a fresh strip into a solution: the strip keeps the whole
 * pH the step's titration model gives that solution, and the solution is not changed. A `record` step that names the
 * strip (`phPaperInstanceId`) and a `tolerance` accepts a pH the chart shows in the strip's colour, or one within the
 * tolerance of the strip's pH, and refuses any other. Steps without these settings behave as before.
 *
 * Each fixture holds exactly the steps its test performs, in order, because `performRuntimeAction` refuses a step that
 * is not the current one.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { benchOperationSpec } from "../../domain/benchOperations";
import { calculateAcidBasePh, calculateModelSolutionPh } from "../../domain/titrationModels";
import { emptyContents } from "../../domain/types";
import type { AcidBaseTitrationModel, ActionDefinition, ContentState, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { isPhPaperReadingAccepted, phPaperReading, universalIndicatorBand } from "../../domain/universalIndicator";
import { validateTechniqueDefinition } from "../../domain/validation";
import { equipmentById, groupedEquipment, threeDOnlyEquipmentExtension, v1EquipmentCatalog } from "../../equipment/catalog";
import { createRuntimeState, performRuntimeAction } from "../index";

/** Titration Curve Analysis's model, as the 2D technique ships it (`public/techniques/titration-curve-analysis.json`). */
const CURVE_MODEL: AcidBaseTitrationModel = {
  id: "curve-unknown-acid",
  type: "acidBase",
  analyte: { formula: "CH3COOH", role: "acid", strength: "weak", equilibriumConstant: 1.753e-5 },
  titrant: { formula: "NaOH", role: "base", strength: "strong" },
  analyteMolarityM: 0.099,
  analyteVolumeMl: 25,
  titrantMolarityM: 0.1,
  stoichiometricRatio: { analyte: 1, titrant: 1 },
  temperatureC: 25,
  waterIonProduct: 1e-14,
  phPrecision: 2,
};

/** A 1.0 M strong acid: pH 0, at the bottom of the chart's red band (0 to 2). */
const STRONG_MODEL: AcidBaseTitrationModel = {
  ...CURVE_MODEL,
  id: "strong-acid-model",
  analyte: { formula: "HCl", role: "acid", strength: "strong" },
  analyteMolarityM: 1,
};

const portion = (label: string, volumeMl = 20): ContentState => ({
  ...emptyContents(),
  kind: "solution",
  label,
  volumeMl,
  solutes: [],
  concentration: { value: 0.1, unit: "M" },
  wetState: "wet",
  visualState: "clear-solution",
});

const base = (id: string, verb: ActionDefinition["verb"], parameters: ActionDefinition["parameters"], extra: Partial<ActionDefinition> = {}): ActionDefinition => ({
  id,
  verb,
  label: id,
  parameters,
  prerequisites: [],
  stateChanges: [],
  invalidCases: [],
  feedback: { success: `${id} ok`, invalid: `${id} invalid` },
  evidence: [verb],
  ...extra,
});

const dip = (id: string, extra: ActionDefinition["parameters"] = {}): ActionDefinition => base(id, "observe", {
  benchOperation: "dip-ph-paper",
  sourceDefinitionId: "ph-paper-strip",
  sourceInstanceId: "strip-1",
  vesselDefinitionId: "beaker-100ml",
  vesselInstanceId: "beaker-1",
  titrationModelId: CURVE_MODEL.id,
  phModelSolution: "analyte",
  tag: `${id}-tag`,
  ...extra,
}, {
  atomId: "atom.observe.dip-ph-paper-strip",
  interaction: { type: "recordNotebook", valueParameter: "note", accessibleLabel: "Dip the strip" },
  equipmentRoleBindings: { "dipped-ph-paper-strip": "ph-paper-strip", "ph-screen-vessel": "beaker-100ml" },
});

const readStrip = (extra: ActionDefinition["parameters"] = {}): ActionDefinition => base("read-strip", "record", {
  measurementId: "screen-ph",
  label: "pH from the strip",
  unit: "pH",
  inputMode: "numeric",
  inputRole: "studentResponse",
  inputStep: 1,
  inputMin: 0,
  inputMax: 14,
  phPaperInstanceId: "strip-1",
  tolerance: 1,
  ...extra,
});

const technique = (actions: ActionDefinition[], beakerContents: ContentState = portion("Unknown acid")): TechniqueDefinition => ({
  id: "ph-paper-fixture",
  title: "pH paper fixture",
  learningGoal: "Screen a solution with pH paper.",
  requiredEquipment: ["ph-paper-strip", "beaker-100ml"],
  initialState: {
    equipment: [
      { id: "strip-1", definitionId: "ph-paper-strip", label: "pH paper strip", location: "workbench", contents: emptyContents() },
      { id: "beaker-1", definitionId: "beaker-100ml", label: "Beaker of acid", location: "workbench", contents: beakerContents },
      { id: "beaker-2", definitionId: "beaker-100ml", label: "Beaker of base", location: "workbench", contents: portion("Sodium hydroxide") },
    ],
  },
  titrationModels: [CURVE_MODEL, STRONG_MODEL],
  actions,
  process: {
    startNodeId: `${actions[0].id}-node`,
    nodes: actions.map((action) => ({
      id: `${action.id}-node`,
      type: "action" as const,
      title: action.id,
      description: action.id,
      actionId: action.id,
      config: {},
      validation: [],
      hints: [],
      feedback: { success: "ok", retry: "retry" },
    })),
    edges: actions.slice(1).map((action, index) => ({
      from: `${actions[index].id}-node`, to: `${action.id}-node`, label: "Next", condition: { type: "validationPassed" as const },
    })),
  },
  successCriteria: [],
  commonMistakes: [],
  resetBehavior: "resetTechnique",
  metadata: { version: "1.0.0", author: "fixture", updatedAt: "2026-12-24T00:00:00.000Z", tags: [] },
});

const perform = (definition: TechniqueDefinition, state: RuntimeState, actionId: string, value?: number): RuntimeState => {
  const action = definition.actions.find((entry) => entry.id === actionId)!;
  return performRuntimeAction(definition, state, { actionId, verb: action.verb, ...(value === undefined ? {} : { value }) });
};

const strip = (state: RuntimeState) => state.apparatusStates?.["strip-1"];
const beaker = (state: RuntimeState, id = "beaker-1") => state.equipmentInstances.find((instance) => instance.id === id)!;
const lastFeedback = (state: RuntimeState) => state.feedbackQueue.at(-1);

describe("the pH from the model", () => {
  it("is the curve's starting pH for the analyte, and the titrant's own pH at its molarity", () => {
    expect(calculateModelSolutionPh(CURVE_MODEL, "analyte")).toBe(calculateAcidBasePh(CURVE_MODEL, 0).ph);
    expect(calculateModelSolutionPh(CURVE_MODEL, "analyte")).toBeCloseTo(2.88, 2);
    expect(calculateModelSolutionPh(CURVE_MODEL, "titrant")).toBeCloseTo(13, 10);
    expect(calculateModelSolutionPh(STRONG_MODEL, "analyte")).toBeCloseTo(0, 10);
  });

  it("is read on the strip to a whole unit, kept within the chart's 0 to 14", () => {
    expect([2.88, 13, 0.4, -0.3, 14.6, 6.5].map(phPaperReading)).toEqual([3, 13, 0, 0, 14, 7]);
  });
});

describe("dipping the strip", () => {
  it("is a registered bench operation with its own atom", () => {
    expect(benchOperationSpec("dip-ph-paper")).toEqual({ verb: "observe", atomId: "atom.observe.dip-ph-paper-strip", control: "Dip the strip" });
  });

  it("validates", () => {
    expect(validateTechniqueDefinition(technique([dip("dip"), readStrip()])).errors).toEqual([]);
  });

  it("records the acid's whole pH on the strip, names no number in the notebook, and leaves the solution as it was", () => {
    const definition = technique([dip("dip")]);
    const before = createRuntimeState(definition);
    const after = perform(definition, before, "dip");
    expect(strip(after)).toEqual({ phPaperReading: 3, phPaperDippedIn: "beaker-1" });
    expect(beaker(after)).toEqual(beaker(before));
    expect(after.completedNodes).toContain("dip-node");
    const entry = after.notebook.at(-1)!;
    expect(entry.tags).toEqual(["ph-paper-dip", "dip-tag"]);
    expect(entry.value).not.toMatch(/\d/);
  });

  it("records the titrant's pH when the vessel holds the titrant", () => {
    const definition = technique([dip("dip", { vesselInstanceId: "beaker-2", phModelSolution: "titrant" })]);
    expect(strip(perform(definition, createRuntimeState(definition), "dip"))).toEqual({ phPaperReading: 13, phPaperDippedIn: "beaker-2" });
  });

  it("refuses a strip that has already been dipped: the paper is single-use", () => {
    const definition = technique([dip("dip"), dip("dip-again", { vesselInstanceId: "beaker-2", phModelSolution: "titrant" })]);
    const once = perform(definition, createRuntimeState(definition), "dip");
    const twice = perform(definition, once, "dip-again");
    expect(lastFeedback(twice)?.severity).toBe("error");
    expect(lastFeedback(twice)?.message).toBe("This strip has already been dipped.");
    expect(strip(twice)).toEqual({ phPaperReading: 3, phPaperDippedIn: "beaker-1" });
  });

  it("refuses a solution still on the shelf, and records nothing", () => {
    const definition = technique([dip("dip")]);
    const start = createRuntimeState(definition);
    const shelved = { ...start, equipmentInstances: start.equipmentInstances.map((instance) => (instance.id === "beaker-1" ? { ...instance, location: "shelf" as const } : instance)) };
    const after = perform(definition, shelved, "dip");
    expect(lastFeedback(after)?.message).toBe("The solution is still on the shelf.");
    expect(strip(after)).toBeUndefined();
  });

  it("refuses a vessel with no solution in it, and records nothing", () => {
    const definition = technique([dip("dip")], emptyContents());
    const after = perform(definition, createRuntimeState(definition), "dip");
    expect(lastFeedback(after)?.message).toBe("There is no solution in the vessel to test.");
    expect(strip(after)).toBeUndefined();
    expect(after.completedNodes).not.toContain("dip-node");
  });
});

describe("reading the strip", () => {
  const definition = technique([dip("dip"), readStrip()]);
  const dipped = perform(definition, createRuntimeState(definition), "dip");
  const screenPh = (state: RuntimeState) => state.measurements.find((entry) => entry.id === "screen-ph")?.value;

  it("accepts the strip's pH, the chart's other pH of the same colour, and a pH within the tolerance", () => {
    // The acid's strip shows 3: orange, as 4 is; 2 is the next swatch down, within 1 pH unit.
    for (const value of [2, 3, 4]) {
      const after = perform(definition, dipped, "read-strip", value);
      expect(screenPh(after)).toBe(value);
      expect(after.completedNodes).toContain("read-strip-node");
    }
  });

  it("refuses a pH of another colour farther than the tolerance, and records nothing", () => {
    for (const value of [1, 5, 13]) {
      const after = perform(definition, dipped, "read-strip", value);
      expect(screenPh(after)).toBeUndefined();
      expect(lastFeedback(after)?.severity).toBe("error");
      expect(lastFeedback(after)?.message).toBe(`The strip's colour does not match pH ${value} on the chart.`);
    }
  });

  it("accepts every pH the chart shows in the strip's colour, even beyond the tolerance", () => {
    const strong = technique([dip("dip", { titrationModelId: STRONG_MODEL.id }), readStrip()]);
    const red = perform(strong, createRuntimeState(strong), "dip");
    expect(strip(red)?.phPaperReading).toBe(0);
    expect(screenPh(perform(strong, red, "read-strip", 2))).toBe(2);
    expect(screenPh(perform(strong, red, "read-strip", 3))).toBeUndefined();
  });

  it("refuses a reading before the strip is dipped", () => {
    const undipped = technique([readStrip()]);
    const after = perform(undipped, createRuntimeState(undipped), "read-strip", 3);
    expect(lastFeedback(after)?.message).toBe("The pH paper strip has not been dipped yet.");
    expect(screenPh(after)).toBeUndefined();
  });
});

describe("the chart", () => {
  it("covers every whole pH from 0 to 14 once, in order", () => {
    const bands = Array.from({ length: 15 }, (_, ph) => universalIndicatorBand(ph)?.colourName);
    expect(bands).toEqual(["red", "red", "red", "orange", "orange", "yellow", "yellow", "green", "blue-green", "blue-green",
      "blue", "blue", "blue", "purple", "purple"]);
    expect(isPhPaperReadingAccepted(12, 10, 1)).toBe(true);
    expect(isPhPaperReadingAccepted(13, 11, 1)).toBe(false);
  });
});

describe("steps without the settings are unchanged", () => {
  it("are every shipped 2D and 3D step: none names the dip or a strip reading, so none reaches the new code", () => {
    const root = process.cwd();
    const folders = ["public/techniques", "public/labs", "public/techniques-3d", "public/labs-3d"];
    const offending: string[] = [];
    for (const folder of folders) {
      for (const file of readdirSync(join(root, folder)).filter((name) => name.endsWith(".json"))) {
        const text = readFileSync(join(root, folder, file), "utf8");
        // The part built on the atom, in its two forms (Screen a Solution with pH Paper, Screen the Titrant with pH
        // Paper), and the one experiment that composes them, Titration Curve Analysis in 3D (2026-12-25), are the only
        // 3D content that uses it. The parts library's list names neither setting, since the solution screened is each
        // form's own and no teacher's setting (the verifiers' S1 and S3 of 2026-12-25).
        const usesAtom = file.startsWith("ph-paper-screen") || (folder === "public/labs-3d" && file === "titration-curve-analysis-3d.json");
        if (/"(?:benchOperation": "dip-ph-paper|phPaperInstanceId|phModelSolution)"/.test(text) && !usesAtom) offending.push(`${folder}/${file}`);
      }
    }
    expect(offending).toEqual([]);
  });

  it("records any typed value on a record step with a tolerance but no strip, as before", () => {
    const free = technique([readStrip({ phPaperInstanceId: undefined })]);
    const after = perform(free, createRuntimeState(free), "read-strip", 9);
    expect(after.measurements.find((entry) => entry.id === "screen-ph")?.value).toBe(9);
  });
});

describe("the validation", () => {
  it("refuses a dip without its strip, its vessel, its model or which solution the vessel holds", () => {
    const errors = validateTechniqueDefinition(technique([dip("dip", {
      sourceInstanceId: undefined, vesselInstanceId: undefined, titrationModelId: undefined, phModelSolution: "stock",
    })])).errors;
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining("parameters.sourceInstanceId"),
      expect.stringContaining("parameters.vesselInstanceId"),
      expect.stringContaining("parameters.titrationModelId"),
      expect.stringContaining("parameters.phModelSolution must be \"analyte\", \"titrant\""),
    ]));
  });

  it("refuses a model the experiment does not have", () => {
    expect(validateTechniqueDefinition(technique([dip("dip", { titrationModelId: "no-such-model" })])).errors)
      .toEqual(expect.arrayContaining([expect.stringContaining("parameters.titrationModelId must reference an existing titration model")]));
  });

  it("refuses phModelSolution outside the dip, and a strip reading off a record step, without a tolerance or with a series", () => {
    const stray = base("stray", "record", { measurementId: "x", unit: "pH", phModelSolution: "analyte" });
    expect(validateTechniqueDefinition(technique([stray])).errors)
      .toEqual(expect.arrayContaining([expect.stringContaining("phModelSolution is legal only on the dip-ph-paper bench operation")]));
    const observe = base("observe-strip", "observe", { phPaperInstanceId: "strip-1", tolerance: 1 });
    expect(validateTechniqueDefinition(technique([observe])).errors)
      .toEqual(expect.arrayContaining([expect.stringContaining("phPaperInstanceId is legal only on record actions")]));
    const errors = validateTechniqueDefinition(technique([readStrip({ tolerance: undefined, sourceDataSeriesId: "series" })])).errors;
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining("tolerance must be a non-negative number of pH units"),
      expect.stringContaining("phPaperInstanceId cannot be combined with sourceDataSeriesId"),
    ]));
  });
});

describe("the strip is kept out of the 2D catalogue (the verifiers' S2 of 2026-12-25)", () => {
  // `v1EquipmentCatalog`, in order, at 07191f4, the base before the strip: the list the 2D Teacher Studio's equipment
  // list, the Studio assistant's catalogue search and the 2D shelf read. The strip is in `threeDOnlyEquipmentExtension`.
  const before = [
    "brass-fume-hood-digestion", "brass-color-depth-comparison", "analytical-balance", "beaker-250ml",
    "graduated-cylinder", "graduated-cylinder-10ml", "graduated-cylinder-25ml", "test-tube", "volumetric-flask",
    "burette-50ml", "ring-stand-clamp", "erlenmeyer-flask-125ml", "erlenmeyer-flask-250ml", "ph-meter",
    "dropper-bottle", "phenolphthalein-dropper", "waste-beaker", "filter-paper", "chromatography-paper",
    "chromatography-chamber", "capillary-spotter", "metric-ruler", "pencil", "ring-stand", "funnel", "funnel-stand",
    "wash-bottle", "drying-oven", "watch-glass", "marble-chips", "rubber-stopper-delivery-tube", "gas-syringe",
    "stopwatch", "thermometer", "probe-thermometer", "hot-plate-stirrer", "magnetic-stir-bar", "crucible-with-lid",
    "crucible-tongs", "clay-triangle", "wire-gauze", "bunsen-burner", "reagent-bottle", "distilled-water-bottle",
    "propanol-bottle", "rubbing-alcohol-bottle", "unknown-acid-bottle", "naoh-bottle", "sample-bottle",
    "separatory-funnel", "sample-rack", "small-vial", "reagent-tray", "luer-lock-syringe", "locking-nail",
    "luer-lock-syringe-locked", "cuvette", "spectrophotometer", "rubber-stopper-set", "beaker-100ml", "beaker-150ml",
    "polystyrene-cup-8oz", "wooden-calorimeter-cover", "weigh-boat", "hand-warmer-calorimeter", "foam-cup-calorimeter",
    "buchner-funnel", "side-arm-filter-flask", "vacuum-source", "conductivity-tester", "melting-point-apparatus",
    "ph-paper", "permanent-marker", "magnet", "data-collection-interface", "graduated-pipette-10ml", "beral-pipette",
    "pipette-pump", "spatula", "scoopula", "stirring-rod", "heat-safe-pad", "lab-sink", "sample-bottle-1l",
    "reagent-bottle-1l", "distilled-water-bottle-1l", "distilled-water-bottle-2l",
  ];

  it("leaves the list 2D reads as it was before the strip", () => {
    expect(v1EquipmentCatalog.map((definition) => definition.id)).toEqual(before);
    expect(Object.values(groupedEquipment).flat().map((definition) => definition.id).sort()).toEqual([...before].sort());
  });

  it("lets the runtime, its validation and the 3D player find the strip, after every kind 2D lists", () => {
    expect(threeDOnlyEquipmentExtension.map((definition) => definition.id)).toEqual(["ph-paper-strip"]);
    expect([...equipmentById.keys()]).toEqual([...before, "ph-paper-strip"]);
    expect(equipmentById.get("ph-paper-strip")).toMatchObject({ label: "pH paper strip", category: "measurement", threeDOnly: true });
  });
});
