import { applyPreset, asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, node, technique } from "../common.mjs";

/**
 * An average of a titration's trials, the shipped redox titration's "Accept standardized KMnO4 mean" and "Average
 * Sample A percent H2O2" (`public/techniques/redox-titration.json`; stage S19, the titration pack, 2026-11-24). The
 * student enters the mean of the trials' results, judged within the shipped step's tolerance.
 *
 * Each trial's result is a need, `<trial>TrialCalculationId`, connected in an experiment to that trial part's
 * result. The shipped steps average with `meanOfCalculations`, which names its trials in one list, `calculationIds`;
 * the compiler gives every name in that list the averaging copy's own prefix, so it cannot name another part's
 * result. The mean is a formula instead, the trials' results added and divided by their count, each input read
 * through its need. Like every formula it works from the results the student entered for the trials; the shipped
 * standardization mean works from each trial's own readings (`evidenceDerivedMean`), which differ from them by no
 * more than the trial's tolerance. The count is fixed. Played alone, two steps per trial stand in for it: the student
 * notes the result a teacher gives and it is taken as the trial's. The part's preset, composed after the trials,
 * drops them.
 *
 * `count` is how many trials, `result` the shipped step's own words and numbers, and
 * `noted` the stand-in's default for every trial, with where it comes from.
 */
const ORDINALS = ["first", "second", "third", "fourth"];

export const trialMean = ({ id, partId, presetId, title, learningGoal, description, count, tags, result, noted }) => {
  const trials = ORDINALS.slice(0, count);
  const slotOf = (trial) => `${trial}TrialCalculationId`;
  const noteOf = (trial) => `note-${trial}-trial`;
  const takeOf = (trial) => `take-${trial}-trial`;
  const notedOf = (trial) => `noted-${trial}-trial`;
  const valueOf = (trial) => `${trial}TrialResult`;

  const standIn = trials.flatMap((trial) => [
    action(noteOf(trial), "observe", `Note the ${trial} trial's result`, {
      measurementId: notedOf(trial),
      inputMode: "numeric",
      inputRole: "teacherConfiguration",
      inputLabel: `${trial[0].toUpperCase()}${trial.slice(1)} trial's ${result.quantity} (${result.unit})`,
      inputMin: 0,
      inputMinExclusive: true,
      unit: result.unit,
      configuredValue: `{{config.${valueOf(trial)}}}`,
      configurationQuantity: `${trial} trial ${result.quantity}`,
      configurationProvenance: "teacher-configured",
      tag: `${noteOf(trial)}-done`,
    }, { atomId: "atom.observe.record-teacher-configured-numeric-value", evidence: ["observe", "notebook"], success: "Trial result noted." }),
    {
      ...action(takeOf(trial), "calculate", `Take the noted result as the ${trial} trial's`, {
        calculationId: `{{config.${slotOf(trial)}}}`,
        template: "formula",
        unit: result.unit,
        tolerance: 0,
      }, { evidence: ["calculate"], success: `The ${trial} trial's result is ready to average.` }),
      formula: {
        tree: { input: "result" },
        inputs: { result: { sourceMeasurementId: notedOf(trial), label: `the ${trial} trial's result` } },
      },
    },
  ]);
  const standInNodes = trials.flatMap((trial) => [
    node(noteOf(trial), `Note the ${trial} trial's result`, `Note the ${result.quantity} the ${trial} trial gave.`, { measurementId: notedOf(trial) }, "observation"),
    node(takeOf(trial), `Take the noted result as the ${trial} trial's`, "The mean is worked out from it.",
      { calculationId: `{{config.${slotOf(trial)}}}` }, "calculation"),
  ]);

  const mean = {
    ...action("calculate-mean", "calculate", result.label, {
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: result.inputLabel,
      requireStudentValue: true,
      calculationId: result.calculationId,
      template: "formula",
      tolerance: result.tolerance,
      unit: result.unit,
    }, {
      evidence: result.evidence,
      interaction: { type: "submitCalculation", valueParameter: "calculationId", accessibleLabel: result.accessibleLabel },
      success: result.success,
    }),
    formula: {
      tree: { op: "div", args: [{ op: "add", args: trials.map((trial) => ({ input: trial })) }, { number: count }] },
      inputs: Object.fromEntries(trials.map((trial) => [trial, { sourceCalculationId: `{{config.${slotOf(trial)}}}`, label: `the ${trial} trial's result` }])),
    },
  };
  const meanNode = node("calculate-mean", result.label, result.question, { calculationId: result.calculationId }, "calculation");

  const definition = technique({
    id,
    title,
    learningGoal,
    equipment: [],
    actions: [...standIn, mean],
    nodes: [...standInNodes, meanNode],
    slots: [
      ...trials.map((trial) => ({ id: valueOf(trial), valueType: "number", required: true, defaultValue: noted.value })),
      ...trials.map((trial) => ({ id: slotOf(trial), valueType: "string", required: true, defaultValue: `${trial}-trial-${result.calculationId}` })),
    ],
    evidenceOutputs: [
      ...trials.map((trial) => ({ id: `${trial}-trial`, kind: "calculation", actionId: takeOf(trial), referenceId: `{{config.${slotOf(trial)}}}` })),
      { id: result.calculationId, kind: "calculation", actionId: "calculate-mean", referenceId: result.calculationId },
    ],
    successActionId: "calculate-mean",
    tags: ["titration", "calculation", ...tags],
    legacyActionEffects: [
      ...trials.map((trial) => ({ actionId: takeOf(trial), effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } })),
      { actionId: "calculate-mean", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } },
    ],
  });
  // The part is done when the mean is right, not merely submitted.
  definition.successCriteria = [{ id: `${id}-success`, type: "calculationWithinTolerance", label: result.success, calculationId: result.calculationId }];

  const built = partFrom(asComposable(definition), {
    schemaVersion: 1,
    id: partId,
    techniqueId: id,
    description,
    family: "titration",
    jobs: [],
    words: [],
    materials: [],
    capacity: [],
    values: {},
    settings: trials.map((trial) => ({ slot: valueOf(trial), label: `The ${trial} trial's result`, unit: result.unit, min: 0,
      help: `Only when the part is played alone; in an experiment the ${trial} trial works it out. ${noted.source}` })),
    needs: trials.map((trial) => ({ slot: slotOf(trial), kind: "calculation", unit: result.unit, label: `the ${trial} trial's ${result.quantity}`,
      standIn: takeOf(trial) })),
    results: [{ name: result.calculationId, kind: "calculation", unit: result.unit, label: result.resultLabel, actionId: "calculate-mean" }],
    handsOn: {},
    presets: [{
      // The part as an experiment composes it after its trials: the stand-ins and the results that only fill them go;
      // the needs stay, connected to the trials.
      id: presetId,
      composable: true,
      choices: { dropSteps: trials.flatMap((trial) => [noteOf(trial), takeOf(trial)]), dropSlots: trials.map(valueOf) },
    }],
  });
  return { part: built.part, sheet: built.sheet, twins: [applyPreset(built.part, built.sheet, presetId)] };
};
