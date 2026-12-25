import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, node, technique } from "../common.mjs";

/**
 * Read the Equivalence Volume off a pH Curve, a generic part (Emil, 2026-12-25, for Titration Curve Analysis in 3D;
 * `planning/2026-09-23_lab-studio-3d/plan/designs/gap-titration-curve-analysis.md`, "Found while checking"). The student
 * finds the steepest rise of the pH curve an earlier part recorded and records the titrant volume at its middle, as a
 * measurement that a later part (Calculate from Earlier Results) can read. An experiment's own record step writes a
 * notebook entry, not a measurement (`expandLabStep` in `src/studio3d/experiment/labSteps.ts`), so this step is a part,
 * as Screen a Solution with pH Paper's reading is.
 *
 * The step is Titration Curve Analysis's "Record equivalence volume" (`public/techniques/titration-curve-analysis.json`,
 * `record-equivalence-volume`): its measurement, label and input, required and above 0 mL, read by the student and never
 * supplied (`studentValueRequired`). As there, the volume is the student's own reading and is not marked: the molarity
 * worked out from it is. The reading is to 0.01 mL, the burette's reading in Record an Indicator-Free pH Curve, and at
 * most 50 mL, what that part's burette holds. The middle of the steepest rise is the titration curves experiment's own
 * account of the equivalence point (`scripts/practice3d/experiments/acid-base-titration-curves.json`, its model answer
 * to "Record curve landmarks").
 *
 * Played alone there is no curve to read, so any volume in range is recorded; in an experiment it follows a pH curve.
 */
const MEASUREMENT = "equivalence-volume";

const actions = [
  action("record-equivalence-volume", "record", "Record the equivalence volume", {
    measurementId: MEASUREMENT,
    label: "Equivalence volume",
    unit: "mL",
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "Equivalence volume identified from the recorded curve (mL)",
    inputRequired: true,
    inputMin: 0,
    inputMinExclusive: true,
    inputMax: 50,
    inputStep: 0.01,
    studentValueRequired: true,
  }, { evidence: ["record", "notebook"], success: "The equivalence volume is recorded." }),
];

const nodes = [
  node("record-equivalence-volume", "Record the equivalence volume",
    "Find the steepest rise on your pH curve, where the pH changes most for each millilitre of titrant added, and read the titrant volume at its middle. Record that volume to 0.01 mL.",
    { measurementId: MEASUREMENT }, "observation"),
];

const definition = technique({
  id: "equivalence-volume-3d",
  title: "Read the Equivalence Volume off a pH Curve",
  learningGoal: "Find the equivalence point of a recorded pH curve, the middle of its steepest rise, and record the titrant volume there.",
  equipment: [],
  actions,
  nodes,
  slots: [],
  evidenceOutputs: [{ id: MEASUREMENT, kind: "measurement", actionId: "record-equivalence-volume", referenceId: MEASUREMENT }],
  successActionId: "record-equivalence-volume",
  tags: ["titration", "acid-base", "ph-curve"],
  legacyActionEffects: [evidenceEffect("record-equivalence-volume")],
});
const template = asComposable(definition);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "equivalence-volume",
  techniqueId: "equivalence-volume-3d",
  description: "Find the steepest rise of the pH curve recorded before it, and record the titrant volume at its middle, the equivalence volume, for a later calculation.",
  family: "titration",
  jobs: [],
  words: [],
  materials: [],
  capacity: [],
  values: {},
  settings: [],
  needs: [],
  results: [{ name: MEASUREMENT, kind: "measurement", unit: "mL", label: "the equivalence volume read off the curve", actionId: "record-equivalence-volume" }],
  handsOn: {},
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `equivalence-volume-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
