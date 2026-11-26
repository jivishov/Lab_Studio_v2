import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique } from "../common.mjs";
import { paperWeighing, paperWetting, rinseAndWash, rinseWater, settledMixture, water } from "./filtration.mjs";

/**
 * Filter by Suction, a generic part (S19 pack 5, 2026-11-24): the vacuum branch of the shipped Gravimetric Vacuum
 * Filtration, which What Makes Hard Water Hard? uses for its practice and its two samples.
 *
 * The beaker starts with the settled calcium carbonate mixture. The student sets the Buchner funnel on the bench and
 * stands the side-arm filter flask under it, the funnel's rubber adapter in the flask's neck; checks the empty balance
 * reads zero, weighs the dry paper flat on it and records it; lays it flat on the funnel's plate; sets the pump beside
 * the flask, pushes its hose onto the side arm and switches it on; wets the paper, which the suction pulls flat; pours
 * the mixture down the stirring rod onto the paper; rinses the beaker and rod into the funnel and washes the solid,
 * three squirts each (the weighing, wetting, rinsing and washing are Filter a Precipitate's steps); and lets the pump
 * draw air through the solid before pulling the hose off the side arm and switching the pump off, so no water is drawn
 * back.
 *
 * The 2D technique's apparatus choice and configuration record are not steps here: choosing suction is choosing this
 * part. The hose is not drawn, so its connection is a card the student confirms, as the 2D step is.
 */
const BEAKER = "beaker-250ml-1";
const ROD = "stirring-rod-1";
const BALANCE = "analytical-balance-1";
const PAPER = "filter-paper-1";
const FUNNEL = { id: "buchner-funnel-1", kind: "buchner-funnel" };
const FLASK = { id: "side-arm-filter-flask-1", kind: "side-arm-filter-flask" };
const PUMP = "vacuum-source-1";
const BOTTLE = "wash-bottle-1";

const equipment = [
  item(BEAKER, "beaker-250ml", "Sample beaker", settledMixture, "workbench"),
  item(ROD, "stirring-rod", "Stirring rod", undefined, "workbench"),
  item(BALANCE, "analytical-balance", "Analytical balance", undefined, "workbench"),
  item(FUNNEL.id, FUNNEL.kind, "Buchner funnel"),
  item(FLASK.id, FLASK.kind, "Side-arm filter flask"),
  item(PAPER, "filter-paper", "Filter paper"),
  item(PUMP, "vacuum-source", "Vacuum pump"),
  item(BOTTLE, "wash-bottle", "Wash bottle", water),
];

const weighing = paperWeighing(PAPER, BALANCE);
const wetting = paperWetting(PAPER, BOTTLE, FLASK, "so the suction pulls it flat over the holes", "The suction holds the wet paper flat on the plate.");
const washing = rinseAndWash({ beaker: BEAKER, bottle: BOTTLE, funnel: FUNNEL, receiver: FLASK });
// The hose is not drawn: connecting it and taking it off are cards the student confirms (the 2D technique's own step).
const pumpCard = (id, label, note, tag, success) => action(id, "observe", label, { note, tag }, {
  evidence: ["observe", "notebook"], interaction: { type: "recordNotebook", valueParameter: "note" }, success });

const actions = [
  action("place-buchner", "place", "Set the Buchner funnel on the bench", {
    equipmentDefinitionId: FUNNEL.kind,
    equipmentInstanceId: FUNNEL.id,
    location: "workbench",
  }, { atomId: "atom.place.filtration-funnel", roles: { "filtration-funnel": FUNNEL.kind }, success: "The funnel is on the bench." }),
  action("seat-flask", "place", "Stand the filter flask under the funnel", {
    equipmentDefinitionId: FLASK.kind,
    equipmentInstanceId: FLASK.id,
    targetDefinitionId: FUNNEL.kind,
    targetInstanceId: FUNNEL.id,
    location: "snapZone",
    snapZoneId: "buchner-funnel-receiver-neck",
  }, { atomId: "atom.place.filtration-receiver", roles: { "filtration-receiver": FLASK.kind },
    success: "The funnel stands upright in the flask's neck." }),
  ...weighing.actions,
  action("seat-paper", "place", "Lay the paper on the funnel's plate", {
    equipmentDefinitionId: "filter-paper",
    equipmentInstanceId: PAPER,
    targetDefinitionId: FUNNEL.kind,
    targetInstanceId: FUNNEL.id,
    location: "snapZone",
    snapZoneId: "buchner-funnel-paper-seat",
    // Straight off the balance pan onto the plate in one movement, as Dry and Weigh lifts it onto the watch glass.
    moveFromHolder: true,
  }, { atomId: "atom.place.filter-medium", roles: { "filtration-funnel": FUNNEL.kind, "filter-medium": "filter-paper" },
    success: "The paper lies flat over the holes." }),
  action("place-pump", "place", "Set the vacuum pump beside the flask", {
    equipmentDefinitionId: "vacuum-source",
    equipmentInstanceId: PUMP,
    location: "workbench",
  }, { atomId: "atom.place.filtration-vacuum-source", roles: { "filtration-vacuum-source": "vacuum-source", "filtration-receiver": FLASK.kind },
    success: "The pump is beside the flask." }),
  pumpCard("connect-vacuum", "Connect the hose and switch on",
    "The pump's hose is pushed firmly onto the filter flask's side arm, and the pump is on.", "vacuum-filtration-assembly", "The pump is drawing."),
  wetting.action,
  action("pour-through-filter", "filter", "Pour the mixture onto the paper", {
    sourceDefinitionId: "beaker-250ml",
    sourceInstanceId: BEAKER,
    targetDefinitionId: FUNNEL.kind,
    targetInstanceId: FUNNEL.id,
    receiverInstanceId: FLASK.id,
    filtrationMode: "vacuum",
    pourPortionMl: 20,
    residueFraction: 0.05,
    tag: "mixture-filtered",
  }, {
    atomId: "atom.filter.pour-through-medium",
    interaction: { type: "pourInto", sourceDefinitionId: "beaker-250ml", targetDefinitionId: FUNNEL.kind },
    roles: { "mixture-source": "beaker-250ml", "filtration-funnel": FUNNEL.kind, "filtration-receiver": FLASK.kind, "stirring-device": "stirring-rod" },
    success: "All the solid is on the paper.",
  }),
  ...washing.actions,
  pumpCard("release-vacuum", "Drain the solid, then release the vacuum",
    "Air was drawn through the solid for a minute; the hose was pulled off the side arm before the pump was switched off.", "vacuum-released",
    "The solid is drained and the flask is open to the air."),
];

const nodes = [
  node("place-buchner", "Set out the funnel", "Put the Buchner funnel, on its rubber adapter, on the bench."),
  node("seat-flask", "Stand the flask under it", "Stand the side-arm filter flask under the funnel, the rubber adapter pressed snugly into its neck and the side arm free."),
  ...weighing.nodes,
  node("seat-paper", "Lay the paper in the funnel", "Lift the paper off the pan and lay it flat on the funnel's plate, covering every hole."),
  node("place-pump", "Set out the pump", "Stand the vacuum pump on the bench beside the filter flask."),
  node("connect-vacuum", "Connect the hose", "Push the pump's hose firmly onto the flask's side arm, then switch the pump on.", { notebookTag: "vacuum-filtration-assembly" }),
  wetting.node,
  node("pour-through-filter", "Pour the mixture through",
    `Hold the stirring rod to the {{noun.${BEAKER}}}'s lip and pour down it onto the middle of the paper, a little at a time, keeping the paper covered so no solid creeps under its edge.`,
    { notebookTag: "mixture-filtered" }),
  ...washing.nodes,
  node("release-vacuum", "Release the vacuum",
    "Let the pump draw air through the solid for a minute to drain it. Then pull the hose off the side arm before you switch the pump off, so no water is drawn back.",
    { notebookTag: "vacuum-released" }),
];

const template = technique({
  id: "vacuum-filtration-practice",
  title: "Filter by Suction",
  learningGoal: "Collect a precipitate by vacuum filtration: weigh the paper, assemble the Buchner funnel, flask and pump, pour onto the wet paper, rinse every grain across, and release the vacuum safely.",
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
  tags: ["filtration", "vacuum-filtration", "gravimetry"],
  legacyActionEffects: [evidenceEffect("record-paper-mass"), evidenceEffect("connect-vacuum"), evidenceEffect("release-vacuum")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "vacuum-filtration",
  techniqueId: "vacuum-filtration-practice",
  description: "Weigh the paper, then filter by suction through a Buchner funnel: pour, rinse, wash, and release the vacuum.",
  family: "filtration",
  jobs: [
    { itemId: BEAKER, label: "the vessel the settled mixture is poured from" },
    { itemId: ROD, label: "the rod the mixture is poured down" },
    { itemId: BALANCE, label: "the balance the dry paper is weighed on" },
    { itemId: FUNNEL.id, label: "the Buchner funnel" },
    { itemId: FLASK.id, label: "the side-arm flask the filtrate is drawn into" },
    { itemId: PAPER, label: "the filter paper" },
    { itemId: PUMP, label: "the vacuum pump" },
    { itemId: BOTTLE, label: "the bottle of rinse water" },
  ],
  words: [],
  materials: [
    { id: "rinseWater", label: "the rinse water", type: "contents", accepts: ["liquid"], defaultValue: rinseWater, items: [BOTTLE] },
  ],
  capacity: [],
  values: { precipitateMassG: 1.71, paperMassG: 0.553 },
  settings: [
    { slot: "mixtureVolumeMl", label: "The settled mixture in the beaker", unit: "mL",
      help: "Only when the part is played alone; in an experiment the beaker holds what the precipitation made." },
    { slot: "precipitateMassG", label: "Precipitate mass (the model's value)", unit: "g",
      help: "Only when the part is played alone: the solid in the mixture. It is never shown to the student as a measurement." },
    { slot: "paperMassG", label: "Dry filter paper's mass", unit: "g", min: 0.1, max: 2, help: "What the balance shows for the dry 9 cm paper." },
  ],
  needs: [],
  results: [
    { name: "filter-paper-mass", kind: "measurement", unit: "g", label: "the dry filter paper's mass, as the balance shows it", actionId: "weigh-paper" },
    { name: "mixture-filtered", kind: "notebook", label: "that the mixture was filtered", actionId: "pour-through-filter" },
  ],
  handsOn: { receives: BEAKER, passes: PAPER },
  presets: [{
    // The composable version an experiment composes: the mixture that only fills the practice bench goes; the paper's
    // mass stays, as the balance's reading for the paper.
    id: "vacuum-filtration-3d",
    composable: true,
    choices: { dropSlots: ["mixtureVolumeMl", "precipitateMassG"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "vacuum-filtration-3d")];
