import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";

/**
 * Screen a Solution with pH Paper, a generic part (Emil's answers of 2026-12-24, item 2: "Go ahead with the titration
 * curve analysis pH paper atom"; `planning/2026-09-23_lab-studio-3d/plan/designs/gap-ph-paper-atom.md`). The student
 * dips the end of a fresh strip of universal indicator paper into a portion of a solution, lays it on its white tile,
 * holds it against the chart and records the pH of the closest colour, as a whole number. It is a screen, not a
 * measurement.
 *
 * The dip is the `dip-ph-paper` bench operation (atom `atom.observe.dip-ph-paper-strip`): the strip keeps the colour
 * of the whole pH that the titration model gives the solution the beaker holds (`calculateModelSolutionPh`, the same
 * calculation as the curve's starting point), and the solution is not changed. The reading is a record step that names
 * the strip: the runtime accepts a pH the chart shows in the strip's colour, or one within 1 pH unit of it, the chart's
 * resolution (the design note, "The tolerance").
 *
 * Its defaults are Titration Curve Analysis's acid, which that experiment screens before its curve run
 * (`public/techniques/titration-curve-analysis.json`, "Observe pH paper"): the part carries a copy of that technique's
 * model, `curve-unknown-acid` (0.099 M CH3COOH, Ka 1.753 × 10⁻⁵ from the NIST source it names, 0.100 M NaOH, Kw
 * 1.0 × 10⁻¹⁴), whose acid the strip reads as 3 and whose base as 13. The portion is the technique's 25 mL of acid
 * (its `analyteVolumeMl`), in a 100 mL beaker, where the strip's end goes about 10 mm into it; a smaller portion only
 * needs to cover the end. The contents carry no concentration, since the acid is the student's unknown.
 *
 * The strip shows the model's pH for one of its solutions, not the pH of what the beaker is labelled as holding, so
 * which solution it is and what the beaker starts holding are chosen together (the verifiers' S1, S3 and C2 of
 * 2026-12-25): the part is made in two forms by `phPaperScreenPart`, and neither offers the choice as a setting.
 * Screen a Solution with pH Paper (`ph-paper-screen-3d`) screens the model's analyte, in a beaker that starts with the
 * unknown acid; Screen the Titrant with pH Paper (`ph-paper-screen-titrant-3d`, `phPaperScreenTitrant.mjs`) screens
 * its titrant, in a beaker that starts with the technique's 0.100 M sodium hydroxide (the model's `titrantMolarityM`
 * and the 2D bottle's label, "0.100 M NaOH"). Titration Curve Analysis screens its acid with the first and its base
 * with the second. A teacher may still rename the beaker's contents, so each form's material label and description
 * say that the beaker must hold that solution of the bound model.
 */
const STRIP = "ph-paper-strip-1";
const BEAKER = "screen-beaker-1";
const MODEL = "curve-unknown-acid";

/** Titration Curve Analysis's model, copied as the 2D technique ships it. */
const CURVE_MODEL = {
  id: MODEL,
  type: "acidBase",
  analyte: {
    formula: "CH3COOH",
    role: "acid",
    strength: "weak",
    equilibriumConstant: 1.753e-5,
    equilibriumConstantSource: "https://nvlpubs.nist.gov/nistpubs/jres/100/5/j15wu.pdf",
  },
  titrant: { formula: "NaOH", role: "base", strength: "strong" },
  analyteMolarityM: 0.099,
  analyteVolumeMl: 25,
  titrantMolarityM: 0.1,
  stoichiometricRatio: { analyte: 1, titrant: 1 },
  dropVolumeMl: 0.05,
  endpointOffsetDrops: 0,
  maxExtraDrops: 5,
  temperatureC: 25,
  waterIonProduct: 1e-14,
  phPrecision: 2,
};

/** A portion of 25 mL, the technique's acid portion (its `analyteVolumeMl`), as the bottle it is poured from is filled. */
const portion = (label, extra = {}) => ({ ...emptyContents(), kind: "solution", label, volumeMl: 25, wetState: "wet", visualState: "clear-liquid", ...extra });

/**
 * The two forms, by the model's solution the strip is read from. The analyte is the technique's unknown acid, with no
 * concentration (the student's unknown); the titrant is its standard base, 0.100 M sodium hydroxide, the model's
 * `titrantMolarityM` and the 2D technique's bottle (`naoh-bottle-1`, "0.100 M NaOH", 0.1 M).
 */
const FORMS = {
  analyte: {
    id: "ph-paper-screen",
    techniqueId: "ph-paper-screen-3d",
    title: "Screen a Solution with pH Paper",
    contents: portion("Unknown acid"),
    materialLabel: "the titration's analyte, the solution screened (the strip shows the model's pH for it)",
    jobLabel: "the vessel holding the portion screened",
    description: "Dip a fresh strip of universal indicator paper into a portion of the titration's analyte, then read its colour against the chart and record the pH as a whole number. The strip shows the pH the titration model gives its analyte, so the vessel must hold that solution.",
    learningGoal: "Dip a strip of universal indicator paper into a solution and read its colour against the chart as a rough pH.",
  },
  titrant: {
    id: "ph-paper-screen-titrant",
    techniqueId: "ph-paper-screen-titrant-3d",
    title: "Screen the Titrant with pH Paper",
    contents: portion("0.100 M sodium hydroxide", { concentration: { value: 0.1, unit: "M" } }),
    materialLabel: "the titration's titrant, the solution screened (the strip shows the model's pH for it)",
    jobLabel: "the vessel holding the portion of titrant screened",
    description: "Dip a fresh strip of universal indicator paper into a portion of the titration's titrant, then read its colour against the chart and record the pH as a whole number. The strip shows the pH the titration model gives its titrant, so the vessel must hold that solution.",
    learningGoal: "Dip a strip of universal indicator paper into the titrant and read its colour against the chart as a rough pH.",
  },
};

/**
 * One form of the part: `solution` is the model's solution the strip is read from ("analyte" or "titrant"), fixed in
 * the dip's step together with what the beaker starts holding.
 */
export const phPaperScreenPart = (solution = "analyte") => {
  const form = FORMS[solution];
  if (!form) throw new Error(`Screen a Solution with pH Paper has no form "${solution}".`);
  const actions = [
    action("dip-strip", "observe", "Dip a strip of pH paper", {
      benchOperation: "dip-ph-paper",
      sourceDefinitionId: "ph-paper-strip",
      sourceInstanceId: STRIP,
      vesselDefinitionId: "beaker-100ml",
      vesselInstanceId: BEAKER,
      titrationModelId: MODEL,
      phModelSolution: solution,
      tag: "ph-paper-dipped",
    }, {
      atomId: "atom.observe.dip-ph-paper-strip",
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "tag" },
      roles: { "dipped-ph-paper-strip": "ph-paper-strip", "ph-screen-vessel": "beaker-100ml" },
      success: "The end of the strip has changed colour.",
    }),
    action("read-strip", "record", "Read the strip against the chart", {
      measurementId: "ph-paper-reading",
      label: "pH from the pH paper",
      unit: "pH",
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: "pH of the closest colour on the chart",
      inputMin: 0,
      inputMax: 14,
      inputStep: 1,
      inputRequired: true,
      studentValueRequired: true,
      phPaperInstanceId: STRIP,
      tolerance: 1,
    }, { evidence: ["record", "notebook"], success: "The pH from the strip is recorded." }),
  ];

  const nodes = [
    node("dip-strip", "Dip a strip of pH paper",
      `Hold a fresh {{item.${STRIP}}} by one end and dip the other end briefly into the {{item.${BEAKER}}} in the {{noun.${BEAKER}}}. Lay the strip on the white tile; use a new strip for each solution.`,
      { notebookTag: "ph-paper-dipped" }),
    node("read-strip", "Read the strip",
      "Hold the strip against the colour chart, find the colour closest to its wet end, and record that pH as a whole number. It is a rough pH, not a measurement.",
      { notebookTag: "ph-paper-reading" }, "observation"),
  ];

  const definition = technique({
    id: form.techniqueId,
    title: form.title,
    learningGoal: form.learningGoal,
    equipment: [
      item(STRIP, "ph-paper-strip", "pH paper strip"),
      // On the bench, ready, as Measure Liquid Volume's portion for the dropper is (`measuringVolume.mjs`); the strip is
      // taken fresh from the tray.
      item(BEAKER, "beaker-100ml", "{{material.solution}}", { ...form.contents }, "workbench"),
    ],
    actions,
    nodes,
    slots: [],
    evidenceOutputs: [{ id: "ph-paper-reading", kind: "notebook", actionId: "read-strip", referenceId: "ph-paper-reading" }],
    successActionId: "read-strip",
    tags: ["acid-base", "ph-paper", "screen"],
    legacyActionEffects: [evidenceEffect("read-strip")],
  });
  // The part carries its own copy of the technique's model, which an experiment binds through the slot, as the
  // titration parts do.
  definition.composition.modelSlots = [{ id: MODEL, kind: "titration", sourceModelId: MODEL, required: true }];
  definition.titrationModels = [CURVE_MODEL];
  const template = asComposable(definition);

  const built = partFrom(template, {
    schemaVersion: 1,
    id: form.id,
    techniqueId: form.techniqueId,
    description: form.description,
    family: "titration",
    jobs: [
      { itemId: STRIP, label: "the strip of pH paper" },
      { itemId: BEAKER, label: form.jobLabel },
    ],
    words: [],
    materials: [
      { id: "solution", label: form.materialLabel, type: "contents", accepts: ["liquid", "solution"], defaultValue: form.contents, items: [BEAKER] },
    ],
    capacity: [],
    values: {},
    // Which of the model's solutions the strip is read from is the form's, never a setting (S1, S3, C2).
    settings: [],
    needs: [],
    results: [{ name: "ph-paper-reading", kind: "measurement", unit: "pH", label: "the pH read off the strip, a whole number", actionId: "read-strip" }],
    handsOn: {},
    presets: [],
  });
  return built;
};

const built = phPaperScreenPart("analyte");

/** The part with the sheet's defaults: the composable part an experiment composes, `ph-paper-screen-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
