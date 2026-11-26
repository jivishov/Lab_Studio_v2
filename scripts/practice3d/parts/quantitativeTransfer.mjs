import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";
import { volumetricSteps } from "./volumetricSteps.mjs";

/**
 * Rinse a Solution into a Volumetric Flask, a generic part (stage S19, the brass pack, 2026-11-26). A solution made in
 * a beaker is poured whole into a 100 mL volumetric flask through a funnel, the beaker and the funnel are rinsed into
 * the flask, and the flask is made up to the mark drop by drop, stoppered and inverted.
 *
 * The steps are the shipped Brass Spectrophotometry's quantitative transfer (`public/techniques/brass-spectrophotometry
 * .json`, "transfer-digest-action", the four "rinse-beaker" and "transfer-rinse" pairs and "dilute-unknown-to-mark-
 * action"). Where that technique collects each 5 mL rinse in the beaker and pours it in, here each squirt runs through
 * the funnel into the flask as the beaker is rinsed, as Make a Solution rinses its boat (decided 2026-10-04): four
 * squirts of 5 mL, the same water in the same flask. The flask, funnel, mark, stopper and inversion steps are Make a
 * Solution's (`volumetricSteps.mjs`), so the flask is brought to the mark with a dropping pipette rather than in one
 * pour from the wash bottle.
 *
 * The pour uses the brass technique's atom, the only atom for pouring a whole solution into a volumetric flask; its
 * documentation names the brass digest, the student's text does not (C47).
 *
 * As a part it receives the beaker and hands on the flask, stoppered. Played alone, the beaker holds the brass
 * technique's digest after its 50 mL of water: 56 mL of copper(II) solution, 1.05 g of copper (1.500 g of 70% brass,
 * C46). Its preset, the composable twin, drops that volume, which only fills the practice bench: in an experiment the
 * beaker holds what an earlier part made.
 */
const FLASK = "volumetric-flask-1";
const BEAKER = "beaker-250ml-1";
const FUNNEL = "funnel-1";
const WASH = "wash-bottle-1";
const WATER = "water-beaker-1";
const PIPETTE = "water-pipette-1";
const STOPPER = "flask-stopper-1";

const water = (volumeMl) => ({
  ...emptyContents(), kind: "liquid", label: "Deionized water", volumeMl, wetState: "wet", visualState: "clear-liquid",
});
// The practice bench's beaker: the brass digest diluted with 50 mL of water, drawn in the registry's copper look.
const digest = {
  ...emptyContents(),
  kind: "solution",
  label: "Brass digest",
  volumeMl: "{{config.solutionVolumeMl}}",
  solutes: [{ id: "copper", label: "Copper", amount: 1.05, unit: "g" }],
  wetState: "wet",
  visualState: "copper-blue-solution",
};

const equipment = [
  item(FLASK, "volumetric-flask", "100 mL volumetric flask"),
  item(BEAKER, "beaker-250ml", "Solution beaker", digest, "workbench"),
  item(FUNNEL, "funnel", "Filling funnel"),
  item(WASH, "wash-bottle", "Wash bottle", water(500)),
  item(WATER, "beaker-150ml", "Deionized water beaker", water(50)),
  item(PIPETTE, "beral-pipette", "Water pipette"),
  item(STOPPER, "rubber-stopper-set", "Flask stopper"),
];

const flaskSteps = volumetricSteps({ flask: FLASK, funnel: FUNNEL, wash: WASH, water: WATER, pipette: PIPETTE, stopper: STOPPER });

const actions = [
  flaskSteps.placeFlask,
  flaskSteps.seatFunnel,
  action("pour-solution-into-funnel", "transfer", "Pour the {{word.solution}} into the funnel", {
    sourceDefinitionId: "beaker-250ml",
    sourceInstanceId: BEAKER,
    targetDefinitionId: "volumetric-flask",
    targetInstanceId: FLASK,
    requireFullTransfer: true,
    ...flaskSteps.FUNNEL_SEATED,
  }, {
    atomId: "atom.transfer.brass-digest-to-volumetric-flask",
    // With no volume the callout would ask for one; all of it is poured.
    interaction: { type: "pourInto", sourceDefinitionId: "beaker-250ml", targetDefinitionId: "volumetric-flask" },
    roles: { "mixture-source": "beaker-250ml", "receiving-vessel": "volumetric-flask" },
    success: "The {{word.solution}} is in the flask.",
  }),
  flaskSteps.rinse("rinse-beaker-into-funnel", "Rinse the beaker into the funnel", BEAKER, "beaker-250ml", "beaker-rinsed-into-flask",
    "The beaker is rinsed into the flask.", { portions: 4, volumeMl: 5 }),
  flaskSteps.rinseFunnel,
  flaskSteps.removeFunnel,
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
  node("pour-solution-into-funnel", "Pour in the solution", `Pour all of the {{word.solution}} from the {{noun.${BEAKER}}} into the funnel, slowly, so it does not overflow.`),
  node("rinse-beaker-into-funnel", "Rinse the beaker",
    `Rinse the inside of the {{noun.${BEAKER}}} with four 5 mL squirts from the wash bottle, pouring each into the funnel, so none of the {{word.solution}} is left behind.`,
    { notebookTag: "beaker-rinsed-into-flask" }),
  flaskSteps.nodes.rinseFunnel,
  flaskSteps.nodes.removeFunnel,
  flaskSteps.nodes.fillBelowMark,
  flaskSteps.nodes.drawWater,
  flaskSteps.nodes.toMark,
  flaskSteps.nodes.stopperFlask,
  flaskSteps.nodes.invertToMix,
  flaskSteps.nodes.observe,
];

const template = technique({
  id: "quantitative-transfer-practice",
  title: "Rinse a Solution into a Volumetric Flask",
  learningGoal: "Move a solution into a volumetric flask without losing any: pour it in through a funnel, rinse the beaker and the funnel in, make up to the mark drop by drop, and mix.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "solutionVolumeMl", valueType: "number", required: true },
    { id: "solutionObservation", valueType: "string", required: true },
  ],
  evidenceOutputs: [
    { id: "final-volume", kind: "measurement", actionId: "bring-to-mark-dropwise", referenceId: "final-volume" },
    { id: "solution-observation", kind: "notebook", actionId: "observe-solution", referenceId: "solution-observation" },
  ],
  successActionId: "observe-solution",
  tags: ["technique", "solution", "quantitative-transfer"],
  legacyActionEffects: [evidenceEffect("observe-solution")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "quantitative-transfer",
  techniqueId: "quantitative-transfer-practice",
  description: "Pour a solution into a volumetric flask through a funnel, rinse the beaker and the funnel in, make up to the mark and mix.",
  family: "measurement",
  jobs: [
    { itemId: FLASK, label: "the volumetric flask the solution is made up in" },
    { itemId: BEAKER, label: "the beaker holding the solution" },
    { itemId: FUNNEL, label: "the funnel the solution goes in through" },
    { itemId: WASH, label: "the wash bottle of water for rinsing and filling" },
    { itemId: WATER, label: "the beaker of water the dropping pipette draws from" },
    { itemId: PIPETTE, label: "the dropping pipette" },
    { itemId: STOPPER, label: "the flask's stopper" },
  ],
  words: [{ id: "solution", label: "the solution, as the steps name it", defaultValue: "brass digest" }],
  // The beaker's solution is the earlier part's; played alone it is the brass digest.
  materials: [],
  capacity: [],
  values: {
    // The brass technique's digest: about 6 mL of nitric acid and the teacher's 50 mL of water.
    solutionVolumeMl: 56,
    solutionObservation: "Clear and blue",
  },
  settings: [
    { slot: "solutionVolumeMl", label: "Solution in the beaker", unit: "mL", max: 65,
      help: "Only when the part is played alone; in an experiment the beaker holds what was made. At most 65 mL, so the beaker's 20 mL of rinses and the funnel's 9 mL leave room below the mark." },
    { slot: "solutionObservation", label: "The solution's appearance", help: "What the student records once the flask is mixed." },
  ],
  needs: [],
  results: [
    { name: "final-volume", kind: "measurement", unit: "mL", label: "the solution's volume, at the flask's mark", actionId: "bring-to-mark-dropwise" },
    { name: "solution-observation", kind: "notebook", label: "the student's note on the solution", actionId: "observe-solution" },
  ],
  // The flask ends stoppered and inverted, so a part that pours from it takes the stopper out first (C20).
  handsOn: { receives: BEAKER, passes: FLASK, passesStoppered: STOPPER },
  presets: [{
    // The composable twin a 3D lab composes: it drops the beaker's volume, which only fills the practice bench.
    id: "quantitative-transfer-3d",
    composable: true,
    choices: { dropSlots: ["solutionVolumeMl"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "quantitative-transfer-3d")];
