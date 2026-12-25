import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique } from "../common.mjs";

/**
 * Precipitate in Portions and Test for Completeness, a generic part (stage S04, 2026-11-10;
 * `proposals/C3D_GENERIC_PARTS_DESIGN.md`). Its title was "Hard-Water Calcium Carbonate Precipitation" until Emil's
 * answers of 2026-12-15 (S12 1): the part precipitates whatever its words and materials name. Before, the practice version (PACK2_ATOMIZATION.md, "Precipitation";
 * decisions 6 and 7) and its twin were written for one bench.
 *
 * The sample is already in the beaker. The rod stands in it; the reagent goes in three portions while the rod
 * stirs, the first followed by the observation; the mixture is stirred two more minutes (PR-15, on the fast step
 * clock); the rod is rinsed back into the beaker, so the solid on it is not lost, and comes out (decided 2026-10-06
 * in the Pack 2 fidelity review); the precipitate settles; one drop of reagent from a dropping pipette on the clear
 * liquid shows no new cloudiness.
 *
 * The reagent is a working portion in a beaker, so the pipette never enters a stock bottle (the teacher's rule of
 * 2026-09-26). The precipitate's mass stays a teacher setting, the model's value, never a measurement.
 *
 * Student text that names equipment or a material is written with placeholders (`{{item.x}}`, `{{noun.x}}`,
 * `{{word.x}}`, `{{material.x}}`); with the sheet's defaults it is the text that shipped.
 */
const sampleLiquid = { label: "Hard water sample", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const reagentSolution = { label: "Sodium carbonate solution", kind: "solution", visualState: "clear-solution", solutes: [] };
const rinseWater = { label: "Deionized water", kind: "liquid", visualState: "clear-liquid", solutes: [] };
/** The runtime's own default for a precipitate (`src/runtime/reducer.ts`), so the shipped steps do not name it. */
const product = { substance: "Calcium carbonate", soluteId: "calcium-carbonate" };

const liquid = (material, volumeMl) => ({
  kind: material.kind,
  label: material.label,
  volumeMl,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: material.visualState,
});

const VESSEL = "beaker-250ml-1";
const REAGENT = "reagent-beaker-1";
const ROD = "stirring-rod-1";
const PIPETTE = "beral-pipette-1";
const BOTTLE = "wash-bottle-1";

const ROD_GATE = {
  requiredAttachmentState: "attached",
  attachmentParentDefinitionId: "beaker-250ml",
  attachmentChildDefinitionId: "stirring-rod",
  attachmentSnapZoneId: "beaker-250ml-stirring-rod-rest",
  attachmentParentInstanceId: VESSEL,
  attachmentChildInstanceId: ROD,
};

const equipment = [
  item(VESSEL, "beaker-250ml", "Sample beaker", liquid(sampleLiquid, "{{config.sampleVolumeMl}}"), "workbench"),
  // The working beaker is labelled with what it holds.
  item(REAGENT, "beaker-150ml", "{{material.reagentSolution}}", liquid(reagentSolution, "{{config.reagentStockVolumeMl}}"), "workbench"),
  item(ROD, "stirring-rod", "Stirring rod"),
  item(PIPETTE, "beral-pipette", "Dropping pipette"),
  item(BOTTLE, "wash-bottle", "Wash bottle", liquid(rinseWater, 500)),
];

const portion = (index, label, success) => action(`add-reagent-portion-${index}`, "precipitate", label, {
  sourceDefinitionId: "beaker-150ml",
  sourceInstanceId: REAGENT,
  targetDefinitionId: "beaker-250ml",
  targetInstanceId: VESSEL,
  portionIndex: index,
  portionCount: 3,
  reagentVolumeMl: "{{config.reagentVolumeMl}}",
  precipitateMassG: "{{config.precipitateMassG}}",
  ...ROD_GATE,
}, {
  atomId: "atom.precipitate.add-reagent-in-portions",
  interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "beaker-250ml" },
  roles: { "precipitating-reagent-source": "beaker-150ml", "precipitation-vessel": "beaker-250ml", "stirring-device": "stirring-rod" },
  success,
});

const actions = [
  action("place-stirring-rod", "place", `Stand the {{item.${ROD}}} in the {{noun.${VESSEL}}}`, {
    equipmentDefinitionId: "stirring-rod",
    equipmentInstanceId: ROD,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: VESSEL,
    location: "snapZone",
    snapZoneId: "beaker-250ml-stirring-rod-rest",
  }, { atomId: "atom.place.stirring-rod-in-vessel", roles: { "stirring-device": "stirring-rod", "precipitation-vessel": "beaker-250ml" },
    success: `The {{noun.${ROD}}} stands in the {{noun.${VESSEL}}}.` }),
  portion(1, "Add the first portion while stirring", "The first portion is in: a {{word.colour}} precipitate forms."),
  action("observe-precipitate", "observe", "Record what you see", {
    note: "{{config.precipitateObservation}}",
    tag: "precipitate-observation",
  }, { evidence: ["observe", "notebook"], success: "Observation recorded." }),
  portion(2, "Add the second portion while stirring", "The second portion is in; the precipitate grows."),
  portion(3, "Add the last portion while stirring", "All the reagent is in."),
  action("stir-two-minutes", "mix", "Keep stirring for two more minutes", {
    benchOperation: "stir",
    vesselInstanceId: VESSEL,
    vesselDefinitionId: "beaker-250ml",
    stirMinutes: 2,
    tag: "stirred-two-more-minutes",
    ...ROD_GATE,
  }, {
    atomId: "atom.mix.stir-with-rod",
    interaction: { type: "recordNotebook", valueParameter: "note" },
    roles: { "precipitation-vessel": "beaker-250ml", "stirring-device": "stirring-rod" },
    success: "Stirred for two more minutes.",
  }),
  action("rinse-stirring-rod", "rinse", `Rinse the {{noun.${ROD}}} into the {{noun.${VESSEL}}}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: BOTTLE,
    targetDefinitionId: "stirring-rod",
    targetInstanceId: ROD,
    washingsReceiverInstanceId: VESSEL,
    washingsReceiverDefinitionId: "beaker-250ml",
    rinseType: "quantitative-transfer",
    tag: "stirring-rod-rinsed",
  }, {
    atomId: "atom.rinse.stirring-rod-into-vessel",
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "stirring-rod" },
    roles: { "rinse-water-source": "wash-bottle", "stirring-device": "stirring-rod", "receiving-vessel": "beaker-250ml" },
    success: `The solid on the {{noun.${ROD}}} is washed back into the {{noun.${VESSEL}}}.`,
  }),
  action("remove-stirring-rod", "place", `Lift the {{item.${ROD}}} out`, {
    equipmentDefinitionId: "stirring-rod",
    equipmentInstanceId: ROD,
    location: "workbench",
  }, { atomId: "atom.place.remove-stirring-rod", roles: { "stirring-device": "stirring-rod", "precipitation-vessel": "beaker-250ml" },
    success: `The {{noun.${ROD}}} is on the bench.` }),
  action("settle-precipitate", "settle", "Let the precipitate settle", {
    benchOperation: "settle-precipitate",
    vesselInstanceId: VESSEL,
    vesselDefinitionId: "beaker-250ml",
    settleMinutes: 2,
    tag: "precipitate-settled",
  }, {
    atomId: "atom.settle.let-precipitate-settle",
    interaction: { type: "recordNotebook", valueParameter: "note" },
    roles: { "precipitation-vessel": "beaker-250ml" },
    success: "The solid has settled; the liquid above it is clear.",
  }),
  action("fill-dropping-pipette", "transfer", `Fill the {{item.${PIPETTE}}} with reagent`, {
    sourceDefinitionId: "beaker-150ml",
    sourceInstanceId: REAGENT,
    targetDefinitionId: "beral-pipette",
    targetInstanceId: PIPETTE,
    volumeMl: 1,
  }, {
    atomId: "atom.transfer.draw-into-transfer-pipette",
    roles: { "pipette-liquid-source": "beaker-150ml", "transfer-pipette": "beral-pipette" },
    success: `The {{noun.${PIPETTE}}} holds a little reagent.`,
  }),
  action("drop-test", "observe", "Add one drop and look", {
    benchOperation: "precipitation-drop-test",
    sourceDefinitionId: "beral-pipette",
    sourceInstanceId: PIPETTE,
    vesselInstanceId: VESSEL,
    vesselDefinitionId: "beaker-250ml",
    note: "{{config.completenessObservation}}",
    tag: "precipitation-complete-test",
  }, {
    atomId: "atom.observe.complete-precipitation-test",
    evidence: ["observe", "notebook"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    roles: { "transfer-pipette": "beral-pipette", "precipitation-vessel": "beaker-250ml" },
    success: "Observation recorded.",
  }),
];

const nodes = [
  node("place-stirring-rod", `Stand the {{noun.${ROD}}} in the {{noun.${VESSEL}}}`,
    `Stand the glass {{item.${ROD}}} in the {{noun.${VESSEL}}} of {{word.sample}}, ready to stir.`),
  node("add-reagent-portion-1", "Add the first portion (1 of 3)",
    `Pour a third of the {{config.reagentVolumeMl}} mL of {{word.reagent}} into the {{noun.${VESSEL}}} while you stir with the {{noun.${ROD}}}.`),
  node("observe-precipitate", "Record what you see", "Look at the mixture and record what forms.", { action: "observe-precipitate" }, "observation"),
  node("add-reagent-portion-2", "Add the second portion (2 of 3)", "Pour the next third in while you stir."),
  node("add-reagent-portion-3", "Add the last portion (3 of 3)",
    `Pour in the last third while you stir. Keep what is left in the working {{noun.${REAGENT}}} for the test at the end.`),
  node("stir-two-minutes", "Keep stirring", "Keep stirring the mixture for another couple of minutes.", { notebookTag: "stirred-two-more-minutes" }),
  node("rinse-stirring-rod", `Rinse the {{noun.${ROD}}}`,
    `Lift the {{noun.${ROD}}} a little and rinse it down into the {{noun.${VESSEL}}} with a squirt from the {{item.${BOTTLE}}}, so the solid on it stays in the {{noun.${VESSEL}}}.`,
    { notebookTag: "stirring-rod-rinsed" }),
  node("remove-stirring-rod", `Lift the {{noun.${ROD}}} out`, `Lift the rinsed {{noun.${ROD}}} out and lay it on the bench.`),
  node("settle-precipitate", "Let it settle",
    `Leave the {{noun.${VESSEL}}} still until the {{word.colour}} solid has settled and the liquid above it is clear.`,
    { notebookTag: "precipitate-settled" }),
  node("fill-dropping-pipette", `Fill a {{item.${PIPETTE}}}`, `Draw a little of the {{word.reagent}} into the {{item.${PIPETTE}}}.`),
  node("drop-test", "Test that it is complete",
    "Add one drop of the solution to the clear liquid above the solid and look closely. No new cloudiness means all the {{word.analyte}} has precipitated.",
    { notebookTag: "precipitation-complete-test" }),
];

const template = technique({
  id: "hard-water-precipitation-practice",
  title: "{{word.title}}",
  learningGoal: "Precipitate the {{word.analyte}} in a {{word.sample}} completely: add the {{word.reagentName}} in portions while stirring, then test that no more precipitate forms.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "sampleVolumeMl", valueType: "number", required: true, defaultValue: 20 },
    { id: "reagentStockVolumeMl", valueType: "number", required: true, defaultValue: 50 },
    { id: "reagentVolumeMl", valueType: "number", required: true },
    { id: "precipitateMassG", valueType: "number", required: true },
    { id: "precipitateObservation", valueType: "string", required: true },
    { id: "completenessObservation", valueType: "string", required: true },
  ],
  evidenceOutputs: [
    { id: "precipitate-observation", kind: "notebook", actionId: "observe-precipitate", referenceId: "precipitate-observation" },
    { id: "precipitation-complete-test", kind: "notebook", actionId: "drop-test", referenceId: "precipitation-complete-test" },
  ],
  successActionId: "add-reagent-portion-3",
  tags: ["hard-water", "precipitation"],
  legacyActionEffects: [evidenceEffect("observe-precipitate")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "precipitation",
  techniqueId: "hard-water-precipitation-practice",
  description: "Add a reagent in portions while stirring, then test that precipitation is complete.",
  family: "gravimetry",
  jobs: [
    { itemId: VESSEL, label: "the beaker the precipitate forms in" },
    { itemId: REAGENT, label: "the working beaker of reagent" },
    { itemId: ROD, label: "what stirs the mixture" },
    { itemId: PIPETTE, label: "the pipette for the test drop" },
    { itemId: BOTTLE, label: "the bottle of rinse water" },
  ],
  words: [
    { id: "title", label: "the part's title", defaultValue: "Precipitate in Portions and Test for Completeness" },
    { id: "sample", label: "the sample, as the steps name it", defaultValue: "hard-water sample" },
    { id: "reagent", label: "the reagent, as the steps name it", defaultValue: "sodium carbonate solution" },
    { id: "reagentName", label: "the reagent in a word", defaultValue: "carbonate" },
    { id: "analyte", label: "what the reagent takes out of the sample", defaultValue: "calcium" },
    { id: "colour", label: "the colour of the precipitate", defaultValue: "white" },
  ],
  materials: [
    { id: "sampleLiquid", label: "what the beaker starts with", type: "contents", accepts: ["liquid", "solution"], defaultValue: sampleLiquid, items: [VESSEL] },
    { id: "reagentSolution", label: "the reagent", type: "contents", accepts: ["solution", "liquid"], defaultValue: reagentSolution, items: [REAGENT] },
    { id: "rinseWater", label: "the rinse water", type: "contents", accepts: ["liquid"], defaultValue: rinseWater, items: [BOTTLE] },
    {
      id: "product", label: "the precipitate", type: "product", defaultValue: product,
      actions: ["add-reagent-portion-1", "add-reagent-portion-2", "add-reagent-portion-3"],
    },
  ],
  capacity: [{ itemId: VESSEL, slots: ["sampleVolumeMl", "reagentVolumeMl"] }],
  // The values the experiments' setup page offers first (experiments/intro-filtration-demo.json).
  values: {
    reagentVolumeMl: 20,
    precipitateMassG: 0.0075,
    precipitateObservation: "A white precipitate forms where the carbonate meets the sample.",
    completenessObservation: "No new cloudiness where the drop meets the clear liquid.",
  },
  // Labels and limits follow the experiments' setup fields that fill the slot (experiments/intro-filtration-demo.json), with
  // the reagent unnamed; a slot no experiment fills has no limits yet.
  settings: [
    { slot: "sampleVolumeMl", label: "The sample in the beaker", unit: "mL",
      help: "Only when the part is played alone; in an experiment the beaker holds the transferred sample." },
    { slot: "reagentStockVolumeMl", label: "The reagent in the working beaker", unit: "mL",
      help: "Only when the part is played alone; in an experiment the experiment's bench fills the working beaker." },
    { slot: "reagentVolumeMl", label: "Reagent added", unit: "mL", min: 3, max: 140, help: "Added in three equal portions while stirring." },
    { slot: "precipitateMassG", label: "Precipitate mass (the model's value)", unit: "g", min: 0.0001, max: 5,
      help: "The precipitate the sample gives. It is never shown to the student as a measurement." },
    { slot: "precipitateObservation", label: "Observation after the first portion" },
    { slot: "completenessObservation", label: "Observation at the drop test" },
  ],
  needs: [],
  // An experiment may work the precipitate's mass out from the amounts it holds for the part (stage S17, Emil's yes of
  // 2026-11-20, proposals/C3D_WORKED_OUT_MASS_DESIGN.md); a typed mass wins, and played alone the part keeps 0.0075 g.
  workedOut: { slot: "precipitateMassG", label: "worked out from the amounts above", product: "product", reagentVolume: "reagentVolumeMl" },
  results: [
    { name: "precipitate-observation", kind: "notebook", label: "the student's note on the precipitate", actionId: "observe-precipitate" },
    { name: "precipitation-complete-test", kind: "notebook", label: "the drop test's result", actionId: "drop-test" },
  ],
  handsOn: { receives: VESSEL, passes: VESSEL },
  presets: [{
    // The composable twin a 3D lab composes (D8 E0, 2026-10-10). It drops the sample and reagent volumes that only
    // fill the practice bench.
    id: "hard-water-precipitation-3d",
    composable: true,
    choices: { dropSlots: ["sampleVolumeMl", "reagentStockVolumeMl"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twin = applyPreset(built.part, built.sheet, "hard-water-precipitation-3d");
