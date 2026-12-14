import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";

/**
 * Weigh a Solid, a generic part (stage S19, the weighing and solutions pack, 2026-11-22). Pack 1's original
 * (`public/techniques/weighing.json`, which plays in 3D as it is and which 2D keeps) weighs onto a watch glass.
 * Here the solid is weighed onto a weighing boat, so the boat can be handed on to Make a Solution, whose boat job
 * takes nothing else. The student:
 * 1. puts the balance on the bench;
 * 2. sets the empty boat on the pan and zeroes the balance with it there (TARE);
 * 3. taps about the planned mass of the solid onto the boat with the spatula (`solidMassG`, a plan, not a
 *    measurement: the balance gives the recorded mass);
 * 4. reads the display, which shows the solid alone, and records it.
 *
 * The boat's empty mass is the one approved for its model (1.5 g, `tools/blender/equipment/weigh_boat.py`), so the
 * part needs no setting for it, as the original's watch glass did. The step that loads the solid is
 * `atom.transfer.load-solid-onto-weighing-support`, the atom Brass Spectrophotometry uses, because the original's
 * `atom.transfer.solid-portion` names a receiving vessel and that role does not list the boat.
 *
 * Student text that names the solid is written with a placeholder (`{{word.solid}}`). The solid itself is the
 * stock container's contents: in an experiment the experiment's bench fills it, so the solid weighed is whatever
 * the bench holds there, and the word should name it.
 */
export const BALANCE = "analytical-balance-1";
export const BOAT = "weigh-boat-1";
export const STOCK = "reagent-bottle-1";
export const SPATULA = "spatula-1";

// The original's stock: sodium carbonate, drawn as powder, in the amount the stock slot sets.
const stock = {
  ...emptyContents(),
  kind: "solid",
  label: "Sodium carbonate",
  massG: "{{config.reagentStockMassG}}",
  solutes: [{ id: "sodium-carbonate", label: "Sodium carbonate", amount: "{{config.reagentStockMassG}}", unit: "g" }],
  visualState: "powder",
};

const equipment = [
  item(BALANCE, "analytical-balance", "Analytical balance"),
  item(BOAT, "weigh-boat", "Weighing boat"),
  item(STOCK, "reagent-bottle", "Reagent bottle", stock),
  item(SPATULA, "spatula", "Spatula"),
];

const done = (id, actionId, label) => ({ id, type: "actionEvidence", label, actionId });

/**
 * The six weighing steps, each `[action, node]`, for a part that weighs its own solid before it uses it (S24-parts-1:
 * Standardize a Titrant against a Weighed Solid). Its items are this part's, by the same ids; its solid is named
 * `{{word.solid}}` and its planned mass is the `solidMassG` slot, so that part declares both.
 */
export const weighingSteps = () => actions.map((entry, index) => structuredClone([entry, nodes[index]]));

const actions = [
  action("place-balance", "place", "Put the balance on the bench", {
    equipmentDefinitionId: "analytical-balance",
    equipmentInstanceId: BALANCE,
    location: "workbench",
  }, { atomId: "atom.place.balance-instrument", roles: { "balance-instrument": "analytical-balance" }, success: "The balance is on the bench." }),
  action("place-boat", "place", "Set the weighing boat on the balance pan", {
    equipmentDefinitionId: "weigh-boat",
    equipmentInstanceId: BOAT,
    targetDefinitionId: "analytical-balance",
    targetInstanceId: BALANCE,
    location: "snapZone",
    snapZoneId: "analytical-balance-pan",
  }, {
    atomId: "atom.place.weighed-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "weigh-boat", targetDefinitionId: "analytical-balance", snapZoneId: "analytical-balance-pan" },
    roles: { "weighed-vessel": "weigh-boat" },
    success: "The weighing boat is on the balance pan.",
  }),
  action("tare-with-boat", "observe", "Zero the balance with the boat on the pan", {
    sourceInstanceId: BOAT,
    sourceDefinitionId: "weigh-boat",
    instrumentInstanceId: BALANCE,
    instrumentDefinitionId: "analytical-balance",
    balanceOperation: "zero",
    tag: "balance-zeroed-with-boat",
    note: "The balance was zeroed with the empty weighing boat on the pan.",
  }, {
    prerequisites: [done("boat-on-pan-before-zero", "place-boat", "The weighing boat is on the balance pan")],
    atomId: "atom.observe.zero-balance",
    evidence: [],
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "balance-instrument": "analytical-balance", "weighed-vessel": "weigh-boat" },
    success: "The balance reads zero with the empty boat on the pan.",
  }),
  action("add-solid", "transfer", "Tap the {{word.solid}} onto the boat", {
    sourceDefinitionId: "reagent-bottle",
    sourceInstanceId: STOCK,
    targetDefinitionId: "weigh-boat",
    targetInstanceId: BOAT,
    massG: "{{config.solidMassG}}",
    massIsPlanTargetNotMeasurement: true,
  }, {
    prerequisites: [done("balance-zeroed-before-transfer", "tare-with-boat", "The balance was zeroed with the empty boat")],
    atomId: "atom.transfer.load-solid-onto-weighing-support",
    interaction: { type: "pourInto", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "weigh-boat" },
    roles: { "solid-reagent-source": "reagent-bottle", "weighed-vessel": "weigh-boat", "solid-transfer-tool": "spatula" },
    success: "The {{word.solid}} is on the boat, ready to weigh.",
  }),
  {
    ...action("read-mass", "weigh", "Read the mass of the {{word.solid}}", {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: "analytical-balance",
      targetInstanceId: BALANCE,
      instrumentDefinitionId: "analytical-balance",
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: "Balance display for the {{word.solid}} on the boat (g)",
      inputMin: 0,
      inputMinExclusive: true,
      // The analytical balance reads to 0.1 mg, as Pack 2's weighings do (the fidelity review of S00-S20, 2026-11-27).
      inputStep: 0.0001,
      inputRequired: true,
      unit: "g",
    }, {
      prerequisites: [done("solid-on-boat", "add-solid", "The solid is on the boat")],
      atomId: "atom.weigh.vessel-supported-balance-display",
      evidence: ["weigh", "measurement"],
      interaction: { type: "readInstrument", sourceDefinitionId: "weigh-boat", targetDefinitionId: "analytical-balance", stationId: "analytical-balance" },
      roles: { "balance-instrument": "analytical-balance", "weighed-vessel": "weigh-boat" },
      success: "Reading taken.",
    }),
    mass: { source: "action-input", outputMeasurementId: "solid-mass", continuity: { version: 1, quantityKind: "balance-display", measuredSupportInstanceId: BOAT } },
  },
  action("record-mass", "record", "Record the mass", {
    measurementId: "solid-mass",
    label: "Solid mass",
    unit: "g",
    copyExistingMeasurementOnly: true,
  }, { evidence: ["record", "notebook"], interaction: { type: "recordNotebook", valueParameter: "measurementId" }, success: "Mass recorded." }),
];

const nodes = [
  node("place-balance", "Put the balance on the bench", "Put the analytical balance on the bench, its pan empty and its draft-shield doors closed."),
  node("place-boat", "Set the boat on the pan", "Set the clean, dry weighing boat in the middle of the balance pan."),
  node("tare-with-boat", "Zero the balance", "With the empty boat on the pan, press TARE so the balance reads zero.", { notebookTag: "balance-zeroed-with-boat" }),
  node("add-solid", "Add the solid", `Use the {{noun.${SPATULA}}} to tap about {{config.solidMassG}} g of {{word.solid}} from its {{noun.${STOCK}}} onto the boat.`),
  node("read-mass", "Read the mass", "Read the balance: it shows the mass of the {{word.solid}} alone. Enter it to the last digit.", { measurementId: "solid-mass" }),
  node("record-mass", "Record the mass", "Record the mass of the {{word.solid}} in your notebook.", { measurementId: "solid-mass" }, "observation"),
];

const template = technique({
  id: "weighing-practice",
  title: "Weigh a Solid",
  learningGoal: "Weigh a solid on an analytical balance: zero it with the empty weighing boat on the pan, add the solid, and read its mass.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "solidMassG", valueType: "number", required: true },
    { id: "reagentStockMassG", valueType: "number", required: true, defaultValue: 10 },
  ],
  evidenceOutputs: [{ id: "solid-mass", kind: "measurement", actionId: "read-mass", referenceId: "solid-mass" }],
  successActionId: "read-mass",
  tags: ["weighing", "mass"],
  legacyActionEffects: [evidenceEffect("record-mass")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "weighing",
  techniqueId: "weighing-practice",
  description: "Zero a balance with an empty weighing boat on the pan, tap a solid onto it, and read its mass.",
  family: "weighing",
  jobs: [
    { itemId: BALANCE, label: "the balance the solid is weighed on" },
    // Make a Solution's boat job takes only a weighing boat, so this one stays a boat for the hand-on.
    { itemId: BOAT, label: "the weighing boat the solid is weighed onto" },
    { itemId: STOCK, label: "the container the solid is taken from" },
    { itemId: SPATULA, label: "the tool that moves the solid" },
  ],
  words: [{ id: "solid", label: "the solid, as the steps name it", defaultValue: "sodium carbonate" }],
  // The solid is the stock container's contents; a sheet's materials offer liquids and solutions only.
  materials: [],
  capacity: [],
  // 0.0100 mol of sodium carbonate (105.9884 g/mol, src/studio3d/chemistry/substances.json, IUPAC 2007 as you chose
  // on 2026-11-20) is 1.0599 g to the balance's 0.0001 g, about 1.06 g: the solid for 100 mL of 0.100 mol/L solution, which Make a
  // Solution makes in its 100 mL flask.
  values: { solidMassG: 1.06 },
  settings: [
    { slot: "solidMassG", label: "Solid to weigh (planned)", unit: "g",
      help: "About this much is tapped onto the boat; the student records what the balance shows." },
    { slot: "reagentStockMassG", label: "Solid in the stock container", unit: "g",
      help: "Only when the part is played alone; in an experiment the experiment's bench fills the container." },
  ],
  needs: [],
  results: [{ name: "solid-mass", kind: "measurement", unit: "g", label: "the solid's mass, as the student reads it", actionId: "read-mass" }],
  handsOn: { passes: BOAT },
  presets: [{
    // The composable twin a 3D lab composes: it drops the stock's mass, which only fills the practice bench.
    id: "weighing-3d",
    composable: true,
    choices: { dropSlots: ["reagentStockMassG"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "weighing-3d")];
