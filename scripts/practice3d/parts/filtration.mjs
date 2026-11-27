import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique, zeroEmptyBalance } from "../common.mjs";

/**
 * Filter a Precipitate, a generic part (stage S05, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`). Before, the
 * practice version (PACK2_ATOMIZATION.md, "Filter a Precipitate"; decisions 3, 4 and 5: the dry paper weighed and
 * folded, a guided pour decanting first, gravity filtration) and its twin were written for one bench.
 *
 * The beaker starts with the settled calcium carbonate mixture (in the labs, from the precipitation).
 * The student stands the ring stand on the bench and seats the funnel in its ring; checks the empty balance
 * reads zero, weighs the dry paper flat on it and records it; folds it; opens it into the funnel; wets it; puts the flask under
 * the stem; pours the clear liquid, then the solid, down the stirring rod in portions the funnel can hold;
 * rinses the beaker and the rod into the funnel and washes the solid, three squirts each.
 *
 * Student text that names the beaker or the wash bottle is written with placeholders (`{{item.x}}`, `{{noun.x}}`);
 * with the sheet's defaults it is the text that shipped. The flask keeps its name: the steps have the stem touch the
 * inside of its neck, so the sheet does not offer a beaker for it.
 */
export const settledMixture = {
  kind: "mixture",
  label: "Calcium carbonate precipitate mixture",
  volumeMl: "{{config.mixtureVolumeMl}}",
  solutes: [{ id: "calcium-carbonate", label: "Calcium carbonate", amount: "{{config.precipitateMassG}}", unit: "g" }],
  precipitate: { substance: "Calcium carbonate", massG: "{{config.precipitateMassG}}", rinsed: false, dryness: "wet" },
  contamination: [],
  wetState: "wet",
  visualState: "settled-precipitate",
};
export const rinseWater = { label: "Deionized water", kind: "liquid", visualState: "clear-liquid", solutes: [] };
export const water = { kind: rinseWater.kind, label: rinseWater.label, volumeMl: 500, solutes: [], contamination: [], wetState: "wet", visualState: rinseWater.visualState };

const BEAKER = "beaker-250ml-1";
const ROD = "stirring-rod-1";
const BALANCE = "analytical-balance-1";
const PAPER = "filter-paper-1";
const FLASK = "erlenmeyer-flask-250ml-1";
const BOTTLE = "wash-bottle-1";

const equipment = [
  item(BEAKER, "beaker-250ml", "Sample beaker", settledMixture, "workbench"),
  item(ROD, "stirring-rod", "Stirring rod", undefined, "workbench"),
  item(BALANCE, "analytical-balance", "Analytical balance", undefined, "workbench"),
  item("ring-stand-1", "ring-stand", "Ring stand"),
  item("funnel-1", "funnel", "Glass funnel"),
  item("funnel-stand-1", "funnel-stand", "Funnel in the ring stand", undefined, "storage"),
  item(PAPER, "filter-paper", "Filter paper"),
  item(FLASK, "erlenmeyer-flask-250ml", "Receiving flask"),
  item(BOTTLE, "wash-bottle", "Wash bottle", water),
];

/**
 * Check the empty balance reads zero, weigh the dry paper flat on the pan, and record its mass: the steps and their cards
 * (shared with Filter by Suction, S19 pack 5, 2026-11-24).
 */
export const paperWeighing = (paper, balance) => {
  const [zeroAction, zeroNode] = zeroEmptyBalance("zero-balance", balance, 4);
  const actions = [
    zeroAction,
    action("place-paper-on-balance", "place", "Lay the dry paper on the balance pan", {
      equipmentDefinitionId: "filter-paper",
      equipmentInstanceId: paper,
      targetDefinitionId: "analytical-balance",
      targetInstanceId: balance,
      location: "snapZone",
      snapZoneId: "analytical-balance-pan",
      supportEmptyMassG: "{{config.paperMassG}}",
    }, { atomId: "atom.place.filter-medium-on-balance", roles: { "filter-medium": "filter-paper", "balance-instrument": "analytical-balance" },
      success: "The paper lies flat on the pan." }),
    {
      ...action("weigh-paper", "weigh", "Read the paper's mass", {
        sourceDefinitionId: "filter-paper",
        sourceInstanceId: paper,
        targetDefinitionId: "analytical-balance",
        targetInstanceId: balance,
        instrumentDefinitionId: "analytical-balance",
        inputMode: "numeric",
        inputRole: "studentResponse",
        inputLabel: "Balance display for the dry filter paper (g)",
        inputMin: 0,
        inputMinExclusive: true,
        // 0.0001 g (Pack 3 decision 9): the first weighing on the balance sets its display's places.
        inputStep: 0.0001,
        inputRequired: true,
        unit: "g",
      }, { atomId: "atom.weigh.filter-medium-tare", roles: { "balance-instrument": "analytical-balance", "filter-medium": "filter-paper" },
        success: "Reading taken." }),
      mass: { source: "action-input", outputMeasurementId: "filter-paper-mass" },
    },
    action("record-paper-mass", "record", "Record the paper's mass", {
      measurementId: "filter-paper-mass",
      label: "Filter paper mass",
      unit: "g",
      copyExistingMeasurementOnly: true,
    }, { evidence: ["record", "notebook"], success: "Mass recorded.", interaction: { type: "recordNotebook", valueParameter: "measurementId" } }),
  ];
  const nodes = [
    zeroNode,
    node("place-paper-on-balance", "Put the paper on the balance", "Lay a dry filter paper flat on the balance pan."),
    node("weigh-paper", "Read the paper's mass", "Read the balance and enter the dry paper's mass.", { measurementId: "filter-paper-mass" }),
    node("record-paper-mass", "Record the mass", "Record the dry filter paper's mass in your notebook.", { measurementId: "filter-paper-mass" }),
  ];
  return { actions, nodes };
};

/**
 * Wet the paper from the wash bottle so it seals: the step and its card (shared with Filter by Suction). `receiver` is
 * `{ id, kind }`, the flask under the funnel: the wetting water drains through the paper into it (C2).
 */
export const paperWetting = (paper, bottle, receiver, why, success) => ({
  action: action("wet-paper", "rinse", "Wet the paper", {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: bottle,
    targetDefinitionId: "filter-paper",
    targetInstanceId: paper,
    washingsReceiverInstanceId: receiver.id,
    washingsReceiverDefinitionId: receiver.kind,
    rinseType: "pre-wet",
  }, { atomId: "atom.rinse.wet-filter-medium", roles: { "rinse-water-source": "wash-bottle", "filter-medium": "filter-paper" },
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "filter-paper" },
    success }),
  node: node("wet-paper", "Wet the paper", `Wet the paper with a little water from the {{item.${bottle}}} ${why}.`),
});

/**
 * Rinse the beaker and rod into the funnel, then wash the solid on the paper, three squirts each: the steps and their
 * cards (shared with Filter by Suction). `funnel` and `receiver` are `{ id, kind }`: the washings run from the funnel
 * into the receiver.
 */
export const rinseAndWash = ({ beaker, bottle, funnel, receiver }) => ({
  actions: [
    action("rinse-beaker-into-funnel", "rinse", `Rinse the {{noun.${beaker}}} and rod into the funnel`, {
      sourceDefinitionId: "wash-bottle",
      sourceInstanceId: bottle,
      targetDefinitionId: "beaker-250ml",
      targetInstanceId: beaker,
      washingsReceiverInstanceId: funnel.id,
      washingsReceiverDefinitionId: funnel.kind,
      rinseType: "quantitative-transfer",
      rinsePortions: 3,
      tag: "beaker-rinsed-into-funnel",
    }, {
      atomId: "atom.rinse.quantitative-transfer",
      interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "beaker-250ml" },
      // The registry's receiving vessels include no Buchner funnel, and the 2D vacuum technique binds none for it.
      roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": "beaker-250ml", ...(funnel.kind === "buchner-funnel" ? {} : { "receiving-vessel": funnel.kind }) },
      success: "The last of the solid is in the funnel.",
    }),
    action("wash-precipitate", "rinse", "Wash the solid on the paper", {
      sourceDefinitionId: "wash-bottle",
      sourceInstanceId: bottle,
      targetDefinitionId: funnel.kind,
      targetInstanceId: funnel.id,
      washingsReceiverInstanceId: receiver.id,
      washingsReceiverDefinitionId: receiver.kind,
      rinseType: "precipitate",
      rinsePortions: 3,
      tag: "precipitate-washed",
    }, {
      atomId: "atom.rinse.wash-precipitate",
      interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: funnel.kind },
      roles: { "rinse-water-source": "wash-bottle", "filter-medium": "filter-paper" },
      success: "The solid is washed.",
    }),
  ],
  nodes: [
    node("rinse-beaker-into-funnel", `Rinse the {{noun.${beaker}}} and rod`,
      `Rinse the {{noun.${beaker}}} into the funnel with three small squirts, washing the stirring rod down over it too, so the last of the solid comes across.`,
      { notebookTag: "beaker-rinsed-into-funnel" }),
    node("wash-precipitate", "Wash the solid", "Wash the solid on the paper with three small squirts of water.", { notebookTag: "precipitate-washed" }),
  ],
});

const weighing = paperWeighing(PAPER, BALANCE);
const wetting = paperWetting(PAPER, BOTTLE, { id: FLASK, kind: "erlenmeyer-flask-250ml" }, "so it seals against the glass", "The wet paper seals against the glass.");
const washing = rinseAndWash({ beaker: BEAKER, bottle: BOTTLE, funnel: { id: "funnel-stand-1", kind: "funnel-stand" },
  receiver: { id: FLASK, kind: "erlenmeyer-flask-250ml" } });

const actions = [
  action("place-ring-stand", "place", "Stand the ring stand on the bench", {
    equipmentDefinitionId: "ring-stand",
    equipmentInstanceId: "ring-stand-1",
    location: "workbench",
  }, { atomId: "atom.place.filtration-support", roles: { "filtration-support": "ring-stand" }, success: "The ring stand is on the bench." }),
  action("seat-funnel", "place", "Seat the funnel in the ring", {
    equipmentDefinitionId: "funnel",
    equipmentInstanceId: "funnel-1",
    targetDefinitionId: "ring-stand",
    targetInstanceId: "ring-stand-1",
    location: "snapZone",
    snapZoneId: "ring-stand-funnel-seat",
    compositeDefinitionId: "funnel-stand",
  }, { atomId: "atom.place.filtration-funnel", roles: { "filtration-funnel": "funnel", "filtration-support": "ring-stand" },
    success: "The funnel rests in the ring." }),
  ...weighing.actions,
  action("fold-paper", "observe", "Fold the paper", {
    benchOperation: "fold-filter-paper",
    sourceDefinitionId: "filter-paper",
    sourceInstanceId: PAPER,
    tag: "filter-paper-folded",
  }, {
    atomId: "atom.observe.fold-filter-paper",
    evidence: ["observe", "notebook"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    roles: { "filter-medium": "filter-paper" },
    success: "The paper is folded in quarters.",
  }),
  action("seat-paper", "place", "Open the paper into the funnel", {
    equipmentDefinitionId: "filter-paper",
    equipmentInstanceId: PAPER,
    targetDefinitionId: "funnel-stand",
    targetInstanceId: "funnel-stand-1",
    location: "snapZone",
    snapZoneId: "funnel-stand-paper-seat",
    requiredForm: "folded",
    requiredFormRecovery: "Fold the paper in half and in half again first, then open it into a cone in the funnel.",
  }, { atomId: "atom.place.filter-medium", roles: { "filtration-funnel": "funnel-stand", "filter-medium": "filter-paper" },
    success: "The paper cone sits in the funnel." }),
  // The flask goes under the stem before the paper is wetted, so the wetting water drains into it (C2, C63).
  action("place-flask", "place", "Put the flask under the funnel", {
    equipmentDefinitionId: "erlenmeyer-flask-250ml",
    equipmentInstanceId: FLASK,
    targetDefinitionId: "funnel-stand",
    targetInstanceId: "funnel-stand-1",
    location: "snapZone",
    snapZoneId: "funnel-receiving-vessel-zone",
  }, { atomId: "atom.place.filtration-receiver", roles: { "filtration-receiver": "erlenmeyer-flask-250ml" },
    success: "The stem touches the inside of the flask's neck." }),
  wetting.action,
  action("pour-through-filter", "filter", "Pour the mixture through the filter", {
    sourceDefinitionId: "beaker-250ml",
    sourceInstanceId: BEAKER,
    targetDefinitionId: "funnel-stand",
    targetInstanceId: "funnel-stand-1",
    receiverInstanceId: FLASK,
    filtrationMode: "gravity",
    pourPortionMl: 8,
    residueFraction: 0.05,
    tag: "mixture-filtered",
  }, {
    atomId: "atom.filter.pour-through-medium",
    interaction: { type: "pourInto", sourceDefinitionId: "beaker-250ml", targetDefinitionId: "funnel-stand" },
    roles: { "mixture-source": "beaker-250ml", "filtration-funnel": "funnel-stand", "filtration-receiver": "erlenmeyer-flask-250ml", "stirring-device": "stirring-rod" },
    success: "All the solid is on the paper.",
  }),
  ...washing.actions,
];

const nodes = [
  node("place-ring-stand", "Set up the stand", "Stand the ring stand on the bench, its iron ring over the base."),
  node("seat-funnel", "Seat the funnel", "Rest the glass funnel in the iron ring."),
  ...weighing.nodes,
  node("fold-paper", "Fold the paper", "Lift the paper off the pan onto the bench, then fold it in half and in half again.",
    { notebookTag: "filter-paper-folded" }),
  node("seat-paper", "Open it into the funnel", "Open the folded paper into a cone, three layers on one side, and seat it in the funnel."),
  node("place-flask", "Put the flask under the stem", "Stand the flask under the funnel, the stem touching the inside of its neck."),
  wetting.node,
  node("pour-through-filter", "Pour the mixture through",
    `Hold the stirring rod to the {{noun.${BEAKER}}}'s lip and pour down it: the clear liquid first, then the solid, a little at a time so the liquid stays about 1 cm below the paper's rim. Let the funnel drain between pours.`,
    { notebookTag: "mixture-filtered" }),
  ...washing.nodes,
];

const template = technique({
  id: "filtration-practice",
  title: "Filter a Precipitate",
  learningGoal: "Collect a precipitate by gravity filtration: weigh and fold the paper, pour without overflowing, and rinse every grain onto the paper.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "mixtureVolumeMl", valueType: "number", required: true, defaultValue: 30 },
    { id: "precipitateMassG", valueType: "number", required: true },
    { id: "paperMassG", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "filter-paper-reading", kind: "measurement", actionId: "weigh-paper", referenceId: "filter-paper-mass" },
    { id: "filter-paper-mass", kind: "notebook", actionId: "record-paper-mass", referenceId: "filter-paper-mass" },
    { id: "mixture-filtered", kind: "notebook", actionId: "pour-through-filter", referenceId: "mixture-filtered" },
  ],
  successActionId: "pour-through-filter",
  tags: ["filtration", "gravimetry"],
  legacyActionEffects: [evidenceEffect("record-paper-mass")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "filtration",
  techniqueId: "filtration-practice",
  description: "Weigh and fold the paper, then filter by gravity: decant, pour down a rod, rinse and wash.",
  family: "filtration",
  jobs: [
    { itemId: BEAKER, label: "the vessel the settled mixture is poured from" },
    { itemId: ROD, label: "the rod the mixture is poured down" },
    { itemId: BALANCE, label: "the balance the dry paper is weighed on" },
    { itemId: "ring-stand-1", label: "the stand that holds the funnel" },
    { itemId: "funnel-1", label: "the funnel" },
    { itemId: "funnel-stand-1", label: "the funnel in the ring stand, which seating the funnel makes" },
    { itemId: PAPER, label: "the filter paper" },
    {
      itemId: FLASK,
      label: "the vessel the filtrate runs into",
      excludes: [{ kind: "beaker-250ml", reason: "the steps have the funnel's stem touch the inside of the flask's neck, and a beaker has no neck" }],
    },
    { itemId: BOTTLE, label: "the bottle of rinse water" },
  ],
  words: [],
  // The settled mixture is not offered: in an experiment the beaker holds what the precipitation made, and the
  // practice mixture's precipitate is named apart from its label.
  materials: [
    { id: "rinseWater", label: "the rinse water", type: "contents", accepts: ["liquid"], defaultValue: rinseWater, items: [BOTTLE] },
  ],
  capacity: [],
  // The values the experiments' setup page offers first (experiments/intro-filtration-demo.json).
  values: { precipitateMassG: 0.0075, paperMassG: 0.553 },
  // Labels and limits follow the experiments' setup fields that fill the slot (experiments/intro-filtration-demo.json); a
  // slot no experiment fills has no limits yet.
  settings: [
    { slot: "mixtureVolumeMl", label: "The settled mixture in the beaker", unit: "mL",
      help: "Only when the part is played alone; in an experiment the beaker holds what the precipitation made." },
    { slot: "precipitateMassG", label: "Precipitate mass (the model's value)", unit: "g",
      help: "Only when the part is played alone: the solid in the mixture. It is never shown to the student as a measurement." },
    { slot: "paperMassG", label: "Dry filter paper's mass", unit: "g", min: 0.1, max: 2, help: "What the balance shows for the dry 9 cm paper." },
  ],
  needs: [],
  // The record step copies the balance's reading under the same name, so the weighing is where the result is made.
  results: [
    { name: "filter-paper-mass", kind: "measurement", unit: "g", label: "the dry filter paper's mass, as the balance shows it", actionId: "weigh-paper" },
    { name: "mixture-filtered", kind: "notebook", label: "that the mixture was filtered", actionId: "pour-through-filter" },
  ],
  handsOn: { receives: BEAKER, passes: PAPER },
  presets: [{
    // The composable twin a 3D lab composes (D8 E0, 2026-10-10). It drops the mixture that only fills the practice
    // bench; `paperMassG` stays, as the balance's reading for the paper.
    id: "filtration-3d",
    composable: true,
    choices: { dropSlots: ["mixtureVolumeMl", "precipitateMassG"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twin = applyPreset(built.part, built.sheet, "filtration-3d");
