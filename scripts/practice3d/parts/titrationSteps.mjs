import { action, emptyContents, evidenceEffect, item, next, node } from "../common.mjs";

/**
 * The titration parts' shared pieces (stage S19, the titration pack, 2026-11-23): the bench items every titration
 * part names the same way, so one part hands the clamped burette on to the next, the titrant played alone, and the
 * steps of one titration trial. Not a part of its own: `build.mjs` lists only the part modules.
 *
 * The labels and contents are the hydrogen peroxide titration's bench (`public/labs/hydrogen-peroxide-redox
 * -titration.json`, `initialState.equipment`): its ring stand and burette clamp, its 50 mL burette, its titration
 * flask, its waste container and its potassium permanganate stock, which that lab standardizes against the iron(II)
 * standard, and the acid, glassware and wash bottle each trial uses.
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
export const FUNNEL = "funnel-1";
export const WASH = "wash-bottle-1";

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

/** What a titrant material names: the contents a teacher may swap, not the amounts in the bottle. */
export const materialOf = (contents) => ({ label: contents.label, kind: contents.kind, visualState: contents.visualState, solutes: contents.solutes });

/** The ring stand with its burette clamp and the burette, both on the tray. */
export const standItem = () => item(STAND, "ring-stand-clamp", "Ring stand and burette clamp");
export const buretteItem = () => item(BURETTE, "burette-50ml", "50 mL burette");

/** The 250 mL Erlenmeyer flask each trial is titrated in, on the tray. */
export const flaskItem = () => item(FLASK, "erlenmeyer-flask-250ml", "Titration flask");

/** The titrant's bottle, named for the titrant material, holding the hydrogen peroxide titration's stock. */
export const titrantBottle = () => item(TITRANT_BOTTLE, "reagent-bottle", "{{material.titrant}}", { ...emptyContents(), ...PERMANGANATE });

/** The empty waste beaker the rinsings and spent mixtures go into. */
export const wasteBeaker = () => item(WASTE, "waste-beaker", "Instructor-designated waste container");

/**
 * The bench a trial starts from when its part plays alone: what Prepare a Burette leaves, the stand on the bench with
 * the empty burette clamped in it and the empty flask under its tip, and the rest on the tray.
 */
export const trialBench = (analyteBottle) => [
  item(STAND, "ring-stand-clamp", "Ring stand and burette clamp", emptyContents(), "workbench"),
  { ...item(BURETTE, "burette-50ml", "50 mL burette", emptyContents(), "snapZone"), snapZoneId: "ring-stand-burette-clamp" },
  { ...item(FLASK, "erlenmeyer-flask-250ml", "Titration flask", emptyContents(), "snapZone"), snapZoneId: "ring-stand-burette-receiver" },
  titrantBottle(),
  analyteBottle,
  item(ACID_BOTTLE, "reagent-bottle", "6 M H2SO4 solution", { ...emptyContents(), ...SULFURIC_ACID }),
  item(FUNNEL, "funnel", "Glass funnel for burette filling"),
  item(WASH, "wash-bottle", "Deionized-water wash bottle", { ...emptyContents(), ...DEIONIZED_WATER }),
  wasteBeaker(),
];

/**
 * The settings every trial reads, with the hydrogen peroxide titration's values (its `bindings.configuration` for
 * `redox-titration`): the titrant purged through the tip, the largest addition, the endpoint's window and how long
 * its colour must last, and the rinse water. The acid volume is its `acidVolumeMl`.
 */
export const TRIAL_SLOTS = [
  { id: "acidVolumeMl", valueType: "number", required: true, defaultValue: 5 },
  { id: "tipPurgeMl", valueType: "number", required: true, defaultValue: 0.2 },
  { id: "maximumIncrementMl", valueType: "number", required: true, defaultValue: 1 },
  { id: "endpointWindowMl", valueType: "number", required: true, defaultValue: 0.05 },
  { id: "persistenceSeconds", valueType: "number", required: true, defaultValue: 5 },
  { id: "rinseVolumeMl", valueType: "number", required: true, defaultValue: 2 },
];

export const TRIAL_SETTINGS = [
  { slot: "acidVolumeMl", label: "6 M sulfuric acid added to each aliquot", unit: "mL", min: 0,
    help: "Measured with the graduated pipette. The hydrogen peroxide titration adds 5 mL; the runtime refuses a dose too small for the aliquot." },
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

/** The trial's own records: the aliquot, the acid, the two burette readings and the endpoint's colour. */
const ALIQUOT = "aliquot";
const ACID = "acid-volume";
const INITIAL = "initial-reading";
const FINAL = "final-reading";

/** What every titration operation names: the trial, its burette and flask, its model and readings, its limits. */
const trialParameters = (modelId, operation) => ({
  sourceDefinitionId: "burette-50ml",
  targetDefinitionId: "erlenmeyer-flask-250ml",
  trialReferenceId: "deliver",
  buretteInstanceId: BURETTE,
  receiverInstanceId: FLASK,
  titrationModelId: modelId,
  aliquotMeasurementId: ALIQUOT,
  initialMeasurementId: INITIAL,
  finalMeasurementId: FINAL,
  endpointWindowMl: "{{config.endpointWindowMl}}",
  maximumIncrementMl: "{{config.maximumIncrementMl}}",
  maximumDeliveryMl: 45,
  persistenceSeconds: "{{config.persistenceSeconds}}",
  requirePh: false,
  titrationOperation: operation,
  sourceInstanceId: BURETTE,
  targetInstanceId: FLASK,
});

const BURETTE_AND_FLASK = { "titrant-delivery-device": "burette-50ml", "analyte-receiver": "erlenmeyer-flask-250ml" };
const FLASK_ONLY = { "analyte-receiver": "erlenmeyer-flask-250ml" };

/** A titration operation the student performs from the step card. */
const operation = (id, label, modelId, op, extra, roles, success) => action(id, "observe", label, { ...trialParameters(modelId, op), ...extra }, {
  atomId: `atom.observe.titration-${op}`,
  evidence: [id],
  interaction: { type: "recordNotebook" },
  roles,
  success,
});

/** Pour the flask's contents to waste, rinse the flask and pour the rinsings after them: after a trial, or a rejected one. */
const emptyFlask = (id, label, success) => [
  action(id, "transfer", label, {
    sourceDefinitionId: "erlenmeyer-flask-250ml",
    targetDefinitionId: "waste-beaker",
    disposalStreamIsTeacherConfigured: true,
    note: "Route the spent mixture only through the instructor-designated redox waste container.",
    sourceInstanceId: FLASK,
    targetInstanceId: WASTE,
  }, {
    atomId: "atom.transfer.discard-titrated-mixture",
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: "erlenmeyer-flask-250ml", targetDefinitionId: "waste-beaker" },
    roles: { "analyte-receiver": "erlenmeyer-flask-250ml", "waste-receiver": "waste-beaker" },
    success,
  }),
  action(`${id}-rinse`, "rinse", "Rinse the emptied flask", {
    sourceDefinitionId: "wash-bottle",
    sourceInstanceId: WASH,
    targetDefinitionId: "erlenmeyer-flask-250ml",
    targetInstanceId: FLASK,
    volumeMl: "{{config.rinseVolumeMl}}",
    rinseType: "rinse",
    collectRinseVolume: true,
  }, {
    atomId: "atom.rinse.clean-titration-receiver",
    evidence: [`${id}-rinse`],
    interaction: { type: "rinseTarget", sourceDefinitionId: "wash-bottle", targetDefinitionId: "erlenmeyer-flask-250ml" },
    roles: { "rinse-water-source": "wash-bottle", "rinsed-vessel": "erlenmeyer-flask-250ml" },
    success: "The flask is rinsed.",
  }),
  action(`${id}-discard-rinse`, "transfer", "Pour the rinsings to waste", {
    sourceInstanceId: FLASK,
    sourceDefinitionId: "erlenmeyer-flask-250ml",
    targetInstanceId: WASTE,
    targetDefinitionId: "waste-beaker",
    note: "Use only the approved waste route entered before this run.",
  }, {
    atomId: "atom.transfer.discard-titrated-mixture",
    evidence: ["transfer", "disposal"],
    interaction: { type: "pourInto", sourceDefinitionId: "erlenmeyer-flask-250ml", targetDefinitionId: "waste-beaker" },
    roles: { "analyte-receiver": "erlenmeyer-flask-250ml", "waste-receiver": "waste-beaker" },
    success: "The flask is empty and ready for a fresh trial.",
  }),
];

const emptyFlaskNodes = (id, title, description) => [
  node(id, title, description),
  node(`${id}-rinse`, "Rinse the emptied flask", `Squirt {{config.rinseVolumeMl}} mL of water from the {{item.${WASH}}} round the inside of the flask.`),
  node(`${id}-discard-rinse`, "Pour the rinsings to waste", `Pour the rinsings into the {{item.${WASTE}}}.`),
];

/**
 * One titration trial with permanganate, as the shipped redox titration's trials run it (`public/techniques/redox-
 * titration.json`, "Standardization trial 1" and "Sample A trial 1"): measure the aliquot, add the acid and note how
 * much, fill the burette through the funnel and take the funnel out, clear the tip, read the burette, add titrant,
 * swirl, look, note each addition and decide, until the first faint pink lasts; then read and note the final level,
 * work out the result, and empty and rinse the flask. A rejected trial is emptied and rinsed, its records are set
 * aside, and a fresh aliquot starts it again. The steps' words are the shipped trial's, without its trial numbers:
 * an experiment titles each copy.
 *
 * `aliquot` says how the aliquot is measured: the item it comes from, the glassware that measures it, their kinds,
 * the slot holding its volume and the step's words. `calculate` is the trial's own result, as an action and its node.
 * Returns the steps, their nodes in order (the retry path last), the branching edges and the atomless steps' effects;
 * the trial ends at the last rinse's pour, `exitNodeId`.
 */
export const titrationTrial = ({ modelId, aliquot, calculate }) => {
  // The volume is the step's own `volumeMl`, not a volume rule: the runtime's check that one burette can titrate the
  // aliquot (and that the acid is enough for it) reads that parameter, and the validator refuses the two together.
  const measure = (id, label, source, sourceKind, tool, toolKind, extra, success) =>
    action(id, "measureVolume", label, {
      sourceDefinitionId: sourceKind,
      sourceInstanceId: source,
      targetDefinitionId: toolKind,
      targetInstanceId: tool,
      titrationPreparationModelId: modelId,
      ...extra,
    }, {
      atomId: "atom.measure.variable-volume",
      evidence: ["measureVolume", "measurement"],
      interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: toolKind, valueParameter: "volumeMl" },
      roles: { "variable-volume-measuring-device": toolKind, "liquid-source": sourceKind },
      success,
    });
  const pourMeasured = (id, label, tool, toolKind, measurementId, evidence, success) => ({
    ...action(id, "transfer", label, {
      sourceDefinitionId: toolKind,
      targetDefinitionId: "erlenmeyer-flask-250ml",
      sourceInstanceId: tool,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.transfer.measured-liquid",
      evidence,
      interaction: { type: "pourInto", sourceDefinitionId: toolKind, targetDefinitionId: "erlenmeyer-flask-250ml", valueParameter: "volumeMl" },
      roles: { "measured-solvent-source": toolKind, "receiving-vessel": "erlenmeyer-flask-250ml" },
      success,
    }),
    volume: { source: "measurement", referenceId: measurementId },
  });

  const loop = ["deliver", "deliver-mix", "deliver-observe", "deliver-record-point", "deliver-decide"];
  const retry = ["deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "deliver-retry-reset"];
  const before = ["measure-aliquot", "transfer-aliquot", "measure-acid", "acidify-analyte", "record-acid-volume", "seat-funnel",
    "refill-burette", "remove-funnel", "purge-tip", "check-tip", "read-initial-burette", "record-initial-burette"];
  const ids = (list) => list.map((id) => `${id}-node`);

  const actions = [
    measure("measure-aliquot", aliquot.label, aliquot.source, aliquot.sourceKind, aliquot.tool, aliquot.toolKind, {
      measurementId: ALIQUOT,
      unit: "mL",
      volumeMl: `{{config.${aliquot.slot}}}`,
      aliquotIsTeacherConfigured: true,
      maximumTrialDeliveryMl: 45,
    }, "Aliquot measured."),
    pourMeasured("transfer-aliquot", "Transfer the aliquot to the flask", aliquot.tool, aliquot.toolKind, ALIQUOT, ["transfer"],
      "Aliquot delivered to the titration flask."),
    measure("measure-acid", "Measure the approved acidification volume", ACID_BOTTLE, "reagent-bottle", PIPETTE, "graduated-pipette-10ml", {
      measurementId: ACID,
      unit: "mL",
      volumeMl: "{{config.acidVolumeMl}}",
      acidVolumeIsTeacherConfigured: true,
      titrationAcidAliquotMeasurementId: ALIQUOT,
    }, "Acid measured."),
    pourMeasured("acidify-analyte", "Acidify the analyte", PIPETTE, "graduated-pipette-10ml", ACID, ["transfer", "acidified-analyte"],
      "The analyte is acidified."),
    action("record-acid-volume", "record", "Record the acid volume", {
      measurementId: ACID,
      label: "6 M H2SO4 volume",
      unit: "mL",
      teacherConfigured: true,
      copyExistingMeasurementOnly: true,
    }, {
      evidence: ["record", "measurement", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "measurementId" },
      success: "Acid volume recorded.",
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
    {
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
    },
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
    action("purge-tip", "transfer", "Clear the refilled burette tip", {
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
    }),
    action("check-tip", "observe", "Inspect the liquid-filled tip", {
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
    }),
    operation("read-initial-burette", "Read the initial burette level", modelId, "read-initial", { measurementId: INITIAL },
      BURETTE_AND_FLASK, "Initial burette level read."),
    { ...operation("record-initial-burette", "Record the initial burette reading", modelId, "record-initial", { measurementId: INITIAL },
      BURETTE_AND_FLASK, "Initial burette reading recorded."), atomId: "atom.record.titration-record-initial", verb: "record" },
    { ...operation("deliver", "Deliver one student-selected titrant increment", modelId, "deliver", {
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputRequired: true,
      inputMin: 0,
      inputMinExclusive: true,
      inputMax: "{{config.maximumIncrementMl}}",
      inputStep: 0.01,
      inputLabel: "Addition in mL (smaller drops near endpoint)",
    }, BURETTE_AND_FLASK, "Titrant added."), atomId: "atom.transfer.titration-deliver", verb: "transfer" },
    { ...operation("deliver-mix", "Swirl the receiving vessel to mix the current addition", modelId, "mix",
      { sourceDefinitionId: "erlenmeyer-flask-250ml", sourceInstanceId: FLASK }, FLASK_ONLY, "The addition is mixed."),
    atomId: "atom.mix.titration-mix", verb: "mix" },
    operation("deliver-observe", "Inspect the mixed solution in the receiving vessel", modelId, "observe",
      { sourceDefinitionId: "erlenmeyer-flask-250ml", sourceInstanceId: FLASK }, FLASK_ONLY, "The colour is observed."),
    { ...operation("deliver-record-point", "Record this addition and observation", modelId, "record-point", {},
      BURETTE_AND_FLASK, "The addition and its colour are recorded."), atomId: "atom.record.titration-record-point", verb: "record" },
    operation("deliver-decide", "Decide whether to continue, accept, or restart", modelId, "decide", {
      inputMode: "choice",
      inputRole: "studentResponse",
      inputRequired: true,
      inputLabel: "Titration decision",
      inputOptions: ["Continue delivery", "Accept endpoint", "Dispose and restart trial"],
      continueNodeId: "deliver-node",
      retryNodeId: "deliver-retry-dispose-node",
      loopNodeIds: ids(loop),
    }, BURETTE_AND_FLASK, "Decision made."),
    operation("deliver-read-final", "Read the final burette level", modelId, "read-final", { measurementId: FINAL },
      BURETTE_AND_FLASK, "Final burette level read."),
    action("observe-endpoint", "observe", "Record the endpoint colour", {
      note: "The first faint pink that persists for the configured time is the endpoint; colourless means insufficient KMnO4 and dark red-purple means overshoot.",
      tag: "endpoint",
      dispenseActionId: "deliver",
      overshootNote: "the mixture is dark red-purple, showing the permanganate is now in excess and the trial is over-titrated",
    }, {
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "tag" },
      success: "Endpoint colour recorded.",
    }),
    { ...operation("record-final-burette", "Record the final burette reading", modelId, "record-final", { measurementId: FINAL },
      BURETTE_AND_FLASK, "Final burette reading recorded."), atomId: "atom.record.titration-record-final", verb: "record" },
    calculate.action,
    ...emptyFlask("discard-mixture", "Discard the titrated mixture", "The titrated mixture is in the waste."),
    ...emptyFlask("deliver-retry-dispose", "Dispose of the rejected trial by the approved route", "The rejected trial is in the waste."),
    operation("deliver-retry-reset", "Reset only the rejected trial evidence", modelId, "archive-retry", {
      restartNodeId: "measure-aliquot-node",
      trialNodeIds: ids([...before, ...loop, ...retry]),
    }, BURETTE_AND_FLASK, "The rejected trial's records are set aside."),
  ];

  const nodes = [
    node("measure-aliquot", aliquot.label, aliquot.description, { measurementId: ALIQUOT }),
    node("transfer-aliquot", "Transfer the aliquot to the flask",
      `Pour the measured aliquot from the {{item.${aliquot.tool}}} into the {{item.${FLASK}}} under the burette.`),
    node("measure-acid", "Measure the approved acidification volume",
      `Draw {{config.acidVolumeMl}} mL of the {{item.${ACID_BOTTLE}}} into the {{item.${PIPETTE}}}. The reaction mixture the titration acts on is the aliquot plus this acid, not the undiluted stock.`,
      { measurementId: ACID }),
    node("acidify-analyte", "Acidify the analyte", `Run the acid from the {{item.${PIPETTE}}} into the {{item.${FLASK}}}.`),
    node("record-acid-volume", "Record the acid volume", "Record the volume of acid you added in your notebook."),
    node("seat-funnel", "Seat the filling funnel in the burette", `Seat the {{item.${FUNNEL}}} upright in the burette's open top.`),
    node("refill-burette", "Fill the burette for this trial",
      `Pour the titrant from the {{item.${TITRANT_BOTTLE}}} through the funnel into the burette.`),
    node("remove-funnel", "Remove the filling funnel",
      "Lift the funnel out of the burette and stand it on the bench. Never read or titrate with the funnel in place."),
    node("purge-tip", "Clear the refilled burette tip",
      `Open the stopcock and run {{config.tipPurgeMl}} mL of titrant through the tip into the {{item.${WASTE}}}. Use only the approved waste route entered before this run.`),
    node("check-tip", "Inspect the liquid-filled tip", "Confirm no visible air bubbles after the purge. If bubbles remain, purge again."),
    node("read-initial-burette", "Read the initial burette level", "Read the burette at the bottom of the meniscus, with your eye level with it."),
    node("record-initial-burette", "Record the initial burette reading", "Record the initial reading to 0.01 mL."),
    node("deliver", "Deliver one student-selected titrant increment",
      "Add titrant from the burette in the amount you choose: larger portions at first, smaller ones as the pink lasts longer."),
    node("deliver-mix", "Swirl the receiving vessel to mix the current addition", "Swirl the flask to mix in the addition."),
    node("deliver-observe", "Inspect the mixed solution in the receiving vessel", "Look at the colour of the mixture in the flask."),
    node("deliver-record-point", "Record this addition and observation", "Record the volume added and the colour you see."),
    node("deliver-decide", "Decide whether to continue, accept, or restart",
      "Continue while the mixture turns colourless again; accept when the first faint pink lasts; dispose and restart if you have gone past it."),
    node("deliver-read-final", "Read the final burette level", "Read the burette at the bottom of the meniscus, with your eye level with it."),
    node("observe-endpoint", "Record the endpoint colour",
      "The first faint pink that persists for the configured time is the endpoint; colourless means insufficient KMnO4 and dark red-purple means overshoot."),
    node("record-final-burette", "Record the final burette reading", "Record the final reading to 0.01 mL."),
    calculate.node,
    ...emptyFlaskNodes("discard-mixture", "Discard the titrated mixture",
      `Pour the titrated mixture into the {{item.${WASTE}}}. Route the spent mixture only through the instructor-designated redox waste container.`),
    ...emptyFlaskNodes("deliver-retry-dispose", "Dispose of the rejected trial by the approved route",
      `Pour the rejected mixture into the {{item.${WASTE}}}. Route the spent mixture only through the instructor-designated redox waste container.`),
    node("deliver-retry-reset", "Reset only the rejected trial evidence",
      "Set aside the rejected trial's readings. The trial starts again with a fresh aliquot."),
  ];

  // The main way through first: where a step has more than one way on, the runtime takes the first unless the step names another.
  const main = [...before, ...loop, "deliver-read-final", "observe-endpoint", "record-final-burette", calculate.node.actionId,
    "discard-mixture", "discard-mixture-rinse", "discard-mixture-discard-rinse"];
  const edges = [
    ...main.slice(1).map((id, i) => next(`${main[i]}-node`, `${id}-node`)),
    next("check-tip-node", "purge-tip-node", "Purge again after observing bubbles"),
    next("deliver-decide-node", "deliver-node", "Continue"),
    next("deliver-decide-node", "deliver-retry-dispose-node", "Reject and prepare fresh trial"),
    ...retry.slice(1).map((id, i) => next(`${retry[i]}-node`, `${id}-node`)),
    next("deliver-retry-reset-node", "measure-aliquot-node", "Fresh trial"),
  ];

  return {
    actions,
    nodes,
    edges,
    exitNodeId: "discard-mixture-discard-rinse-node",
    legacyActionEffects: [evidenceEffect("record-acid-volume"), evidenceEffect("observe-endpoint"),
      { actionId: calculate.action.id, effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }],
  };
};
