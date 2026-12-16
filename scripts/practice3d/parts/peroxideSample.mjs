import { applyPreset, asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, next, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ACID_BOTTLE, ANALYTE_BOTTLE, BURETTE, FLASK, FUNNEL, PERMANGANATE, PIPETTE, PUMP, STAND, TITRANT_BOTTLE, TRIAL_SETTINGS, TRIAL_SLOTS, WASH,
  WASTE, materialOf, pipetteWithPump, titrationTrial, trialBench,
} from "./titrationSteps.mjs";

/**
 * Titrate a Hydrogen Peroxide Sample, a generic part (stage S19, the titration pack, 2026-11-24). One titration of a
 * measured aliquot of an assigned hydrogen peroxide sample, acidified, against the standardized permanganate in the
 * clamped burette, to the first faint pink that lasts; the student works out the sample's percent H2O2 by mass from
 * the permanganate's molarity and the two burette readings. An experiment runs it as many times per sample as it
 * wants trials, each copy titled, and averages them after.
 *
 * The steps are the shipped redox titration's "Sample A trial 1" (`public/techniques/redox-titration.json`), through
 * the shared trial in `titrationSteps.mjs`. That trial fills the burette and then refills it at once before reading
 * it; the part fills it once, as each standardization trial does. The numbers are the hydrogen peroxide
 * titration's (`public/labs/hydrogen-peroxide-redox-titration.json`): 1 mL of the sample measured in the graduated
 * pipette (`analysisSampleAliquotMl`), the `sample-a-peroxide` model (0.88 M H2O2, 5 H2O2 to 2 MnO4-, 34.0147 g/mol,
 * 1 g/mL), Sample A's bottle as that lab labels it, and the percent judged within 0.15 as that lab judges it.
 *
 * The percent reads the permanganate's molarity, a calculation, through `permanganateCalculationId`: in an
 * experiment, the mean of its standardizations. Played alone, the first two steps stand in for them: the student notes
 * the molarity a teacher gives (by default the lab's stock, 0.020408 M) and it is taken as the standardized value.
 * A preset composed after the standardization drops both.
 */
const MODEL = "sample-a-peroxide";

/** Sample A's bottle in the hydrogen peroxide titration (`peroxide-sample-a`): its label, with the claim, is the lab's. */
const SAMPLE_A = {
  kind: "solution",
  label: "Assigned H2O2 Sample A (label claim 3.0%)",
  volumeMl: 30,
  solutes: [{ id: "hydrogen-peroxide-a", label: "H2O2", amount: 0.0264, unit: "mol" }],
  concentration: { value: 0.88, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "redox-colorless-solution",
};

/** Played alone: the teacher's molarity noted, then taken as the standardized value the percent reads. */
const standIn = [
  action("note-titrant-molarity", "observe", "Note the permanganate's molarity", {
    measurementId: "noted-titrant-molarity",
    inputMode: "numeric",
    inputRole: "teacherConfiguration",
    inputLabel: "Standardized KMnO4 molarity (M)",
    inputMin: 0,
    inputMinExclusive: true,
    unit: "M KMnO4",
    configuredValue: "{{config.titrantMolarityM}}",
    configurationQuantity: "permanganate molarity",
    configurationProvenance: "teacher-configured",
    tag: "note-titrant-molarity-done",
  }, { atomId: "atom.observe.record-teacher-configured-numeric-value", evidence: ["observe", "notebook"], success: "Permanganate molarity noted." }),
  {
    ...action("take-titrant-molarity", "calculate", "Take the noted molarity as the standardized value", {
      calculationId: "{{config.permanganateCalculationId}}",
      template: "formula",
      unit: "M KMnO4",
      tolerance: 0,
    }, { evidence: ["calculate"], success: "The permanganate's molarity is ready for the sample." }),
    formula: {
      tree: { input: "molarity" },
      inputs: { molarity: { sourceMeasurementId: "noted-titrant-molarity", label: "the permanganate's molarity" } },
    },
  },
];

const standInNodes = [
  node("note-titrant-molarity", "Note the permanganate's molarity",
    "Note the permanganate's molarity from its standardization.", { measurementId: "noted-titrant-molarity" }, "observation"),
  node("take-titrant-molarity", "Take the noted molarity as the standardized value",
    "The sample's percent is worked out with this molarity.", { calculationId: "{{config.permanganateCalculationId}}" }, "calculation"),
];

const calculate = {
  action: action("calculate", "calculate", "Calculate the percent H2O2", {
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "Percent H2O2 by mass",
    requireStudentValue: true,
    calculationId: "sample-percent",
    template: "hydrogenPeroxidePercent",
    titrationModelId: MODEL,
    permanganateCalculationId: "{{config.permanganateCalculationId}}",
    sampleAliquotMeasurementId: "aliquot",
    initialBuretteMeasurementId: "initial-reading",
    finalBuretteMeasurementId: "final-reading",
    tolerance: 0.15,
    unit: "% H2O2 by mass",
    trialReferenceId: "deliver",
  }, {
    evidence: ["calculate", "measurement", "notebook"],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "Trial result is within tolerance.",
  }),
  node: node("calculate", "Calculate the percent H2O2",
    "Work out the sample's percent H2O2 by mass from the permanganate's molarity, the titrant this trial took and the aliquot: 5 H2O2 react with each 2 MnO4-, H2O2 is 34.01 g/mol, and the sample is taken as 1.00 g/mL.",
    { calculationId: "sample-percent" }, "calculation"),
};

const trial = titrationTrial({
  modelId: MODEL,
  aliquot: {
    label: "Measure the sample aliquot",
    description: `Measure {{config.aliquotVolumeMl}} mL of the {{item.${ANALYTE_BOTTLE}}} in the {{item.${PIPETTE}}} with its pump. Never pipette by mouth.`,
    source: ANALYTE_BOTTLE,
    sourceKind: "sample-bottle",
    tool: PIPETTE,
    toolKind: "graduated-pipette-10ml",
    slot: "aliquotVolumeMl",
  },
  calculate,
});

const equipment = [
  ...trialBench(item(ANALYTE_BOTTLE, "sample-bottle", "{{material.sample}}", { ...emptyContents(), ...SAMPLE_A })),
  ...pipetteWithPump(),
];

const definition = technique({
  id: "peroxide-sample-3d",
  title: "Titrate a Hydrogen Peroxide Sample",
  learningGoal: "Titrate a measured aliquot of a hydrogen peroxide sample with the standardized permanganate to the first lasting faint pink, and work out its percent H2O2 by mass.",
  equipment,
  actions: [...standIn, ...trial.actions],
  nodes: [...standInNodes, ...trial.nodes],
  edges: [next("note-titrant-molarity-node", "take-titrant-molarity-node"), next("take-titrant-molarity-node", "measure-aliquot-node"), ...trial.edges],
  exitNodeId: trial.exitNodeId,
  slots: [
    { id: "titrantMolarityM", valueType: "number", required: true, defaultValue: 0.020408 },
    { id: "permanganateCalculationId", valueType: "string", required: true, defaultValue: "standardized-titrant-molarity" },
    { id: "aliquotVolumeMl", valueType: "number", required: true, defaultValue: 1 },
    ...TRIAL_SLOTS,
  ],
  evidenceOutputs: [
    { id: "standardized-titrant-molarity", kind: "calculation", actionId: "take-titrant-molarity", referenceId: "{{config.permanganateCalculationId}}" },
    { id: "sample-percent", kind: "calculation", actionId: "calculate", referenceId: "sample-percent" },
  ],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "redox", "hydrogen-peroxide"],
  legacyActionEffects: [
    ...trial.legacyActionEffects,
    { actionId: "take-titrant-molarity", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } },
  ],
});
// The part binds the sample's chemistry through its slot, as the shipped technique does, and carries its own copy:
// the hydrogen peroxide titration's `sample-a-peroxide` model. An experiment binds the slot to each sample's model.
definition.composition.modelSlots = [{ id: "peroxide-sample", kind: "titration", sourceModelId: MODEL, required: true }];
definition.titrationModels = [{
  id: MODEL,
  type: "redox",
  analyteMolarityM: 0.88,
  analyteVolumeMl: 1,
  titrantMolarityM: 0.02040816326530612,
  stoichiometricRatio: { analyte: 5, titrant: 2 },
  dropVolumeMl: 0.2,
  endpointOffsetDrops: 0,
  maxExtraDrops: 1,
  analyteMolarMassGPerMol: 34.0147,
  sampleDensityGPerMl: 1,
}];
const template = asComposable(definition);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "peroxide-sample",
  techniqueId: "peroxide-sample-3d",
  description: "One titration of a hydrogen peroxide sample with the standardized permanganate in the clamped burette, to the first lasting faint pink, and the sample's percent H2O2 worked out from it.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titration is done in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    { itemId: ANALYTE_BOTTLE, label: "the bottle of hydrogen peroxide sample",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l")] },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ACID_BOTTLE, label: "the bottle of sulfuric acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of sulfuric acid starts with 100 mL")] },
    { itemId: PIPETTE, label: "the pipette the sample and the acid are measured in" },
    { itemId: PUMP, label: "the pump on the pipette" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(PERMANGANATE), items: [TITRANT_BOTTLE] },
    { id: "sample", label: "the hydrogen peroxide sample", type: "contents", accepts: ["solution"], defaultValue: materialOf(SAMPLE_A), items: [ANALYTE_BOTTLE] },
  ],
  capacity: [],
  values: {},
  settings: [
    { slot: "titrantMolarityM", label: "The permanganate's molarity", unit: "M", min: 0,
      help: "Only when the part is played alone; in an experiment the standardization works it out. The hydrogen peroxide titration's stock is 0.020408 M." },
    { slot: "aliquotVolumeMl", label: "Sample in each trial", unit: "mL", min: 0,
      help: "Measured in the graduated pipette. The hydrogen peroxide titration uses 1 mL; the runtime refuses an aliquot one burette could not titrate." },
    ...TRIAL_SETTINGS,
  ],
  needs: [
    { slot: "permanganateCalculationId", kind: "calculation", unit: "M KMnO4", label: "the permanganate's standardized molarity", standIn: "take-titrant-molarity" },
  ],
  results: [{ name: "sample-percent", kind: "calculation", unit: "% H2O2 by mass", label: "the sample's percent H2O2 from this trial", actionId: "calculate" }],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [{
    // The part as an experiment composes it after the standardization: the two stand-in steps and the molarity that
    // only fills them go; the need stays, connected to the standardization's mean.
    id: "peroxide-sample-standardized-3d",
    composable: true,
    choices: {
      dropSteps: ["note-titrant-molarity", "take-titrant-molarity"],
      dropSlots: ["titrantMolarityM"],
    },
  }],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `peroxide-sample-3d`. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it after the standardization, `peroxide-sample-standardized-3d`. */
export const twins = [applyPreset(built.part, built.sheet, "peroxide-sample-standardized-3d")];
