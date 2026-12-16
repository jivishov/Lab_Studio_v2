import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { emptyContents, item, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ANALYTE_BOTTLE, BEVERAGE_A, BEVERAGE_NAOH, BURETTE, ENDPOINT_SETTINGS, ENDPOINT_SLOTS, FLASK, FUNNEL, INDICATOR, INDICATOR_PH_SETTINGS,
  INDICATOR_PH_SLOTS, PH_METER, PIPETTE, PUMP, STAND, TITRANT_BOTTLE, WASH, WASTE, curveTrialBench, materialOf, titrationTrial,
} from "./titrationSteps.mjs";

/**
 * Titrate an Acid and Record its pH Curve, a generic part (stage S19, the titration pack, 2026-11-24). One titration
 * of a measured acid with the base in the clamped burette, reading the pH and colour after every addition, to the
 * first lasting faint pink of phenolphthalein and on past it; the student then picks the equivalence volume from the
 * curve, justifies it, has the teacher approve it, works out the acid's concentration from it and compares the
 * indicator's endpoint with the curve. An experiment runs it as many times as it wants trials, each copy titled.
 *
 * The steps are the shipped fruit juice titration's beverage trial (`public/techniques/beverage-ph-volume-titration
 * .json`, "Beverage A trial 1"), through the shared trial in `titrationSteps.mjs`, with these left out: the burette's
 * stand, clamp and conditioning are Prepare a Burette's, which also stands the flask under the burette (so the acid is
 * poured into it where it stands, and the step that moves it there is gone), and the teacher's approval of the whole
 * scenario, the waste route and the preparation protocol are the experiment's settings. The numbers are the fruit
 * juice titration's (`public/labs/beverage-acidity.json`): 10 mL of the beverage measured with the graduated pipette,
 * 0.1 mL of phenolphthalein, the colour turning at pH 8.2 and over-titrated above pH 10, the `beverage-a-sample` model
 * (0.0992 M acetic acid, Ka 1.753e-5 from NIST, against 0.10 M NaOH, so 9.92 mL), and the concentration judged within
 * the runtime's 1 per cent.
 *
 * Played alone it starts where Prepare a Burette ends: the stand on the bench, the empty burette clamped in it and
 * the empty flask under its tip.
 */
const MODEL = "beverage-a-sample";

const trial = titrationTrial({
  modelId: MODEL,
  mode: "curve",
  // Additions in 0.01 mL steps, as split drops. On a 0.05 mL grid the curve jumps from pH 7.45 at 9.90 mL to 10.18 at
  // 9.95 mL, past the faint pink, so no trial could stop at it (you, 2026-11-28). The burette is read, and the
  // equivalence volume picked, to 0.01 mL too, since the trial ends between 0.05 mL marks (you, 2026-12-13).
  deliveryStepMl: 0.01,
  aliquot: {
    label: "Measure the acid aliquot",
    description: `Draw {{config.aliquotVolumeMl}} mL of the {{item.${ANALYTE_BOTTLE}}} into the {{item.${PIPETTE}}} with its pump. Never pipette by mouth.`,
    source: ANALYTE_BOTTLE,
    sourceKind: "sample-bottle",
    tool: PIPETTE,
    toolKind: "graduated-pipette-10ml",
    slot: "aliquotVolumeMl",
    success: "Acid aliquot measured.",
    transferLabel: "Transfer the acid to the receiving flask",
    transferSuccess: "The measured acid is in the flask.",
    noun: "acid",
  },
});

const definition = technique({
  id: "ph-curve-titration-3d",
  title: "Titrate an Acid and Record its pH Curve",
  learningGoal: "Titrate a measured acid with the base in the burette, reading the pH after every addition and on past the endpoint, then pick the equivalence volume from the curve and work out the acid's concentration.",
  // The bottle's name is a wording input: a second beverage's trials said "beverage A" (the fidelity review of
  // 2026-12-14, F1). Its default is the name the part always had, so an experiment that leaves it is made as before.
  equipment: curveTrialBench(item(ANALYTE_BOTTLE, "sample-bottle", "{{word.analyte}}", { ...emptyContents(), ...BEVERAGE_A })),
  actions: trial.actions,
  nodes: trial.nodes,
  edges: trial.edges,
  exitNodeId: trial.exitNodeId,
  slots: [
    { id: "aliquotVolumeMl", valueType: "number", required: true, defaultValue: 10 },
    { id: "indicatorVolumeMl", valueType: "number", required: true, defaultValue: 0.1 },
    ...ENDPOINT_SLOTS,
    ...INDICATOR_PH_SLOTS,
  ],
  evidenceOutputs: [{ id: "acid-concentration", kind: "calculation", actionId: "calculate", referenceId: "acid-concentration" }],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "acid-base", "ph-curve"],
  legacyActionEffects: trial.legacyActionEffects,
});
// The part binds the titration's chemistry through its slot, as the shipped technique does, and carries its own copy:
// the fruit juice titration's `beverage-a-sample` model.
definition.composition.modelSlots = [{ id: MODEL, kind: "titration", sourceModelId: MODEL, required: true }];
definition.titrationModels = [{
  id: MODEL,
  type: "acidBase",
  analyte: {
    formula: "CH3COOH",
    role: "acid",
    strength: "weak",
    equilibriumConstant: 1.753e-05,
    equilibriumConstantSource: "https://nvlpubs.nist.gov/nistpubs/jres/100/5/j15wu.pdf",
  },
  titrant: { formula: "NaOH", role: "base", strength: "strong" },
  analyteMolarityM: 0.0992,
  analyteVolumeMl: 10,
  titrantMolarityM: 0.1,
  stoichiometricRatio: { analyte: 1, titrant: 1 },
  dropVolumeMl: 0.05,
  endpointOffsetDrops: 0,
  maxExtraDrops: 5,
  temperatureC: 25,
  waterIonProduct: 1e-14,
  phPrecision: 2,
}];
const template = asComposable(definition);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "ph-curve-titration",
  techniqueId: "ph-curve-titration-3d",
  description: "One titration of a measured acid with the base in the clamped burette, reading the pH and colour after every addition and on past the endpoint; the equivalence volume is picked from the curve, justified and approved, and the acid's concentration worked out.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titration is done in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ANALYTE_BOTTLE, label: "the bottle of acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of acid starts with 100 mL")] },
    { itemId: PIPETTE, label: "the pipette the acid is measured with" },
    { itemId: PUMP, label: "the pump on the pipette" },
    { itemId: INDICATOR, label: "the indicator's dropper bottle" },
    { itemId: PH_METER, label: "the pH meter" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [{ id: "analyte", label: "the name on the bottle of acid, as the steps name it", defaultValue: "Teacher-assigned beverage A" }],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(BEVERAGE_NAOH), items: [TITRANT_BOTTLE] },
    { id: "acid", label: "the acid", type: "contents", accepts: ["solution"], defaultValue: materialOf(BEVERAGE_A), items: [ANALYTE_BOTTLE] },
  ],
  // The acid is measured with the pipette: a teacher who asks for more than it holds is told so.
  capacity: [{ itemId: PIPETTE, slots: ["aliquotVolumeMl"] }],
  values: {},
  settings: [
    { slot: "aliquotVolumeMl", label: "Acid in each trial", unit: "mL", min: 0,
      help: "Measured with the graduated pipette. The shipped fruit juice titration measures 10 mL; one burette must hold the titrant its curve takes." },
    { slot: "indicatorVolumeMl", label: "Phenolphthalein added to the acid", unit: "mL", min: 0,
      help: "A few drops from the dropper bottle. The shipped fruit juice titration adds 0.1 mL." },
    ...ENDPOINT_SETTINGS,
    ...INDICATOR_PH_SETTINGS,
  ],
  needs: [],
  results: [{ name: "acid-concentration", kind: "calculation", unit: "mol/L", label: "the acid's concentration from this trial's curve", actionId: "calculate" }],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `ph-curve-titration-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
