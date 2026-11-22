import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";

/**
 * Make a Solution, a generic part (stage S19, the weighing and solutions pack, 2026-11-22). The steps are Pack 1's
 * original (`public/techniques/making-solution.json`, which plays in 3D as it is and which 2D keeps), atomized on
 * 2026-10-04 with your choices (MAKE_SOLUTION_ATOMIZATION_EVIDENCE.md): a pre-weighed boat; the funnel, with the boat
 * and the funnel rinsed into the flask; about half full; one swirl dissolves the solid; to just below the mark; drop by
 * drop to the mark; a stopper; ten inversions. A stirring rod is never put into a volumetric flask.
 *
 * As a part it receives the weighing boat, so Weigh a Solid can hand its boat on, and hands on the flask. Its preset,
 * the composable twin, drops the boat's mass, which only fills the practice bench: in an experiment the boat holds
 * what the weighing put there.
 *
 * The swirl dissolves sodium carbonate by name (`dissolveSoluteId`), the solid of the original, so the boat must hold
 * sodium carbonate; the runtime refuses the swirl when the flask holds none. A sheet cannot yet offer a solid as a
 * choice (its materials are liquids and solutions), so the text names sodium carbonate as the original does.
 */
const FLASK = "volumetric-flask-1";
const BOAT = "weigh-boat-1";
const FUNNEL = "funnel-1";
const WASH = "wash-bottle-1";
const WATER = "water-beaker-1";
const PIPETTE = "water-pipette-1";
const STOPPER = "flask-stopper-1";

const water = (volumeMl) => ({
  ...emptyContents(), kind: "liquid", label: "Deionized water", volumeMl, wetState: "wet", visualState: "clear-liquid",
});
// The original's boat: sodium carbonate, drawn as powder, in the amount the boat's slot sets.
const solid = {
  ...emptyContents(),
  kind: "solid",
  label: "Sodium carbonate",
  massG: "{{config.soluteMassG}}",
  solutes: [{ id: "sodium-carbonate", label: "Sodium carbonate", amount: "{{config.soluteMassG}}", unit: "g" }],
  visualState: "powder",
};

const equipment = [
  item(FLASK, "volumetric-flask", "100 mL volumetric flask"),
  item(BOAT, "weigh-boat", "Weighing boat", solid),
  item(FUNNEL, "funnel", "Filling funnel"),
  item(WASH, "wash-bottle", "Wash bottle", water(500)),
  item(WATER, "beaker-150ml", "Deionized water beaker", water(50)),
  item(PIPETTE, "beral-pipette", "Water pipette"),
  item(STOPPER, "rubber-stopper-set", "Flask stopper"),
];

// The steps made while the funnel sits in the flask's neck.
const FUNNEL_SEATED = {
  requiredAttachmentState: "attached",
  attachmentParentDefinitionId: "volumetric-flask",
  attachmentChildDefinitionId: "funnel",
  attachmentSnapZoneId: "volumetric-flask-funnel-seat",
  attachmentParentInstanceId: FLASK,
  attachmentChildInstanceId: FUNNEL,
};
const rinse = (id, label, targetInstanceId, targetDefinitionId, tag, success) => action(id, "rinse", label, {
  sourceDefinitionId: "wash-bottle",
  sourceInstanceId: WASH,
  targetDefinitionId,
  targetInstanceId,
  washingsReceiverInstanceId: FLASK,
  washingsReceiverDefinitionId: "volumetric-flask",
  rinseType: "quantitative-transfer",
  rinsePortions: 3,
  tag,
  ...FUNNEL_SEATED,
}, {
  atomId: "atom.rinse.quantitative-transfer",
  interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId },
  roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": targetDefinitionId, "receiving-vessel": "volumetric-flask" },
  success,
});
const fill = (id, label, fraction, success) => ({
  ...action(id, "transfer", label, { sourceInstanceId: WASH, targetInstanceId: FLASK, solventAddition: true }, {
    atomId: "atom.transfer.unmeasured-solvent",
    interaction: { type: "pourInto", sourceDefinitionId: "wash-bottle", targetDefinitionId: "volumetric-flask" },
    roles: { "liquid-source": "wash-bottle", "receiving-vessel": "volumetric-flask" },
    success,
  }),
  volume: { source: "target-fill-fraction", fraction },
});

const actions = [
  action("place-flask", "place", "Place the volumetric flask", {
    equipmentDefinitionId: "volumetric-flask",
    equipmentInstanceId: FLASK,
    location: "workbench",
  }, {
    atomId: "atom.place.select-clean-dry-receiving-vessel",
    interaction: { type: "dragToZone", sourceDefinitionId: "volumetric-flask", stationId: "workbench" },
    roles: { "receiving-vessel": "volumetric-flask" },
    success: "The volumetric flask is on the bench.",
  }),
  action("seat-funnel", "place", "Seat the filling funnel in the flask", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    targetDefinitionId: "volumetric-flask",
    snapZoneId: "volumetric-flask-funnel-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: FUNNEL,
    targetInstanceId: FLASK,
  }, {
    atomId: "atom.place.filling-funnel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "funnel", targetDefinitionId: "volumetric-flask", snapZoneId: "volumetric-flask-funnel-seat" },
    roles: { "narrow-necked-vessel": "volumetric-flask", "filling-funnel": "funnel" },
    success: "The funnel is seated in the neck of the flask.",
  }),
  {
    ...action("tip-solid-into-funnel", "transfer", "Tip the sodium carbonate into the funnel", {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: "volumetric-flask",
      targetInstanceId: FLASK,
      ...FUNNEL_SEATED,
    }, {
      atomId: "atom.transfer.weighed-solid-through-funnel",
      interaction: { type: "pourInto", sourceDefinitionId: "weigh-boat", targetDefinitionId: "volumetric-flask" },
      roles: { "weighed-sample-source": "weigh-boat", "narrow-necked-vessel": "volumetric-flask", "filling-funnel": "funnel" },
      success: "The sodium carbonate is in the flask.",
    }),
    solidTransfer: { mode: "whole-remaining", destinationRepresentation: "physical", requireNonEmptySource: true },
  },
  rinse("rinse-boat-into-funnel", "Rinse the weighing boat into the funnel", BOAT, "weigh-boat", "boat-rinsed-into-flask", "The boat is rinsed into the flask."),
  rinse("rinse-funnel-into-flask", "Rinse the funnel into the flask", FUNNEL, "funnel", "funnel-rinsed-into-flask", "The funnel is rinsed into the flask."),
  action("remove-funnel", "place", "Remove the filling funnel", {
    equipmentDefinitionId: "funnel",
    sourceDefinitionId: "funnel",
    location: "workbench",
    ...FUNNEL_SEATED,
    enforceInstanceIdentity: true,
    sourceInstanceId: FUNNEL,
  }, {
    atomId: "atom.place.remove-filling-funnel",
    interaction: { type: "dragToZone", sourceDefinitionId: "funnel", stationId: "workbench" },
    roles: { "narrow-necked-vessel": "volumetric-flask", "filling-funnel": "funnel" },
    success: "The funnel is out of the flask and on the bench.",
  }),
  fill("fill-water-half", "Fill the flask about half full", 0.5, "The flask is about half full."),
  action("swirl-to-dissolve", "dissolve", "Swirl to dissolve the sodium carbonate", {
    targetDefinitionId: "volumetric-flask",
    targetInstanceId: FLASK,
    mixOperation: "swirl",
    dissolveSoluteId: "sodium-carbonate",
    solutionLabel: "Sodium carbonate solution",
    tag: "dissolved-by-swirling",
  }, {
    atomId: "atom.dissolve.swirl-to-dissolve",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "final-volume-vessel": "volumetric-flask" },
    success: "The sodium carbonate has dissolved.",
  }),
  fill("fill-water-below-mark", "Fill with water to just below the mark", 0.99, "The flask is filled to just below the mark."),
  {
    ...action("draw-water-into-pipette", "transfer", "Draw deionized water into a dropping pipette", {
      sourceInstanceId: WATER,
      targetInstanceId: PIPETTE,
    }, {
      atomId: "atom.transfer.draw-into-transfer-pipette",
      interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "beral-pipette" },
      roles: { "pipette-liquid-source": "beaker-150ml", "transfer-pipette": "beral-pipette" },
      success: "The dropping pipette holds deionized water.",
    }),
    volume: { source: "target-fill-fraction", fraction: 1 },
  },
  action("bring-to-mark-dropwise", "transfer", "Bring the flask to the mark drop by drop", {
    sourceInstanceId: PIPETTE,
    targetInstanceId: FLASK,
    sourceDefinitionId: "beral-pipette",
    targetDefinitionId: "volumetric-flask",
    markDispense: "target",
    markVolumeMl: 100,
    dropVolumeMl: 0.05,
    solventAddition: true,
    outputMeasurementId: "final-volume",
    outputLabel: "Final volume",
  }, {
    atomId: "atom.dilute.dropwise-to-mark",
    interaction: { type: "dispenseDrops", sourceDefinitionId: "beral-pipette", targetDefinitionId: "volumetric-flask" },
    roles: { "transfer-pipette": "beral-pipette", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is at the mark.",
  }),
  action("stopper-flask", "place", "Stopper the flask", {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    targetDefinitionId: "volumetric-flask",
    snapZoneId: "volumetric-flask-stopper-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: STOPPER,
    targetInstanceId: FLASK,
  }, {
    atomId: "atom.place.stopper-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "rubber-stopper-set", targetDefinitionId: "volumetric-flask", snapZoneId: "volumetric-flask-stopper-seat" },
    roles: { "vessel-stopper": "rubber-stopper-set", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is stoppered.",
  }),
  action("invert-to-mix", "mix", "Invert the flask to mix", {
    mixOperation: "invert",
    vesselInstanceId: FLASK,
    sourceInstanceId: FLASK,
    vesselDefinitionId: "volumetric-flask",
    inversions: 10,
    tag: "mixed-by-inversion",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "volumetric-flask",
    attachmentChildDefinitionId: "rubber-stopper-set",
    attachmentSnapZoneId: "volumetric-flask-stopper-seat",
    attachmentParentInstanceId: FLASK,
    attachmentChildInstanceId: STOPPER,
  }, {
    atomId: "atom.mix.invert-stoppered-vessel",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "final-volume-vessel": "volumetric-flask", "vessel-stopper": "rubber-stopper-set" },
    success: "The solution is mixed.",
  }),
  action("observe-solution", "observe", "Record the solution's appearance", {
    note: "{{config.solutionObservation}}",
    tag: "solution-observation",
  }, { evidence: ["observe", "notebook"], success: "Observation recorded." }),
];

const nodes = [
  node("place-flask", "Place the volumetric flask", "Place the clean, dry 100 mL volumetric flask on the bench."),
  node("seat-funnel", "Seat the funnel", "Seat the filling funnel in the neck of the volumetric flask."),
  // The original names the boat's mass here; the composable twin drops that slot, so the text names none.
  node("tip-solid-into-funnel", "Tip in the solid", "Tip all of the weighed sodium carbonate from the weighing boat into the funnel."),
  node("rinse-boat-into-funnel", "Rinse the boat",
    "Hold the boat over the funnel and rinse it with three small squirts from the wash bottle, so the last grains wash into the flask.",
    { notebookTag: "boat-rinsed-into-flask" }),
  node("rinse-funnel-into-flask", "Rinse the funnel", "Rinse the inside of the funnel with three small squirts from the wash bottle, so no solid is left on it.",
    { notebookTag: "funnel-rinsed-into-flask" }),
  node("remove-funnel", "Remove the funnel", "Lift the funnel out of the flask and set it on the bench."),
  node("fill-water-half", "Fill about half full", "Add deionized water from the wash bottle until the flask is about half full."),
  node("swirl-to-dissolve", "Swirl to dissolve", "Swirl the flask gently until no solid is left. A stirring rod is never put into a volumetric flask.",
    { notebookTag: "dissolved-by-swirling" }),
  node("fill-water-below-mark", "Fill to below the mark", "Add deionized water from the wash bottle until the level is just below the mark on the neck."),
  node("draw-water-into-pipette", "Fill a dropping pipette", "Draw deionized water from the beaker into the dropping pipette."),
  node("bring-to-mark-dropwise", "Bring to the mark", "Add water one drop at a time until the bottom of the meniscus touches the mark at eye level.",
    { measurementId: "final-volume" }),
  node("stopper-flask", "Stopper the flask", "Seat the stopper firmly in the neck of the flask."),
  node("invert-to-mix", "Invert to mix", "Holding the stopper in place, turn the flask upside down and back about ten times.", { notebookTag: "mixed-by-inversion" }),
  node("observe-solution", "Record the solution's appearance", "Record in the notebook what the finished solution looks like.", undefined, "observation"),
];

const template = technique({
  id: "making-solution-practice",
  title: "Make a Solution",
  learningGoal: "Make up a solution in a volumetric flask: tip in the weighed solid and rinse it in, dissolve it, bring the volume to the mark drop by drop, and mix.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "soluteMassG", valueType: "number", required: true },
    { id: "solutionObservation", valueType: "string", required: true },
  ],
  evidenceOutputs: [
    { id: "final-volume", kind: "measurement", actionId: "bring-to-mark-dropwise", referenceId: "final-volume" },
    { id: "solution-observation", kind: "notebook", actionId: "observe-solution", referenceId: "solution-observation" },
  ],
  successActionId: "observe-solution",
  tags: ["technique", "solution"],
  legacyActionEffects: [evidenceEffect("observe-solution")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "making-solution",
  techniqueId: "making-solution-practice",
  description: "Tip a weighed solid into a volumetric flask, rinse it in, dissolve it, make up to the mark and mix.",
  family: "measurement",
  jobs: [
    { itemId: FLASK, label: "the volumetric flask the solution is made up in" },
    { itemId: BOAT, label: "the weighing boat holding the weighed solid" },
    { itemId: FUNNEL, label: "the funnel the solid goes in through" },
    { itemId: WASH, label: "the wash bottle of water for rinsing and filling" },
    { itemId: WATER, label: "the beaker of water the dropping pipette draws from" },
    { itemId: PIPETTE, label: "the dropping pipette" },
    { itemId: STOPPER, label: "the flask's stopper" },
  ],
  words: [],
  // The solid is the boat's contents; a sheet's materials offer liquids and solutions only.
  materials: [],
  capacity: [],
  values: {
    // 1.060 g: 0.0100 mol of sodium carbonate (105.9884 g/mol, src/studio3d/chemistry/substances.json, IUPAC 2007 as
    // you chose on 2026-11-20), for 100 mL of 0.100 mol/L solution; the same as Weigh a Solid's default.
    soluteMassG: 1.06,
    // Sodium carbonate's solution is colourless; the wording is the 3D scene test's (makingSolutionScene.test.ts).
    solutionObservation: "Clear and colourless",
  },
  settings: [
    // At most 10 g: the shipped setup rule for the original (src/data/standaloneConfigurationSemantics.ts), so the
    // solid dissolves in the half-full flask.
    { slot: "soluteMassG", label: "Sodium carbonate in the weighing boat", unit: "g", max: 10,
      help: "Only when the part is played alone; in an experiment the boat holds what was weighed. At most 10 g, so it dissolves in the half-full flask." },
    { slot: "solutionObservation", label: "The solution's appearance", help: "What the student records once the solution is mixed." },
  ],
  needs: [],
  results: [
    { name: "final-volume", kind: "measurement", unit: "mL", label: "the solution's volume, at the flask's mark", actionId: "bring-to-mark-dropwise" },
    { name: "solution-observation", kind: "notebook", label: "the student's note on the solution", actionId: "observe-solution" },
  ],
  // The flask ends stoppered and inverted, so a part that pours from it takes the stopper out first (C20, 2026-11-22).
  handsOn: { receives: BOAT, passes: FLASK, passesStoppered: STOPPER },
  presets: [{
    // The composable twin a 3D lab composes: it drops the boat's mass, which only fills the practice bench.
    id: "making-solution-3d",
    composable: true,
    choices: { dropSlots: ["soluteMassG"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "making-solution-3d")];
