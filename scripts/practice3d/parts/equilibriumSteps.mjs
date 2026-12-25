import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";

export { item };

/**
 * The shared steps of the equilibrium parts (stage S19, the qualitative tests pack, 2026-11-25), taken from the shipped
 * Equilibrium Rainbow Inquiry (`public/techniques/equilibrium-rainbow-inquiry.json`) with its atoms, roles and
 * parameters: measuring a liquid in the 25 mL cylinder and pouring it into the stock beaker, adding a solid, a small
 * portion of the stock into a test tube, a stress on the mixture (a reagent poured in, a hot bath, the syringe's
 * pressure), and the colour display. Make an Equilibrium Mixture, Dissolve a Solid for an Equilibrium Mixture, Stress
 * an Equilibrium Mixture, Add a Reagent to an Equilibrium Mixture, Heat an Equilibrium Mixture, Lower the Pressure on a
 * Gas Equilibrium and Set Out an Equilibrium Colour Display are each a few of these in a row, built by `equilibriumPart`.
 *
 * What differs from the shipped steps is C39: a trial's small portion is a teacher setting in mL (the shipped step
 * names no volume); the syringe's contents carry the colour the shipped step names rather than its picture of the
 * syringe (`syringe-inverted`, `syringe-nail-locked`), so the 3D liquid shows the colour; and each display slot names
 * the tube it holds.
 */
export const STOCK = "stock-beaker-1";
export const CYLINDER = "graduated-cylinder-1";
export const FIRST = "first-liquid-1";
export const SECOND = "second-liquid-1";
export const SOLID = "solid-reagent-1";
export const TUBE = "trial-tube-1";
export const REAGENT = "stress-reagent-1";
export const BATH = "hot-bath-1";
/** Cool an Equilibrium Mixture's bath (S24-parts-2, G8). */
export const COLD_BATH = "cold-bath-1";
export const THERMOMETER = "thermometer-1";
export const SYRINGE = "syringe-1";
export const NAIL = "locking-nail-1";
export const RACK = "display-rack-1";

/** A liquid's contents. */
export const liquid = (label, volumeMl, visualState = "clear-liquid", kind = "liquid") =>
  ({ ...emptyContents(), kind, label, volumeMl, wetState: "wet", visualState });

/** A solid's contents: the shipped lab's reagent vials hold 10 g each. */
export const solid = (label, massG = 10) =>
  ({ ...emptyContents(), kind: "solid", label, massG, visualState: "dry-solid" });

// ---------------------------------------------------------------------------------------------------------------
// The steps. Each returns `{ action, node }`, with `legacy` where a record writes only evidence.

/** Measure a liquid from its bottle in the 25 mL cylinder (`btb-measure-water`). */
export const measure = (id, label, source, sourceKind, slot, description) => ({
  action: action(id, "measureVolume", label, {
    sourceDefinitionId: sourceKind,
    sourceInstanceId: source,
    targetDefinitionId: "graduated-cylinder-25ml",
    targetInstanceId: CYLINDER,
    measurementId: `${id}-measurement`,
    volumeMl: `{{config.${slot}}}`,
    tolerance: 0.5,
  }, {
    atomId: "atom.measure.variable-volume",
    evidence: ["measureVolume", "measurement"],
    interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: "graduated-cylinder-25ml", valueParameter: "volumeMl" },
    roles: { "variable-volume-measuring-device": "graduated-cylinder-25ml", "liquid-source": sourceKind },
    success: "The volume is measured.",
  }),
  node: node(id, label, description),
});

/** Pour what the cylinder holds into the stock beaker (`btb-transfer-water`); `look` is how the beaker then looks. */
export const pour = (id, label, slot, description, look) => ({
  action: action(id, "transfer", label, {
    sourceDefinitionId: "graduated-cylinder-25ml",
    sourceInstanceId: CYLINDER,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: STOCK,
    volumeMl: `{{config.${slot}}}`,
    ...(look ? { visualState: look } : {}),
  }, {
    atomId: "atom.transfer.measured-liquid",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-25ml", targetDefinitionId: "beaker-250ml", valueParameter: "volumeMl" },
    roles: { "measured-solvent-source": "graduated-cylinder-25ml", "receiving-vessel": "beaker-250ml" },
    success: "The liquid is in the stock beaker.",
  }),
  node: node(id, label, description),
});

/** Tip the weighed solid into the stock beaker (`cobalt-add-solid`): a solid transfer of the set mass. */
export const addSolid = (description) => ({
  action: action("add-solid", "transfer", "Add the solid to the liquid", {
    sourceDefinitionId: "small-vial",
    sourceInstanceId: SOLID,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: STOCK,
    massG: "{{config.solidMassG}}",
    targetLabel: "{{word.mixtureLabel}}",
    visualState: "{{config.mixtureLook}}",
  }, {
    atomId: "atom.transfer.solid-portion",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: "small-vial", targetDefinitionId: "beaker-250ml" },
    roles: { "solid-reagent-source": "small-vial", "receiving-vessel": "beaker-250ml" },
    success: "The solid is in the liquid.",
  }),
  node: node("add-solid", "Add the solid to the liquid", description),
});

/** Stir the stock until it is even (`btb-mix-stock`), a note in the notebook. */
export const mix = () => ({
  action: action("mix-stock", "observe", "Mix the stock", {
    note: "{{word.mixNote}}",
    tag: "equilibrium-stock-mixed",
  }, {
    evidence: ["observation"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    success: "The stock is mixed.",
  }),
  node: node("mix-stock", "Mix the stock", `Stir the mixture in the {{item.${STOCK}}}. {{word.mixNote}}`, { notebookTag: "equilibrium-stock-mixed" }),
  legacy: evidenceEffect("mix-stock"),
});

/** A small portion of the stock into a clean test tube (`aliquot-tube-btb-acid`); the stock stays for the next trial. */
export const portion = () => ({
  action: action("take-portion", "transfer", "Pour a small portion of the stock into the test tube", {
    sourceDefinitionId: "beaker-250ml",
    sourceInstanceId: STOCK,
    targetDefinitionId: "test-tube",
    targetInstanceId: TUBE,
    volumeMl: "{{config.portionVolumeMl}}",
    qualitativeSmallPortion: true,
  }, {
    atomId: "atom.transfer.equilibrium-mixture-portion",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: "beaker-250ml", targetDefinitionId: "test-tube", valueParameter: "volumeMl" },
    roles: { "equilibrium-mixture-source": "beaker-250ml", "equilibrium-mixture-receiver": "test-tube" },
    success: "A small portion of the stock is in the test tube.",
  }),
  node: node("take-portion", "Pour a small portion of the stock into the test tube",
    `Pour about {{config.portionVolumeMl}} mL of the {{item.${STOCK}}} into the clean {{item.${TUBE}}}. Keep the rest of the stock for the other trials.`),
});

/** The settings every stress step reads: the system, the kind of stress, and the colour the mixture turns. */
const stressResult = (target, targetKind) => ({
  resultTargetInstanceId: target,
  resultTargetDefinitionId: targetKind,
  systemId: "{{config.systemId}}",
  stressType: "{{config.stressType}}",
  resultVisualState: "{{config.resultLook}}",
  resultColorName: "{{config.resultColour}}",
  resultLabel: "{{word.resultLabel}}",
  note: "{{word.stressNote}}",
  preserveSource: true,
});

/** Add a reagent to the mixture in `target` (`stress-btb-acid`, `iron-add-five-drops`); the reagent's bottle keeps its contents. */
export const reagentStress = (label, target, targetKind, description) => ({
  action: action("add-reagent", "stressEquilibrium", label, {
    sourceDefinitionId: "dropper-bottle",
    sourceInstanceId: REAGENT,
    targetDefinitionId: targetKind,
    targetInstanceId: target,
    ...stressResult(target, targetKind),
  }, {
    atomId: "atom.stressEquilibrium.reagent-stress",
    evidence: ["observation"],
    interaction: { type: "pourInto", sourceDefinitionId: "dropper-bottle", targetDefinitionId: targetKind },
    roles: { "stress-reagent-source": "dropper-bottle", "equilibrium-vessel": targetKind },
    success: "The reagent is in and the colour is seen.",
  }),
  node: node("add-reagent", label, description),
});

/** Put the thermometer by the bath for checking it (`place-thermometer`); `bath` is the bath's item (G8, the cold bath). */
export const placeThermometer = (bath = BATH) => ({
  action: action("place-thermometer", "place", "Put the thermometer in the bath", {
    equipmentInstanceId: THERMOMETER,
    equipmentDefinitionId: "thermometer",
    location: "workbench",
  }, {
    atomId: "atom.place.equilibrium-bath-thermometer",
    evidence: ["placement"],
    interaction: { type: "dragToZone", sourceDefinitionId: "thermometer", stationId: "workbench" },
    roles: { "thermal-bath-instrument": "thermometer", "thermal-bath": "beaker-250ml" },
    success: "The thermometer is ready for checking the bath.",
  }),
  node: node("place-thermometer", "Put the thermometer in the bath",
    `Set the {{item.${THERMOMETER}}} on the bench by the {{item.${bath}}} so you can check the bath's temperature.`),
});

/** Stand the test tube in the hot bath (`stress-cobalt-hot`); the tube's mixture turns the set colour. */
export const heatInBath = () => ({
  action: action("heat-in-bath", "stressEquilibrium", "Stand the test tube in the hot water bath", {
    sourceDefinitionId: "test-tube",
    sourceInstanceId: TUBE,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: BATH,
    ...stressResult(TUBE, "test-tube"),
  }, {
    atomId: "atom.stressEquilibrium.thermal-stress",
    evidence: ["observation"],
    interaction: { type: "placeInInstrument", sourceDefinitionId: "test-tube", targetDefinitionId: "beaker-250ml", stationId: "beaker-250ml" },
    roles: { "equilibrium-vessel": "test-tube", "thermal-bath": "beaker-250ml", "immersed-probe-instrument": "thermometer" },
    success: "The tube is in the hot bath and the colour is seen.",
  }),
  node: node("heat-in-bath", "Stand the test tube in the hot water bath",
    `Stand the {{item.${TUBE}}} in the {{item.${BATH}}} and watch its colour. {{word.stressNote}}`),
});

/**
 * Stand the test tube in a cold bath (S24-parts-2, 2026-12-14; gap G8 of the second design batch,
 * `plan/designs/le-chatelier-cobalt-chloride.md`): the hot bath's step with the bath named by the sheet's word
 * (`{{word.bath}}`, "ice-water bath" by default). As in the hot bath, the runtime's stress takes the colour from the
 * part's settings and sets no temperature.
 */
export const coolInBath = () => ({
  action: action("cool-in-bath", "stressEquilibrium", "Stand the test tube in the {{word.bath}}", {
    sourceDefinitionId: "test-tube",
    sourceInstanceId: TUBE,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: COLD_BATH,
    ...stressResult(TUBE, "test-tube"),
  }, {
    atomId: "atom.stressEquilibrium.thermal-stress",
    evidence: ["observation"],
    interaction: { type: "placeInInstrument", sourceDefinitionId: "test-tube", targetDefinitionId: "beaker-250ml", stationId: "beaker-250ml" },
    roles: { "equilibrium-vessel": "test-tube", "thermal-bath": "beaker-250ml", "immersed-probe-instrument": "thermometer" },
    success: "The tube is in the {{word.bath}} and the colour is seen.",
  }),
  node: node("cool-in-bath", "Stand the test tube in the {{word.bath}}",
    `Stand the {{item.${TUBE}}} in the {{item.${COLD_BATH}}} and watch its colour. {{word.stressNote}}`),
});

/** A learner's record in the notebook: a choice, or their own words (`options` left out). */
export const record = (id, label, description, options) => ({
  action: action(id, "observe", label, {
    note: description,
    tag: id,
    inputRole: "studentResponse",
    inputRequired: true,
    inputMode: options ? "choice" : "text",
    ...(options ? { inputOptions: options } : {}),
    inputLabel: label,
  }, {
    evidence: ["observation"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    success: "It is recorded.",
  }),
  node: node(id, label, description, { notebookTag: id }),
  legacy: evidenceEffect(id),
});

// ---------------------------------------------------------------------------------------------------------------
// The part.

/**
 * One equilibrium part: its starting items, its steps in order, its teacher settings (`slots`, with `settings` the
 * words a teacher sees) and its sheet's jobs, words and materials.
 */
export const equilibriumPart = ({ id, techniqueId, title, learningGoal, description, equipment, steps, slots, settings, jobs, words = [], materials = [], capacity = [], tags = [] }) => {
  const definition = technique({
    id: techniqueId,
    title,
    learningGoal,
    equipment,
    actions: steps.map((step) => step.action),
    nodes: steps.map((step) => step.node),
    slots,
    evidenceOutputs: [],
    successActionId: steps.at(-1).action.id,
    tags: ["equilibrium", ...tags],
    legacyActionEffects: steps.flatMap((step) => (step.legacy ? [step.legacy] : [])),
  });
  return partFrom(asComposable(definition), {
    schemaVersion: 1,
    id,
    techniqueId,
    description,
    family: "equilibrium",
    jobs,
    words,
    materials,
    capacity,
    values: {},
    settings,
    needs: [],
    results: [],
    handsOn: {},
    presets: [],
  });
};

/** The slots and settings of a stress: the system, the kind of stress and the colour; the words are the sheet's. */
export const stressSlots = ({ systemId, stressType, resultLook, resultColour }) => [
  { id: "systemId", valueType: "string", required: true, defaultValue: systemId },
  { id: "stressType", valueType: "string", required: true, defaultValue: stressType },
  { id: "resultLook", valueType: "string", required: true, defaultValue: resultLook },
  { id: "resultColour", valueType: "string", required: true, defaultValue: resultColour },
];

export const stressSettings = [
  { slot: "systemId", label: "Which equilibrium system this is", help: "As the shipped lab names it, such as bromothymol-blue or iron-thiocyanate." },
  { slot: "stressType", label: "The kind of stress", help: "concentration, temperature or stock-preparation, as the shipped lab names it." },
  { slot: "resultLook", label: "How the mixture looks after the stress", help: "The shipped lab's colour state, such as equilibrium-yellow." },
  { slot: "resultColour", label: "The colour's name", help: "The plain colour the display counts, such as yellow." },
];

export const stressWords = (resultLabel, stressNote) => [
  { id: "resultLabel", label: "what the mixture is called after the stress", defaultValue: resultLabel },
  { id: "stressNote", label: "what the stress does, in the notebook", defaultValue: stressNote },
];
