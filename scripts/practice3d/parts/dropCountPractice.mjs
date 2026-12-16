import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, next, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  ACID_BASE_WASTE_NOTE, ALIQUOT, ANALYTE_BOTTLE, BEVERAGE_INDICATOR, DEIONIZED_WATER, ENDPOINT_SETTINGS, ENDPOINT_SLOTS, INDICATOR,
  INDICATOR_COLOURS, INDICATOR_PH_SETTINGS, INDICATOR_PH_SLOTS, INITIAL, PIPETTE, PUMP, TITRANT_BOTTLE, WASH, WASTE, emptyVessel,
  emptyVesselNodes, materialOf, measure, operation, pipetteWithPump, pourMeasured,
} from "./titrationSteps.mjs";

/**
 * Count Drops to an Indicator Endpoint, a generic part (stage S19, the titration pack, 2026-11-24). A warm-up
 * titration in a test tube: a measured acid with phenolphthalein, then base from its bottle one drop at a time, mixed,
 * looked at and written down after each, until the first colour change that lasts. The drops are counted, not
 * measured: no drop volume is claimed and nothing is worked out. An experiment runs it once per practice acid.
 *
 * The steps are the shipped fruit juice titration's drop-count practice (`public/techniques/beverage-ph-volume-titration
 * .json`, its `practice-hcl-` steps), through the shared trial steps in `titrationSteps.mjs` with the test tube as
 * the vessel and the base's bottle in the burette's place. Two things differ: the waste route is the experiment's
 * setting, and the shipped step titles that call the test tube a flask (a copy error) name the test tube. The base's
 * bottle is a reagent bottle, since the 3D bench has no sodium hydroxide bottle of its own (C23).
 *
 * The numbers are the fruit juice titration's (`public/labs/beverage-acidity.json`, its `practiceContract.hclTrial`):
 * 5.0 mL of 0.10 M HCl measured with the graduated pipette, 0.1 mL of phenolphthalein, the colour turning at pH 8.2
 * and overshot above pH 10, its `practice-hcl` model (0.10 M HCl against 0.10 M NaOH in 0.05 mL drops, so about 100
 * drops) and its 10 mL allowance of base. The acetic acid practice is a second copy with that lab's
 * `practice-acetic` model, its acid and its word on the indicator.
 */
const MODEL = "practice-hcl";
const TUBE = "test-tube-1";

/** The lab's practice acid (`practice-hcl-bottle`) and base (`practice-naoh-bottle`). */
const PRACTICE_HCL = {
  kind: "solution",
  label: "0.10 M HCl",
  volumeMl: 50,
  concentration: { value: 0.1, unit: "M" },
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-liquid",
};
const PRACTICE_NAOH = { ...PRACTICE_HCL, label: "0.10 M NaOH", volumeMl: 100 };

/** Base dropped from its bottle into the test tube, at most the lab's 10 mL in one practice. */
const RIG = {
  trialReferenceId: "practice",
  source: TITRANT_BOTTLE,
  sourceKind: "reagent-bottle",
  receiver: TUBE,
  receiverKind: "test-tube",
  maximumDeliveryMl: 10,
};
/** The test tube, as the emptying steps name it. */
const VESSEL = {
  id: TUBE,
  kind: "test-tube",
  noun: "test tube",
  discardAtom: "atom.transfer.discard-practice-mixture",
  role: "reaction-vessel",
};
const BOTTLE_AND_TUBE = { "liquid-source": "reagent-bottle", "reaction-vessel": "test-tube" };
const TUBE_ONLY = { "reaction-vessel": "test-tube" };

const steps = new Map();
const add = (actionEntry, nodeEntry) => steps.set(actionEntry.id, { action: actionEntry, node: nodeEntry });
const addAll = (actionEntries, nodeEntries) => actionEntries.forEach((entry, index) => add(entry, nodeEntries[index]));
/** A practice operation: the shared trial's step-card operation, with the practice's drops, bottle and test tube. */
const op = (id, label, o, extra, roles, success) => operation(id, label, MODEL, `practice-${o}`, extra, roles, success, INDICATOR_COLOURS, RIG);

const before = ["measure-aliquot", "transfer-aliquot", "indicator-choice", "add-indicator", "start-count"];
const loop = ["deliver", "deliver-mix", "deliver-observe", "deliver-record-point", "deliver-decide"];
const retry = ["retry-dispose", "retry-dispose-rinse", "retry-dispose-discard-rinse", "retry-reset"];
const ids = (list) => list.map((id) => `${id}-node`);

add(measure("measure-aliquot", "Measure the practice acid", ANALYTE_BOTTLE, "reagent-bottle", PIPETTE, "graduated-pipette-10ml", {
  measurementId: ALIQUOT,
  unit: "mL",
  volumeMl: "{{config.aliquotVolumeMl}}",
  aliquotIsTeacherConfigured: true,
}, "Practice acid measured."),
node("measure-aliquot", "Measure the practice acid",
  `Draw {{config.aliquotVolumeMl}} mL of the {{item.${ANALYTE_BOTTLE}}} into the {{item.${PIPETTE}}} with its pump. Never pipette by mouth.`, { measurementId: ALIQUOT }));
add(pourMeasured("transfer-aliquot", "Transfer the acid to the test tube", PIPETTE, "graduated-pipette-10ml", ALIQUOT, ["transfer"],
  "The measured acid is in the test tube.", VESSEL),
node("transfer-aliquot", "Transfer the acid to the test tube",
  `Run the measured acid from the {{item.${PIPETTE}}} into the {{item.${TUBE}}} with the pump.`));
add(action("indicator-choice", "observe", "Confirm the practice indicator", {
  note: "{{word.indicatorNote}}",
  tag: "practice-indicator-choice",
  inputMode: "text",
  inputRole: "studentResponse",
  inputRequired: true,
  inputLabel: "Confirm the practice indicator",
}, {
  evidence: ["indicator-choice"],
  interaction: { type: "recordNotebook" },
  success: "Practice indicator confirmed.",
}), node("indicator-choice", "Confirm the practice indicator", "{{word.indicatorNote}}"));
add(action("add-indicator", "transfer", "Add the approved practice indicator amount", {
  sourceDefinitionId: "phenolphthalein-dropper",
  targetDefinitionId: "test-tube",
  volumeMl: "{{config.indicatorVolumeMl}}",
  sourceInstanceId: INDICATOR,
  targetInstanceId: TUBE,
}, {
  atomId: "atom.transfer.add-practice-indicator",
  evidence: ["transfer", "indicator"],
  interaction: { type: "pourInto", sourceDefinitionId: "phenolphthalein-dropper", targetDefinitionId: "test-tube", valueParameter: "volumeMl" },
  roles: { "indicator-source": "phenolphthalein-dropper", "reaction-vessel": "test-tube" },
  success: "Indicator added to the practice acid.",
}), node("add-indicator", "Add the approved practice indicator amount",
  `Add a few drops of the {{item.${INDICATOR}}} to the acid in the {{item.${TUBE}}}.`));
add(op("start-count", "Start a fresh uncalibrated drop-count practice", "read-initial", {}, BOTTLE_AND_TUBE, "Drop count started."),
  node("start-count", "Start a fresh uncalibrated drop-count practice",
    "Start counting drops from zero. The drops are counted, not measured: no volume is claimed for a drop."));
add({ ...op("deliver", "Add one uncalibrated practice drop", "deliver", {}, BOTTLE_AND_TUBE, "One drop added."),
  atomId: "atom.transfer.titration-practice-deliver", verb: "transfer" },
node("deliver", "Add one uncalibrated practice drop", `Add one drop of the {{item.${TITRANT_BOTTLE}}} to the {{item.${TUBE}}}.`));
add({ ...op("deliver-mix", "Mix the practice addition", "mix", { sourceDefinitionId: "test-tube", sourceInstanceId: TUBE }, TUBE_ONLY,
  "The drop is mixed in."), atomId: "atom.mix.titration-practice-mix", verb: "mix" },
node("deliver-mix", "Mix the practice addition", "Swirl the test tube to mix in the drop."));
add(op("deliver-observe", "Observe the practice indicator", "observe", { sourceDefinitionId: "test-tube", sourceInstanceId: TUBE }, TUBE_ONLY,
  "The colour is observed."),
node("deliver-observe", "Observe the practice indicator", "Look at the colour of the mixture in the test tube."));
add({ ...op("deliver-record-point", "Record drop count and color", "record-point", {}, BOTTLE_AND_TUBE, "The drop and its colour are recorded."),
  atomId: "atom.record.titration-practice-record-point", verb: "record" },
node("deliver-record-point", "Record drop count and color", "Record the number of drops so far and the colour you see."));
add(op("deliver-decide", "Continue, accept, or retry practice", "decide", {
  inputMode: "choice",
  inputRole: "studentResponse",
  inputRequired: true,
  inputLabel: "Practice endpoint decision",
  inputOptions: ["Continue delivery", "Accept endpoint", "Dispose and restart trial"],
  continueNodeId: "deliver-node",
  retryNodeId: "retry-dispose-node",
  loopNodeIds: ids(loop),
}, BOTTLE_AND_TUBE, "Decision made."),
node("deliver-decide", "Continue, accept, or retry practice",
  "Continue while the mixture turns colourless again; accept at the first colour change that lasts; dispose and restart if you have gone past it."));

const pourToWaste = (what) => `Pour the ${what} into the {{item.${WASTE}}}. ${ACID_BASE_WASTE_NOTE}`;
addAll(emptyVessel("discard-mixture", "Discard the practice mixture", "The practice mixture is in the waste.", ACID_BASE_WASTE_NOTE, VESSEL),
  emptyVesselNodes("discard-mixture", "Discard the practice mixture", pourToWaste("practice mixture"), VESSEL));
addAll(emptyVessel("retry-dispose", "Dispose of the rejected practice by the approved route", "The rejected practice is in the waste.", ACID_BASE_WASTE_NOTE, VESSEL),
  emptyVesselNodes("retry-dispose", "Dispose of the rejected practice by the approved route", pourToWaste("rejected mixture"), VESSEL));
add(op("retry-reset", "Archive rejected practice and prepare a fresh aliquot", "archive-retry", {
  restartNodeId: `${before[0]}-node`,
  trialNodeIds: ids([...before, ...loop, ...retry]),
}, BOTTLE_AND_TUBE, "The rejected practice's count is set aside."),
node("retry-reset", "Archive rejected practice and prepare a fresh aliquot",
  "Keep the rejected drop count in your notebook. The practice starts again with fresh acid."));

// The main way through first: where a step has more than one way on, the runtime takes the first unless the step names another.
const main = [...before, ...loop, "discard-mixture", "discard-mixture-rinse", "discard-mixture-discard-rinse"];
const order = [...main, ...retry];

const definition = technique({
  id: "drop-count-practice-3d",
  title: "Count Drops to an Indicator Endpoint",
  learningGoal: "Add base one counted drop at a time to a measured acid with phenolphthalein, mixing and looking after each, and record the drop count at the first lasting colour change.",
  equipment: [
    item(TUBE, "test-tube", "Fresh practice test tube"),
    item(ANALYTE_BOTTLE, "reagent-bottle", "{{material.acid}}", { ...emptyContents(), ...PRACTICE_HCL }),
    item(TITRANT_BOTTLE, "reagent-bottle", "{{material.titrant}}", { ...emptyContents(), ...PRACTICE_NAOH }),
    ...pipetteWithPump("10 mL graduated quantitative pipette"),
    item(INDICATOR, "phenolphthalein-dropper", "Phenolphthalein indicator", { ...emptyContents(), ...BEVERAGE_INDICATOR }),
    item(WASH, "wash-bottle", "Deionized-water wash bottle", { ...emptyContents(), ...DEIONIZED_WATER, volumeMl: 500 }),
    item(WASTE, "waste-beaker", "Teacher-directed titration waste receiver"),
  ],
  actions: order.map((id) => steps.get(id).action),
  nodes: order.map((id) => steps.get(id).node),
  edges: [
    ...main.slice(1).map((id, i) => next(`${main[i]}-node`, `${id}-node`)),
    next("deliver-decide-node", "deliver-node", "Continue practice"),
    next("deliver-decide-node", "retry-dispose-node", "Retry"),
    ...retry.slice(1).map((id, i) => next(`${retry[i]}-node`, `${id}-node`)),
    next("retry-reset-node", `${before[0]}-node`, "Fresh practice"),
  ],
  exitNodeId: "discard-mixture-discard-rinse-node",
  slots: [
    { id: "aliquotVolumeMl", valueType: "number", required: true, defaultValue: 5 },
    { id: "indicatorVolumeMl", valueType: "number", required: true, defaultValue: 0.1 },
    // The burette's tip is never purged here.
    ...ENDPOINT_SLOTS.filter((slot) => slot.id !== "tipPurgeMl"),
    ...INDICATOR_PH_SLOTS,
  ],
  evidenceOutputs: [],
  successActionId: "discard-mixture-discard-rinse",
  tags: ["titration", "acid-base", "indicator", "practice"],
  legacyActionEffects: [evidenceEffect("indicator-choice")],
});
// The part binds the practice's chemistry through its slot, as the shipped technique does, and carries its own copy:
// the fruit juice titration's `practice-hcl` model.
definition.composition.modelSlots = [{ id: MODEL, kind: "titration", sourceModelId: MODEL, required: true }];
definition.titrationModels = [{
  id: MODEL,
  type: "acidBase",
  analyte: { formula: "HCl", role: "acid", strength: "strong" },
  titrant: { formula: "NaOH", role: "base", strength: "strong" },
  analyteMolarityM: 0.1,
  analyteVolumeMl: 5,
  titrantMolarityM: 0.1,
  stoichiometricRatio: { analyte: 1, titrant: 1 },
  dropVolumeMl: 0.05,
  endpointOffsetDrops: 0,
  maxExtraDrops: 5,
  temperatureC: 25,
  waterIonProduct: 1e-14,
  phPrecision: 2,
}];
const template = asComposable(definition);

/** By slot, the shared settings with the practice's own words where the burette's would be wrong. */
const sharedSetting = (slot) => ENDPOINT_SETTINGS.find((setting) => setting.slot === slot);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "drop-count-practice",
  techniqueId: "drop-count-practice-3d",
  description: "A warm-up titration in a test tube: a measured acid with phenolphthalein, then base from its bottle one counted drop at a time, mixed, looked at and written down after each, to the first colour change that lasts. Drops are counted, not measured.",
  family: "titration",
  jobs: [
    { itemId: TUBE, label: "the test tube the practice is done in" },
    // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
    { itemId: ANALYTE_BOTTLE, label: "the bottle of acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle of acid starts with 50 mL")] },
    { itemId: TITRANT_BOTTLE, label: "the bottle of base" },
    { itemId: PIPETTE, label: "the pipette the acid is measured with" },
    { itemId: PUMP, label: "the pump on the pipette" },
    { itemId: INDICATOR, label: "the indicator's dropper bottle" },
    { itemId: WASH, label: "the wash bottle" },
    { itemId: WASTE, label: "the waste beaker" },
  ],
  words: [{ id: "indicatorNote", label: "what the student is told about the indicator",
    defaultValue: "The manual specifies phenolphthalein for HCl. Record the approved few-drop amount." }],
  materials: [
    { id: "titrant", label: "the base", type: "contents", accepts: ["solution"], defaultValue: materialOf(PRACTICE_NAOH), items: [TITRANT_BOTTLE] },
    { id: "acid", label: "the acid", type: "contents", accepts: ["solution"], defaultValue: materialOf(PRACTICE_HCL), items: [ANALYTE_BOTTLE] },
  ],
  // The acid is measured with the pipette: a teacher who asks for more than it holds is told so.
  capacity: [{ itemId: PIPETTE, slots: ["aliquotVolumeMl"] }],
  values: {},
  settings: [
    { slot: "aliquotVolumeMl", label: "Acid in each practice", unit: "mL", min: 0,
      help: "Measured with the graduated pipette. The shipped fruit juice titration's practice measures 5.0 mL." },
    { slot: "indicatorVolumeMl", label: "Phenolphthalein added to the acid", unit: "mL", min: 0,
      help: "A few drops from the dropper bottle. The shipped fruit juice titration adds 0.1 mL." },
    { slot: "maximumIncrementMl", label: "Largest single addition", unit: "mL", min: 0,
      help: "A practice drop may be no larger than this. The shipped fruit juice titration allows 1 mL." },
    sharedSetting("endpointWindowMl"),
    sharedSetting("persistenceSeconds"),
    { slot: "rinseVolumeMl", label: "Rinse water for the emptied test tube", unit: "mL", min: 0,
      help: "Deionized water squirted round the test tube after each practice, then poured to waste. The shipped titration uses 2 mL." },
    ...INDICATOR_PH_SETTINGS,
  ],
  needs: [],
  results: [],
  handsOn: {},
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `drop-count-practice-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
