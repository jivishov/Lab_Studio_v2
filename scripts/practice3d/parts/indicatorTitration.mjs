import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ANALYTE_BOTTLE, BURETTE, CYLINDER, ENDPOINT_SETTINGS, ENDPOINT_SLOTS, FLASK, FUNNEL, INDICATOR, INDICATOR_PH_SETTINGS, INDICATOR_PH_SLOTS,
  PH_METER, SODIUM_HYDROXIDE, STAND, TITRANT_BOTTLE, UNKNOWN_ACID, WASH, WASTE, acidBaseTrialBench, materialOf, titrationTrial,
} from "./titrationSteps.mjs";

/**
 * Titrate an Acid to an Indicator Endpoint, a generic part (stage S19, the titration pack, 2026-11-24). One
 * titration of a measured acid with the base in the clamped burette, to the first faint pink of phenolphthalein that
 * lasts; the student then reads the pH of the mixture at that endpoint with the pH meter and works out the acid's
 * molarity from the two burette readings. An experiment runs it as many times as it wants trials, each copy titled.
 *
 * The steps are the shipped acid-base titration's (`public/techniques/titration-endpoint.json`), through the shared
 * trial in `titrationSteps.mjs`, with three left out: the burette's stand, clamp and conditioning are Prepare a
 * Burette's, which also stands the flask under the burette (so the acid is poured into it where it stands, and the
 * step that moves it there is gone), and the teacher's approval of the whole scenario is the experiment's settings.
 * The numbers are the acid-base titration's (`public/labs/acid-base-titration.json`): 25 mL of the acid measured in
 * the graduated cylinder, 0.1 mL of phenolphthalein, the colour turning at pH 8.2 and over-titrated above pH 10, the
 * `unknown-acid-naoh` model (0.0992 M acetic acid, Ka 1.753e-5 from NIST, against 0.100 M NaOH, so 24.8 mL), and the
 * molarity judged within 0.0005 M as that lab judges it.
 *
 * Played alone it starts where Prepare a Burette ends: the stand on the bench, the empty burette clamped in it and
 * the empty flask under its tip.
 */
const MODEL = "unknown-acid-naoh";

const calculate = {
  action: action("calculate", "calculate", "Calculate the acid molarity", {
    calculationId: "acid-molarity",
    template: "acidBaseMolarity",
    titrationModelId: MODEL,
    analyteVolumeMeasurementId: "aliquot",
    initialBuretteMeasurementId: "initial-reading",
    finalBuretteMeasurementId: "final-reading",
    tolerance: 0.0005,
    trialReferenceId: "deliver",
  }, {
    evidence: ["calculate", "measurement", "notebook"],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "Acid molarity is within tolerance.",
  }),
  node: node("calculate", "Calculate the acid molarity",
    "Calculate the acid's molarity from the measured acid and the titrant delivered between your two burette readings.",
    { calculationId: "acid-molarity" }, "calculation"),
};

const trial = titrationTrial({
  modelId: MODEL,
  mode: "endpoint",
  aliquot: {
    label: "Measure the acid aliquot",
    description: `Measure {{config.aliquotVolumeMl}} mL of the {{item.${ANALYTE_BOTTLE}}} in the {{item.${CYLINDER}}}.`,
    source: ANALYTE_BOTTLE,
    sourceKind: "sample-bottle",
    tool: CYLINDER,
    toolKind: "graduated-cylinder",
    slot: "aliquotVolumeMl",
    success: "Acid aliquot measured.",
    transferLabel: "Transfer the acid to the flask",
    transferSuccess: "The measured acid is in the flask.",
    noun: "acid",
  },
  calculate,
});

const definition = technique({
  id: "indicator-titration-3d",
  title: "Titrate an Acid to an Indicator Endpoint",
  learningGoal: "Titrate a measured acid with the base in the burette to the first lasting faint pink, read the pH at that endpoint, and work out the acid's molarity.",
  // The bottle's name is a wording input: the vinegar's trials said "the unknown acid" (the fidelity review of
  // 2026-12-14, F1). Its default is the name the part always had, so an experiment that leaves it is made as before.
  equipment: acidBaseTrialBench(item(ANALYTE_BOTTLE, "sample-bottle", "{{word.analyte}}", { ...emptyContents(), ...UNKNOWN_ACID })),
  actions: trial.actions,
  nodes: trial.nodes,
  edges: trial.edges,
  exitNodeId: trial.exitNodeId,
  slots: [
    { id: "aliquotVolumeMl", valueType: "number", required: true, defaultValue: 25 },
    { id: "indicatorVolumeMl", valueType: "number", required: true, defaultValue: 0.1 },
    ...ENDPOINT_SLOTS,
    ...INDICATOR_PH_SLOTS,
  ],
  evidenceOutputs: [{ id: "acid-molarity", kind: "calculation", actionId: "calculate", referenceId: "acid-molarity" }],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "acid-base", "indicator"],
  legacyActionEffects: trial.legacyActionEffects,
});
// The part binds the titration's chemistry through its slot, as the shipped technique does, and carries its own copy:
// the acid-base titration's `unknown-acid-naoh` model.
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
  analyteVolumeMl: 25,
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
  id: "indicator-titration",
  techniqueId: "indicator-titration-3d",
  description: "One titration of a measured acid with the base in the clamped burette, to the first lasting faint pink of phenolphthalein; the pH at that endpoint is read with the pH meter, and the acid's molarity worked out.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titration is done in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ANALYTE_BOTTLE, label: "the bottle of acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        // "Unknown acid" is true of a bottle of acid of unknown concentration, so that bottle may serve (S23-models-1).
        ...printedLabels("rubbing-alcohol-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of acid starts with 120 mL"), tooSmall("volumetric-flask", 100, "the bottle of acid starts with 120 mL")] },
    { itemId: CYLINDER, label: "the cylinder the acid is measured in" },
    { itemId: INDICATOR, label: "the indicator's dropper bottle" },
    { itemId: PH_METER, label: "the pH meter" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [{ id: "analyte", label: "the name on the bottle of acid, as the steps name it", defaultValue: "Unknown acid" }],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(SODIUM_HYDROXIDE), items: [TITRANT_BOTTLE] },
    { id: "acid", label: "the acid", type: "contents", accepts: ["solution"], defaultValue: materialOf(UNKNOWN_ACID), items: [ANALYTE_BOTTLE] },
  ],
  // The acid is measured in the cylinder: a teacher who picks a 10 mL cylinder is told 25 mL does not fit.
  capacity: [{ itemId: CYLINDER, slots: ["aliquotVolumeMl"] }],
  values: {},
  settings: [
    { slot: "aliquotVolumeMl", label: "Acid in each trial", unit: "mL", min: 0,
      help: "Measured in the graduated cylinder. The shipped acid-base titration measures 25 mL; one burette must hold the titrant its endpoint takes." },
    { slot: "indicatorVolumeMl", label: "Phenolphthalein added to the acid", unit: "mL", min: 0,
      help: "A few drops from the dropper bottle. The shipped acid-base titration adds 0.1 mL." },
    ...ENDPOINT_SETTINGS,
    ...INDICATOR_PH_SETTINGS,
  ],
  needs: [],
  results: [{ name: "acid-molarity", kind: "calculation", unit: "M", label: "the acid's molarity from this trial", actionId: "calculate" }],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `indicator-titration-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
