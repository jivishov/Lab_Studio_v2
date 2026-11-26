import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";
import { volumetricSteps } from "./volumetricSteps.mjs";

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

// The flask, funnel, rinse, fill, mark, stopper and inversion steps, shared with Rinse a Solution into a Volumetric
// Flask since the brass pack (volumetricSteps.mjs).
const flaskSteps = volumetricSteps({ flask: FLASK, funnel: FUNNEL, wash: WASH, water: WATER, pipette: PIPETTE, stopper: STOPPER });
const { FUNNEL_SEATED, rinse, fill } = flaskSteps;

const actions = [
  flaskSteps.placeFlask,
  flaskSteps.seatFunnel,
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
  flaskSteps.rinseFunnel,
  flaskSteps.removeFunnel,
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
  flaskSteps.fillBelowMark,
  flaskSteps.drawWater,
  flaskSteps.toMark,
  flaskSteps.stopperFlask,
  flaskSteps.invertToMix,
  flaskSteps.observe,
];

const nodes = [
  flaskSteps.nodes.placeFlask,
  flaskSteps.nodes.seatFunnel,
  // The original names the boat's mass here; the composable twin drops that slot, so the text names none.
  node("tip-solid-into-funnel", "Tip in the solid", "Tip all of the weighed sodium carbonate from the weighing boat into the funnel."),
  node("rinse-boat-into-funnel", "Rinse the boat",
    "Hold the boat over the funnel and rinse it with three small squirts from the wash bottle, so the last grains wash into the flask.",
    { notebookTag: "boat-rinsed-into-flask" }),
  flaskSteps.nodes.rinseFunnel,
  flaskSteps.nodes.removeFunnel,
  node("fill-water-half", "Fill about half full", "Add deionized water from the wash bottle until the flask is about half full."),
  node("swirl-to-dissolve", "Swirl to dissolve", "Swirl the flask gently until no solid is left. A stirring rod is never put into a volumetric flask.",
    { notebookTag: "dissolved-by-swirling" }),
  flaskSteps.nodes.fillBelowMark,
  flaskSteps.nodes.drawWater,
  flaskSteps.nodes.toMark,
  flaskSteps.nodes.stopperFlask,
  flaskSteps.nodes.invertToMix,
  flaskSteps.nodes.observe,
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
