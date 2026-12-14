import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ACID_BOTTLE, ANALYTE_BOTTLE, BURETTE, CYLINDER, FLASK, FUNNEL, IRON_STANDARD, PERMANGANATE, PIPETTE, PUMP, STAND, TITRANT_BOTTLE,
  TRIAL_SETTINGS, TRIAL_SLOTS, WASH, WASTE, materialOf, pipetteWithPump, titrationTrial, trialBench,
} from "./titrationSteps.mjs";

/**
 * Standardize the Permanganate, a generic part (stage S19, the titration pack, 2026-11-24). One titration of a
 * measured aliquot of the iron(II) standard, acidified, against the permanganate in the clamped burette, to the first
 * faint pink that lasts; the student works out the permanganate's molarity from the two burette readings. An
 * experiment runs it as many times as it wants trials, each copy titled, and averages them after.
 *
 * The steps are the shipped redox titration's "Standardization trial 1" (`public/techniques/redox-titration.json`),
 * through the shared trial in `titrationSteps.mjs`; the numbers are the hydrogen peroxide titration's
 * (`public/labs/hydrogen-peroxide-redox-titration.json`): 10 mL of the 0.100 M iron(II) standard measured in the
 * graduated cylinder (`standardizationIronAliquotMl`), the `iron-standardization` model (5 Fe2+ to 1 MnO4-, so 9.8 mL
 * of its 0.0204 M permanganate), and the molarity judged within 0.0005 M as that lab judges it.
 *
 * Played alone it starts where Prepare a Burette ends: the stand on the bench, the empty burette clamped in it and
 * the empty flask under its tip.
 */
const MODEL = "iron-standardization";

const calculate = {
  action: action("calculate", "calculate", "Calculate the KMnO4 molarity", {
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "KMnO4 molarity",
    requireStudentValue: true,
    calculationId: "titrant-molarity",
    template: "permanganateMolarityFromIron",
    titrationModelId: MODEL,
    ironMolarityM: 0.1,
    ironAliquotMeasurementId: "aliquot",
    initialBuretteMeasurementId: "initial-reading",
    finalBuretteMeasurementId: "final-reading",
    tolerance: 0.0005,
    unit: "M KMnO4",
    trialReferenceId: "deliver",
  }, {
    evidence: ["calculate", "measurement", "notebook"],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "Trial result is within tolerance.",
  }),
  node: node("calculate", "Calculate the KMnO4 molarity",
    "Work out the permanganate's molarity from the iron(II) aliquot and the titrant it took: 5 Fe2+ react with each MnO4-.",
    { calculationId: "titrant-molarity" }, "calculation"),
};

const trial = titrationTrial({
  modelId: MODEL,
  aliquot: {
    label: "Measure the iron(II) standard aliquot",
    description: `Measure {{config.aliquotVolumeMl}} mL of the {{item.${ANALYTE_BOTTLE}}} in the {{item.${CYLINDER}}}.`,
    source: ANALYTE_BOTTLE,
    sourceKind: "reagent-bottle",
    tool: CYLINDER,
    toolKind: "graduated-cylinder",
    slot: "aliquotVolumeMl",
  },
  calculate,
});

const equipment = [
  ...trialBench(item(ANALYTE_BOTTLE, "reagent-bottle", "{{material.standard}}", { ...emptyContents(), ...IRON_STANDARD })),
  item(CYLINDER, "graduated-cylinder", "Graduated cylinder"),
  ...pipetteWithPump(),
];

const definition = technique({
  id: "permanganate-standardization-3d",
  title: "Standardize the Permanganate",
  learningGoal: "Titrate a measured aliquot of the iron(II) standard with the permanganate to the first lasting faint pink, and work out the permanganate's molarity.",
  equipment,
  actions: trial.actions,
  nodes: trial.nodes,
  edges: trial.edges,
  exitNodeId: trial.exitNodeId,
  slots: [{ id: "aliquotVolumeMl", valueType: "number", required: true, defaultValue: 10 }, ...TRIAL_SLOTS],
  evidenceOutputs: [{ id: "titrant-molarity", kind: "calculation", actionId: "calculate", referenceId: "titrant-molarity" }],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "redox", "standardization"],
  legacyActionEffects: trial.legacyActionEffects,
});
// The part binds the titration's chemistry through its slot, as the shipped technique does, and carries its own copy:
// the hydrogen peroxide titration's `iron-standardization` model.
definition.composition.modelSlots = [{ id: MODEL, kind: "titration", sourceModelId: MODEL, required: true }];
definition.titrationModels = [{
  id: MODEL,
  type: "redox",
  analyteMolarityM: 0.1,
  analyteVolumeMl: 10,
  titrantMolarityM: 0.02040816326530612,
  stoichiometricRatio: { analyte: 5, titrant: 1 },
  dropVolumeMl: 0.2,
  endpointOffsetDrops: 0,
  maxExtraDrops: 1,
}];
const template = asComposable(definition);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "permanganate-standardization",
  techniqueId: "permanganate-standardization-3d",
  description: "One titration of the iron(II) standard with the permanganate in the clamped burette, to the first lasting faint pink, and the permanganate's molarity worked out from it.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titration is done in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ANALYTE_BOTTLE, label: "the bottle of iron(II) standard",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of iron(II) standard starts with 100 mL")] },
    { itemId: ACID_BOTTLE, label: "the bottle of sulfuric acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of sulfuric acid starts with 100 mL")] },
    { itemId: CYLINDER, label: "the cylinder the standard is measured in" },
    { itemId: PIPETTE, label: "the pipette the acid is measured in" },
    { itemId: PUMP, label: "the pump on the pipette" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(PERMANGANATE), items: [TITRANT_BOTTLE] },
    { id: "standard", label: "the iron(II) standard", type: "contents", accepts: ["solution"], defaultValue: materialOf(IRON_STANDARD), items: [ANALYTE_BOTTLE] },
  ],
  capacity: [],
  values: {},
  settings: [
    { slot: "aliquotVolumeMl", label: "Iron(II) standard in each trial", unit: "mL", min: 0,
      help: "Measured in the graduated cylinder. The hydrogen peroxide titration uses 10 mL; the runtime refuses an aliquot one burette could not titrate." },
    ...TRIAL_SETTINGS,
  ],
  needs: [],
  results: [{ name: "titrant-molarity", kind: "calculation", unit: "M KMnO4", label: "the permanganate's molarity from this trial", actionId: "calculate" }],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `permanganate-standardization-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
