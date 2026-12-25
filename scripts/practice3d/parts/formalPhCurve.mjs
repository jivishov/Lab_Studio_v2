import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { emptyContents, item, technique, tooSmall } from "../common.mjs";
import {
  ANALYTE_BOTTLE, BURETTE, CYLINDER, ENDPOINT_SETTINGS, ENDPOINT_SLOTS, FLASK, FORMAL_SAMPLE, FORMAL_TITRANT, FUNNEL, PH_METER,
  STAND, TITRANT_BOTTLE, WASH, WASTE, formalTrialBench, materialOf, titrationTrial,
} from "./titrationSteps.mjs";

/**
 * Record an Indicator-Free pH Curve, a generic part (stage S19, the titration pack, 2026-11-24). One titration of a
 * measured sample with the titrant in the clamped burette, with no indicator: the pH is read after every addition and
 * recorded with the volume added, and the curve is finished only when the runtime's stability review passes, so the
 * steepest change is behind it, the last readings have levelled off and the titrant added is at least 1.2 times the
 * equivalence volume (H6 of the fidelity review of S00–S20, 2026-11-27: a weak pairing's curve could otherwise level
 * off in its buffer region at about 7 mL of 20, before its half-equivalence point). The student picks no equivalence
 * volume and works out no concentration; the experiment's own questions interpret the curve.
 *
 * The steps are the shipped titration curves experiment's formal trial (`public/techniques/ph-volume-formal-titration
 * -trial.json`), through the shared trial in `titrationSteps.mjs` (its "formal" mode), with these left out: the
 * burette's stand, clamp and conditioning are Prepare a Burette's, which also stands the flask under the burette (so
 * the sample is poured into it where it stands, and the step that moves it there is gone), and the teacher's
 * preparation and waste protocols are the experiment's. The numbers are the titration curves experiment's
 * (`public/labs/acid-base-titration-curves.json`): 25 mL of sample measured in the 25 mL cylinder, additions of 0.1 to
 * 5 mL, at most 50 mL delivered, the curve stable once two changes in a row are 0.12 pH or less with at least 6 mL
 * added past the steepest change, and its three pairings (strong acid and strong base, weak acid and strong base,
 * weak base and strong acid) with their models copied as shipped. The runtime itself holds the sample to 10 to 25 mL
 * and each addition to at least 0.1 mL.
 *
 * Played alone it starts where Prepare a Burette ends: the stand on the bench, the empty burette clamped in it and
 * the empty flask under its tip.
 */
const STRONG = "formal-strong-acid-strong-base-model";
const WEAK_ACID = "formal-weak-acid-strong-base-model";
const WEAK_BASE = "formal-weak-base-strong-acid-model";

const trial = titrationTrial({
  modelId: STRONG,
  mode: "formal",
  aliquot: {
    label: "Measure the sample aliquot",
    description: `Measure {{config.aliquotMl}} mL of the {{item.${ANALYTE_BOTTLE}}} in the {{item.${CYLINDER}}}.`,
    source: ANALYTE_BOTTLE,
    sourceKind: "sample-bottle",
    tool: CYLINDER,
    toolKind: "graduated-cylinder-25ml",
    slot: "aliquotMl",
    success: "Sample aliquot measured.",
    transferLabel: "Transfer the sample to the flask",
    transferSuccess: "The measured sample is in the flask.",
    noun: "sample",
  },
});

// The purge and rinse settings are the other trials'; the endpoint window and its colour's time are not read here.
const SHARED = ["tipPurgeMl", "maximumIncrementMl", "rinseVolumeMl"];

const definition = technique({
  id: "formal-ph-curve-3d",
  title: "Record an Indicator-Free pH Curve",
  learningGoal: "Titrate a measured sample with no indicator, reading the pH after every addition until the curve has gone well past its steep change at equivalence and levelled off, and record every titrant-volume and pH point.",
  // The bottle is named by a word, as Titrate an Acid to an Indicator Endpoint names its acid, so an experiment that titrates
  // a sample of its own (Titration Curve Analysis's unknown acid, 2026-12-25) has its steps name it; the default is the
  // titration curves experiment's name, so that experiment's steps are as they were.
  equipment: formalTrialBench(item(ANALYTE_BOTTLE, "sample-bottle", "{{word.sample}}", { ...emptyContents(), ...FORMAL_SAMPLE })),
  actions: trial.actions,
  nodes: trial.nodes,
  edges: trial.edges,
  exitNodeId: trial.exitNodeId,
  slots: [
    { id: "aliquotMl", valueType: "number", required: true, defaultValue: 25 },
    { id: "contextId", valueType: "string", required: true, defaultValue: "strong-acid-strong-base" },
    { id: "formalContextModelId", valueType: "string", required: true, defaultValue: STRONG },
    ...ENDPOINT_SLOTS.filter((slot) => SHARED.includes(slot.id)).map((slot) => slot.id === "maximumIncrementMl" ? { ...slot, defaultValue: 5 } : slot),
    { id: "maximumDeliveryMl", valueType: "number", required: true, defaultValue: 50 },
    { id: "stabilityDeltaPh", valueType: "number", required: true, defaultValue: 0.12 },
    { id: "stabilityConsecutiveReadings", valueType: "number", required: true, defaultValue: 2 },
    { id: "minimumPostSteepRegionMl", valueType: "number", required: true, defaultValue: 6 },
    { id: "minimumEquivalenceMultiple", valueType: "number", required: true, defaultValue: 1.2 },
  ],
  // As the shipped trial's: the first row, every later row, the stability decision and the final burette reading.
  evidenceOutputs: [
    { id: "initial-point", kind: "notebook", actionId: "initial-record-point", referenceId: "initial-record-point" },
    { id: "curve-point", kind: "notebook", actionId: "deliver-record-point", referenceId: "deliver-record-point" },
    { id: "curve-stability", kind: "notebook", actionId: "deliver-decide", referenceId: "deliver-decide" },
    { id: "final-burette", kind: "measurement", actionId: "record-final-burette", referenceId: "final-reading" },
  ],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "acid-base", "ph-curve", "formal"],
  legacyActionEffects: trial.legacyActionEffects,
});
// The part binds its three pairings' chemistry through its slots, as the shipped technique does, and carries its own
// copies of the titration curves experiment's models; the teacher's pairing picks which one the runtime titrates.
definition.composition.modelSlots = [STRONG, WEAK_ACID, WEAK_BASE].map((id) => ({ id, kind: "titration", sourceModelId: id, required: true }));
const model = (id, analyte, titrant, analyteMolarityM) => ({
  id,
  type: "acidBase",
  analyte,
  titrant,
  analyteMolarityM,
  analyteVolumeMl: 25,
  titrantMolarityM: 0.1,
  stoichiometricRatio: { analyte: 1, titrant: 1 },
  dropVolumeMl: 0.05,
  endpointOffsetDrops: 0,
  maxExtraDrops: 0,
  temperatureC: 25,
  waterIonProduct: 1e-14,
  phPrecision: 2,
});
const NAOH = { formula: "NaOH", role: "base", strength: "strong" };
definition.titrationModels = [
  model(STRONG, { formula: "HCl", role: "acid", strength: "strong" }, NAOH, 0.1),
  model(WEAK_ACID, { formula: "CH3COOH", role: "acid", strength: "weak", equilibriumConstant: 1.8e-05 }, NAOH, 0.08),
  model(WEAK_BASE, { formula: "NH3", role: "base", strength: "weak", equilibriumConstant: 1.8e-05 }, { formula: "HCl", role: "acid", strength: "strong" }, 0.075),
];
const template = asComposable(definition);

// The fourth pairing, Titration Curve Analysis's unknown acid, is the runtime's since 2026-12-25 (Emil, option A of
// plan/designs/gap-titration-curve-analysis.md); the part carries no model for it, so an experiment that names it binds
// the model slots to its own copy of that technique's `curve-unknown-acid`.
const PAIRINGS = "strong-acid-strong-base, weak-acid-strong-base, weak-base-strong-acid or curve-unknown-acid-strong-base";
const built = partFrom(template, {
  schemaVersion: 1,
  id: "formal-ph-curve",
  techniqueId: "formal-ph-curve-3d",
  description: "One titration of a measured sample with the titrant in the clamped burette and no indicator, reading the pH after every addition and recording each titrant-volume and pH point, finished once the curve has gone well past its steep change at equivalence and levelled off.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titration is done in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ANALYTE_BOTTLE, label: "the bottle of sample",
      excludes: [tooSmall("dropper-bottle", 30, "the bottle of sample starts with 125 mL"), tooSmall("volumetric-flask", 100, "the bottle of sample starts with 125 mL")] },
    { itemId: CYLINDER, label: "the cylinder the sample is measured in" },
    { itemId: PH_METER, label: "the pH meter" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [{ id: "sample", label: "the name on the bottle of sample, as the steps name it", defaultValue: "Configured formal-trial analyte" }],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(FORMAL_TITRANT), items: [TITRANT_BOTTLE] },
    { id: "sample", label: "the sample", type: "contents", accepts: ["solution"], defaultValue: materialOf(FORMAL_SAMPLE), items: [ANALYTE_BOTTLE] },
  ],
  // The sample is measured in the 25 mL cylinder: a teacher who asks for more than it holds is told so.
  capacity: [{ itemId: CYLINDER, slots: ["aliquotMl"] }],
  values: {},
  settings: [
    { slot: "aliquotMl", label: "Sample in the trial", unit: "mL", min: 10, max: 25,
      help: "Measured in the 25 mL graduated cylinder. The shipped titration curves experiment measures 25 mL; the runtime refuses less than 10 mL or more than 25 mL." },
    { slot: "contextId", label: "The acid and base titrated",
      help: `One of ${PAIRINGS}. The model setting below must name the same pairing, or the runtime refuses the trial.` },
    { slot: "formalContextModelId", label: "The pairing's chemistry model",
      help: `${[STRONG, WEAK_ACID].join(", ")} or ${WEAK_BASE}, matching the pairing above; for curve-unknown-acid-strong-base, the experiment's own model of Titration Curve Analysis's unknown acid (0.099 M CH3COOH, Ka 1.753 × 10⁻⁵, with 0.1 M NaOH). The shipped titration curves experiment titrates the strong acid with the strong base.` },
    ...ENDPOINT_SETTINGS.filter((setting) => SHARED.includes(setting.slot)).map((setting) => setting.slot === "maximumIncrementMl"
      ? { ...setting, min: 0.1, max: 5, help: "The most the student may add from the burette at once; the runtime refuses an addition under 0.1 mL or over 5 mL. The shipped titration curves experiment allows 5 mL." }
      : setting),
    { slot: "maximumDeliveryMl", label: "Most titrant the trial may add", unit: "mL", min: 0, max: 50,
      help: "The burette holds 50 mL. The shipped titration curves experiment allows 50 mL." },
    { slot: "stabilityDeltaPh", label: "pH change that counts as levelled off", unit: "pH", min: 0,
      help: "Past the steepest change, an addition that moves the pH this much or less counts as stable. The shipped experiment uses 0.12." },
    { slot: "stabilityConsecutiveReadings", label: "Stable changes in a row before finishing", min: 1,
      help: "How many of the last changes must be stable before the curve may be finished. The shipped experiment uses 2." },
    { slot: "minimumPostSteepRegionMl", label: "Titrant added past the steepest change", unit: "mL", min: 0,
      help: "The curve may be finished only after at least this much more titrant than at its steepest change. The shipped experiment uses 6 mL." },
    { slot: "minimumEquivalenceMultiple", label: "Titrant added, as a multiple of the equivalence volume", min: 1,
      help: "The curve may be finished only once the titrant added is at least this many times the equivalence volume, so a weak acid's or weak base's curve always includes its half-equivalence point and its steep change. 1.2 is 24 mL for 25 mL of the 0.08 M acetic acid; the shipped 2D experiment has no such setting." },
  ],
  needs: [],
  results: [],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `formal-ph-curve-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
