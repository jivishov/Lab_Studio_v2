import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";

/**
 * Dissolve a Solid, a generic part (stage S19, the weighing and solutions pack, 2026-11-22). It is the step Hard-Water
 * Practice Preparation (`public/techniques/hard-water-practice-preparation.json`, which plays in 3D as it is and which
 * 2D keeps) does twice: a weighed solid dissolved in about 20 mL of water, stirred with a rod until none is left. The
 * rest of that technique is parts already: the two weighings are Weigh a Solid, and adding the carbonate in portions
 * while stirring is Precipitation. An experiment composes the practice from the three (the S19 evidence does).
 *
 * The original writes the dissolving as a second pour of water, with the rod named only in the instruction. With your
 * yes to C19 (2026-11-22), the shared validation accepts "stir" beside "swirl" as the way a solid is dissolved through
 * the step card, and the 3D player shows it: the rod standing in the beaker stirs, and the solid clears.
 *
 * As a part it receives the weighing boat, so Weigh a Solid can hand its boat on, as it does to Make a Solution. The
 * student:
 * 1. tips the weighed solid from the boat into the beaker and rinses the boat into it, so no grains are lost;
 * 2. measures about the stated volume of water in a cylinder (the original's "about 20 mL", within 1 mL) and pours it
 *    into the beaker;
 * 3. stands the rod in the beaker and stirs until the solid has dissolved, then records what the solution looks like;
 * 4. rinses the rod back into the beaker and lifts it out (as Precipitation does, decided 2026-10-06), so the rod is
 *    free for the next beaker and none of the solution on it is lost.
 *
 * The stir dissolves the solid the step names (`dissolveSoluteId`, the `soluteId` setting): the runtime refuses it when
 * the beaker holds none of that solid. Played alone the boat holds sodium carbonate, the original's first solid. A
 * sheet cannot yet offer a solid as a choice (its materials are liquids and solutions), so in an experiment whose bench
 * holds another solid, the setting and the `solid` wording name it: calcium chloride is `calcium-chloride`, its id in
 * the bench's contents and in `src/studio3d/chemistry/substances.json`.
 *
 * The rod's two steps are the registry's `atom.place.stirring-rod-in-vessel` and `atom.place.remove-stirring-rod`, which
 * Precipitation uses. Both name the beaker's role "precipitation vessel", though nothing precipitates here; the role's
 * kinds are the beakers and flasks a rod stands in, so the part reuses them rather than add a role.
 *
 * The steps are `dissolvingPart` (S19, the brass pack, 2026-11-26), so Dissolve a Metal in Acid
 * (`dissolvingInAcid.mjs`) makes the same steps with its own solid, liquid and bottle, and with what the dissolved
 * metal becomes: its name and its look (C46). This part takes the factory's defaults, unchanged.
 */
const VESSEL = "beaker-250ml-1";
const BOAT = "weigh-boat-1";
const WATER = "water-bottle-1";
const CYLINDER = "graduated-cylinder-1";
const ROD = "stirring-rod-1";
const WASH = "wash-bottle-1";

const distilledWater = { label: "Distilled water", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const rinseWater = { label: "Deionized water", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const liquid = (material, volumeMl) => ({
  ...emptyContents(), kind: material.kind, label: material.label, volumeMl, wetState: "wet", visualState: material.visualState,
});
// Played alone: the original's first solid, sodium carbonate, drawn as powder, in the amount the boat's slot sets.
const sodiumCarbonate = {
  ...emptyContents(),
  kind: "solid",
  label: "Sodium carbonate",
  massG: "{{config.soluteMassG}}",
  solutes: [{ id: "sodium-carbonate", label: "Sodium carbonate", amount: "{{config.soluteMassG}}", unit: "g" }],
  visualState: "powder",
};

/**
 * The part, made from a variant: Dissolve a Solid with no variant. `solid` is the boat's contents played alone;
 * `solvent` is the liquid in the bottle of kind `bottleKind`, named `solventNoun` in the Studio and `solventWord` in
 * the steps; `solution`, when given, is what the dissolved solid becomes, `{ label, look }`, two settings with these
 * defaults.
 */
export const dissolvingPart = ({
  partId = "dissolving",
  techniqueId = "dissolving-practice",
  presetId = "dissolving-3d",
  title = "Dissolve a Solid",
  learningGoal = "Dissolve a weighed solid in a measured portion of water: tip it into a beaker and rinse it in, add the water, and stir until none is left.",
  description = "Tip a weighed solid into a beaker, add a measured portion of water, and stir until it dissolves.",
  tags = ["solution", "dissolving"],
  solid = sodiumCarbonate,
  bottleKind = "distilled-water-bottle",
  solvent = distilledWater,
  solventNoun = "water",
  solidWord = "sodium carbonate",
  solventWord = "water",
  bottleExcludes = [
    printedLabel("propanol-bottle", "2-Propanol"),
    ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"),
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    tooSmall("dropper-bottle", 30, "the water bottle starts with 100 mL"),
  ],
  cylinderExcludes = [{ kind: "graduated-cylinder-10ml", reason: "it holds 10 mL, and the student measures about 20 mL in one go" }],
  values = {
    // The original's figures: 2.037 g of sodium carbonate in about 20 mL of distilled water
    // (public/techniques/hard-water-practice-preparation.json, "add-sodium-carbonate" and "measure-water-for-sodium").
    soluteMassG: 2.037,
    soluteId: "sodium-carbonate",
    solventVolumeMl: 20,
    // The original records "a clear dissolved solution after stirring" ("observe-sodium-solution").
    solutionObservation: "Clear, with no solid left",
  },
  solution,
} = {}) => {
const equipment = [
  item(VESSEL, "beaker-250ml", "Beaker"),
  item(BOAT, "weigh-boat", "Weighing boat", solid),
  // 100 mL, so the water fits every bottle the job may be, the volumetric flask the smallest.
  item(WATER, bottleKind, "{{material.water}}", liquid(solvent, 100)),
  item(CYLINDER, "graduated-cylinder-25ml", "25 mL graduated cylinder"),
  item(ROD, "stirring-rod", "Stirring rod"),
  item(WASH, "wash-bottle", "Wash bottle", liquid(rinseWater, 500)),
];

// The steps made while the rod stands in the beaker.
const ROD_GATE = {
  requiredAttachmentState: "attached",
  attachmentParentDefinitionId: "beaker-250ml",
  attachmentChildDefinitionId: "stirring-rod",
  attachmentSnapZoneId: "beaker-250ml-stirring-rod-rest",
  attachmentParentInstanceId: VESSEL,
  attachmentChildInstanceId: ROD,
};

const actions = [
  {
    ...action("tip-solid", "transfer", `Tip the {{word.solid}} into the {{noun.${VESSEL}}}`, {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: "beaker-250ml",
      targetInstanceId: VESSEL,
    }, {
      atomId: "atom.transfer.weighed-sample-to-vessel",
      interaction: { type: "pourInto", sourceDefinitionId: "weigh-boat", targetDefinitionId: "beaker-250ml" },
      roles: { "weighed-sample-source": "weigh-boat", "receiving-vessel": "beaker-250ml" },
      success: `The {{word.solid}} is in the {{noun.${VESSEL}}}.`,
    }),
    solidTransfer: { mode: "whole-remaining", destinationRepresentation: "physical", requireNonEmptySource: true },
  },
  action("rinse-boat", "rinse", `Rinse the {{noun.${BOAT}}} into the {{noun.${VESSEL}}}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: WASH,
    targetDefinitionId: "weigh-boat",
    targetInstanceId: BOAT,
    washingsReceiverInstanceId: VESSEL,
    washingsReceiverDefinitionId: "beaker-250ml",
    rinseType: "quantitative-transfer",
    rinsePortions: 3,
    tag: "boat-rinsed-into-beaker",
  }, {
    atomId: "atom.rinse.quantitative-transfer",
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "weigh-boat" },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": "weigh-boat", "receiving-vessel": "beaker-250ml" },
    success: `The {{noun.${BOAT}}} is rinsed into the {{noun.${VESSEL}}}.`,
  }),
  // The original's measured pour, as it plays in 3D: about the volume, within 1 mL.
  action("measure-water", "measureVolume", "Measure the {{word.solvent}}", {
    sourceDefinitionId: bottleKind,
    sourceInstanceId: WATER,
    targetDefinitionId: "graduated-cylinder-25ml",
    targetInstanceId: CYLINDER,
    measurementId: "solvent-volume",
    volumeMl: "{{config.solventVolumeMl}}",
    tolerance: 1,
  }, {
    atomId: "atom.measure.variable-volume",
    interaction: { type: "pourInto", sourceDefinitionId: bottleKind, targetDefinitionId: "graduated-cylinder-25ml", valueParameter: "volumeMl" },
    roles: { "variable-volume-measuring-device": "graduated-cylinder-25ml", "liquid-source": bottleKind },
    success: `The {{word.solvent}} is measured in the {{noun.${CYLINDER}}}.`,
  }),
  action("add-water", "transfer", `Pour the {{word.solvent}} into the {{noun.${VESSEL}}}`, {
    sourceDefinitionId: "graduated-cylinder-25ml",
    sourceInstanceId: CYLINDER,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: VESSEL,
    volumeMl: "{{config.solventVolumeMl}}",
  }, {
    atomId: "atom.transfer.measured-liquid",
    interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-25ml", targetDefinitionId: "beaker-250ml", valueParameter: "volumeMl" },
    roles: { "measured-solvent-source": "graduated-cylinder-25ml", "receiving-vessel": "beaker-250ml" },
    success: `The {{word.solvent}} is in the {{noun.${VESSEL}}} with the {{word.solid}}.`,
  }),
  action("place-stirring-rod", "place", `Stand the {{item.${ROD}}} in the {{noun.${VESSEL}}}`, {
    equipmentDefinitionId: "stirring-rod",
    equipmentInstanceId: ROD,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: VESSEL,
    location: "snapZone",
    snapZoneId: "beaker-250ml-stirring-rod-rest",
  }, { atomId: "atom.place.stirring-rod-in-vessel", roles: { "stirring-device": "stirring-rod", "precipitation-vessel": "beaker-250ml" },
    success: `The {{noun.${ROD}}} stands in the {{noun.${VESSEL}}}.` }),
  action("stir-to-dissolve", "dissolve", "Stir until the {{word.solid}} dissolves", {
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: VESSEL,
    mixOperation: "stir",
    dissolveSoluteId: "{{config.soluteId}}",
    ...(solution ? { solutionLabel: "{{config.solutionLabel}}", visualState: "{{config.solutionLook}}" } : {}),
    tag: "dissolved-by-stirring",
    ...ROD_GATE,
  }, {
    atomId: "atom.dissolve.solid-in-solvent",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "receiving-vessel": "beaker-250ml", "stirring-device": "stirring-rod" },
    success: "The {{word.solid}} has dissolved.",
  }),
  action("observe-solution", "observe", "Record what the solution looks like", {
    note: "{{config.solutionObservation}}",
    tag: "solution-observation",
  }, { evidence: ["observe", "notebook"], success: "Observation recorded." }),
  action("rinse-stirring-rod", "rinse", `Rinse the {{noun.${ROD}}} into the {{noun.${VESSEL}}}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: WASH,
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
    success: `The solution on the {{noun.${ROD}}} is washed back into the {{noun.${VESSEL}}}.`,
  }),
  action("remove-stirring-rod", "place", `Lift the {{item.${ROD}}} out`, {
    equipmentDefinitionId: "stirring-rod",
    equipmentInstanceId: ROD,
    location: "workbench",
  }, { atomId: "atom.place.remove-stirring-rod", roles: { "stirring-device": "stirring-rod", "precipitation-vessel": "beaker-250ml" },
    success: `The {{noun.${ROD}}} is on the bench.` }),
];

const nodes = [
  node("tip-solid", "Tip in the solid", `Tip all of the weighed {{word.solid}} from the {{item.${BOAT}}} into the clean {{noun.${VESSEL}}}.`),
  node("rinse-boat", "Rinse the boat",
    `Hold the {{noun.${BOAT}}} over the {{noun.${VESSEL}}} and rinse it with three small squirts from the {{item.${WASH}}}, so the last grains wash in.`,
    { notebookTag: "boat-rinsed-into-beaker" }),
  node("measure-water", "Measure the {{word.solvent}}",
    `Pour about {{config.solventVolumeMl}} mL of {{word.solvent}} from the {{item.${WATER}}} into the {{item.${CYLINDER}}}.`),
  node("add-water", "Add the {{word.solvent}}", `Pour the measured {{word.solvent}} from the {{noun.${CYLINDER}}} into the {{noun.${VESSEL}}}.`),
  node("place-stirring-rod", `Stand the {{noun.${ROD}}} in`, `Stand the glass {{item.${ROD}}} in the {{noun.${VESSEL}}}.`),
  node("stir-to-dissolve", "Stir to dissolve", `Stir with the {{noun.${ROD}}} until no {{word.solid}} is left.`,
    { notebookTag: "dissolved-by-stirring" }),
  node("observe-solution", "Record what you see", "Look at the solution and record what you see in your notebook.", { action: "observe-solution" }, "observation"),
  node("rinse-stirring-rod", `Rinse the {{noun.${ROD}}}`,
    `Lift the {{noun.${ROD}}} a little and rinse it down into the {{noun.${VESSEL}}} with a squirt from the {{item.${WASH}}}, so none of the solution on it is lost.`,
    { notebookTag: "stirring-rod-rinsed" }),
  node("remove-stirring-rod", `Lift the {{noun.${ROD}}} out`, `Lift the rinsed {{noun.${ROD}}} out and lay it on the bench.`),
];

const template = technique({
  id: techniqueId,
  title,
  learningGoal,
  equipment,
  actions,
  nodes,
  slots: [
    { id: "soluteMassG", valueType: "number", required: true },
    { id: "soluteId", valueType: "string", required: true },
    { id: "solventVolumeMl", valueType: "number", required: true },
    { id: "solutionObservation", valueType: "string", required: true },
    ...(solution ? [{ id: "solutionLabel", valueType: "string", required: true }, { id: "solutionLook", valueType: "string", required: true }] : []),
  ],
  evidenceOutputs: [
    { id: "dissolved-by-stirring", kind: "notebook", actionId: "stir-to-dissolve", referenceId: "dissolved-by-stirring" },
    { id: "solution-observation", kind: "notebook", actionId: "observe-solution", referenceId: "solution-observation" },
  ],
  successActionId: "observe-solution",
  tags,
  legacyActionEffects: [evidenceEffect("observe-solution")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: partId,
  techniqueId,
  description,
  family: "measurement",
  jobs: [
    { itemId: VESSEL, label: "the beaker the solid is dissolved in" },
    { itemId: BOAT, label: "the weighing boat holding the weighed solid" },
    {
      itemId: WATER,
      label: `the bottle the ${solventNoun} is measured from`,
      excludes: bottleExcludes,
    },
    {
      itemId: CYLINDER,
      label: `what measures the ${solventNoun}`,
      excludes: cylinderExcludes,
    },
    { itemId: ROD, label: "what stirs" },
    { itemId: WASH, label: "the wash bottle for rinsing" },
  ],
  words: [
    { id: "solid", label: "the solid, as the steps name it", defaultValue: solidWord },
    // S19 pack 7 (2026-11-26): Quick Ache Relief dissolves its sample in ethyl acetate.
    { id: "solvent", label: "the liquid the solid is dissolved in, as the steps name it", defaultValue: solventWord },
  ],
  materials: [
    { id: "water", label: `the ${solventNoun} the solid is dissolved in`, type: "contents", accepts: ["liquid"], defaultValue: solvent, items: [WATER] },
    { id: "rinseWater", label: "the rinse water", type: "contents", accepts: ["liquid"], defaultValue: rinseWater, items: [WASH] },
  ],
  capacity: [{ itemId: CYLINDER, slots: ["solventVolumeMl"] }, { itemId: VESSEL, slots: ["solventVolumeMl"] }],
  values: { ...values, ...(solution ? { solutionLabel: solution.label, solutionLook: solution.look } : {}) },
  settings: [
    { slot: "soluteMassG", label: "Solid in the weighing boat", unit: "g",
      help: "Only when the part is played alone; in an experiment the boat holds what was weighed." },
    { slot: "soluteId", label: "The solid the stir dissolves",
      help: "The substance's name as the bench's contents give it: sodium-carbonate, calcium-chloride. The beaker must hold it, or the stir is refused." },
    { slot: "solventVolumeMl", label: `${solventNoun[0].toUpperCase()}${solventNoun.slice(1)} to measure`, unit: "mL",
      help: "Measured to within 1 mL in the cylinder, then poured onto the solid." },
    { slot: "solutionObservation", label: "The solution's appearance", help: "What the student records once the solid has dissolved." },
    ...(solution ? [
      { slot: "solutionLabel", label: "The solution's name", help: "What the beaker's contents are called once the solid dissolves." },
      { slot: "solutionLook", label: "How the solution looks", help: "The registry's look for it, such as clear-solution or copper-blue-solution." },
    ] : []),
  ],
  needs: [],
  results: [
    { name: "solution-observation", kind: "notebook", label: "the student's note on the solution", actionId: "observe-solution" },
  ],
  handsOn: { receives: BOAT, passes: VESSEL },
  presets: [{
    // The composable twin a 3D lab composes: it drops the boat's mass, which only fills the practice bench.
    id: presetId,
    composable: true,
    choices: { dropSlots: ["soluteMassG"] },
  }],
});
return { part: built.part, sheet: built.sheet, twins: [applyPreset(built.part, built.sheet, presetId)] };
};

const built = dissolvingPart();

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
