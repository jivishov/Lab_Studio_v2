import { action, emptyContents, evidenceEffect, item, next, node } from "../common.mjs";

/**
 * The titration parts' shared pieces (stage S19, the titration pack, 2026-11-23): the bench items every titration
 * part names the same way, so one part hands the clamped burette on to the next, the titrant played alone, and the
 * steps of one titration trial. Not a part of its own: `build.mjs` lists only the part modules.
 *
 * The labels and contents are the hydrogen peroxide titration's bench (`public/labs/hydrogen-peroxide-redox
 * -titration.json`, `initialState.equipment`): its ring stand and burette clamp, its 50 mL burette, its titration
 * flask, its waste container and its potassium permanganate stock, which that lab standardizes against the iron(II)
 * standard, and the acid, glassware and wash bottle each trial uses. The acid-base parts add the acid-base
 * titration's bottles, indicator and pH meter (`public/labs/acid-base-titration.json`), the pH-curve part the fruit
 * juice titration's (`public/labs/beverage-acidity.json`), and the formal pH-curve part the titration curves
 * experiment's (`public/labs/acid-base-titration-curves.json`), below.
 */
export const STAND = "ring-stand-1";
export const BURETTE = "burette-1";
export const TITRANT_BOTTLE = "titrant-bottle-1";
export const WASTE = "waste-beaker-1";
export const FLASK = "titration-flask-1";
export const ANALYTE_BOTTLE = "analyte-bottle-1";
export const ACID_BOTTLE = "acid-bottle-1";
export const CYLINDER = "graduated-cylinder-1";
export const PIPETTE = "graduated-pipette-1";
export const PUMP = "pipette-pump-1";
export const FUNNEL = "funnel-1";
export const WASH = "wash-bottle-1";
export const INDICATOR = "indicator-dropper-1";
export const PH_METER = "ph-meter-1";

/** The hydrogen peroxide titration's titrant, as its bench holds it (`permanganate-stock-1`). */
export const PERMANGANATE = {
  kind: "solution",
  label: "Potassium permanganate solution",
  volumeMl: 240,
  solutes: [{ id: "potassium-permanganate", label: "Potassium permanganate", amount: 0.00489792, unit: "mol" }],
  concentration: { value: 0.020408, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "permanganate-solution",
};

/** Its iron(II) standard (`iron-standard-1`). */
export const IRON_STANDARD = {
  kind: "solution",
  label: "0.100 M Fe(NH4)2(SO4)2 solution",
  volumeMl: 100,
  solutes: [{ id: "iron-ii", label: "Fe2+", amount: 0.01, unit: "mol" }],
  concentration: { value: 0.1, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "redox-colorless-solution",
};

/** Its sulfuric acid (`sulfuric-acid-1`). */
export const SULFURIC_ACID = {
  kind: "solution",
  label: "6 M sulfuric acid",
  volumeMl: 100,
  solutes: [{ id: "sulfuric-acid", label: "H2SO4", amount: 0.6, unit: "mol" }],
  concentration: { value: 6, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "redox-colorless-solution",
};

/** Its wash bottle's deionized water (`redox-wash-bottle-1`). */
export const DEIONIZED_WATER = {
  kind: "liquid",
  label: "deionized water",
  volumeMl: 250,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-liquid",
};

/** The acid-base titration's titrant (`naoh-bottle-1`). */
export const SODIUM_HYDROXIDE = {
  kind: "solution",
  label: "0.100 M NaOH",
  volumeMl: 120,
  solutes: [{ id: "sodium-hydroxide", label: "Sodium hydroxide", amount: 0.012, unit: "mol" }],
  concentration: { value: 0.1, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "clear-solution",
};

/** Its acid of unknown concentration, acetic acid (`unknown-acid-bottle-1`). */
export const UNKNOWN_ACID = {
  kind: "solution",
  label: "Acetic acid of unknown learner-facing concentration",
  volumeMl: 120,
  solutes: [{ id: "acetic-acid", label: "Acetic acid", amount: 0.011904, unit: "mol" }],
  concentration: { value: 0.0992, unit: "M" },
  contamination: [],
  wetState: "wet",
  visualState: "clear-solution",
};

/** Its indicator (`phenolphthalein-dropper-1`). */
export const PHENOLPHTHALEIN = {
  kind: "solution",
  label: "Phenolphthalein indicator",
  volumeMl: 30,
  solutes: [{ id: "phenolphthalein", label: "Phenolphthalein", amount: 0.03, unit: "g" }],
  contamination: [],
  wetState: "wet",
  visualState: "indicator-solution",
};

/** Its wash bottle's rinse water (`titration-rinse-water`). */
export const RINSE_WATER = {
  kind: "liquid",
  label: "Rinse water",
  volumeMl: 500,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-liquid",
};

/** The fruit juice titration's titrant (`quantitative-naoh-010`). */
export const BEVERAGE_NAOH = {
  kind: "solution",
  label: "0.10 M NaOH",
  volumeMl: 250,
  concentration: { value: 0.1, unit: "M" },
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-liquid",
};

/**
 * Its first beverage (`beverage-a-sample`). What the beverage is the teacher says; its acid is the lab's
 * `beverage-a-sample` model, so the bottle names no solute.
 */
export const BEVERAGE_A = {
  kind: "solution",
  label: "Teacher-assigned beverage A; identity and state required",
  volumeMl: 100,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "teacher-configured-beverage",
};

/** Its phenolphthalein (`phenolphthalein-practice-dropper`). */
export const BEVERAGE_INDICATOR = {
  kind: "solution",
  label: "Phenolphthalein indicator",
  volumeMl: 10,
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "indicator-solution",
};

/**
 * The titration curves experiment's titrant and sample (`formal-titrant-stock` and `formal-analyte-stock` in
 * `public/labs/acid-base-titration-curves.json`). Which acid and base they are is the teacher's chosen pairing, so the
 * bottles name none; the runtime titrates the pairing's model.
 */
export const FORMAL_TITRANT = {
  kind: "solution",
  label: "Configured formal-trial titrant; identity is supplied by the selected context model",
  volumeMl: 250,
  concentration: { value: 0.1, unit: "M" },
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-solution",
};
export const FORMAL_SAMPLE = {
  kind: "solution",
  label: "Configured formal-trial analyte; identity is supplied by the selected context model",
  volumeMl: 125,
  concentration: { value: 0.1, unit: "M" },
  solutes: [],
  contamination: [],
  wetState: "wet",
  visualState: "clear-solution",
};

/** What a titrant material names: the contents a teacher may swap, not the amounts in the bottle. */
export const materialOf = (contents) => ({ label: contents.label, kind: contents.kind, visualState: contents.visualState, solutes: contents.solutes });

/** The ring stand with its burette clamp and the burette, both on the tray. */
export const standItem = () => item(STAND, "ring-stand-clamp", "Ring stand and burette clamp");
export const buretteItem = () => item(BURETTE, "burette-50ml", "50 mL burette");

/** The 250 mL Erlenmeyer flask each trial is titrated in, on the tray. */
export const flaskItem = () => item(FLASK, "erlenmeyer-flask-250ml", "Titration flask");

/** The titrant's bottle, named for the titrant material, holding the hydrogen peroxide titration's stock unless told otherwise. */
export const titrantBottle = (contents = PERMANGANATE) => item(TITRANT_BOTTLE, "reagent-bottle", "{{material.titrant}}", { ...emptyContents(), ...contents });

/** The empty waste beaker the rinsings and spent mixtures go into. */
export const wasteBeaker = () => item(WASTE, "waste-beaker", "Instructor-designated waste container");

/**
 * The 10 mL graduated pipette on the bench with its pump already fitted (fidelity review M11, decided 2026-11-27): the
 * pump starts seated in the pipette's pump seat, as the prepared stand starts the burette in its clamp, and every draw
 * into the pipette and delivery from it requires the pump there (`PUMP_GATE`). The pipette lies on the bench, not the
 * shelf, because the bench draws a seated part on its holder only where that holder lies on the bench.
 */
export const pipetteWithPump = (label = "10 mL graduated pipette") => [
  item(PIPETTE, "graduated-pipette-10ml", label, emptyContents(), "workbench"),
  { ...item(PUMP, "pipette-pump", "Pipette pump", emptyContents(), "snapZone"), snapZoneId: "graduated-pipette-pump-seat" },
];

/** What a draw into the graduated pipette, or a delivery from it, requires: the pump seated on it. */
const PUMP_GATE = {
  requiredAttachmentState: "attached",
  attachmentParentDefinitionId: "graduated-pipette-10ml",
  attachmentChildDefinitionId: "pipette-pump",
  attachmentSnapZoneId: "graduated-pipette-pump-seat",
  attachmentParentInstanceId: PIPETTE,
  attachmentChildInstanceId: PUMP,
};

/** The pump's gate and role for a step that draws into or runs out of `tool`, when that is the graduated pipette. */
const pumpFor = (tool) => (tool === PIPETTE
  ? { parameters: PUMP_GATE, roles: { "pipette-filler": "pipette-pump" } }
  : { parameters: {}, roles: {} });

/** What Prepare a Burette leaves: the stand on the bench, the empty burette clamped in it and the empty flask under its tip. */
export const preparedStand = () => [
  item(STAND, "ring-stand-clamp", "Ring stand and burette clamp", emptyContents(), "workbench"),
  { ...item(BURETTE, "burette-50ml", "50 mL burette", emptyContents(), "snapZone"), snapZoneId: "ring-stand-burette-clamp" },
  { ...item(FLASK, "erlenmeyer-flask-250ml", "Titration flask", emptyContents(), "snapZone"), snapZoneId: "ring-stand-burette-receiver" },
];

/**
 * The bench a trial starts from when its part plays alone: what Prepare a Burette leaves, the stand on the bench with
 * the empty burette clamped in it and the empty flask under its tip, and the rest on the tray.
 */
export const trialBench = (analyteBottle) => [
  ...preparedStand(),
  titrantBottle(),
  analyteBottle,
  item(ACID_BOTTLE, "reagent-bottle", "6 M H2SO4 solution", { ...emptyContents(), ...SULFURIC_ACID }),
  item(FUNNEL, "funnel", "Glass funnel for burette filling"),
  item(WASH, "wash-bottle", "Deionized-water wash bottle", { ...emptyContents(), ...DEIONIZED_WATER }),
  wasteBeaker(),
];

/**
 * The same for an acid-base trial, with the acid-base titration's bench: its NaOH in the titrant bottle, the acid
 * bottle given, its phenolphthalein, pH meter and rinse water, and the cylinder the acid is measured in.
 */
export const acidBaseTrialBench = (analyteBottle) => [
  ...preparedStand(),
  titrantBottle(SODIUM_HYDROXIDE),
  analyteBottle,
  item(CYLINDER, "graduated-cylinder", "Graduated cylinder"),
  item(INDICATOR, "phenolphthalein-dropper", "Phenolphthalein", { ...emptyContents(), ...PHENOLPHTHALEIN }),
  item(PH_METER, "ph-meter", "pH meter"),
  item(FUNNEL, "funnel", "Burette filling funnel"),
  item(WASH, "wash-bottle", "Approved rinse water", { ...emptyContents(), ...RINSE_WATER }),
  wasteBeaker(),
];

/**
 * The same for a pH-curve trial, with the fruit juice titration's bench: its 0.10 M NaOH in the titrant bottle, the
 * beverage given, the pipette it is measured with (on the bench, its pump fitted), its phenolphthalein, pH meter, wash bottle of deionized water and
 * waste receiver.
 */
export const curveTrialBench = (analyteBottle) => [
  ...preparedStand(),
  titrantBottle(BEVERAGE_NAOH),
  analyteBottle,
  ...pipetteWithPump("10 mL graduated quantitative pipette"),
  item(INDICATOR, "phenolphthalein-dropper", "Phenolphthalein indicator", { ...emptyContents(), ...BEVERAGE_INDICATOR }),
  item(PH_METER, "ph-meter", "pH meter and probe"),
  item(FUNNEL, "funnel", "Burette filling funnel"),
  item(WASH, "wash-bottle", "Deionized-water wash bottle", { ...emptyContents(), ...DEIONIZED_WATER, volumeMl: 500 }),
  item(WASTE, "waste-beaker", "Teacher-directed titration waste receiver"),
];

/**
 * The same for a formal pH-volume trial, with the titration curves experiment's bench: its titrant and sample, the 25 mL
 * cylinder the sample is measured in, its pH meter, its wash bottle of deionized water and its waste receiver. There
 * is no indicator.
 */
export const formalTrialBench = (sampleBottle) => [
  ...preparedStand(),
  titrantBottle(FORMAL_TITRANT),
  sampleBottle,
  item(CYLINDER, "graduated-cylinder-25ml", "25 mL graduated cylinder for the configured 10-25 mL aliquot"),
  item(PH_METER, "ph-meter", "pH meter and probe"),
  item(FUNNEL, "funnel", "Burette filling funnel"),
  item(WASH, "wash-bottle", "Deionized-water wash bottle", { ...emptyContents(), ...DEIONIZED_WATER, volumeMl: 500 }),
  item(WASTE, "waste-beaker", "Teacher-directed titration waste receiver"),
];

/**
 * The settings every trial reads, with the hydrogen peroxide titration's values (its `bindings.configuration` for
 * `redox-titration`): the titrant purged through the tip, the largest addition, the endpoint's window and how long
 * its colour must last, and the rinse water. The acid-base titration uses the same five values (its
 * `bindings.configuration` for `titration-endpoint`). A redox trial also reads the acid volume, its `acidVolumeMl`.
 */
const ACID_SLOT = { id: "acidVolumeMl", valueType: "number", required: true, defaultValue: 5 };
export const ENDPOINT_SLOTS = [
  { id: "tipPurgeMl", valueType: "number", required: true, defaultValue: 0.2 },
  { id: "maximumIncrementMl", valueType: "number", required: true, defaultValue: 1 },
  { id: "endpointWindowMl", valueType: "number", required: true, defaultValue: 0.05 },
  { id: "persistenceSeconds", valueType: "number", required: true, defaultValue: 5 },
  { id: "rinseVolumeMl", valueType: "number", required: true, defaultValue: 2 },
];
export const TRIAL_SLOTS = [ACID_SLOT, ...ENDPOINT_SLOTS];

const ACID_SETTING = { slot: "acidVolumeMl", label: "6 M sulfuric acid added to each aliquot", unit: "mL", min: 0,
  help: "Measured with the graduated pipette. The hydrogen peroxide titration adds 5 mL; the runtime refuses a dose too small for the aliquot." };
export const ENDPOINT_SETTINGS = [
  { slot: "tipPurgeMl", label: "Titrant run through the tip after filling", unit: "mL", min: 0,
    help: "Clears the air from the burette's tip into the waste. The shipped titration uses 0.2 mL." },
  { slot: "maximumIncrementMl", label: "Largest single addition", unit: "mL", min: 0,
    help: "The most the student may add from the burette at once. The shipped titration allows 1 mL." },
  { slot: "endpointWindowMl", label: "How close to the endpoint counts", unit: "mL", min: 0,
    help: "An endpoint accepted within this volume of the true one passes. The shipped titration uses 0.05 mL." },
  { slot: "persistenceSeconds", label: "How long the endpoint colour must last", unit: "s", min: 0,
    help: "The student waits this long before accepting the endpoint. The shipped titration uses 5 s." },
  { slot: "rinseVolumeMl", label: "Rinse water for the emptied flask", unit: "mL", min: 0,
    help: "Deionized water squirted round the flask after each trial, then poured to waste. The shipped titration uses 2 mL." },
];
export const TRIAL_SETTINGS = [ACID_SETTING, ...ENDPOINT_SETTINGS];

/**
 * The phenolphthalein's colour model every acid-base trial reads, with the acid-base titrations' values (their
 * `indicatorStartPh` and `indicatorStrongPh`): pink from pH 8.2, overshot above pH 10.
 */
export const INDICATOR_PH_SLOTS = [
  { id: "indicatorStartPh", valueType: "number", required: true, defaultValue: 8.2 },
  { id: "indicatorStrongPh", valueType: "number", required: true, defaultValue: 10 },
];
export const INDICATOR_PH_SETTINGS = [
  { slot: "indicatorStartPh", label: "pH at which the indicator turns pink", unit: "pH", min: 7,
    help: "Below this pH the mixture stays colourless. The shipped titration uses 8.2 for phenolphthalein." },
  { slot: "indicatorStrongPh", label: "pH above which the pink counts as overshot", unit: "pH", min: 7,
    help: "Past this pH the mixture is dark pink and the trial is over-titrated. The shipped titration uses 10." },
];

/** The trial's own records: the aliquot, the acid, the two burette readings and the endpoint's colour. */
export const ALIQUOT = "aliquot";
const ACID = "acid-volume";
export const INITIAL = "initial-reading";
export const FINAL = "final-reading";
/** An acid-base trial's pH at the accepted endpoint, and the notebook entry that says the meter is ready. */
const ENDPOINT_PH = "endpoint-ph";
const METER_READY = "ph-meter-ready";
/** A pH-curve trial's pH, read after each addition (the latest kept), and its concentration worked out from the curve. */
const PH = "ph-reading";
const CONCENTRATION = "acid-concentration";

/**
 * What a trial titrates from and into, and the most it may add: the burette and the flask under it, as every
 * burette trial has them. A drop-count practice drops base from a bottle into a test tube instead
 * (`dropCountPractice.mjs`).
 */
const BURETTE_RIG = {
  trialReferenceId: "deliver",
  source: BURETTE,
  sourceKind: "burette-50ml",
  receiver: FLASK,
  receiverKind: "erlenmeyer-flask-250ml",
  maximumDeliveryMl: 45,
};

/**
 * What every titration operation names: the trial, what it titrates from and into (`rig`), its model and readings,
 * its limits. An acid-base trial also names its pH meter, the meter's readiness note and the indicator's
 * colour-change pHs (`meter`). A formal pH-volume trial has no colour endpoint, so it names no endpoint window and no
 * time the colour must last.
 */
const trialParameters = (modelId, operation, meter, rig = BURETTE_RIG) => ({
  sourceDefinitionId: rig.sourceKind,
  targetDefinitionId: rig.receiverKind,
  trialReferenceId: rig.trialReferenceId,
  buretteInstanceId: rig.source,
  receiverInstanceId: rig.receiver,
  titrationModelId: modelId,
  aliquotMeasurementId: ALIQUOT,
  initialMeasurementId: INITIAL,
  finalMeasurementId: FINAL,
  ...(meter?.endpointEvidenceMode ? {} : { endpointWindowMl: "{{config.endpointWindowMl}}" }),
  maximumIncrementMl: "{{config.maximumIncrementMl}}",
  maximumDeliveryMl: rig.maximumDeliveryMl,
  ...(meter?.endpointEvidenceMode ? {} : { persistenceSeconds: "{{config.persistenceSeconds}}" }),
  requirePh: false,
  ...meter,
  titrationOperation: operation,
  sourceInstanceId: rig.source,
  targetInstanceId: rig.receiver,
});

/** The indicator's colour-change pHs, which every acid-base operation names. */
export const INDICATOR_COLOURS = {
  indicatorStartPh: "{{config.indicatorStartPh}}",
  indicatorStrongPh: "{{config.indicatorStrongPh}}",
};
/** An acid-base trial's additions to every titration operation, as the acid-base titration names them. */
const ACID_BASE_METER = {
  meterInstanceId: PH_METER,
  readinessNotebookTag: METER_READY,
  ...INDICATOR_COLOURS,
};
/** A pH-curve trial's: the same, and every row needs a pH read first, as the fruit juice titration requires. */
const CURVE_METER = { requirePh: true, ...ACID_BASE_METER };
/**
 * A formal pH-volume trial's, as the titration curves experiment's trial names them
 * (`public/techniques/ph-volume-formal-titration-trial.json`): the meter and its readiness note, every row read with
 * the meter, no indicator, and the curve finished only when the runtime's stability review passes. The chemistry is
 * the teacher's chosen pairing (`contextId`) and its model; the runtime refuses a model that is not that pairing's,
 * any indicator policy but this one, an aliquot outside 10 to 25 mL and an addition under 0.1 mL.
 */
const FORMAL_METER = {
  requirePh: true,
  meterInstanceId: PH_METER,
  readinessNotebookTag: METER_READY,
  maximumDeliveryMl: "{{config.maximumDeliveryMl}}",
  endpointEvidenceMode: "recorded-ph-curve-stability",
  formalContextId: "{{config.contextId}}",
  formalContextModelId: "{{config.formalContextModelId}}",
  indicatorPolicy: "indicator-free-formal",
  minimumAliquotMl: 10,
  maximumAliquotMl: 25,
  minimumIncrementMl: 0.1,
  stabilityDeltaPh: "{{config.stabilityDeltaPh}}",
  stabilityConsecutiveReadings: "{{config.stabilityConsecutiveReadings}}",
  minimumPostSteepRegionMl: "{{config.minimumPostSteepRegionMl}}",
  // The runtime's opt-in floor (H6 of the fidelity review of S00–S20, 2026-11-27): the curve is finished only once
  // the titrant added is at least this multiple of the equivalence volume, so a weak pairing's half-equivalence point
  // and jump are always on it. The shipped 2D trial does not set it.
  minimumEquivalenceMultiple: "{{config.minimumEquivalenceMultiple}}",
};

const BURETTE_AND_FLASK = { "titrant-delivery-device": "burette-50ml", "analyte-receiver": "erlenmeyer-flask-250ml" };
const FLASK_ONLY = { "analyte-receiver": "erlenmeyer-flask-250ml" };
const PROBE_IN_FLASK = { "immersed-probe-instrument": "ph-meter", "immersed-probe-vessel": "erlenmeyer-flask-250ml" };

/** A titration operation the student performs from the step card. */
export const operation = (id, label, modelId, op, extra, roles, success, meter, rig) => action(id, "observe", label, { ...trialParameters(modelId, op, meter, rig), ...extra }, {
  atomId: `atom.observe.titration-${op}`,
  evidence: [id],
  interaction: { type: "recordNotebook" },
  roles,
  success,
});

/** The redox titration's word for where a spent mixture goes, and the fruit juice titration's. */
const REDOX_WASTE_NOTE = "Route the spent mixture only through the instructor-designated redox waste container.";
export const ACID_BASE_WASTE_NOTE = "Route the spent mixture only through the instructor-designated acid-base waste container.";

/**
 * The vessel a trial is titrated in, as its emptying steps name it: the item, its kind, the word for it, the atom
 * that pours its mixture to waste and the role it plays there. A burette trial's is the flask.
 */
const FLASK_VESSEL = {
  id: FLASK,
  kind: "erlenmeyer-flask-250ml",
  noun: "flask",
  discardAtom: "atom.transfer.discard-titrated-mixture",
  role: "analyte-receiver",
};

/**
 * Pour the vessel's contents to waste, rinse it and pour the rinsings after them: after a trial, or a rejected
 * one. `note` is the waste route's word on the pour; the acid-base titration gives none.
 */
export const emptyVessel = (id, label, success, note, vessel = FLASK_VESSEL) => [
  action(id, "transfer", label, {
    sourceDefinitionId: vessel.kind,
    targetDefinitionId: "waste-beaker",
    disposalStreamIsTeacherConfigured: true,
    ...(note === undefined ? {} : { note }),
    sourceInstanceId: vessel.id,
    targetInstanceId: WASTE,
  }, {
    atomId: vessel.discardAtom,
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: vessel.kind, targetDefinitionId: "waste-beaker" },
    roles: { [vessel.role]: vessel.kind, "waste-receiver": "waste-beaker" },
    success,
  }),
  action(`${id}-rinse`, "rinse", `Rinse the emptied ${vessel.noun}`, {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: WASH,
    targetDefinitionId: vessel.kind,
    targetInstanceId: vessel.id,
    volumeMl: "{{config.rinseVolumeMl}}",
    rinseType: "rinse",
    collectRinseVolume: true,
  }, {
    atomId: "atom.rinse.clean-titration-receiver",
    evidence: [`${id}-rinse`],
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: vessel.kind },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": vessel.kind },
    success: `The ${vessel.noun} is rinsed.`,
  }),
  action(`${id}-discard-rinse`, "transfer", "Pour the rinsings to waste", {
    sourceInstanceId: vessel.id,
    sourceDefinitionId: vessel.kind,
    targetInstanceId: WASTE,
    targetDefinitionId: "waste-beaker",
    note: "Use only the approved waste route entered before this run.",
  }, {
    atomId: vessel.discardAtom,
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: vessel.kind, targetDefinitionId: "waste-beaker" },
    roles: { [vessel.role]: vessel.kind, "waste-receiver": "waste-beaker" },
    success: `The ${vessel.noun} is empty and ready for a fresh trial.`,
  }),
];

export const emptyVesselNodes = (id, title, description, vessel = FLASK_VESSEL) => [
  node(id, title, description),
  node(`${id}-rinse`, `Rinse the emptied ${vessel.noun}`,
    `Squirt {{config.rinseVolumeMl}} mL of water from the {{item.${WASH}}} round the inside of the ${vessel.noun}.`),
  node(`${id}-discard-rinse`, "Pour the rinsings to waste", `Pour the rinsings into the {{item.${WASTE}}}.`),
];

// The volume is the step's own `volumeMl`, not a volume rule: the runtime's check that one burette can titrate the
// aliquot (and that the acid is enough for it) reads that parameter, and the validator refuses the two together.
// That check is for a redox model only; an acid-base aliquot is measured as the acid-base titration measures it.
/** Measure a volume of liquid from an item into the glassware that measures it; into the graduated pipette, with its pump. */
export const measure = (id, label, source, sourceKind, tool, toolKind, extra, success) =>
  action(id, "measureVolume", label, {
    sourceDefinitionId: sourceKind,
    sourceInstanceId: source,
    targetDefinitionId: toolKind,
    targetInstanceId: tool,
    ...extra,
    ...pumpFor(tool).parameters,
  }, {
    atomId: "atom.measure.variable-volume",
    evidence: ["measureVolume", "measurement"],
    interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: toolKind, valueParameter: "volumeMl" },
    roles: { "variable-volume-measuring-device": toolKind, "liquid-source": sourceKind, ...pumpFor(tool).roles },
    success,
  });

/** Pour what was measured (`measurementId`) from its glassware into the trial's vessel; from the graduated pipette, with its pump. */
export const pourMeasured = (id, label, tool, toolKind, measurementId, evidence, success, vessel = FLASK_VESSEL) => ({
  ...action(id, "transfer", label, {
    sourceDefinitionId: toolKind,
    targetDefinitionId: vessel.kind,
    sourceInstanceId: tool,
    targetInstanceId: vessel.id,
    ...pumpFor(tool).parameters,
  }, {
    atomId: "atom.transfer.measured-liquid",
    evidence,
    interaction: { type: "pourInto", sourceDefinitionId: toolKind, targetDefinitionId: vessel.kind, valueParameter: "volumeMl" },
    roles: { "measured-solvent-source": toolKind, "receiving-vessel": vessel.kind, ...pumpFor(tool).roles },
    success,
  }),
  volume: { source: "measurement", referenceId: measurementId },
});

/**
 * One titration trial, as the shipped titrations run it. With permanganate (the default) it is the shipped redox
 * titration's trial (`public/techniques/redox-titration.json`, "Standardization trial 1" and "Sample A trial 1"):
 * measure the aliquot, add the acid and note how much, fill the burette through the funnel and take the funnel out,
 * clear the tip, read the burette, add titrant, swirl, look, note each addition and decide, until the first faint pink
 * lasts; then read and note the final level, work out the result, and empty and rinse the flask. A rejected trial is
 * emptied and rinsed, its records are set aside, and a fresh aliquot starts it again. The steps' words are the shipped
 * trial's, without its trial numbers: an experiment titles each copy.
 *
 * With `mode` "endpoint", it is the shipped acid-base titration's trial (`public/techniques/titration-endpoint.json`), in its
 * order: fill the burette through the funnel, clear the tip and check it, take the funnel out and read the burette;
 * then measure the acid, pour it into the flask and add the indicator; titrate to the first lasting faint pink as
 * above; read the final level and confirm the endpoint's colour; stand the pH meter on the bench, confirm it is
 * ready, put its probe in the mixture, read the pH and note it; note the final reading, work out the result, and empty
 * and rinse the flask. A rejected trial starts again from filling the burette, as that technique's does.
 *
 * With `mode` "curve", it is the shipped fruit juice titration's trial (`public/techniques/beverage-ph-volume
 * -titration.json`, "Beverage A trial 1"), in its order: fill and read the burette, measure the acid and add the
 * indicator as above; confirm the pH meter is ready, stand it on the bench and put its probe in the acid; note the
 * acid's colour and pH before any titrant goes in; then add, swirl, look, read the pH and note each row, deciding as
 * above, until the first faint pink lasts; read and note the final level; go on adding past the endpoint, row by row,
 * until the student finishes the curve; pick the equivalence volume from the curve, justify it, have the teacher
 * approve it, work out the acid's concentration from it and compare the endpoint with the curve; then empty and rinse
 * the flask. A rejected trial starts again from filling the burette. The trial's result is its own, so it takes no
 * `calculate`.
 *
 * With `mode` "formal", it is the titration curves experiment's formal trial (`public/techniques/ph-volume-formal
 * -titration-trial.json`), in its order: fill and read the burette and measure the sample as the curve trial does,
 * with no indicator; confirm the pH meter is ready, stand it on the bench and put its probe in the sample; note the
 * sample and its pH before any titrant goes in; then add, swirl, look, read the pH and note each row, until the student
 * finishes the curve and the runtime finds it has risen steeply and then levelled off; read and note the final level,
 * and empty and rinse the flask. The trial picks no equivalence volume and works nothing out: the experiment's own
 * steps interpret the curve. It takes no `calculate`.
 *
 * `aliquot` says how the aliquot is measured: the item it comes from, the glassware that measures it, their kinds,
 * the slot holding its volume and the step's words. `calculate` is the trial's own result, as an action and its node;
 * an acid-base trial may leave it out and hand on its burette readings instead (S24-parts-1, 2026-12-14). `prepare`,
 * for an acid-base trial, is a sample the trial makes itself in the flask, each step `[action, node]`, in place of
 * the measured aliquot: it comes first, so a rejected trial makes a fresh sample, and one of its steps must record
 * the aliquot's volume (`ALIQUOT`), from which the runtime's model works out the endpoint (S24-parts-1).
 * `deliveryStepMl` is the step of each addition the student types: one drop, 0.05 mL, unless a trial needs split
 * drops (the pH curve, 2026-11-28). The burette is read, and an equivalence volume picked, to the same step, never
 * coarser than 0.05 mL: a trial that adds 0.01 mL at a time ends between the 0.05 mL marks (you, 2026-12-13).
 * Returns the steps, their nodes in order (the retry path last), the branching edges and the atomless steps' effects;
 * the trial ends at the last rinse's pour, `exitNodeId`.
 */
export const titrationTrial = ({ modelId, aliquot, calculate, mode = "redox", deliveryStepMl = 0.05, prepare }) => {
  const acidBase = mode !== "redox";
  const curve = mode === "curve";
  const formal = mode === "formal";
  /** Whether the pH is read and noted after every addition, from before the first one. */
  const readsPh = curve || formal;
  const meter = formal ? FORMAL_METER : curve ? CURVE_METER : acidBase ? ACID_BASE_METER : undefined;
  /** What the burette is read to: its 0.05 mL catalogue precision (C24, M11), or a finer delivery step. */
  const readingStepMl = Math.min(0.05, deliveryStepMl);
  const op = (id, label, o, extra, roles, success) => operation(id, label, modelId, o, extra, roles, success, meter);

  const loop = ["deliver", "deliver-mix", "deliver-observe", ...(readsPh ? ["deliver-read-ph"] : []), "deliver-record-point", "deliver-decide"];
  /** A pH curve's additions past the endpoint, until the student finishes the curve. */
  const post = ["deliver-post", "deliver-mix-post", "deliver-observe-post", "deliver-read-ph-post", "deliver-record-point-post", "finish-curve"];
  const retry = ["deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "deliver-retry-reset"];
  const fill = ["seat-funnel", "refill-burette"];
  // A trial that makes its own sample (`prepare`) starts with it, so a rejected trial makes a fresh one.
  const sample = prepare ? [] : ["measure-aliquot", "transfer-aliquot"];
  const before = acidBase
    ? [...(prepare?.map(([entry]) => entry.id) ?? []), ...fill, "purge-tip", "check-tip", "remove-funnel", "read-initial-burette", "record-initial-burette", ...sample,
      ...(formal ? [] : ["add-indicator"]),
      ...(readsPh ? ["confirm-ph-meter-ready", "place-ph-meter", "immerse-probe", "initial-observe", "initial-read-ph", "initial-record-point"] : [])]
    : ["measure-aliquot", "transfer-aliquot", "measure-acid", "acidify-analyte", "record-acid-volume", ...fill,
      "remove-funnel", "purge-tip", "check-tip", "read-initial-burette", "record-initial-burette"];
  // What follows the accepted endpoint (a formal curve's finish), to the trial's result.
  const endpoint = formal
    ? ["deliver-read-final", "record-final-burette"]
    : curve
    ? ["deliver-read-final", "record-final-burette", ...post, "select-equivalence", "justify-equivalence", "approve-equivalence", "calculate", "equivalence-analysis"]
    : acidBase
      ? ["deliver-read-final", "observe-endpoint", "place-ph-meter", "confirm-ph-meter-ready", "immerse-probe", "read-endpoint-ph", "record-endpoint-ph", "record-final-burette", ...(calculate ? [calculate.action.id] : [])]
      : ["deliver-read-final", "observe-endpoint", "record-final-burette", calculate.action.id];
  const ids = (list) => list.map((id) => `${id}-node`);

  /** Each step's action and node, by its id. */
  const steps = new Map();
  const add = (actionEntry, nodeEntry) => steps.set(actionEntry.id, { action: actionEntry, node: nodeEntry });
  const addAll = (actionEntries, nodeEntries) => actionEntries.forEach((entry, index) => add(entry, nodeEntries[index]));

  for (const [entry, entryNode] of prepare ?? []) add(entry, entryNode);
  if (!prepare) add(measure("measure-aliquot", aliquot.label, aliquot.source, aliquot.sourceKind, aliquot.tool, aliquot.toolKind, acidBase
    ? { measurementId: ALIQUOT, volumeMl: `{{config.${aliquot.slot}}}`, tolerance: 0.2 }
    : {
      titrationPreparationModelId: modelId,
      measurementId: ALIQUOT,
      unit: "mL",
      volumeMl: `{{config.${aliquot.slot}}}`,
      aliquotIsTeacherConfigured: true,
      maximumTrialDeliveryMl: 45,
    }, aliquot.success ?? "Aliquot measured."),
  node("measure-aliquot", aliquot.label, aliquot.description, { measurementId: ALIQUOT }));
  if (!prepare) add(pourMeasured("transfer-aliquot", aliquot.transferLabel ?? "Transfer the aliquot to the flask", aliquot.tool, aliquot.toolKind, ALIQUOT, ["transfer"],
    aliquot.transferSuccess ?? "Aliquot delivered to the titration flask."),
  node("transfer-aliquot", aliquot.transferLabel ?? "Transfer the aliquot to the flask",
    aliquot.tool === PIPETTE
      ? `Run the measured ${aliquot.noun ?? "aliquot"} from the {{item.${aliquot.tool}}} into the {{item.${FLASK}}} under the burette with the pump.`
      : `Pour the measured ${aliquot.noun ?? "aliquot"} from the {{item.${aliquot.tool}}} into the {{item.${FLASK}}} under the burette.`));
  if (acidBase) {
    // A formal trial uses no indicator: the pH meter alone follows the titration.
    if (!formal) add(action("add-indicator", "transfer", "Add indicator to the analyte", {
      sourceDefinitionId: "phenolphthalein-dropper",
      targetDefinitionId: "erlenmeyer-flask-250ml",
      volumeMl: "{{config.indicatorVolumeMl}}",
      indicatorChoiceIsTeacherConfigured: true,
      dropCountIsUnstated: true,
      sourceInstanceId: INDICATOR,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.transfer.add-indicator",
      evidence: ["transfer", "indicator"],
      interaction: { type: "pourInto", sourceDefinitionId: "phenolphthalein-dropper", targetDefinitionId: "erlenmeyer-flask-250ml", valueParameter: "volumeMl" },
      roles: { "indicator-source": "phenolphthalein-dropper", "analyte-receiver": "erlenmeyer-flask-250ml" },
      success: "Indicator added to the analyte.",
    }), node("add-indicator", "Add indicator to the analyte",
      `Add a few drops of the {{item.${INDICATOR}}} to the acid in the {{item.${FLASK}}}.`));
  } else {
    add(measure("measure-acid", "Measure the approved acidification volume", ACID_BOTTLE, "reagent-bottle", PIPETTE, "graduated-pipette-10ml", {
      titrationPreparationModelId: modelId,
      measurementId: ACID,
      unit: "mL",
      volumeMl: "{{config.acidVolumeMl}}",
      acidVolumeIsTeacherConfigured: true,
      titrationAcidAliquotMeasurementId: ALIQUOT,
    }, "Acid measured."),
    node("measure-acid", "Measure the approved acidification volume",
      `Draw {{config.acidVolumeMl}} mL of the {{item.${ACID_BOTTLE}}} into the {{item.${PIPETTE}}} with its pump; never pipette by mouth. The reaction mixture the titration acts on is the aliquot plus this acid, not the undiluted stock.`,
      { measurementId: ACID }));
    add(pourMeasured("acidify-analyte", "Acidify the analyte", PIPETTE, "graduated-pipette-10ml", ACID, ["transfer", "acidified-analyte"],
      "The analyte is acidified."),
    node("acidify-analyte", "Acidify the analyte", `Run the acid from the {{item.${PIPETTE}}} into the {{item.${FLASK}}} with the pump.`));
    add(action("record-acid-volume", "record", "Record the acid volume", {
      measurementId: ACID,
      label: "6 M H2SO4 volume",
      unit: "mL",
      teacherConfigured: true,
      copyExistingMeasurementOnly: true,
    }, {
      evidence: ["record", "measurement", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "measurementId" },
      success: "Acid volume recorded.",
    }), node("record-acid-volume", "Record the acid volume", "Record the volume of acid you added in your notebook."));
  }
  add(action("seat-funnel", "place", "Seat the filling funnel in the burette", {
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
  }), node("seat-funnel", "Seat the filling funnel in the burette", `Seat the {{item.${FUNNEL}}} upright in the burette's open top.`));
  add({
    ...action("refill-burette", "transfer", "Fill the burette for this trial", {
      sourceDefinitionId: "reagent-bottle",
      sourceInstanceId: TITRANT_BOTTLE,
      targetDefinitionId: "burette-50ml",
      targetInstanceId: BURETTE,
    }, {
      atomId: "atom.transfer.fill-burette",
      evidence: ["transfer", "titration-setup"],
      interaction: { type: "pourInto", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "burette-50ml", valueParameter: "volumeMl" },
      roles: { "titrant-source": "reagent-bottle", "titrant-delivery-device": "burette-50ml" },
      success: "The burette is filled with titrant.",
    }),
    volume: { source: "target-remaining-capacity" },
  }, node("refill-burette", "Fill the burette for this trial",
    `Pour the titrant from the {{item.${TITRANT_BOTTLE}}} through the funnel into the burette.`));
  add(action("remove-funnel", "place", "Remove the filling funnel", {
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
  }), node("remove-funnel", "Remove the filling funnel",
    "Lift the funnel out of the burette and stand it on the bench. Never read or titrate with the funnel in place."));
  add(action("purge-tip", "transfer", "Clear the refilled burette tip", {
    sourceInstanceId: BURETTE,
    sourceDefinitionId: "burette-50ml",
    targetInstanceId: WASTE,
    targetDefinitionId: "waste-beaker",
    volumeMl: "{{config.tipPurgeMl}}",
    note: "Use only the approved waste route entered before this run.",
  }, {
    atomId: "atom.transfer.burette-rinsate-to-waste",
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: "burette-50ml", targetDefinitionId: "waste-beaker" },
    roles: { "titrant-delivery-device": "burette-50ml", "waste-receiver": "waste-beaker" },
    success: "Titrant has run through the tip into the waste.",
  }), node("purge-tip", "Clear the refilled burette tip",
    `Open the stopcock and run {{config.tipPurgeMl}} mL of titrant through the tip into the {{item.${WASTE}}}. Use only the approved waste route entered before this run.`));
  add(action("check-tip", "observe", "Inspect the liquid-filled tip", {
    note: "Confirm no visible air bubbles after the purge.",
    tag: "check-tip",
    inputMode: "choice",
    inputRole: "studentResponse",
    inputRequired: true,
    inputLabel: "Inspect the liquid-filled tip",
    inputOptions: ["No visible air bubbles", "Bubbles remain: purge again"],
    sourceDefinitionId: "burette-50ml",
    sourceInstanceId: BURETTE,
    repeatPurgeNodeId: "purge-tip-node",
    tipInspectionOperation: true,
  }, {
    atomId: "atom.observe.burette-tip-inspection",
    evidence: ["check-tip"],
    interaction: { type: "recordNotebook" },
    roles: { "titrant-delivery-device": "burette-50ml" },
    success: "The tip is full of titrant.",
  }), node("check-tip", "Inspect the liquid-filled tip", "Confirm no visible air bubbles after the purge. If bubbles remain, purge again."));
  add(op("read-initial-burette", "Read the initial burette level", "read-initial", { measurementId: INITIAL },
    BURETTE_AND_FLASK, "Initial burette level read."),
  node("read-initial-burette", "Read the initial burette level", "Read the burette at the bottom of the meniscus, with your eye level with it."));
  add({ ...op("record-initial-burette", "Record the initial burette reading", "record-initial", { measurementId: INITIAL },
    BURETTE_AND_FLASK, "Initial burette reading recorded."), atomId: "atom.record.titration-record-initial", verb: "record" },
  node("record-initial-burette", "Record the initial burette reading", `Record the initial reading to ${readingStepMl} mL.`));
  /** One addition of titrant, in an amount the student types; `extra` is the step's own. */
  const deliver = (id, description, extra = {}) => add({ ...op(id, "Deliver one student-selected titrant increment", "deliver", {
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputRequired: true,
    inputMin: 0,
    inputMinExclusive: true,
    inputMax: "{{config.maximumIncrementMl}}",
    // The burette reads to 0.05 mL, its catalogue precision (C24); one drop is about that much (M11, 2026-11-27).
    // A trial may deliver in finer steps, as split drops (`deliveryStepMl`), and is then read to that step too.
    inputStep: deliveryStepMl,
    inputLabel: "Addition in mL (smaller drops near endpoint)",
    ...extra,
  }, BURETTE_AND_FLASK, "Titrant added."), atomId: "atom.transfer.titration-deliver", verb: "transfer" },
  node(id, "Deliver one student-selected titrant increment", description));
  const mix = (id) => add({ ...op(id, "Swirl the receiving vessel to mix the current addition", "mix",
    { sourceDefinitionId: "erlenmeyer-flask-250ml", sourceInstanceId: FLASK }, FLASK_ONLY, "The addition is mixed."),
  atomId: "atom.mix.titration-mix", verb: "mix" },
  node(id, "Swirl the receiving vessel to mix the current addition", "Swirl the flask to mix in the addition."));
  const LOOK = formal ? "Observe the mixed solution without indicator" : "Inspect the mixed solution in the receiving vessel";
  const observe = (id, description, label = LOOK) => add(op(id, label, "observe",
    { sourceDefinitionId: "erlenmeyer-flask-250ml", sourceInstanceId: FLASK }, FLASK_ONLY, formal ? "The mixture is observed." : "The colour is observed."),
  node(id, label, description));
  /** A pH-curve reading: the meter's pH for the mixture as it is now, kept as the trial's latest. */
  const readPh = (id, label, description) => add(op(id, label, "read-ph",
    { sourceDefinitionId: "ph-meter", sourceInstanceId: PH_METER, measurementId: PH }, PROBE_IN_FLASK, "The pH is read."),
  node(id, label, description));
  const recordPoint = (id, label, description, success) => add({ ...op(id, label, "record-point", {},
    BURETTE_AND_FLASK, success), atomId: "atom.record.titration-record-point", verb: "record" },
  node(id, label, description));
  const ROW = formal ? "Record the volume added and the pH."
    : curve ? "Record the volume added, the pH and the colour you see." : "Record the volume added and the colour you see.";
  const ROW_DONE = formal ? "The addition and its pH are recorded."
    : curve ? "The addition, its pH and its colour are recorded." : "The addition and its colour are recorded.";
  deliver("deliver", formal
    ? "Add titrant from the burette in the amount you choose, at least 0.1 mL: larger portions at first, smaller ones where the pH changes fastest."
    : "Add titrant from the burette in the amount you choose: larger portions at first, smaller ones as the pink lasts longer.");
  mix("deliver-mix");
  observe("deliver-observe", formal
    ? "Look at the mixture in the flask. No indicator is used, so the pH meter, not a colour, shows the change."
    : "Look at the colour of the mixture in the flask.");
  if (readsPh) readPh("deliver-read-ph", "Read the pH of this mixed addition", "Read the pH the meter shows for the mixture after this addition.");
  recordPoint("deliver-record-point", formal ? "Record this titrant-volume and pH point" : "Record this addition and observation", ROW, ROW_DONE);
  // A formal curve has no endpoint to accept: the student finishes it, and the runtime takes that only once the
  // recorded pH has risen steeply and then levelled off over the configured readings and volume. The decision is the
  // student's at every addition, as in the other trials; the shipped trial marks it a teacher's input.
  const decide = formal ? {
    label: "Continue, finish after curve-stability review, or restart",
    input: "Formal curve decision from recorded pH-volume evidence",
    options: ["Continue delivery", "Finish after stability review", "Dispose and restart trial"],
    description: "Continue while the pH is still changing; finish once the curve has gone well past its steep change at equivalence and levelled off over your last readings; dispose and restart if the trial has gone wrong.",
  } : {
    label: "Decide whether to continue, accept, or restart",
    input: "Titration decision",
    options: ["Continue delivery", "Accept endpoint", "Dispose and restart trial"],
    description: "Continue while the mixture turns colourless again; accept when the first faint pink lasts; dispose and restart if you have gone past it.",
  };
  add(op("deliver-decide", decide.label, formal ? "decide-curve" : "decide", {
    inputMode: "choice",
    inputRole: "studentResponse",
    inputRequired: true,
    inputLabel: decide.input,
    inputOptions: decide.options,
    continueNodeId: "deliver-node",
    retryNodeId: "deliver-retry-dispose-node",
    loopNodeIds: ids(loop),
  }, BURETTE_AND_FLASK, "Decision made."),
  node("deliver-decide", decide.label, decide.description));
  add(op("deliver-read-final", "Read the final burette level", "read-final", { measurementId: FINAL },
    BURETTE_AND_FLASK, "Final burette level read."),
  node("deliver-read-final", "Read the final burette level", "Read the burette at the bottom of the meniscus, with your eye level with it."));
  if (acidBase && !readsPh) {
    add(action("observe-endpoint", "observe", "Confirm the indicator endpoint", {
      note: "Describe the accepted endpoint color without treating it as a pH measurement.",
      tag: "endpoint",
      overshootNote: "the solution is darker pink, indicating excess NaOH and an alkaline titration mixture",
    }, {
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "tag" },
      success: "Qualitative indicator endpoint confirmed.",
    }), node("observe-endpoint", "Confirm the indicator endpoint",
      "Describe the accepted endpoint colour without treating it as a pH measurement."));
  }
  if (acidBase) {
    add(action("place-ph-meter", "place", "Place the pH meter on the workbench", {
      equipmentDefinitionId: "ph-meter",
      equipmentInstanceId: PH_METER,
      location: "workbench",
      sourceInstanceId: PH_METER,
    }, {
      atomId: "atom.place.probe-instrument",
      evidence: ["place"],
      interaction: { type: "dragToZone", sourceDefinitionId: "ph-meter", stationId: "workbench" },
      roles: { "immersed-probe-instrument": "ph-meter" },
      success: "The pH meter is ready on the workbench.",
    }), node("place-ph-meter", "Place the pH meter on the workbench",
      `Move the {{item.${PH_METER}}} from the shelf to a steady place on the workbench.`));
  }
  if (readsPh) {
    const ready = formal
      ? "Confirm the configured probe calibration, rinse, immersion, and reading-stability rules before the indicator-free formal trial."
      : "Instructor-approved calibration, probe rinsing, stability criterion, and sample color interference are confirmed.";
    const noun = aliquot.noun ?? "acid";
    add(action("confirm-ph-meter-ready", "observe", "Confirm pH meter readiness", {
      note: ready,
      tag: METER_READY,
      inputMode: "choice",
      inputRole: "teacherConfiguration",
      inputRequired: true,
      inputLabel: formal ? "Confirm indicator-free formal-trial pH meter readiness" : "Confirm pH meter readiness",
      inputOptions: ["Teacher approved"],
      configurationRequired: true,
      unlocked: false,
    }, {
      evidence: ["confirm-ph-meter-ready"],
      interaction: { type: "recordNotebook" },
      success: "Teacher-approved pH meter readiness confirmed.",
    }), node("confirm-ph-meter-ready", "Confirm pH meter readiness", ready));
    add(action("immerse-probe", "place", "Immerse the pH probe", {
      equipmentDefinitionId: "ph-meter",
      sourceDefinitionId: "ph-meter",
      targetDefinitionId: "erlenmeyer-flask-250ml",
      snapZoneId: "erlenmeyer-ph-probe-zone",
      phProbeOperation: "immerse",
      meterReadinessNotebookTag: METER_READY,
      trialReferenceId: "deliver",
      sourceInstanceId: PH_METER,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.place.immersed-ph-probe",
      evidence: ["place", "probe"],
      interaction: { type: "snapIntoTarget", sourceDefinitionId: "ph-meter", targetDefinitionId: "erlenmeyer-flask-250ml", snapZoneId: "erlenmeyer-ph-probe-zone" },
      roles: PROBE_IN_FLASK,
      success: `The probe is immersed in the ${noun}.`,
    }), node("immerse-probe", "Immerse the pH probe",
      `Lower only the probe into the ${noun} in the flask; leave the meter body on the workbench. It stays there for the whole curve.`));
    if (formal) {
      observe("initial-observe", `Look at the ${noun} in the flask before any titrant goes in. No indicator is added.`,
        "Observe the prepared analyte without indicator");
    } else observe("initial-observe", "Look at the colour of the acid in the flask before any titrant goes in.");
    readPh("initial-read-ph", "Read initial pH at zero titrant addition", "Read the pH the meter shows before any titrant goes in.");
    if (formal) {
      recordPoint("initial-record-point", "Record the initial pH-volume row",
        "Record the first row of your table: no titrant added, and the pH.", "The first row is recorded.");
    } else {
      recordPoint("initial-record-point", "Record the initial pH/volume/color row",
        "Record the first row of your table: no titrant added, the pH and the colour.", "The first row is recorded.");
    }
  } else if (acidBase) {
    add(action("confirm-ph-meter-ready", "observe", "Confirm pH meter readiness", {
      note: "Teacher-approved pH meter readiness was confirmed. Calibration buffers, probe rinsing, and stability criteria remain classroom configuration choices and are not supplied by this exercise.",
      tag: METER_READY,
      meterReadinessIsTeacherConfirmed: true,
      probeCalibrationIsTeacherConfigured: true,
      probeRinsingIsTeacherConfigured: true,
      phStabilityCriterionIsTeacherConfigured: true,
      configurationRequired: true,
      unlocked: false,
      inputRole: "teacherConfiguration",
      inputMode: "choice",
      inputRequired: true,
      inputLabel: "Teacher pH-meter readiness decision",
      inputOptions: ["Teacher confirms the pH meter is ready"],
      inputKey: "endpoint-ph-meter-readiness",
    }, {
      evidence: ["observe", "configuration"],
      interaction: { type: "recordNotebook" },
      success: "Teacher-approved pH meter readiness confirmed.",
    }), node("confirm-ph-meter-ready", "Confirm pH meter readiness",
      "Confirm that your teacher has approved the pH meter's calibration, probe rinsing and stability rules before you use the probe."));
    add(action("immerse-probe", "place", "Immerse the pH probe", {
      equipmentDefinitionId: "ph-meter",
      sourceDefinitionId: "ph-meter",
      targetDefinitionId: "erlenmeyer-flask-250ml",
      snapZoneId: "erlenmeyer-ph-probe-zone",
      phProbeOperation: "immerse",
      dispenseActionId: "deliver",
      meterReadinessNotebookTag: METER_READY,
      trialReferenceId: "deliver",
      sourceInstanceId: PH_METER,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.place.immersed-ph-probe",
      evidence: ["place", "probe"],
      interaction: { type: "snapIntoTarget", sourceDefinitionId: "ph-meter", targetDefinitionId: "erlenmeyer-flask-250ml", snapZoneId: "erlenmeyer-ph-probe-zone" },
      roles: PROBE_IN_FLASK,
      success: "The probe is immersed in the endpoint mixture.",
    }), node("immerse-probe", "Immerse the pH probe",
      "Lower only the probe into the endpoint mixture in the flask; leave the meter body on the workbench."));
  }
  if (acidBase && !readsPh) {
    add(op("read-endpoint-ph", "Read the endpoint pH", "read-ph",
      { sourceDefinitionId: "ph-meter", sourceInstanceId: PH_METER, measurementId: ENDPOINT_PH }, PROBE_IN_FLASK, "Endpoint pH read."),
    node("read-endpoint-ph", "Read the endpoint pH", "Read the pH the meter shows for the mixture at the endpoint you accepted.",
      { measurementId: ENDPOINT_PH }));
    add(action("record-endpoint-ph", "record", "Record the endpoint pH", {
      measurementId: ENDPOINT_PH,
      label: "Accepted-endpoint pH",
      unit: "pH",
      copyExistingMeasurementOnly: true,
      titrationModelId: modelId,
      phReadingMode: "acceptedEndpoint",
    }, {
      evidence: ["record", "measurement"],
      interaction: { type: "recordNotebook", valueParameter: "measurementId" },
      success: "The displayed pH was recorded without replacement.",
    }), node("record-endpoint-ph", "Record the endpoint pH", "Copy the pH the meter shows into your notebook exactly as displayed."));
  }
  if (!acidBase) {
    add(action("observe-endpoint", "observe", "Record the endpoint colour", {
      note: "The first faint pink that persists for the configured time is the endpoint; colourless means insufficient KMnO4 and dark red-purple means overshoot.",
      tag: "endpoint",
      dispenseActionId: "deliver",
      overshootNote: "the mixture is dark red-purple, showing the permanganate is now in excess and the trial is over-titrated",
    }, {
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "tag" },
      success: "Endpoint colour recorded.",
    }), node("observe-endpoint", "Record the endpoint colour",
      "The first faint pink that persists for the configured time is the endpoint; colourless means insufficient KMnO4 and dark red-purple means overshoot."));
  }
  add({ ...op("record-final-burette", "Record the final burette reading", "record-final", { measurementId: FINAL },
    BURETTE_AND_FLASK, "Final burette reading recorded."), atomId: "atom.record.titration-record-final", verb: "record" },
  node("record-final-burette", "Record the final burette reading", `Record the final reading to ${readingStepMl} mL.`));
  if (curve) {
    deliver("deliver-post", "Keep adding titrant past the endpoint, in amounts you choose, to record the rest of the curve.", { allowPostEndpoint: true });
    mix("deliver-mix-post");
    observe("deliver-observe-post", "Look at the colour of the mixture in the flask.");
    readPh("deliver-read-ph-post", "Read the pH of this mixed addition", "Read the pH the meter shows for the mixture after this addition.");
    recordPoint("deliver-record-point-post", "Record this addition and observation", ROW, ROW_DONE);
    add(op("finish-curve", "Decide whether to continue the curve or finish it", "decide-curve", {
      inputMode: "choice",
      inputRole: "studentResponse",
      inputRequired: true,
      inputLabel: "Titration decision",
      inputOptions: ["Continue delivery", "Finish curve"],
      continueNodeId: "deliver-post-node",
      loopNodeIds: ids(post),
    }, BURETTE_AND_FLASK, "Decision made."),
    node("finish-curve", "Decide whether to continue the curve or finish it",
      "Continue to record more of the curve past the endpoint, or finish the curve once it has readings beyond the endpoint."));
    add(op("select-equivalence", "Select an equivalence volume from the recorded curve", "select-equivalence", {
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputRequired: true,
      inputMin: 0,
      inputMinExclusive: true,
      inputMax: 45,
      // To what the burette is read: 0.01 mL in the pH curve, whose 9.92 mL endpoint has no 0.05 mL mark (2026-12-13).
      inputStep: readingStepMl,
      inputLabel: "Equivalence volume selected from the recorded pH curve (mL)",
      calculationId: CONCENTRATION,
    }, BURETTE_AND_FLASK, "Equivalence volume selected."),
    node("select-equivalence", "Select an equivalence volume from the recorded curve",
      "From the pH-volume curve you recorded, choose the volume of titrant at the equivalence point."));
    const justify = "Refer to the recorded pH-volume change, balanced equation and indicator endpoint; explain the uncertainty of the selected equivalence volume.";
    add(action("justify-equivalence", "observe", "Justify the selected equivalence region", {
      note: justify,
      tag: "justify-equivalence",
      inputMode: "text",
      inputRole: "studentResponse",
      inputRequired: true,
      inputLabel: "Justify the selected equivalence region",
    }, {
      evidence: ["justify-equivalence"],
      interaction: { type: "recordNotebook" },
      success: "Justification recorded.",
    }), node("justify-equivalence", "Justify the selected equivalence region", justify));
    add(op("approve-equivalence", "Instructor review of the justified inference", "approve-equivalence", {
      inputMode: "choice",
      inputRole: "teacherConfiguration",
      inputRequired: true,
      inputLabel: "Instructor review of the justified inference",
      inputOptions: ["Approve justified inference"],
      calculationId: CONCENTRATION,
    }, BURETTE_AND_FLASK, "The teacher approved the justified inference."),
    node("approve-equivalence", "Instructor review of the justified inference",
      "Your teacher reviews the equivalence volume you chose and your justification before you calculate."));
    add({ ...op("calculate", "Calculate acid concentration from the recorded curve", "calculate-curve", {
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputRequired: true,
      inputMin: 0,
      inputMinExclusive: true,
      inputStep: 0.01,
      inputLabel: "Calculated concentration from approved equivalence, aliquot and stoichiometry (mol/L; 1% arithmetic tolerance)",
      calculationId: CONCENTRATION,
    }, BURETTE_AND_FLASK, "Acid concentration calculated."), atomId: "atom.calculate.titration-calculate-curve", verb: "calculate" },
    node("calculate", "Calculate acid concentration from the recorded curve",
      "Calculate the acid's concentration in mol/L from the approved equivalence volume, the acid you measured and the reaction's mole ratio.",
      // Done once the runtime takes the answer: it judges the arithmetic itself and records no expected value to compare.
      { action: "calculate" }, "calculation"));
    const compare = "Use the recorded pH-volume-color curve to identify the equivalence region; compare it with the indicator endpoint. Show the balanced equation and any model-dependent or mixed-acid limitations.";
    add(action("equivalence-analysis", "observe", "Compare indicator endpoint with curve equivalence", {
      note: compare,
      tag: "equivalence-analysis",
      inputMode: "text",
      inputRole: "studentResponse",
      inputRequired: true,
      inputLabel: "Compare indicator endpoint with curve equivalence",
    }, {
      evidence: ["equivalence-analysis"],
      interaction: { type: "recordNotebook" },
      success: "Comparison recorded.",
    }), node("equivalence-analysis", "Compare indicator endpoint with curve equivalence", compare));
  } else if (!formal && calculate) {
    add(calculate.action, calculate.node);
  }
  const wasteNote = readsPh ? ACID_BASE_WASTE_NOTE : acidBase ? undefined : REDOX_WASTE_NOTE;
  const pourToWaste = (what) => `Pour the ${what} into the {{item.${WASTE}}}. ${wasteNote ?? "Use only the approved waste route entered before this run."}`;
  addAll(emptyVessel("discard-mixture", "Discard the titrated mixture", "The titrated mixture is in the waste.", wasteNote),
    emptyVesselNodes("discard-mixture", "Discard the titrated mixture", pourToWaste("titrated mixture")));
  addAll(emptyVessel("deliver-retry-dispose", "Dispose of the rejected trial by the approved route", "The rejected trial is in the waste.", wasteNote),
    emptyVesselNodes("deliver-retry-dispose", "Dispose of the rejected trial by the approved route", pourToWaste("rejected mixture")));
  add(op("deliver-retry-reset", "Reset only the rejected trial evidence", "archive-retry", {
    restartNodeId: `${before[0]}-node`,
    trialNodeIds: ids([...before, ...loop, ...retry]),
  }, BURETTE_AND_FLASK, "The rejected trial's records are set aside."),
  node("deliver-retry-reset", "Reset only the rejected trial evidence", acidBase
    ? "Set aside the rejected trial's readings. The trial starts again by filling the burette."
    : "Set aside the rejected trial's readings. The trial starts again with a fresh aliquot."));

  // The main way through first: where a step has more than one way on, the runtime takes the first unless the step names another.
  const main = [...before, ...loop, ...endpoint, "discard-mixture", "discard-mixture-rinse", "discard-mixture-discard-rinse"];
  const order = [...main, ...retry];
  const edges = [
    ...main.slice(1).map((id, i) => next(`${main[i]}-node`, `${id}-node`)),
    next("check-tip-node", "purge-tip-node", "Purge again after observing bubbles"),
    next("deliver-decide-node", "deliver-node", "Continue"),
    next("deliver-decide-node", "deliver-retry-dispose-node", "Reject and prepare fresh trial"),
    ...(curve ? [next("finish-curve-node", "deliver-post-node", "Continue")] : []),
    ...retry.slice(1).map((id, i) => next(`${retry[i]}-node`, `${id}-node`)),
    next("deliver-retry-reset-node", `${before[0]}-node`, "Fresh trial"),
  ];
  const atomless = formal ? ["confirm-ph-meter-ready"] : curve ? ["confirm-ph-meter-ready", "justify-equivalence", "equivalence-analysis"]
    : acidBase ? ["observe-endpoint", "confirm-ph-meter-ready", "record-endpoint-ph"] : ["record-acid-volume", "observe-endpoint"];

  return {
    actions: order.map((id) => steps.get(id).action),
    nodes: order.map((id) => steps.get(id).node),
    edges,
    exitNodeId: "discard-mixture-discard-rinse-node",
    // A part's own calculation has no atom, so it says what it does; the curve's has one, and a formal trial works nothing out.
    legacyActionEffects: [...atomless.map(evidenceEffect), ...(readsPh || !calculate ? []
      : [{ actionId: calculate.action.id, effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }])],
  };
};
