import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, item, node, technique } from "../common.mjs";
import { BURETTE, FLASK, FUNNEL, PERMANGANATE, STAND, TITRANT_BOTTLE, WASTE, buretteItem, flaskItem, materialOf, standItem, titrantBottle, wasteBeaker } from "./titrationSteps.mjs";

/**
 * Prepare a Burette, a generic part (stage S19, the titration pack, 2026-11-23). The student stands the ring stand
 * with its burette clamp on the bench, clamps the 50 mL burette in it, stands the titration flask under the burette's
 * tip, seats the filling funnel, conditions the empty burette through it with a small portion of the titrant, lifts
 * the funnel out and drains the rinsings through the tip into the waste beaker.
 * An experiment does this once; each titration after it fills the burette, clears the tip and titrates into the flask
 * where it stands, emptying and rinsing it there for the next trial.
 *
 * The steps and their wording are the shipped titrations' preparation (`public/techniques/redox-titration.json`
 * and `titration-endpoint.json`: place the stand, mount the burette, place the receiving flask under it, condition
 * the burette, discard the rinsate), in the redox titration's order, with the
 * first "drain any residual titrant" pour left out: the burette always starts empty in 3D, so it could only drain
 * nothing (C23, Emil, 2026-11-23: "Yes, all three"). The redox titration conditions the burette straight through its
 * open mouth; here the titrant goes in through the filling funnel, as it does when the burette is filled, and is
 * drained through the stopcock and tip, so the tip is rinsed too (M11 of the fidelity review of S00–S20, decided
 * 2026-11-27). The funnel comes out before the drain, as each trial seats it again to fill the burette. The portion
 * is the shipped labs' 1 mL (`conditioningVolumeMl` in `public/labs/hydrogen-peroxide-redox-titration.json` and
 * `acid-base-titration.json`), a teacher's setting.
 *
 * The titrant played alone is the hydrogen peroxide titration's potassium permanganate stock, as that lab's bench
 * holds it (`permanganate-stock-1`); an experiment names its own.
 */
const actions = [
  action("place-stand", "place", "Set up the burette stand and clamp", {
    equipmentDefinitionId: "ring-stand-clamp",
    sourceInstanceId: STAND,
    location: "workbench",
  }, {
    atomId: "atom.place.burette-support",
    evidence: ["place", "titration-setup"],
    interaction: { type: "dragToZone", sourceDefinitionId: "ring-stand-clamp", stationId: "workbench" },
    roles: { "burette-support": "ring-stand-clamp" },
    success: "The stand is upright with the clamp positioned.",
  }),
  action("mount-burette", "place", "Mount the burette in the clamp", {
    equipmentDefinitionId: "burette-50ml",
    sourceDefinitionId: "burette-50ml",
    sourceInstanceId: BURETTE,
    targetDefinitionId: "ring-stand-clamp",
    targetInstanceId: STAND,
    snapZoneId: "ring-stand-burette-clamp",
  }, {
    atomId: "atom.place.mount-burette",
    evidence: ["place", "titration-setup"],
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "burette-50ml", targetDefinitionId: "ring-stand-clamp", snapZoneId: "ring-stand-burette-clamp" },
    roles: { "titrant-delivery-device": "burette-50ml", "burette-support": "ring-stand-clamp" },
    success: "The burette is clamped vertically with the stopcock reachable.",
  }),
  action("position-flask", "place", "Place the receiving flask under the burette", {
    equipmentDefinitionId: "erlenmeyer-flask-250ml",
    sourceDefinitionId: "erlenmeyer-flask-250ml",
    sourceInstanceId: FLASK,
    targetDefinitionId: "ring-stand-clamp",
    targetInstanceId: STAND,
    snapZoneId: "ring-stand-burette-receiver",
  }, {
    atomId: "atom.place.titration-receiver",
    evidence: ["place", "titration-setup"],
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "erlenmeyer-flask-250ml", targetDefinitionId: "ring-stand-clamp", snapZoneId: "ring-stand-burette-receiver" },
    roles: { "analyte-receiver": "erlenmeyer-flask-250ml", "burette-support": "ring-stand-clamp" },
    success: "The flask is positioned beneath the burette tip.",
  }),
  action("seat-funnel", "place", "Seat the filling funnel in the burette", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    targetDefinitionId: "burette-50ml",
    snapZoneId: "burette-funnel-seat",
    sourceInstanceId: FUNNEL,
    targetInstanceId: BURETTE,
  }, {
    atomId: "atom.place.burette-filling-funnel",
    evidence: ["place", "titration-setup"],
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "funnel", targetDefinitionId: "burette-50ml", snapZoneId: "burette-funnel-seat" },
    roles: { "titrant-delivery-device": "burette-50ml", "burette-filling-funnel": "funnel" },
    success: "The filling funnel is seated upright in the burette opening.",
  }),
  action("condition-burette", "rinse", "Condition the burette with titrant", {
    sourceDefinitionId: "reagent-bottle",
    sourceInstanceId: TITRANT_BOTTLE,
    targetDefinitionId: "burette-50ml",
    targetInstanceId: BURETTE,
    rinseType: "condition",
    buretteConditioningIsTeacherConfigured: true,
    volumeMl: "{{config.conditioningVolumeMl}}",
    collectRinseVolume: true,
  }, {
    atomId: "atom.rinse.condition-burette",
    evidence: ["rinse", "titration-setup"],
    interaction: { type: "rinseTarget", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "burette-50ml" },
    roles: { "titrant-source": "reagent-bottle", "titrant-delivery-device": "burette-50ml", "waste-receiver": "waste-beaker" },
    success: "The burette is conditioned with titrant.",
  }),
  action("remove-funnel", "place", "Remove the filling funnel", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    location: "workbench",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "burette-50ml",
    attachmentChildDefinitionId: "funnel",
    attachmentSnapZoneId: "burette-funnel-seat",
    attachmentParentInstanceId: BURETTE,
    attachmentChildInstanceId: FUNNEL,
    sourceInstanceId: FUNNEL,
  }, {
    atomId: "atom.place.remove-burette-filling-funnel",
    evidence: ["place", "titration-setup"],
    interaction: { type: "dragToZone", sourceDefinitionId: "funnel", stationId: "workbench" },
    roles: { "titrant-delivery-device": "burette-50ml", "burette-filling-funnel": "funnel" },
    success: "The filling funnel is removed and placed on the workbench.",
  }),
  action("discard-rinsate", "transfer", "Transfer rinsate to the instructor-designated waste", {
    sourceDefinitionId: "burette-50ml",
    sourceInstanceId: BURETTE,
    targetDefinitionId: "waste-beaker",
    targetInstanceId: WASTE,
  }, {
    atomId: "atom.transfer.burette-rinsate-to-waste",
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: "burette-50ml", targetDefinitionId: "waste-beaker" },
    roles: { "titrant-delivery-device": "burette-50ml", "waste-receiver": "waste-beaker" },
    success: "The conditioning portion is in the waste beaker.",
  }),
];

const nodes = [
  node("place-stand", "Set up the burette stand and clamp", `Stand the {{item.${STAND}}} on the bench.`),
  node("mount-burette", "Mount the burette in the clamp",
    `Clamp the {{item.${BURETTE}}} upright in the stand's burette clamp, with the stopcock where you can reach it.`),
  node("position-flask", "Place the receiving flask under the burette",
    `Stand the {{item.${FLASK}}} on the stand's base, under the burette's tip.`),
  node("seat-funnel", "Seat the filling funnel in the burette", `Seat the {{item.${FUNNEL}}} upright in the burette's open top.`),
  node("condition-burette", "Condition the burette with titrant",
    `Pour {{config.conditioningVolumeMl}} mL of the titrant from the {{item.${TITRANT_BOTTLE}}} through the funnel into the empty burette, so it runs down and wets the inside wall.`),
  node("remove-funnel", "Remove the filling funnel",
    "Lift the funnel out of the burette and stand it on the bench. You seat it again to fill the burette."),
  node("discard-rinsate", "Transfer rinsate to the instructor-designated waste",
    `Open the stopcock and drain the conditioning portion through the tip into the {{item.${WASTE}}}. Use only the approved waste route entered before this run.`),
];

const template = asComposable(technique({
  id: "burette-preparation-3d",
  title: "Prepare a Burette",
  learningGoal: "Set up the burette stand, clamp the burette upright with the flask under its tip, and condition it with a small portion of titrant before filling it.",
  equipment: [
    standItem(),
    buretteItem(),
    flaskItem(),
    item(FUNNEL, "funnel", "Burette filling funnel"),
    titrantBottle(),
    wasteBeaker(),
  ],
  actions,
  nodes,
  slots: [{ id: "conditioningVolumeMl", valueType: "number", required: true, defaultValue: 1 }],
  evidenceOutputs: [],
  successActionId: "discard-rinsate",
  tags: ["titration", "burette"],
}));

const titrant = materialOf(PERMANGANATE);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "burette-preparation",
  techniqueId: "burette-preparation-3d",
  description: "Set up the burette stand, clamp the burette in it with the titration flask under its tip, and condition the burette with a little titrant, discarded to waste.",
  family: "titration",
  jobs: [
    { itemId: STAND, label: "the stand that holds the burette" },
    { itemId: BURETTE, label: "the burette" },
    { itemId: FLASK, label: "the flask the titrations are done in" },
    { itemId: FUNNEL, label: "the funnel the burette is filled through" },
    { itemId: TITRANT_BOTTLE, label: "the bottle of titrant the burette is conditioned with" },
    { itemId: WASTE, label: "the waste beaker the rinsings go into" },
  ],
  words: [],
  materials: [
    { id: "titrant", label: "the titrant", type: "contents", accepts: ["solution"], defaultValue: titrant, items: [TITRANT_BOTTLE] },
  ],
  capacity: [],
  values: {},
  settings: [
    { slot: "conditioningVolumeMl", label: "Titrant used to condition the burette", unit: "mL", min: 0,
      help: "The small portion of titrant the student rinses the empty burette with before draining it to waste. The shipped titrations use 1 mL." },
  ],
  needs: [],
  results: [],
  handsOn: { passes: BURETTE },
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `burette-preparation-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
