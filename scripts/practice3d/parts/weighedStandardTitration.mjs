import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ALIQUOT, BURETTE, CYLINDER, ENDPOINT_SETTINGS, ENDPOINT_SLOTS, FINAL, FLASK, FUNNEL, INDICATOR, INDICATOR_PH_SETTINGS, INDICATOR_PH_SLOTS,
  INITIAL, PHENOLPHTHALEIN, PH_METER, RINSE_WATER, SODIUM_HYDROXIDE, STAND, TITRANT_BOTTLE, WASH, WASTE, materialOf, preparedStand, titrantBottle,
  titrationTrial, wasteBeaker,
} from "./titrationSteps.mjs";
import { BALANCE, BOAT, SPATULA, STOCK, weighingSteps } from "./weighing.mjs";

/**
 * Standardize a Titrant against a Weighed Solid, a generic part (S24-parts-1, 2026-12-14; gap G3 of the first design
 * batch, `planning/2026-09-23_lab-studio-3d/plan/designs/standardize-naoh-with-khp.md`). One standardization trial,
 * as a wet lab runs it: the student weighs a portion of a primary standard (KHP) on the balance, tips it into the
 * titration flask under the clamped burette and rinses the boat in, adds a measured portion of water and swirls until
 * it dissolves, adds phenolphthalein, and titrates with the base in the burette to the first faint pink that lasts,
 * reading the pH there as Titrate an Acid to an Indicator Endpoint does. The unknown is the titrant, so the part works
 * nothing out: it hands on the solid's mass and the two burette readings, and the experiment's Calculate from Earlier
 * Results (G1) works out the base's molarity from them.
 *
 * Why the part weighs its own solid, rather than receiving a dissolved one: a rejected trial (overshot) starts again
 * from the trial's first step, and a sample received from an earlier part would be gone, poured to waste. Here the
 * first step is the weighing, so the student weighs a fresh portion, as in the wet lab. The weighing is Weigh a
 * Solid's six steps (`weighingSteps`), the titration the shared acid-base trial (`titrationTrial`, with `prepare`).
 * The solid is dissolved in the flask itself: Dissolve a Solid's beaker stands a stirring rod in it, which the flask has
 * no seat for, so here the flask is swirled (`atom.dissolve.solid-in-solvent`, whose rod is optional).
 *
 * The runtime's titration model works out the endpoint from a molarity and the measured water (the `ALIQUOT`
 * measurement), not from the weighed mass: 2.5002 mmol of KHP in 50 mL is 0.050004 M, so 25.00 mL of 0.1000 M base. A
 * student who measures 49.5 mL instead of 50 would move the endpoint by 1%, though the solid did not change. So the
 * water is taken only at exactly the planned volume (tolerance 0; the fidelity review of 2026-12-14, F6): the endpoint
 * then follows the weighed standard alone, as in the wet lab, where the water's volume does not matter. The model's numbers are the design's: KHP 204.2212 g/mol from the IUPAC 2007
 * atomic weights, 0.5106 g, the base 0.1000 M (the saved Acid-Base Titration's titrant), and the hydrogen phthalate
 * ion's pKa 5.41 (CRC Handbook, phthalic acid pK2, cited from memory in the design and to be checked), which sets only
 * the pH the meter shows. The endpoint settings are Titrate an Acid to an Indicator Endpoint's.
 *
 * Played alone it starts where Prepare a Burette ends: the stand on the bench, the empty burette clamped in it and the
 * empty flask under its tip, with the balance, boat, KHP jar and spatula beside it.
 */
const MODEL = "khp-naoh";
const WATER = "water-bottle-1";
const KHP_MOLAR_MASS = 204.2212;
const KHP_MASS_G = 0.5106;
const WATER_ML = 50;

const khp = {
  ...emptyContents(),
  kind: "solid",
  label: "Potassium hydrogen phthalate",
  massG: 20,
  solutes: [{ id: "potassium-hydrogen-phthalate", label: "Potassium hydrogen phthalate", amount: 20, unit: "g" }],
  visualState: "powder",
};
// 100 mL, as Dissolve a Solid starts with, so the water fits every bottle the job may be: two trials of 50 mL.
const distilledWater = { ...emptyContents(), kind: "liquid", label: "Distilled water", volumeMl: 100, wetState: "wet", visualState: "clear-liquid" };

const dissolveSteps = [
  [{
    ...action("tip-solid", "transfer", `Tip the {{word.solid}} into the {{noun.${FLASK}}}`, {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: "erlenmeyer-flask-250ml",
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.transfer.weighed-sample-to-vessel",
      interaction: { type: "pourInto", sourceDefinitionId: "weigh-boat", targetDefinitionId: "erlenmeyer-flask-250ml" },
      roles: { "weighed-sample-source": "weigh-boat", "receiving-vessel": "erlenmeyer-flask-250ml" },
      success: `The {{word.solid}} is in the {{noun.${FLASK}}}.`,
    }),
    solidTransfer: { mode: "whole-remaining", destinationRepresentation: "physical", requireNonEmptySource: true },
  }, node("tip-solid", "Tip the solid into the flask", `Tip the weighed {{word.solid}} from the {{noun.${BOAT}}} into the {{noun.${FLASK}}} under the burette.`)],
  [action("rinse-boat", "rinse", `Rinse the {{noun.${BOAT}}} into the {{noun.${FLASK}}}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: WASH,
    targetDefinitionId: "weigh-boat",
    targetInstanceId: BOAT,
    washingsReceiverInstanceId: FLASK,
    washingsReceiverDefinitionId: "erlenmeyer-flask-250ml",
    rinseType: "quantitative-transfer",
    // One squirt, not Dissolve a Solid's three: the runtime counts a rinse's squirts by step and keeps the count when a
    // trial is rejected, so a rinse in portions could not be made again in the fresh trial.
    tag: "boat-rinsed-into-flask",
  }, {
    atomId: "atom.rinse.quantitative-transfer",
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "weigh-boat" },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": "weigh-boat", "receiving-vessel": "erlenmeyer-flask-250ml" },
    success: `The {{noun.${BOAT}}} is rinsed into the {{noun.${FLASK}}}.`,
  }), node("rinse-boat", "Rinse the boat into the flask",
    `Rinse the {{noun.${BOAT}}} into the {{noun.${FLASK}}} with the {{item.${WASH}}}, so no grains are lost.`, { notebookTag: "boat-rinsed-into-flask" })],
  [action("measure-water", "measureVolume", "Measure the water", {
    sourceDefinitionId: "distilled-water-bottle",
    sourceInstanceId: WATER,
    targetDefinitionId: "graduated-cylinder",
    targetInstanceId: CYLINDER,
    measurementId: ALIQUOT,
    volumeMl: "{{config.waterVolumeMl}}",
    // Exactly the planned volume: the runtime's endpoint follows the measured water (see above).
    tolerance: 0,
  }, {
    atomId: "atom.measure.variable-volume",
    interaction: { type: "pourInto", sourceDefinitionId: "distilled-water-bottle", targetDefinitionId: "graduated-cylinder", valueParameter: "volumeMl" },
    roles: { "variable-volume-measuring-device": "graduated-cylinder", "liquid-source": "distilled-water-bottle" },
    success: `The water is measured in the {{noun.${CYLINDER}}}.`,
  }), node("measure-water", "Measure the water", `Measure {{config.waterVolumeMl}} mL of water from the {{item.${WATER}}} in the {{item.${CYLINDER}}}.`,
    { measurementId: ALIQUOT })],
  [action("add-water", "transfer", `Pour the water into the {{noun.${FLASK}}}`, {
    sourceDefinitionId: "graduated-cylinder",
    sourceInstanceId: CYLINDER,
    targetDefinitionId: "erlenmeyer-flask-250ml",
    targetInstanceId: FLASK,
    volumeMl: "{{config.waterVolumeMl}}",
  }, {
    atomId: "atom.transfer.measured-liquid",
    interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder", targetDefinitionId: "erlenmeyer-flask-250ml", valueParameter: "volumeMl" },
    roles: { "measured-solvent-source": "graduated-cylinder", "receiving-vessel": "erlenmeyer-flask-250ml" },
    success: `The water is in the {{noun.${FLASK}}} with the {{word.solid}}.`,
  }), node("add-water", "Add the water", `Pour the measured water from the {{noun.${CYLINDER}}} into the {{noun.${FLASK}}}.`)],
  [action("swirl-to-dissolve", "dissolve", "Swirl until the {{word.solid}} dissolves", {
    targetDefinitionId: "erlenmeyer-flask-250ml",
    targetInstanceId: FLASK,
    mixOperation: "swirl",
    dissolveSoluteId: "{{config.soluteId}}",
    tag: "dissolved-by-swirling",
  }, {
    atomId: "atom.dissolve.solid-in-solvent",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "receiving-vessel": "erlenmeyer-flask-250ml" },
    success: "The {{word.solid}} has dissolved.",
  }), node("swirl-to-dissolve", "Swirl to dissolve", `Swirl the {{noun.${FLASK}}} until no {{word.solid}} is left.`, { notebookTag: "dissolved-by-swirling" })],
];

const trial = titrationTrial({
  modelId: MODEL,
  mode: "endpoint",
  prepare: [...weighingSteps(), ...dissolveSteps],
});
// A rejected trial starts again from this trial's first step, the weighing, not from filling the burette as the shared
// acid-base text says (the fidelity review of 2026-12-14, F10). The words are this part's own, so no other part's
// text changes.
const reset = trial.nodes.find((entry) => entry.id === "deliver-retry-reset-node");
if (!reset) throw new Error("Standardize a Titrant against a Weighed Solid: the trial has no reset step.");
reset.description = "Set aside the rejected trial's readings. The trial starts again by weighing a fresh portion of {{word.solid}}.";

const definition = technique({
  id: "weighed-standard-titration-3d",
  title: "Standardize a Titrant against a Weighed Solid",
  learningGoal: "Weigh a primary standard, dissolve it in the titration flask, and titrate it with the base in the burette to the first lasting faint pink, recording the mass and both burette readings.",
  equipment: [
    ...preparedStand(),
    titrantBottle(SODIUM_HYDROXIDE),
    item(BALANCE, "analytical-balance", "Analytical balance"),
    item(BOAT, "weigh-boat", "Weighing boat"),
    item(STOCK, "reagent-bottle", "Potassium hydrogen phthalate (KHP), dried", khp),
    item(SPATULA, "spatula", "Spatula"),
    item(WATER, "distilled-water-bottle", "Distilled water", distilledWater),
    item(CYLINDER, "graduated-cylinder", "Graduated cylinder"),
    item(INDICATOR, "phenolphthalein-dropper", "Phenolphthalein", { ...emptyContents(), ...PHENOLPHTHALEIN }),
    item(PH_METER, "ph-meter", "pH meter"),
    item(FUNNEL, "funnel", "Burette filling funnel"),
    item(WASH, "wash-bottle", "Approved rinse water", { ...emptyContents(), ...RINSE_WATER }),
    wasteBeaker(),
  ],
  actions: trial.actions,
  nodes: trial.nodes,
  edges: trial.edges,
  exitNodeId: trial.exitNodeId,
  slots: [
    { id: "solidMassG", valueType: "number", required: true, defaultValue: KHP_MASS_G },
    { id: "soluteId", valueType: "string", required: true, defaultValue: "potassium-hydrogen-phthalate" },
    { id: "waterVolumeMl", valueType: "number", required: true, defaultValue: WATER_ML },
    { id: "indicatorVolumeMl", valueType: "number", required: true, defaultValue: 0.1 },
    ...ENDPOINT_SLOTS,
    ...INDICATOR_PH_SLOTS,
  ],
  evidenceOutputs: [
    { id: "solid-mass", kind: "measurement", actionId: "read-mass", referenceId: "solid-mass" },
    { id: "initial-reading", kind: "measurement", actionId: "record-initial-burette", referenceId: INITIAL },
    { id: "final-reading", kind: "measurement", actionId: "record-final-burette", referenceId: FINAL },
  ],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "acid-base", "indicator", "standardization", "weighing"],
  // Weigh a Solid's record of the mass writes only evidence, as there.
  legacyActionEffects: [evidenceEffect("record-mass"), ...trial.legacyActionEffects],
});
// The part carries its own copy of the chemistry, bound through its slot as Titrate an Acid to an Indicator Endpoint's.
definition.composition.modelSlots = [{ id: MODEL, kind: "titration", sourceModelId: MODEL, required: true }];
definition.titrationModels = [{
  id: MODEL,
  type: "acidBase",
  analyte: {
    formula: "KHC8H4O4",
    role: "acid",
    strength: "weak",
    // pKa 5.41: the hydrogen phthalate ion (phthalic acid's pK2), CRC Handbook, cited from memory in the design.
    equilibriumConstant: 3.89e-6,
    equilibriumConstantSource: "CRC Handbook of Chemistry and Physics, dissociation constants of organic acids in aqueous solution, phthalic acid pK2 5.41 (cited from memory in plan/designs/standardize-naoh-with-khp.md; to be checked against the edition at hand)",
  },
  titrant: { formula: "NaOH", role: "base", strength: "strong" },
  // 0.5106 g ÷ 204.2212 g/mol = 2.5002 mmol, in 50 mL.
  analyteMolarityM: Number((KHP_MASS_G / KHP_MOLAR_MASS / (WATER_ML / 1000)).toFixed(6)),
  analyteVolumeMl: WATER_ML,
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
  id: "weighed-standard-titration",
  techniqueId: "weighed-standard-titration-3d",
  description: "One standardization trial: weigh a primary standard, dissolve it in the titration flask, and titrate it with the base in the burette to the first lasting faint pink; hands on the mass and both burette readings.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand holding the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the standard is dissolved and titrated in" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant" },
    { itemId: BALANCE, label: "the balance the standard is weighed on" },
    { itemId: BOAT, label: "the weighing boat the standard is weighed onto" },
    { itemId: STOCK, label: "the container the standard is taken from" },
    { itemId: SPATULA, label: "the tool that moves the standard" },
    { itemId: WATER, label: "the bottle of water the standard is dissolved in",
      // The two printed-label bottles of S23-models-1 (fidelity review 2026-12-14, F5).
      excludes: [
        printedLabel("propanol-bottle", "2-Propanol"), ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"),
        tooSmall("dropper-bottle", 30, "the water bottle starts with 100 mL"),
      ] },
    { itemId: CYLINDER, label: "the cylinder the water is measured in",
      excludes: [
        { kind: "graduated-cylinder-10ml", reason: "it holds 10 mL, and the student measures 50 mL of water in one go" },
        { kind: "graduated-cylinder-25ml", reason: "it holds 25 mL, and the student measures 50 mL of water in one go" },
      ] },
    { itemId: INDICATOR, label: "the indicator's dropper bottle" },
    { itemId: PH_METER, label: "the pH meter" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [{ id: "solid", label: "the standard, as the steps name it", defaultValue: "KHP" }],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: materialOf(SODIUM_HYDROXIDE), items: [TITRANT_BOTTLE] },
  ],
  // The water is measured in the cylinder in one go.
  capacity: [{ itemId: CYLINDER, slots: ["waterVolumeMl"] }],
  values: {},
  settings: [
    { slot: "solidMassG", label: "Standard to weigh in each trial (planned)", unit: "g", min: 0,
      help: "About this much is tapped onto the boat; the student records what the balance shows. 0.5106 g of KHP takes 25.00 mL of 0.1000 M base." },
    { slot: "soluteId", label: "The standard's substance id",
      help: "The id of the solid in the container's contents, which the swirl dissolves: potassium-hydrogen-phthalate for KHP." },
    { slot: "waterVolumeMl", label: "Water to dissolve it in", unit: "mL", min: 0,
      help: "Measured in the graduated cylinder within 0.5 mL. The titration model works out the endpoint from its molarity in this volume." },
    { slot: "indicatorVolumeMl", label: "Phenolphthalein added", unit: "mL", min: 0,
      help: "A few drops from the dropper bottle; 0.1 mL, as the shipped acid-base titration adds." },
    ...ENDPOINT_SETTINGS,
    ...INDICATOR_PH_SETTINGS,
  ],
  needs: [],
  results: [
    { name: "solid-mass", kind: "measurement", unit: "g", label: "the standard's mass, as the student reads it", actionId: "read-mass" },
    { name: INITIAL, kind: "measurement", unit: "mL", label: "the burette's initial reading", actionId: "record-initial-burette" },
    { name: FINAL, kind: "measurement", unit: "mL", label: "the burette's final reading", actionId: "record-final-burette" },
  ],
  handsOn: { receives: BURETTE, passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `weighed-standard-titration-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
