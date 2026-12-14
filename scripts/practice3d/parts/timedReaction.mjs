import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import { blankingSteps, insertCuvette, PHOTOMETER } from "./photometerSteps.mjs";

/**
 * Start a Timed Reaction, a generic part (stage S19, the colour and absorbance pack, 2026-11-22). It starts the
 * crystal violet fading: a measured volume of crystal violet and a measured volume of sodium hydroxide, each in its
 * own graduated cylinder, poured into a test tube one after the other; the second pour is time zero. A reacting
 * portion is drawn into a Beral pipette, run into a cuvette and put in the spectrophotometer, where Read Absorbance at
 * a Set Time reads it.
 *
 * The steps are the shipped Crystal Violet Timed Kinetics' reaction-initiation procedure (`public/techniques/crystal
 * -violet-kinetics.json`, measure-cv-reaction-portion to insert-reaction-cuvette): crystal violet and sodium hydroxide
 * measured with separate devices, the crystal violet in the vessel first, the sodium hydroxide added as the time-zero
 * contact, the immediate mixing noted, a 3 mL reacting portion drawn with a Beral pipette, delivered to the cuvette
 * and put in the instrument. That technique measures with two 10 mL graduated pipettes, one for each solution; on the
 * 3D bench this part uses two 10 mL graduated cylinders instead, as Mix a Dilution from Measured Volumes does and for
 * the same reason (a graduated pipette there is filled with its pump and delivered to a line, not poured into). Each
 * solution keeps its own measuring device, as the shipped safety notes ask. The test tube, the cylinders' place steps
 * and the pour of a measured liquid are Mix a Dilution's; the Beral pipette and the cuvette are Analyze Transmittance's
 * (`public/techniques/transmittance-dilution.json`).
 *
 * The numbers are the shipped Rate Law of Crystal Violet Fading's bindings (`public/labs/crystal-violet-rate-law.json`,
 * kinetics-initiation): 5 mL of the 25.0 micromolar crystal violet stock and 5 mL of 0.200 M sodium hydroxide, 10 mL in
 * all, and a 3 mL reacting portion. No clock is on the bench (C21: the stopwatch stays off it); the shipped step binds
 * one only as an optional role.
 *
 * Played alone, it first places the spectrophotometer, the one step of Blank the Spectrophotometer it needs; its
 * preset, the composable twin, drops that step, and the part receives the spectrophotometer from the blanking part
 * before it. It hands on the cuvette, in the instrument.
 */
const TUBE = "reaction-tube-1";
const FIRST_BOTTLE = "first-solution-bottle-1";
const SECOND_BOTTLE = "second-solution-bottle-1";
const FIRST_CYLINDER = "first-cylinder-1";
const SECOND_CYLINDER = "second-cylinder-1";
const PIPETTE = "transfer-pipette-1";
const CUVETTE = "reaction-cuvette-1";
const CYLINDER_KIND = "graduated-cylinder-10ml";

const blanking = blankingSteps("wavelength");
const STAND_INS = ["place-spectrophotometer"];

// 25.0 micromolar crystal violet, 40 mL in a sample bottle, as Mix a Dilution's stock: 40 mL x 2.50 x 10^-5 mol/L =
// 1.00 x 10^-6 mol of dye. 0.200 M sodium hydroxide, 40 mL in a reagent bottle, as the shipped lab starts it; its
// label carries the concentration, as the shipped bottle's does.
const firstSolution = {
  label: "25.0 micromolar crystal violet",
  kind: "solution",
  visualState: "purple-solution",
  solutes: [{ id: "crystal-violet", label: "Crystal violet", amount: 0.000001, unit: "mol" }],
};
const secondSolution = { label: "0.200 M sodium hydroxide", kind: "solution", visualState: "clear-liquid", solutes: [] };
const filled = (material) => ({
  ...emptyContents(), kind: material.kind, label: material.label, volumeMl: 40, solutes: material.solutes, wetState: "wet", visualState: material.visualState,
});

const equipment = [
  item(PHOTOMETER, "spectrophotometer", "Spectrophotometer"),
  item(TUBE, "test-tube", "Reaction tube"),
  item(FIRST_BOTTLE, "sample-bottle", "{{material.first}}", filled(firstSolution)),
  item(SECOND_BOTTLE, "reagent-bottle", "{{material.second}}", filled(secondSolution)),
  item(FIRST_CYLINDER, CYLINDER_KIND, "First cylinder"),
  item(SECOND_CYLINDER, CYLINDER_KIND, "Second cylinder"),
  item(PIPETTE, "beral-pipette", "Transfer pipette"),
  item(CUVETTE, "cuvette", "Reaction cuvette"),
];

const placeCylinder = (id, cylinder, success) => action(id, "place", "Place a graduated cylinder", {
  equipmentDefinitionId: CYLINDER_KIND,
  equipmentInstanceId: cylinder,
  location: "workbench",
}, {
  atomId: "atom.place.variable-volume-device",
  interaction: { type: "dragToZone", sourceDefinitionId: CYLINDER_KIND, stationId: "workbench" },
  roles: { "variable-volume-measuring-device": CYLINDER_KIND },
  success,
});
const measure = (id, label, bottle, bottleKind, cylinder, measurementId, slot, success) => ({
  ...action(id, "measureVolume", label, {
    sourceInstanceId: bottle,
    targetInstanceId: cylinder,
    measurementId,
  }, {
    atomId: "atom.measure.variable-volume",
    interaction: { type: "pourInto", sourceDefinitionId: bottleKind, targetDefinitionId: CYLINDER_KIND },
    roles: { "variable-volume-measuring-device": CYLINDER_KIND, "liquid-source": bottleKind },
    success,
  }),
  volume: { source: "literal", valueMl: `{{config.${slot}}}` },
});

const actions = [
  ...blanking.actions.filter((entry) => STAND_INS.includes(entry.id)),
  action("place-tube", "place", "Place the test tube", {
    equipmentDefinitionId: "test-tube",
    equipmentInstanceId: TUBE,
    location: "workbench",
  }, {
    atomId: "atom.place.select-clean-dry-receiving-vessel",
    interaction: { type: "dragToZone", sourceDefinitionId: "test-tube", stationId: "workbench" },
    roles: { "receiving-vessel": "test-tube" },
    success: "The test tube is on the bench.",
  }),
  placeCylinder("place-first-cylinder", FIRST_CYLINDER, "The first cylinder is on the bench."),
  measure("measure-first", "Measure the first solution", FIRST_BOTTLE, "sample-bottle", FIRST_CYLINDER, "first-volume", "firstVolumeMl",
    "The first solution is measured."),
  {
    ...action("pour-first", "transfer", "Pour the first solution into the test tube", {
      sourceInstanceId: FIRST_CYLINDER,
      targetInstanceId: TUBE,
    }, {
      atomId: "atom.transfer.measured-liquid",
      interaction: { type: "pourInto", sourceDefinitionId: CYLINDER_KIND, targetDefinitionId: "test-tube" },
      roles: { "measured-solvent-source": CYLINDER_KIND, "receiving-vessel": "test-tube" },
      success: "The first solution is in the test tube.",
    }),
    volume: { source: "measurement", referenceId: "first-volume" },
  },
  placeCylinder("place-second-cylinder", SECOND_CYLINDER, "The second cylinder is on the bench."),
  measure("measure-second", "Measure the second solution", SECOND_BOTTLE, "reagent-bottle", SECOND_CYLINDER, "second-volume", "secondVolumeMl",
    "The second solution is measured."),
  {
    ...action("start-reaction", "transfer", "Pour in the second solution: time zero", {
      sourceInstanceId: SECOND_CYLINDER,
      targetInstanceId: TUBE,
    }, {
      atomId: "atom.transfer.initiate-timed-reaction",
      interaction: { type: "pourInto", sourceDefinitionId: CYLINDER_KIND, targetDefinitionId: "test-tube" },
      roles: { "measured-solvent-source": CYLINDER_KIND, "reaction-vessel": "test-tube" },
      success: "The two solutions have met; the time starts now.",
    }),
    volume: { source: "measurement", referenceId: "second-volume" },
  },
  action("note-mixing", "observe", "Note the mixing", {
    note: "Mixed at once when the second solution met the first; the time counts from that moment and keeps running.",
    tag: "timed-mixing",
  }, {
    interaction: { type: "recordNotebook", valueParameter: "note" },
    success: "The mixing is noted.",
  }),
  {
    ...action("draw-portion", "measureVolume", "Draw a portion into the pipette", {
      sourceInstanceId: TUBE,
      targetInstanceId: PIPETTE,
      measurementId: "portion-volume",
    }, {
      atomId: "atom.measure.photometric-aliquot",
      interaction: { type: "pourInto", sourceDefinitionId: "test-tube", targetDefinitionId: "beral-pipette" },
      roles: { "sample-source": "test-tube", "photometric-aliquot-tool": "beral-pipette" },
      success: "The pipette holds a portion of the reacting mixture.",
    }),
    volume: { source: "literal", valueMl: "{{config.portionVolumeMl}}" },
  },
  {
    ...action("fill-cuvette", "transfer", "Fill the cuvette", {
      sourceInstanceId: PIPETTE,
      targetInstanceId: CUVETTE,
    }, {
      atomId: "atom.transfer.fill-cuvette",
      interaction: { type: "pourInto", sourceDefinitionId: "beral-pipette", targetDefinitionId: "cuvette" },
      roles: { "sample-source": "beral-pipette", "photometer-sample-holder": "cuvette" },
      success: "The cuvette holds the reacting mixture.",
    }),
    volume: { source: "measurement", referenceId: "portion-volume" },
  },
  insertCuvette("insert-cuvette", CUVETTE, "Put the cuvette in", "The reacting mixture is in the cuvette slot."),
];

const nodes = [
  ...blanking.nodes.filter((entry) => STAND_INS.includes(entry.actionId)),
  node("place-tube", "Place the test tube", `Place a clean, dry {{noun.${TUBE}}} on the bench for the reaction.`),
  node("place-first-cylinder", "Place the first cylinder", `Place the {{item.${FIRST_CYLINDER}}} on the bench. It is for the {{word.first}} only.`),
  node("measure-first", "Measure the first solution",
    `Pour the {{word.first}} into the {{item.${FIRST_CYLINDER}}} up to the {{config.firstVolumeMl}} mL line.`, { measurementId: "first-volume" }),
  node("pour-first", "Pour in the first solution", `Pour all of the measured {{word.first}} into the {{noun.${TUBE}}}.`),
  node("place-second-cylinder", "Place the second cylinder", `Place the {{item.${SECOND_CYLINDER}}} on the bench. It is for the {{word.second}} only.`),
  node("measure-second", "Measure the second solution",
    `Pour the {{word.second}} into the {{item.${SECOND_CYLINDER}}} up to the {{config.secondVolumeMl}} mL line.`, { measurementId: "second-volume" }),
  node("start-reaction", "Start the reaction",
    `Pour all of the measured {{word.second}} into the {{noun.${TUBE}}}. The moment it meets the {{word.first}} is time zero.`),
  node("note-mixing", "Note the mixing",
    "Mix at once, and note that the time counts from the moment the two solutions met. It keeps running while you fill the cuvette.",
    { notebookTag: "timed-mixing" }, "observation"),
  node("draw-portion", "Draw a portion",
    `Draw {{config.portionVolumeMl}} mL of the reacting mixture from the {{noun.${TUBE}}} into the {{noun.${PIPETTE}}}.`, { measurementId: "portion-volume" }),
  node("fill-cuvette", "Fill the cuvette", `Run the mixture from the {{noun.${PIPETTE}}} into the {{noun.${CUVETTE}}}.`),
  node("insert-cuvette", "Put the cuvette in", `Put the {{noun.${CUVETTE}}} into the {{noun.${PHOTOMETER}}}'s cuvette slot.`),
];

const template = technique({
  id: "timed-reaction-practice",
  title: "Start a Timed Reaction",
  learningGoal: "Start a reaction at a known time zero and put a portion of it in the spectrophotometer while the time keeps running.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "firstVolumeMl", valueType: "number", required: true },
    { id: "secondVolumeMl", valueType: "number", required: true },
    { id: "portionVolumeMl", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "first-volume", kind: "measurement", actionId: "measure-first", referenceId: "first-volume" },
    { id: "second-volume", kind: "measurement", actionId: "measure-second", referenceId: "second-volume" },
    { id: "portion-volume", kind: "measurement", actionId: "draw-portion", referenceId: "portion-volume" },
  ],
  successActionId: "insert-cuvette",
  tags: ["technique", "spectrophotometry", "kinetics"],
  // The noted line is the notebook's, as the shipped steps record it; it changes nothing on the bench.
  legacyActionEffects: [evidenceEffect("note-mixing")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "timed-reaction",
  techniqueId: "timed-reaction-practice",
  description: "Measure two solutions in their own cylinders, pour them together to start the reaction, and put a portion in the spectrophotometer.",
  family: "spectrophotometry",
  jobs: [
    { itemId: PHOTOMETER, label: "the spectrophotometer, zeroed before" },
    { itemId: TUBE, label: "the test tube the reaction runs in" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: FIRST_BOTTLE, label: "the bottle of the first solution",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
        tooSmall("dropper-bottle", 30, "the bottle starts with 40 mL")] },
    { itemId: SECOND_BOTTLE, label: "the bottle of the second solution",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
        tooSmall("dropper-bottle", 30, "the bottle starts with 40 mL")] },
    { itemId: FIRST_CYLINDER, label: "the cylinder the first solution is measured in" },
    { itemId: SECOND_CYLINDER, label: "the cylinder the second solution is measured in" },
    { itemId: PIPETTE, label: "the pipette the portion is drawn with" },
    { itemId: CUVETTE, label: "the cuvette the reacting mixture is read in" },
  ],
  words: [
    { id: "first", label: "the first solution, as the steps name it", defaultValue: "crystal violet" },
    { id: "second", label: "the second solution, as the steps name it", defaultValue: "sodium hydroxide" },
  ],
  materials: [
    { id: "first", label: "the first solution", type: "contents", accepts: ["solution"], defaultValue: firstSolution, items: [FIRST_BOTTLE] },
    { id: "second", label: "the second solution", type: "contents", accepts: ["solution"], defaultValue: secondSolution, items: [SECOND_BOTTLE] },
  ],
  capacity: [
    { itemId: FIRST_CYLINDER, slots: ["firstVolumeMl"] },
    { itemId: SECOND_CYLINDER, slots: ["secondVolumeMl"] },
    { itemId: TUBE, slots: ["firstVolumeMl", "secondVolumeMl"] },
    { itemId: CUVETTE, slots: ["portionVolumeMl"] },
  ],
  values: {
    // The shipped kinetics' bindings (crystal-violet-rate-law.json, kinetics-initiation): 5 mL + 5 mL, a 3 mL portion.
    firstVolumeMl: 5,
    secondVolumeMl: 5,
    portionVolumeMl: 3,
  },
  settings: [
    { slot: "firstVolumeMl", label: "First solution measured", unit: "mL", min: 0,
      help: "The line the first solution is poured to in its cylinder; it must fit in the cylinder. The crystal violet fading uses 5 mL of crystal violet." },
    { slot: "secondVolumeMl", label: "Second solution measured", unit: "mL", min: 0,
      help: "The line the second solution is poured to in its own cylinder; the two together must fit in the tube. The crystal violet fading uses 5 mL of 0.200 M sodium hydroxide." },
    { slot: "portionVolumeMl", label: "Portion read", unit: "mL", min: 0,
      help: "How much of the reacting mixture goes into the cuvette; it must fit in the cuvette. The crystal violet fading uses 3 mL." },
  ],
  needs: [],
  results: [
    { name: "first-volume", kind: "measurement", unit: "mL", label: "the first solution's volume", actionId: "measure-first" },
    { name: "second-volume", kind: "measurement", unit: "mL", label: "the second solution's volume", actionId: "measure-second" },
    { name: "portion-volume", kind: "measurement", unit: "mL", label: "the portion's volume", actionId: "draw-portion" },
  ],
  handsOn: { receives: PHOTOMETER, passes: CUVETTE },
  presets: [{
    // The composable twin: the blanking part before it places the spectrophotometer.
    id: "timed-reaction-3d",
    composable: true,
    choices: { dropSteps: STAND_INS },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "timed-reaction-3d")];
