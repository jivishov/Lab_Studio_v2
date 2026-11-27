import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique } from "../common.mjs";

/**
 * Transfer Liquid, a generic part (stage S04, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`). Before, the
 * practice version (PACK2_ATOMIZATION.md, "Transfer Liquid"; decision 2) and its twin were written for one bench.
 *
 * The cylinder starts holding the measured sample (in the labs, Measure Liquid Volume fills it first). The student
 * places the receiving vessel, pours the sample in and holds the cylinder over the vessel until it drains (one
 * step: the drain is drawn as part of the pour), rinses the cylinder into the vessel with three squirts, and records
 * the observation. The pour takes all the cylinder holds (D8, 2026-10-10): in a lab that is the volume measured,
 * within the line's tolerance.
 *
 * Student text that names equipment or the sample is written with placeholders (`{{item.x}}`, `{{noun.x}}`,
 * `{{word.x}}`); with the sheet's defaults it is the text that shipped.
 */
const sampleLiquid = { label: "Hard water sample", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const rinseWater = { label: "Deionized water", kind: "liquid", visualState: "clear-liquid", solutes: [] };

const liquid = (material, volumeMl) => ({
  kind: material.kind,
  label: material.label,
  volumeMl,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: material.visualState,
});

const CYLINDER = "graduated-cylinder-1";
const BEAKER = "beaker-250ml-1";

const equipment = [
  item(CYLINDER, "graduated-cylinder", "Graduated cylinder", liquid(sampleLiquid, "{{config.transferVolumeMl}}"), "workbench"),
  item(BEAKER, "beaker-250ml", "250 mL beaker"),
  item("wash-bottle-1", "wash-bottle", "Wash bottle", liquid(rinseWater, 500)),
];

const actions = [
  action("place-beaker", "place", `Place the {{item.${BEAKER}}}`, {
    equipmentDefinitionId: "beaker-250ml",
    equipmentInstanceId: BEAKER,
    location: "workbench",
  }, { atomId: "atom.place.precipitation-vessel", roles: { "precipitation-vessel": "beaker-250ml" }, success: `The {{noun.${BEAKER}}} is on the bench.` }),
  action("transfer-sample", "transfer", `Pour the {{word.sample}} into the {{noun.${BEAKER}}}`, {
    sourceDefinitionId: "graduated-cylinder",
    sourceInstanceId: CYLINDER,
    targetDefinitionId: "beaker-250ml",
    targetInstanceId: BEAKER,
    drainMeasuringVessel: true,
  }, {
    atomId: "atom.transfer.measured-liquid-to-precipitation-vessel",
    // With no volume the default callout would read "pour the requested volume"; all of it is poured.
    interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder", targetDefinitionId: "beaker-250ml" },
    roles: { "measured-solvent-source": "graduated-cylinder", "precipitation-vessel": "beaker-250ml" },
    success: `The {{word.sample}} is in the {{noun.${BEAKER}}}; the {{noun.${CYLINDER}}} has drained.`,
  }),
  action("rinse-cylinder-into-beaker", "rinse", `Rinse the {{noun.${CYLINDER}}} into the {{noun.${BEAKER}}}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: "wash-bottle-1",
    targetDefinitionId: "graduated-cylinder",
    targetInstanceId: CYLINDER,
    washingsReceiverInstanceId: BEAKER,
    washingsReceiverDefinitionId: "beaker-250ml",
    rinseType: "quantitative-transfer",
    rinsePortions: 3,
    tag: "cylinder-rinsed-into-beaker",
  }, {
    atomId: "atom.rinse.quantitative-transfer",
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "graduated-cylinder" },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": "graduated-cylinder", "receiving-vessel": "beaker-250ml" },
    success: `The {{noun.${CYLINDER}}} is rinsed into the {{noun.${BEAKER}}}.`,
  }),
  action("observe-transfer", "observe", "Record the transfer observation", {
    note: "{{config.transferObservation}}",
    tag: "transfer-observation",
  }, { evidence: ["observe", "notebook"], success: "Observation recorded." }),
];

const nodes = [
  node("place-beaker", `Place the {{noun.${BEAKER}}}`, `Place the clean {{item.${BEAKER}}} on the bench.`),
  node("transfer-sample", "Pour in the {{word.sample}}",
    `Pour the measured {{word.sample}} from the {{item.${CYLINDER}}} into the {{noun.${BEAKER}}}, then hold the {{noun.${CYLINDER}}} upside down over the {{noun.${BEAKER}}} for a few seconds so it drains.`),
  node("rinse-cylinder-into-beaker", `Rinse the {{noun.${CYLINDER}}}`,
    `Rinse the inside of the {{noun.${CYLINDER}}} into the {{noun.${BEAKER}}} with three small squirts from the {{item.wash-bottle-1}}, so the {{word.sample}} left on its walls goes in too.`,
    { notebookTag: "cylinder-rinsed-into-beaker" }),
  node("observe-transfer", "Record the observation", `Record what you see in the {{noun.${BEAKER}}}.`, { action: "observe-transfer" }, "observation"),
];

const template = technique({
  id: "transfer-practice",
  title: "Transfer Liquid",
  learningGoal: `Move a measured liquid {{word.sample}} completely into a {{noun.${BEAKER}}}: pour, drain and rinse the measuring {{noun.${CYLINDER}}}.`,
  equipment,
  actions,
  nodes,
  slots: [
    { id: "transferVolumeMl", valueType: "number", required: true, defaultValue: 20 },
    { id: "transferObservation", valueType: "string", required: true },
  ],
  evidenceOutputs: [{ id: "transfer-observation", kind: "notebook", actionId: "observe-transfer", referenceId: "transfer-observation" }],
  successActionId: "transfer-sample",
  tags: ["transfer"],
  legacyActionEffects: [evidenceEffect("observe-transfer")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "transfer",
  techniqueId: "transfer-practice",
  description: "Pour a measured sample into a beaker, let the cylinder drain, and rinse it in.",
  family: "measurement",
  jobs: [
    { itemId: CYLINDER, label: "the measuring cylinder the sample is poured from" },
    { itemId: BEAKER, label: "the vessel the sample is poured into" },
    { itemId: "wash-bottle-1", label: "the bottle of rinse water" },
  ],
  words: [{ id: "sample", label: "what is poured, as the steps name it", defaultValue: "sample" }],
  materials: [
    { id: "sampleLiquid", label: "what the cylinder holds", type: "contents", accepts: ["liquid", "solution"], defaultValue: sampleLiquid, items: [CYLINDER] },
    { id: "rinseWater", label: "the rinse water", type: "contents", accepts: ["liquid"], defaultValue: rinseWater, items: ["wash-bottle-1"] },
  ],
  // The cylinder starts holding the sample, so a smaller cylinder is warned of too (the fidelity review of S00-S20, H3).
  capacity: [{ itemId: CYLINDER, slots: ["transferVolumeMl"] }, { itemId: BEAKER, slots: ["transferVolumeMl"] }],
  // The observation the experiments' setup page offers first (experiments/intro-filtration-demo.json).
  values: { transferObservation: "The sample is clear and colourless, and none was spilled." },
  // Labels and limits follow the experiments' setup fields that fill the slot (experiments/intro-filtration-demo.json); a
  // slot no experiment fills has no limits yet.
  settings: [
    { slot: "transferVolumeMl", label: "The sample in the cylinder", unit: "mL",
      help: "Only when the part is played alone; in an experiment the cylinder holds what was measured." },
    { slot: "transferObservation", label: "Observation after the transfer" },
  ],
  needs: [],
  results: [{ name: "transfer-observation", kind: "notebook", label: "the student's note on the transfer", actionId: "observe-transfer" }],
  handsOn: { receives: CYLINDER, passes: BEAKER },
  presets: [{
    // The composable twin a 3D lab composes (D8 E0, 2026-10-10). It drops the sample volume, which only fills the
    // practice bench: in a lab, the cylinder holds what Measure Liquid Volume measured. That is the 25 mL cylinder,
    // the smallest that holds the sample, so the dropping pipette reaches its liquid to draw back an overshoot (you,
    // 2026-10-10); the practice version keeps the 100 mL one. Its label stays "Graduated cylinder", as shipped.
    id: "transfer-3d",
    composable: true,
    choices: { items: { [CYLINDER]: "graduated-cylinder-25ml" }, dropSlots: ["transferVolumeMl"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twin = applyPreset(built.part, built.sheet, "transfer-3d");
