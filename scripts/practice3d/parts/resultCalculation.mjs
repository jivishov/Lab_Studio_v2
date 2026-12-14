import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, node, technique } from "../common.mjs";

/**
 * Calculate from Earlier Results, a generic part (S24-parts-1, 2026-12-14; gap G1 of the first design batch,
 * `planning/2026-09-23_lab-studio-3d/plan/designs/README.md`). The one formula part before it, Calculate
 * (`hard-water-calculation-3d`), reads a volume in mL and a mass worked out in g, nothing else. This one reads any
 * earlier results an experiment connects to it: up to three measurements (a balance reading, a burette reading, a gas
 * volume) and up to three calculations (a heat in J, a titration trial's molarity), in any unit. The experiment's formula says
 * which it reads and what it does with them; the ones it leaves unread go (`PartNeed.optional`). The answer is the
 * student's, judged against the formula worked out from the student's own records within the tolerance setting, as
 * Calculate judges the hardness. The runtime's formula step already reads any recorded measurement or calculation
 * (`src/runtime/reducer.ts`, the `template === "formula"` branch), so no runtime code changes.
 *
 * Played alone it is a sodium hydroxide standardization with KHP, the design `standardize-naoh-with-khp.md`: the
 * student notes the KHP's mass and the burette's two readings, takes three earlier trials' molarities as given, and
 * works out the mean molarity of the four trials:
 * (mass ÷ 204.22 ÷ ((final − initial) ÷ 1000) + trial 1 + trial 2 + trial 3) ÷ 4. With the defaults, 0.5106 g,
 * 0.50 mL and 25.50 mL give 0.1000 M, and with 0.1002, 0.0998 and 0.1001 M the mean is 0.1000 M. The numbers are the
 * design's: 204.22 g/mol from the IUPAC 2007 atomic weights, 0.5106 g chosen so that 0.1000 M base delivers 25.00 mL;
 * the three earlier trials are drawn either side of it, not from a source. The tolerance, 0.0005 M, is the titration
 * parts' own.
 *
 * The preset an experiment composes, `result-calculation-3d`, drops the five stand-ins and their values. An experiment
 * gives it a formula (the sheet's formula input), connects each input the formula reads to an earlier part's result,
 * and words the step.
 */
const MEASUREMENTS = [
  { ordinal: "first", unit: "g", value: 0.5106, quantity: "KHP mass", label: "Note the KHP's mass", inputLabel: "KHP weighed out (g)" },
  { ordinal: "second", unit: "mL", value: 0.5, quantity: "initial burette reading", label: "Note the initial burette reading", inputLabel: "Burette before the titration (mL)" },
  { ordinal: "third", unit: "mL", value: 25.5, quantity: "final burette reading", label: "Note the final burette reading", inputLabel: "Burette at the endpoint (mL)" },
];
const CALCULATIONS = [
  { ordinal: "first", unit: "M", value: 0.1002, label: "Take the first earlier trial's molarity" },
  { ordinal: "second", unit: "M", value: 0.0998, label: "Take the second earlier trial's molarity" },
  { ordinal: "third", unit: "M", value: 0.1001, label: "Take the third earlier trial's molarity" },
];
const KHP_MOLAR_MASS = {
  value: 204.22,
  label: "Molar mass of potassium hydrogen phthalate, KHC8H4O4 (g/mol)",
  source: "IUPAC atomic weights of the elements 2007: 8 × 12.0107 + 5 × 1.00794 + 39.0983 + 4 × 15.9994 = 204.2212, rounded to 204.22",
};

const measurementSlot = (entry) => `${entry.ordinal}MeasurementId`;
const valueSlot = (entry) => `${entry.ordinal}MeasurementValue`;
const calculationSlot = (entry) => `${entry.ordinal}CalculationId`;
const noteOf = (entry) => `note-${entry.ordinal}-measurement`;
const takeOf = (entry) => `take-${entry.ordinal}-calculation`;

const notes = MEASUREMENTS.map((entry) => action(noteOf(entry), "observe", entry.label, {
  measurementId: `{{config.${measurementSlot(entry)}}}`,
  inputMode: "numeric",
  inputRole: "teacherConfiguration",
  inputLabel: entry.inputLabel,
  inputMin: 0,
  unit: entry.unit,
  configuredValue: `{{config.${valueSlot(entry)}}}`,
  configurationQuantity: entry.quantity,
  configurationProvenance: "teacher-configured",
  tag: `${noteOf(entry)}-done`,
}, { atomId: "atom.observe.record-teacher-configured-numeric-value", evidence: ["observe", "notebook"], success: "Reading noted." }));

const takes = CALCULATIONS.map((entry) => ({
  ...action(takeOf(entry), "calculate", entry.label, {
    calculationId: `{{config.${calculationSlot(entry)}}}`,
    template: "formula",
    unit: entry.unit,
    tolerance: 0,
  }, { evidence: ["calculate"], success: "Earlier result taken." }),
  formula: { tree: { number: entry.value }, inputs: {} },
}));

const input = (name) => ({ input: name });
const calculate = {
  ...action("calculate-result", "calculate", "{{word.step}}", {
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "{{word.inputLabel}}",
    requireStudentValue: true,
    calculationId: "calculated-result",
    template: "formula",
    tolerance: "{{config.calculationTolerance}}",
    unit: "M",
  }, {
    evidence: ["calculate"],
    interaction: { type: "submitCalculation", valueParameter: "calculationId", accessibleLabel: "{{word.step}}" },
    success: "{{word.done}}",
  }),
  formula: {
    // (mass ÷ molar mass ÷ ((final − initial) ÷ 1000) + trial 1 + trial 2 + trial 3) ÷ 4
    tree: { op: "div", args: [{ op: "add", args: [
      { op: "div", args: [{ op: "div", args: [input("mass"), { constant: "khpMolarMass" }] },
        { op: "div", args: [{ op: "sub", args: [input("final"), input("initial")] }, { number: 1000 }] }] },
      input("trial1"), input("trial2"), input("trial3"),
    ] }, { number: 4 }] },
    inputs: {
      mass: { sourceMeasurementId: "{{config.firstMeasurementId}}", label: "the KHP's mass" },
      initial: { sourceMeasurementId: "{{config.secondMeasurementId}}", label: "the initial burette reading" },
      final: { sourceMeasurementId: "{{config.thirdMeasurementId}}", label: "the final burette reading" },
      trial1: { sourceCalculationId: "{{config.firstCalculationId}}", label: "the first earlier trial's molarity" },
      trial2: { sourceCalculationId: "{{config.secondCalculationId}}", label: "the second earlier trial's molarity" },
      trial3: { sourceCalculationId: "{{config.thirdCalculationId}}", label: "the third earlier trial's molarity" },
    },
    constants: { khpMolarMass: KHP_MOLAR_MASS },
  },
};

const nodes = [
  ...MEASUREMENTS.map((entry) => node(noteOf(entry), entry.label, `Note the ${entry.quantity}. In an experiment an earlier part records it.`,
    { measurementId: `{{config.${measurementSlot(entry)}}}` }, "observation")),
  ...CALCULATIONS.map((entry) => node(takeOf(entry), entry.label, "In an experiment an earlier part works it out; played alone, it is given.",
    { calculationId: `{{config.${calculationSlot(entry)}}}` }, "calculation")),
  node("calculate-result", "{{word.step}}", "{{word.question}}", { calculationId: "calculated-result" }, "calculation"),
];

const analysis = { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] };
const template = technique({
  id: "result-calculation-practice",
  title: "Calculate from Earlier Results",
  learningGoal: "Work out an answer from results recorded earlier in the experiment, with the formula the experiment gives.",
  equipment: [],
  actions: [...notes, ...takes, calculate],
  nodes,
  slots: [
    ...MEASUREMENTS.map((entry) => ({ id: valueSlot(entry), valueType: "number", required: true, defaultValue: entry.value })),
    ...MEASUREMENTS.map((entry) => ({ id: measurementSlot(entry), valueType: "string", required: true, defaultValue: `${entry.ordinal}-measurement` })),
    ...CALCULATIONS.map((entry) => ({ id: calculationSlot(entry), valueType: "string", required: true, defaultValue: `${entry.ordinal}-calculation` })),
    { id: "calculationTolerance", valueType: "number", required: true, defaultValue: 0.0005 },
  ],
  evidenceOutputs: [
    ...CALCULATIONS.map((entry) => ({ id: `${entry.ordinal}-calculation`, kind: "calculation", actionId: takeOf(entry), referenceId: `{{config.${calculationSlot(entry)}}}` })),
    { id: "calculated-result", kind: "calculation", actionId: "calculate-result", referenceId: "calculated-result" },
  ],
  successActionId: "calculate-result",
  tags: ["calculation"],
  legacyActionEffects: [
    ...CALCULATIONS.map((entry) => ({ actionId: takeOf(entry), effect: analysis })),
    { actionId: "calculate-result", effect: analysis },
  ],
});
// The part is done when the answer is right, not merely submitted (a wrong one is corrected in the step).
template.successCriteria = [{ id: `${template.id}-success`, type: "calculationWithinTolerance", label: "{{word.done}}", calculationId: "calculated-result" }];

const built = partFrom(template, {
  schemaVersion: 1,
  id: "result-calculation",
  techniqueId: "result-calculation-practice",
  description: "Work out an answer from up to three earlier measurements and three earlier calculations, in any unit, with the experiment's formula.",
  family: "measurement",
  jobs: [],
  words: [
    { id: "step", label: "the step's name", defaultValue: "Calculate the sodium hydroxide's mean molarity" },
    { id: "question", label: "what the student is asked to work out",
      defaultValue: "Work out this trial's molarity: the KHP's mass ÷ 204.22 g/mol ÷ (the volume delivered in mL ÷ 1000), where the volume delivered is the final reading minus the initial one. Then average it with the three earlier trials and enter the mean." },
    { id: "inputLabel", label: "the answer box's label", defaultValue: "Mean NaOH molarity (M)" },
    { id: "done", label: "what the student reads when the answer is right", defaultValue: "The answer is within tolerance." },
  ],
  materials: [],
  capacity: [],
  values: {},
  settings: [
    ...MEASUREMENTS.map((entry) => ({ slot: valueSlot(entry), label: `The ${entry.ordinal} reading, played alone`, unit: entry.unit, min: 0,
      help: `Only when the part is played alone (the ${entry.quantity}); in an experiment an earlier part records it.` })),
    { slot: "calculationTolerance", label: "How far the student's answer may be from the formula's", unit: "the answer's unit", min: 0 },
  ],
  needs: [
    ...MEASUREMENTS.map((entry) => ({ slot: measurementSlot(entry), kind: "measurement", label: `the ${entry.ordinal} measurement`,
      standIn: noteOf(entry), optional: true })),
    ...CALCULATIONS.map((entry) => ({ slot: calculationSlot(entry), kind: "calculation", label: `the ${entry.ordinal} calculation`,
      standIn: takeOf(entry), optional: true })),
  ],
  results: [
    { name: "calculated-result", kind: "calculation", unit: "M", label: "the answer", actionId: "calculate-result" },
  ],
  formula: { actionId: "calculate-result", label: "the calculation the student answers", tolerance: "calculationTolerance" },
  handsOn: {},
  presets: [{
    // As an experiment composes it: the stand-ins and their values go; the experiment's formula reads the needs.
    id: "result-calculation-3d",
    composable: true,
    choices: {
      dropSteps: [...MEASUREMENTS.map(noteOf), ...CALCULATIONS.map(takeOf)],
      dropSlots: MEASUREMENTS.map(valueSlot),
    },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it, `result-calculation-3d`. */
export const twins = [applyPreset(built.part, built.sheet, "result-calculation-3d")];
