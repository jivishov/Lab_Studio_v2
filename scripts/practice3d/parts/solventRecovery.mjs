import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique, zeroEmptyBalance } from "../common.mjs";

/**
 * Recover a Solid by Evaporating its Solvent, a generic part (S19 pack 7, extraction and recovery, 2026-11-26, C44).
 * The Quick Ache organic fraction's recovery (`public/techniques/quick-ache-extraction-recovery.json`,
 * `qar-dry-organic-phase-with-mgso4` to `qar-weigh-organic-solid`): dry the fraction over magnesium sulfate, pour the
 * solution off the drying agent into a clean beaker, leave the solvent to evaporate in the fume hood without warming,
 * look for a residue, scrape it onto a weighed watch glass, judge it dry, and weigh it. Its mass is worked out by
 * difference.
 *
 * The runtime's fraction steps keep the shipped 2D contract: the teacher's recovery method, dryness criterion and cooling
 * limit go with every step. The residue's mass is what the fraction held (`residueFromSolutes`, C42). Nothing is warmed,
 * so the 2D cooling reading is not a step here.
 */
const FLASK = "erlenmeyer-flask-250ml-1";
const AGENT = "reagent-bottle-1";
const SPATULA = "spatula-1";
const RECEIVER = "beaker-250ml-1";
const GLASS = "watch-glass-1";
const BALANCE = "analytical-balance-1";

// Played alone: the Quick Ache upper layer, acetaminophen in ethyl acetate: the 0.16 g that Separate Two Layers' sample
// holds when it is played alone, which its 25 mL dissolve (about 0.21 g at 25 °C). It was 1.2 g, more than 28 mL of
// ethyl acetate holds, until the fidelity review of S00-S20 (M13, 2026-11-27).
const fraction = {
  label: "Ethyl acetate layer", kind: "solution", visualState: "separated-fraction",
  solutes: [{ id: "qar-acetaminophen", label: "Acetaminophen", amount: 0.16, unit: "g" }],
};
const dryingAgent = {
  label: "Anhydrous magnesium sulfate", kind: "solid", visualState: "powder",
  solutes: [{ id: "magnesium-sulfate", label: "Magnesium sulfate", amount: 50, unit: "g" }],
};

const equipment = [
  item(FLASK, "erlenmeyer-flask-250ml", "Upper-layer flask", {
    ...emptyContents(), kind: fraction.kind, label: fraction.label, volumeMl: "{{config.fractionVolumeMl}}", wetState: "wet",
    visualState: fraction.visualState, solutes: fraction.solutes,
  }),
  item(AGENT, "reagent-bottle", "{{material.dryingAgent}}", {
    ...emptyContents(), kind: "solid", label: dryingAgent.label, massG: 50, visualState: dryingAgent.visualState, solutes: dryingAgent.solutes,
  }),
  item(SPATULA, "spatula", "Spatula"),
  item(RECEIVER, "beaker-250ml", "Evaporating beaker"),
  item(GLASS, "watch-glass", "Labelled watch glass"),
  item(BALANCE, "analytical-balance", "Analytical balance", undefined, "workbench"),
];

// The teacher's recovery controls, which every fraction step carries (the runtime checks they never change).
const CONTROLS = {
  recoveryMethod: "external-unheated-evaporation",
  drynessCriterion: "{{config.drynessCriterion}}",
  coolingLimitC: 40,
  recoverySetupApproved: true,
};
const fractionStep = (id, verb, label, operation, source, target, input, options, extra = {}) => ({
  ...action(id, verb, label, { sourceInstanceId: source.id, sourceDefinitionId: source.kind, ...(target ? { targetDefinitionId: target.kind } : {}),
    ...input, ...CONTROLS, ...extra }, {
    evidence: ["classroom-observation", "fraction-provenance"],
    interaction: { type: "recordNotebook", valueParameter: "inputKey" },
    roles: { "recovery-vessel": source.kind },
    ...options,
  }),
  fractionHandling: { operation, sourceInstanceId: source.id, fractionId: "{{word.fractionId}}", ...(target ? { targetInstanceId: target.id } : {}) },
});
const choice = (inputKey, inputLabel, inputOptions) => ({ inputMode: "choice", inputRole: "studentResponse", inputKey, inputLabel, inputOptions, inputRequired: true });
const ON = {
  flask: { id: FLASK, kind: "erlenmeyer-flask-250ml" },
  beaker: { id: RECEIVER, kind: "beaker-250ml" },
  glass: { id: GLASS, kind: "watch-glass" },
};
const glassTo = (id, label, place, success) => action(id, "place", label, {
  equipmentDefinitionId: "watch-glass", equipmentInstanceId: GLASS, moveFromHolder: true, ...place,
}, { atomId: "atom.place.weighed-vessel", roles: { "weighed-vessel": "watch-glass" }, success });
const onPan = { targetDefinitionId: "analytical-balance", targetInstanceId: BALANCE, location: "snapZone", snapZoneId: "analytical-balance-pan" };
const weighing = (id, label, inputLabel, measurementId) => ({
  ...action(id, "weigh", label, {
    sourceDefinitionId: "watch-glass", sourceInstanceId: GLASS, targetDefinitionId: "analytical-balance", targetInstanceId: BALANCE,
    instrumentDefinitionId: "analytical-balance", maxSafeTemperatureC: 40,
    inputMode: "numeric", inputRole: "studentResponse", inputLabel, inputMin: 0, inputMinExclusive: true, inputStep: 0.0001, inputRequired: true, unit: "g",
  }, { atomId: "atom.weigh.dry-assembly", roles: { "balance-instrument": "analytical-balance", "dried-assembly": "watch-glass" }, success: "Reading taken." }),
  mass: { source: "action-input", outputMeasurementId: measurementId },
});
const recording = (id, label, measurementId, name) => action(id, "record", label, {
  measurementId, label: name, unit: "g", copyExistingMeasurementOnly: true,
}, { evidence: ["record", "notebook"], success: "Mass recorded.", interaction: { type: "recordNotebook", valueParameter: "measurementId" } });

const [zeroAction, zeroNode] = zeroEmptyBalance("zero-balance", BALANCE, 4);

const actions = [
  {
    ...action("add-drying-agent", "transfer", `Add the {{word.agent}} to the {{noun.${FLASK}}}`, {
      sourceDefinitionId: "reagent-bottle", sourceInstanceId: AGENT, targetDefinitionId: "erlenmeyer-flask-250ml", targetInstanceId: FLASK,
      massG: "{{config.dryingAgentMassG}}", massIsPlanTargetNotMeasurement: true, visualState: "cloudy-liquid",
    }, {
      atomId: "atom.transfer.add-drying-agent",
      evidence: ["transfer"],
      interaction: { type: "pourInto", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "erlenmeyer-flask-250ml" },
      roles: { "drying-agent-source": "reagent-bottle", "phase-receiver": "erlenmeyer-flask-250ml", "solid-transfer-tool": "spatula" },
      success: `The {{word.fraction}} is over the {{word.agent}}.`,
    }),
    solidTransfer: { mode: "measured-portion", destinationRepresentation: "physical" },
  },
  action("observe-drying", "observe", "Record that the solution is dry", {
    note: "{{config.dryingObservation}}", tag: "drying-agent-observation",
  }, { evidence: ["observe", "notebook"], interaction: { type: "recordNotebook", valueParameter: "note" }, success: "Observation recorded." }),
  fractionStep("separate-agent", "transfer", `Pour the solution off the {{word.agent}} into the {{noun.${RECEIVER}}}`, "remove-drying-agent", ON.flask, ON.beaker,
    choice("agent-separated", "The solution is poured off, the drying agent left behind", ["agent-separated"]),
    { atomId: "atom.transfer.fraction-remove-drying-agent", success: `The dried solution is in the {{noun.${RECEIVER}}}.` }),
  fractionStep("evaporate", "dry", "Leave the solvent to evaporate", "remove-solvent", ON.beaker, undefined, {
    inputMode: "choice", inputRole: "studentResponse", inputKey: "solvent-left", inputLabel: "Has all of the solvent gone?",
    inputOptions: ["no-solvent-left", "solvent-remains"], inputRequired: true,
  }, { atomId: "atom.dry.fraction-remove-solvent", success: "No solvent is left." }, { residueFromSolutes: true }),
  fractionStep("observe-residue", "observe", "Look for a residue", "observe-residue", ON.beaker, undefined,
    choice("residue", "What is left in the beaker", ["residue-present", "no-residue", "incomplete"]),
    { atomId: "atom.observe.fraction-observe-residue", success: "A solid residue is left." }),
  zeroAction,
  glassTo("glass-on-balance", "Put the watch glass on the balance pan", onPan, "The watch glass is on the pan."),
  weighing("weigh-glass", "Read the watch glass's mass", "Balance display for the empty watch glass (g)", "residue-glass-mass"),
  recording("record-glass", "Record the watch glass's mass", "residue-glass-mass", "Watch glass mass"),
  glassTo("glass-off-balance", "Take the watch glass off the balance", { location: "workbench" }, "The watch glass is on the bench."),
  fractionStep("collect-residue", "transfer", "Scrape the residue onto the watch glass", "collect-residue", ON.beaker, ON.glass,
    choice("residue-collected", "The residue is on the watch glass", ["collected"]),
    { atomId: "atom.transfer.fraction-collect-residue", success: "The residue is on the watch glass." }),
  fractionStep("observe-dryness", "dry", "Judge whether the solid is dry", "observe-dryness", ON.glass, undefined,
    choice("dryness", "Is the solid dry, by your teacher's test?", ["dry", "wet", "uncertain"]),
    { atomId: "atom.dry.fraction-observe-dryness", success: "The solid is dry." }),
  glassTo("residue-on-balance", "Put the watch glass back on the balance pan", onPan, "The watch glass and solid are on the pan."),
  weighing("weigh-residue", "Read the watch glass and solid's mass", "Balance display for the watch glass and dry solid (g)", "residue-combined-mass"),
  recording("record-residue", "Record the watch glass and solid's mass", "residue-combined-mass", "Watch glass and dry solid"),
  action("residue-by-difference", "calculate", "Work out the solid's mass", {
    calculationId: "residue-mass",
    template: "gravimetricPrecipitateMass",
    combinedMassMeasurementId: "residue-combined-mass",
    watchGlassMassMeasurementId: "residue-glass-mass",
    tolerance: 0.001,
  }, { evidence: ["calculate"], success: "Mass worked out." }),
];

const nodes = [
  node("add-drying-agent", "Dry the solution",
    `With the {{item.${SPATULA}}}, add about {{config.dryingAgentMassG}} g of {{word.agent}} from the {{item.${AGENT}}} to the {{word.fraction}} and swirl.`),
  node("observe-drying", "Is it dry?", "Swirl again: once some of the powder moves freely, like snow, the solution is dry. Record what you see.",
    { notebookTag: "drying-agent-observation" }),
  node("separate-agent", "Pour off the solution",
    `Pour the clear solution carefully into the clean {{item.${RECEIVER}}}, leaving the {{word.agent}} behind in the flask.`),
  node("evaporate", "Evaporate the solvent",
    `Leave the {{noun.${RECEIVER}}} in the fume hood, without warming it, until the {{word.solvent}} has gone. Say whether any is left.`),
  node("observe-residue", "Look for a residue", `Look into the {{noun.${RECEIVER}}} and record whether a solid is left.`),
  zeroNode,
  node("glass-on-balance", "Put the watch glass on the balance", "Put the clean, dry, labelled watch glass on the balance pan."),
  node("weigh-glass", "Read its mass", "Read the balance and enter the empty watch glass's mass.", { measurementId: "residue-glass-mass" }),
  node("record-glass", "Record the mass", "Record the watch glass's mass in your notebook.", { measurementId: "residue-glass-mass" }),
  node("glass-off-balance", "Take the glass off", "Take the watch glass off the balance and set it on the bench."),
  node("collect-residue", "Collect the residue", `With the {{item.${SPATULA}}}, scrape all of the solid out of the {{noun.${RECEIVER}}} onto the watch glass.`),
  node("observe-dryness", "Is the solid dry?", "Look at the solid against your teacher's test for dryness and record what you find."),
  node("residue-on-balance", "Back on the balance", "Put the watch glass with the solid back on the balance pan."),
  node("weigh-residue", "Read the mass", "Read the balance and enter the watch glass and solid's mass.", { measurementId: "residue-combined-mass" }),
  node("record-residue", "Record the mass", "Record the watch glass and solid's mass in your notebook.", { measurementId: "residue-combined-mass" }),
  node("residue-by-difference", "Work out the solid's mass", "Subtract the watch glass's mass from the mass of the watch glass and solid.",
    { calculationId: "residue-mass" }, "calculation"),
];

const template = technique({
  id: "solvent-recovery-practice",
  title: "Recover a Solid by Evaporating its Solvent",
  learningGoal: "Recover the solid an organic layer holds: dry the solution with magnesium sulfate, pour it off the drying agent, evaporate the solvent without warming it, and weigh the residue by difference.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "fractionVolumeMl", valueType: "number", required: true },
    { id: "dryingAgentMassG", valueType: "number", required: true },
    { id: "dryingObservation", valueType: "string", required: true },
    { id: "drynessCriterion", valueType: "string", required: true },
  ],
  evidenceOutputs: [
    { id: "residue-glass-mass", kind: "measurement", actionId: "weigh-glass", referenceId: "residue-glass-mass" },
    { id: "residue-combined-mass", kind: "measurement", actionId: "weigh-residue", referenceId: "residue-combined-mass" },
    { id: "residue-mass", kind: "calculation", actionId: "residue-by-difference", referenceId: "residue-mass" },
  ],
  successActionId: "weigh-residue",
  tags: ["extraction", "recovery", "gravimetry", "quick-ache"],
  legacyActionEffects: [evidenceEffect("observe-drying"), evidenceEffect("record-glass"), evidenceEffect("record-residue"),
    { actionId: "residue-by-difference", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "solvent-recovery",
  techniqueId: "solvent-recovery-practice",
  description: "Dry an organic layer, evaporate its solvent without warming, and weigh the solid left by difference.",
  family: "separation",
  jobs: [
    { itemId: FLASK, label: "the flask holding the layer to recover" },
    { itemId: AGENT, label: "the bottle of drying agent" },
    { itemId: SPATULA, label: "what adds the drying agent and scrapes out the solid" },
    { itemId: RECEIVER, label: "the beaker the solvent evaporates from" },
    { itemId: GLASS, label: "the watch glass the solid is weighed on" },
    { itemId: BALANCE, label: "the balance" },
  ],
  words: [
    { id: "fraction", label: "the layer, as the steps name it", defaultValue: "ethyl acetate layer" },
    { id: "fractionId", label: "the fraction's name in the notebook", defaultValue: "organic" },
    { id: "solvent", label: "the solvent, as the steps name it", defaultValue: "ethyl acetate" },
    { id: "agent", label: "the drying agent, as the steps name it", defaultValue: "magnesium sulfate" },
  ],
  materials: [
    { id: "dryingAgent", label: "the drying agent", type: "contents", accepts: ["solid"], defaultValue: dryingAgent, items: [AGENT] },
  ],
  capacity: [],
  values: {
    fractionVolumeMl: 28,
    dryingAgentMassG: 1,
    dryingObservation: "Some of the powder moves freely when swirled, and the solution is clear.",
    drynessCriterion: "free-flowing crystals with no smell of solvent",
  },
  settings: [
    { slot: "fractionVolumeMl", label: "The layer in the flask", unit: "mL",
      help: "Only when the part is played alone; in an experiment the flask holds the drained layer." },
    { slot: "dryingAgentMassG", label: "Drying agent added", unit: "g", min: 0.2, max: 10 },
    { slot: "dryingObservation", label: "What the student sees when the solution is dry" },
    { slot: "drynessCriterion", label: "The teacher's test for a dry solid" },
  ],
  needs: [],
  results: [
    { name: "residue-glass-mass", kind: "measurement", unit: "g", label: "the empty watch glass's mass", actionId: "weigh-glass" },
    { name: "residue-combined-mass", kind: "measurement", unit: "g", label: "the watch glass and dry solid's mass", actionId: "weigh-residue" },
    { name: "residue-mass", kind: "calculation", unit: "g", label: "the recovered solid's mass, by difference", actionId: "residue-by-difference" },
  ],
  handsOn: { receives: FLASK, passes: GLASS },
  presets: [{
    // The composable twin: it drops the flask's volume, which only fills the practice bench.
    id: "solvent-recovery-3d",
    composable: true,
    choices: { dropSlots: ["fractionVolumeMl"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "solvent-recovery-3d")];
