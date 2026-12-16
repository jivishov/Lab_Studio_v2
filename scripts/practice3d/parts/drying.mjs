import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique, zeroEmptyBalance } from "../common.mjs";

/**
 * Dry and Weigh a Precipitate, a generic part (stage S05, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`).
 * Before, the practice version (PACK2_ATOMIZATION.md, "Dry and Weigh"; decisions 3, 8 and 9, and the manual's two
 * timed stages with no constant-mass loop) and its twin were written for one bench.
 *
 * The bench starts where filtration ends: the washed precipitate on its paper in the funnel, the filtrate
 * in the flask under it. The student notes the paper's mass from filtration, checks the empty balance reads
 * zero and weighs the labelled watch glass (its tare), lifts the paper onto it, pours the filtrate down the
 * sink, sets the oven, and dries the assembly in two timed stages (the door opened, and closed again as soon
 * as the hot glass is out, the glass moved with tongs onto a heat-safe pad, the solid broken up between
 * them), lets it cool, weighs it, records it, and works out the precipitate's mass by difference, which
 * Calculate from a Precipitate's Mass (Pack 3's Calculate Hardness) takes as its one precipitate mass.
 *
 * Pack 3 (decided 2026-10-10, `proposals/PACK3_ATOMIZATION.md`): the watch glass and the assembly read to 0.0001 g
 * (decision 9), and the paper's mass is read through the slot `filterPaperMassMeasurementId`, `filter-paper-mass`
 * here; a 3D lab binds it to Filtration's scoped measurement.
 *
 * Student text that names the flask or the scoop is written with placeholders (`{{noun.x}}`, `{{item.x}}`); with
 * the sheet's defaults it is the text that shipped. The oven is the one drying instrument with a 3D model, so the
 * sheet offers it alone.
 */
const OVEN = { ovenInstanceId: "drying-oven-1", ovenDefinitionId: "drying-oven" };
const ASSEMBLY = { vesselInstanceId: "watch-glass-1", precipitateCarrierInstanceId: "filter-paper-1" };
const washed = {
  kind: "precipitate",
  label: "Calcium carbonate",
  massG: "{{config.precipitateMassG}}",
  solutes: [],
  precipitate: { substance: "Calcium carbonate", massG: "{{config.precipitateMassG}}", rinsed: true, dryness: "wet" },
  contamination: [],
  wetState: "wet",
  visualState: "rinsed-precipitate",
};
const filtrate = { kind: "liquid", label: "Filtrate", volumeMl: 50, solutes: [], contamination: [], wetState: "wet", visualState: "clear-filtrate" };
const at = (instance, x, y) => ({ ...instance, x, y });
const inZone = (instance, zoneId) => ({ ...instance, location: "snapZone", snapZoneId: zoneId });

/**
 * Where filtration left the paper and the filtrate: the funnel the paper sits in, and the flask under it. Gravity
 * filtration's here; Dry to Constant Mass (S19 pack 5, 2026-11-24) starts from a Buchner funnel over its filter flask.
 */
export const GRAVITY = {
  funnel: { id: "funnel-stand-1", kind: "funnel-stand", label: "Funnel in the ring stand", paperSeat: "funnel-stand-paper-seat" },
  flask: { id: "erlenmeyer-flask-250ml-1", kind: "erlenmeyer-flask-250ml", label: "Receiving flask", zone: "funnel-receiving-vessel-zone" },
};
const FLASK = GRAVITY.flask.id;
const SCOOP = "scoopula-1";

/** The starting bench, with filtration's funnel and flask. */
export const dryingBench = ({ funnel, flask }) => [
  at(item("drying-oven-1", "drying-oven", "Drying oven", undefined, "workbench"), 56, 42),
  at(item(funnel.id, funnel.kind, funnel.label, undefined, "workbench"), 296, 0),
  inZone(item("filter-paper-1", "filter-paper", "Filter paper", washed), funnel.paperSeat),
  inZone(item(flask.id, flask.kind, flask.label, filtrate), flask.zone),
  at(item("analytical-balance-1", "analytical-balance", "Analytical balance", undefined, "workbench"), 495, 198),
  at(item("heat-safe-pad-1", "heat-safe-pad", "Heat-safe pad", undefined, "workbench"), 212, 300),
  at(item("lab-sink-1", "lab-sink", "Sink", undefined, "workbench"), 604, 0),
  item("watch-glass-1", "watch-glass", "Labelled watch glass"),
  item("crucible-tongs-1", "crucible-tongs", "Crucible tongs"),
  item("scoopula-1", "scoopula", "Metal scoop"),
];

const glassOn = (id, zoneId, target, label, options, extra = {}) => action(id, "place", label, {
  equipmentDefinitionId: "watch-glass",
  equipmentInstanceId: "watch-glass-1",
  targetDefinitionId: target.definitionId,
  targetInstanceId: target.instanceId,
  location: "snapZone",
  snapZoneId: zoneId,
  moveFromHolder: true,
  ...extra,
}, options);
const BALANCE = { definitionId: "analytical-balance", instanceId: "analytical-balance-1" };
const OVEN_TARGET = { definitionId: "drying-oven", instanceId: "drying-oven-1" };
const PAD = { definitionId: "heat-safe-pad", instanceId: "heat-safe-pad-1" };

const openDoor = (id) => action(id, "observe", "Open the oven door", { benchOperation: "open-oven-door", ...OVEN, tag: `${id}-done` }, {
  atomId: "atom.observe.open-oven-door", evidence: ["observe", "notebook"],
  interaction: { type: "recordNotebook", valueParameter: "note" }, roles: { "drying-instrument": "drying-oven" }, success: "The door is open." });
// The door is closed as soon as the glass is out, so the oven keeps its temperature (decided 2026-10-06).
const closeDoor = (id) => action(id, "observe", "Close the oven door", { benchOperation: "close-oven-door", ...OVEN, tag: `${id}-done` }, {
  atomId: "atom.observe.close-oven-door", evidence: ["observe", "notebook"],
  interaction: { type: "recordNotebook", valueParameter: "note" }, roles: { "drying-instrument": "drying-oven" }, success: "The door is closed." });
// The first stage's time is the teacher's, within the manual's 10-15 minutes; the second is the manual's 5.
const dryStage = (id, minutes, dryness, provenance, success) => action(id, "dry", "Close the door and dry", {
  benchOperation: "dry-in-oven",
  ...OVEN,
  sampleInstanceId: "watch-glass-1",
  ...ASSEMBLY,
  durationMinutes: minutes,
  ...(provenance ? { durationProvenance: provenance } : {}),
  drynessResult: dryness,
  tag: `${id}-done`,
}, {
  atomId: "atom.dry.close-oven-and-dry",
  interaction: { type: "recordNotebook", valueParameter: "note" },
  roles: { "drying-instrument": "drying-oven", "dried-assembly": "watch-glass" },
  success: success ?? (dryness === "damp" ? "The first stage is done; the solid is still damp." : "The second stage is done; the solid is dry."),
});
const toPad = (id) => glassOn(id, "heat-safe-pad-surface", PAD, "Lift the watch glass out with tongs onto the pad", {
  atomId: "atom.place.hot-assembly-onto-pad",
  roles: { "dried-assembly": "watch-glass", "cooling-surface": "heat-safe-pad", "cooling-tool": "crucible-tongs", "drying-instrument": "drying-oven" },
  success: "The hot watch glass is on the pad.",
}, { handledWithDefinitionId: "crucible-tongs" });
const intoOven = (id, label, extra) => glassOn(id, "drying-oven-chamber", OVEN_TARGET, label, {
  atomId: "atom.place.drying-assembly-into-oven",
  roles: { "drying-instrument": "drying-oven", "dried-assembly": "watch-glass", ...(extra.handledWithDefinitionId ? { "cooling-tool": "crucible-tongs" } : {}) },
  success: "The watch glass is on the oven's shelf.",
}, extra);

const cooling = (id, tag) => action(id, "cool", "Let it cool", {
  benchOperation: "cool-on-pad",
  sourceDefinitionId: "watch-glass",
  targetDefinitionId: "heat-safe-pad",
  ...ASSEMBLY,
  padInstanceId: "heat-safe-pad-1",
  coolMinutes: 10,
  cooledTemperatureC: 25,
  tag,
}, {
  atomId: "atom.cool.on-heat-safe-pad",
  interaction: { type: "recordNotebook", valueParameter: "note" },
  roles: { "dried-assembly": "watch-glass", "cooling-surface": "heat-safe-pad" },
  success: "It is cool enough to weigh.",
});
// The cool assembly onto the balance, its mass read, and recorded.
const assemblyWeighing = ({ place, weigh, record, measurementId, label, recordLabel, recordName }) => [
  glassOn(place, "analytical-balance-pan", BALANCE, "Put the watch glass on the balance pan", {
    atomId: "atom.place.weighed-vessel", roles: { "weighed-vessel": "watch-glass" }, success: "The assembly is on the pan.",
  }, { refuseHotByHand: true }),
  {
    ...action(weigh, "weigh", label, {
      sourceDefinitionId: "watch-glass",
      sourceInstanceId: "watch-glass-1",
      targetDefinitionId: "analytical-balance",
      targetInstanceId: "analytical-balance-1",
      instrumentDefinitionId: "analytical-balance",
      maxSafeTemperatureC: 40,
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: "Balance display for the watch glass, paper and dry solid (g)",
      inputMin: 0,
      inputMinExclusive: true,
      inputStep: 0.0001,
      inputRequired: true,
      unit: "g",
    }, { atomId: "atom.weigh.dry-assembly", roles: { "balance-instrument": "analytical-balance", "dried-assembly": "watch-glass" }, success: "Reading taken." }),
    mass: { source: "action-input", outputMeasurementId: measurementId },
  },
  action(record, "record", recordLabel, {
    measurementId, label: recordName, unit: "g", copyExistingMeasurementOnly: true,
  }, { evidence: ["record", "notebook"], success: "Mass recorded.", interaction: { type: "recordNotebook", valueParameter: "measurementId" } }),
];

const [zeroAction, zeroNode] = zeroEmptyBalance("zero-balance", "analytical-balance-1", 4);

/**
 * The steps and their cards, for the flask filtration left the filtrate in. With `constantMass` (Dry to Constant Mass,
 * S19 pack 5, 2026-11-24) the assembly is dried, cooled and weighed once more after its first weighing, as the
 * manual's constant-mass check asks, and the precipitate's mass is worked out from that last weighing.
 */
export const dryingSteps = ({ flask }, constantMass = false) => {
  const actions = [
    action("note-paper-mass", "observe", "Note the filter paper's mass", {
      // Bound to the slot the by-difference step reads, so the practice version produces what it consumes.
      measurementId: "{{config.filterPaperMassMeasurementId}}",
      inputMode: "numeric",
      inputRole: "teacherConfiguration",
      inputLabel: "Filter paper mass, weighed dry before filtering (g)",
      inputMin: 0,
      inputMinExclusive: true,
      unit: "g",
      configuredValue: "{{config.paperMassG}}",
      configurationQuantity: "filter paper mass",
      configurationProvenance: "teacher-configured",
      tag: "filter-paper-mass-noted",
    }, { atomId: "atom.observe.record-teacher-configured-numeric-value", evidence: ["observe", "notebook"], success: "Paper mass noted." }),
    zeroAction,
    glassOn("glass-on-balance", "analytical-balance-pan", BALANCE, "Put the watch glass on the balance pan", {
      atomId: "atom.place.weighed-vessel", roles: { "weighed-vessel": "watch-glass" }, success: "The watch glass is on the pan.",
    }, { supportEmptyMassG: "{{config.watchGlassMassG}}" }),
    {
      ...action("weigh-glass", "weigh", "Read the watch glass's mass", {
        sourceDefinitionId: "watch-glass",
        sourceInstanceId: "watch-glass-1",
        targetDefinitionId: "analytical-balance",
        targetInstanceId: "analytical-balance-1",
        instrumentDefinitionId: "analytical-balance",
        inputMode: "numeric",
        inputRole: "studentResponse",
        inputLabel: "Balance display for the empty watch glass (g)",
        inputMin: 0,
        inputMinExclusive: true,
        inputStep: 0.0001,
        inputRequired: true,
        unit: "g",
      }, { atomId: "atom.weigh.tare-vessel", roles: { "balance-instrument": "analytical-balance", "weighed-vessel": "watch-glass" }, success: "Reading taken." }),
      mass: { source: "action-input", outputMeasurementId: "watch-glass-mass" },
    },
    action("record-glass", "record", "Record the watch glass's mass", {
      measurementId: "watch-glass-mass", label: "Watch glass mass", unit: "g", copyExistingMeasurementOnly: true,
    }, { evidence: ["record", "notebook"], success: "Mass recorded.", interaction: { type: "recordNotebook", valueParameter: "measurementId" } }),
    action("paper-onto-glass", "place", "Lift the paper onto the watch glass", {
      equipmentDefinitionId: "filter-paper",
      equipmentInstanceId: "filter-paper-1",
      targetDefinitionId: "watch-glass",
      targetInstanceId: "watch-glass-1",
      location: "snapZone",
      snapZoneId: "watch-glass-paper-seat",
      moveFromHolder: true,
      requireTargetUnseated: true,
      supportEmptyMassG: "{{config.paperMassG}}",
    }, { atomId: "atom.place.transfer-medium-to-drying-vessel", roles: { "filter-medium": "filter-paper", "dried-assembly": "watch-glass" },
      success: "The paper lies open on the watch glass, the solid on it." }),
    action("filtrate-to-sink", "transfer", "Pour the filtrate down the sink", {
      sourceDefinitionId: flask.kind,
      sourceInstanceId: flask.id,
      targetDefinitionId: "lab-sink",
      targetInstanceId: "lab-sink-1",
      toDrain: true,
      tag: "filtrate-disposed",
    }, {
      atomId: "atom.transfer.filtrate-to-drain",
      interaction: { type: "pourInto", sourceDefinitionId: flask.kind, targetDefinitionId: "lab-sink" },
      roles: { "filtration-receiver": flask.kind, "waste-drain": "lab-sink" },
      success: "The filtrate is down the sink.",
    }),
    action("set-oven", "observe", "Set the oven", {
      benchOperation: "set-oven-temperature",
      ...OVEN,
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: "Oven setting (°C)",
      inputRequired: true,
      unit: "°C",
      temperatureMinC: 110,
      temperatureMaxC: 120,
      tag: "oven-set",
    }, {
      atomId: "atom.observe.set-drying-oven",
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "note" },
      roles: { "drying-instrument": "drying-oven" },
      success: "The oven is set.",
    }),
    openDoor("open-oven-1"),
    intoOven("glass-into-oven", "Put the watch glass in the oven", {}),
    dryStage("dry-first", "{{config.firstDryingMinutes}}", "damp", "Investigation 3 FD-14: dry within 10-15 minutes"),
    openDoor("open-oven-2"),
    toPad("first-to-pad"),
    closeDoor("close-oven-1"),
    action("break-up", "observe", "Break up the solid", {
      benchOperation: "break-up-precipitate",
      sourceDefinitionId: "scoopula",
      sourceInstanceId: "scoopula-1",
      ...ASSEMBLY,
      tag: "solid-broken-up",
    }, {
      atomId: "atom.observe.break-up-precipitate",
      evidence: ["observe", "notebook"],
      interaction: { type: "recordNotebook", valueParameter: "note" },
      roles: { "dried-assembly": "watch-glass", "solid-transfer-tool": "scoopula" },
      success: "The solid is in small pieces.",
    }),
    openDoor("reopen-oven"),
    intoOven("glass-back-into-oven", "Put it back in the oven with tongs", { handledWithDefinitionId: "crucible-tongs" }),
    dryStage("dry-second", 5, "dry"),
    openDoor("open-oven-3"),
    toPad("second-to-pad"),
    closeDoor("close-oven-2"),
    cooling("cool", "assembly-cooled"),
    ...assemblyWeighing({ place: "combined-on-balance", weigh: "weigh-combined", record: "record-combined", measurementId: "combined-mass",
      label: "Read the combined mass", recordLabel: "Record the combined mass", recordName: "Watch glass, paper and dry precipitate" }),
    action("precipitate-by-difference", "calculate", "Work out the precipitate's mass", {
      calculationId: "precipitate-mass",
      template: "gravimetricPrecipitateMass",
      combinedMassMeasurementId: "combined-mass",
      watchGlassMassMeasurementId: "watch-glass-mass",
      filterPaperMassMeasurementId: "{{config.filterPaperMassMeasurementId}}",
      tolerance: 0.001,
      // The reducer writes this template's record with the step's own unit (`params.unit`), so the notebook reads
      // "0.0121 g", not "0.0121 " (S12 4, Emil's answers of 2026-12-15).
      unit: "g",
    }, { evidence: ["calculate"], success: "Precipitate mass worked out." }),
  ];

  const nodes = [
    node("note-paper-mass", "Note the paper's mass", "Note the dry filter paper's mass, which you weighed before filtering.", { measurementId: "{{config.filterPaperMassMeasurementId}}" }, "observation"),
    zeroNode,
    node("glass-on-balance", "Put the watch glass on the balance", "Put the clean, dry, labelled watch glass on the balance pan."),
    node("weigh-glass", "Read its mass", "Read the balance and enter the empty watch glass's mass.", { measurementId: "watch-glass-mass" }),
    node("record-glass", "Record the mass", "Record the watch glass's mass in your notebook.", { measurementId: "watch-glass-mass" }),
    node("paper-onto-glass", "Lift the paper onto the glass", "Take the watch glass off the balance, then lift the paper with its solid out of the funnel and open it flat on the glass."),
    node("filtrate-to-sink", "Pour away the filtrate", `Pour the filtrate from the {{noun.${flask.id}}} down the sink.`, { notebookTag: "filtrate-disposed" }),
    node("set-oven", "Set the oven", "Turn the oven's control to between 110 and 120 °C, and enter the setting.", { notebookTag: "oven-set" }),
    node("open-oven-1", "Open the oven", "Open the oven door.", { notebookTag: "open-oven-1-done" }),
    node("glass-into-oven", "Put it in the oven", "Put the watch glass with the paper and solid on the oven's shelf."),
    node("dry-first", "Dry it", "Close the door and dry the solid for 10 to 15 minutes.", { notebookTag: "dry-first-done" }),
    node("open-oven-2", "Open the oven", "When the time is up, open the oven door.", { notebookTag: "open-oven-2-done" }),
    node("first-to-pad", "Take it out with tongs", "Lift the warm watch glass out with the crucible tongs and set it on the heat-safe pad."),
    node("close-oven-1", "Close the oven", "Close the oven door, so the oven keeps its temperature while you work.", { notebookTag: "close-oven-1-done" }),
    node("break-up", "Break up the solid", `Break the solid into small pieces with the {{item.${SCOOP}}}.`, { notebookTag: "solid-broken-up" }),
    node("reopen-oven", "Open the oven", "Open the oven door again.", { notebookTag: "reopen-oven-done" }),
    node("glass-back-into-oven", "Put it back in the oven", "With the tongs, put the watch glass back on the oven's shelf."),
    node("dry-second", "Dry it again", "Close the door and dry for 5 more minutes.", { notebookTag: "dry-second-done" }),
    node("open-oven-3", "Open the oven", "When the time is up, open the oven door.", { notebookTag: "open-oven-3-done" }),
    node("second-to-pad", "Take it out with tongs", "Lift the watch glass out with the tongs and set it on the heat-safe pad."),
    node("close-oven-2", "Close the oven", "Close the oven door.", { notebookTag: "close-oven-2-done" }),
    node("cool", "Let it cool", "Leave it on the pad until it is cool enough to weigh.", { notebookTag: "assembly-cooled" }),
    node("combined-on-balance", "Put it on the balance", "Put the cool watch glass, with the paper and dry solid, on the balance pan."),
    node("weigh-combined", "Read the combined mass", "Read the balance and enter the combined mass.", { measurementId: "combined-mass" }),
    node("record-combined", "Record the combined mass", "Record the combined mass in your notebook.", { measurementId: "combined-mass" }),
    node("precipitate-by-difference", "Work out the precipitate's mass",
      "Subtract the watch glass's mass and the paper's mass from the combined mass.", { calculationId: "precipitate-mass" }, "calculation"),
  ];
  if (constantMass) {
    const after = (list, id) => list.findIndex((entry) => entry.id === id) + 1;
    actions.splice(after(actions, "record-combined"), 0,
      openDoor("open-oven-4"),
      intoOven("glass-into-oven-again", "Put it back in the oven with tongs", { handledWithDefinitionId: "crucible-tongs" }),
      dryStage("dry-again", 5, "dry", undefined, "The check stage is done."),
      openDoor("open-oven-5"),
      toPad("third-to-pad"),
      closeDoor("close-oven-3"),
      cooling("cool-again", "assembly-cooled-again"),
      ...assemblyWeighing({ place: "final-on-balance", weigh: "weigh-final", record: "record-final", measurementId: "final-combined-mass",
        label: "Read the mass again", recordLabel: "Record the constant mass", recordName: "Watch glass, paper and dry precipitate at constant mass" }));
    nodes.splice(after(nodes, "record-combined-node"), 0,
      node("open-oven-4", "Open the oven", "To check the mass is constant, open the oven door again.", { notebookTag: "open-oven-4-done" }),
      node("glass-into-oven-again", "Put it back in the oven", "With the tongs, put the watch glass back on the oven's shelf."),
      node("dry-again", "Dry it once more", "Close the door and dry for 5 more minutes.", { notebookTag: "dry-again-done" }),
      node("open-oven-5", "Open the oven", "When the time is up, open the oven door.", { notebookTag: "open-oven-5-done" }),
      node("third-to-pad", "Take it out with tongs", "Lift the watch glass out with the tongs and set it on the heat-safe pad."),
      node("close-oven-3", "Close the oven", "Close the oven door.", { notebookTag: "close-oven-3-done" }),
      node("cool-again", "Let it cool", "Leave it on the pad until it is cool enough to weigh.", { notebookTag: "assembly-cooled-again" }),
      node("final-on-balance", "Put it on the balance", "Put the cool watch glass, with the paper and dry solid, on the balance pan."),
      node("weigh-final", "Read the mass again", "Read the balance and enter the mass, then compare it with the first combined mass. When the two agree, the mass is constant.",
        { measurementId: "final-combined-mass" }),
      node("record-final", "Record the constant mass", "Record the constant mass in your notebook.", { measurementId: "final-combined-mass" }));
    const difference = actions.find((entry) => entry.id === "precipitate-by-difference");
    difference.parameters.combinedMassMeasurementId = "final-combined-mass";
    nodes.find((entry) => entry.id === "precipitate-by-difference-node").description =
      "Subtract the watch glass's mass and the paper's mass from the constant mass.";
  }
  return { actions, nodes };
};

const equipment = dryingBench(GRAVITY);
const { actions, nodes } = dryingSteps(GRAVITY);

const template = technique({
  id: "drying-practice",
  title: "Dry and Weigh a Precipitate",
  learningGoal: "Dry a collected precipitate in two timed oven stages, handling it hot with tongs, and find its mass by difference once it is cool.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "precipitateMassG", valueType: "number", required: true },
    { id: "paperMassG", valueType: "number", required: true },
    { id: "watchGlassMassG", valueType: "number", required: true, defaultValue: 30 },
    { id: "firstDryingMinutes", valueType: "number", required: true, defaultValue: 12 },
    { id: "filterPaperMassMeasurementId", valueType: "string", required: true, defaultValue: "filter-paper-mass" },
  ],
  evidenceOutputs: [
    { id: "watch-glass-mass", kind: "measurement", actionId: "weigh-glass", referenceId: "watch-glass-mass" },
    { id: "combined-mass", kind: "measurement", actionId: "weigh-combined", referenceId: "combined-mass" },
    { id: "precipitate-mass", kind: "calculation", actionId: "precipitate-by-difference", referenceId: "precipitate-mass" },
  ],
  successActionId: "weigh-combined",
  tags: ["drying", "gravimetry", "hard-water"],
  legacyActionEffects: [evidenceEffect("record-glass"), evidenceEffect("record-combined"),
    { actionId: "precipitate-by-difference", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }],
});

/**
 * The filtrate's other way off the bench (decided 2026-11-15, stage S12, DECISIONS_FOR_EMIL C4): into a waste
 * container, for a filtrate that must not go down the sink (the sulfate experiment's held barium). The sink stays the
 * default. With a waste container the step pours into it under the waste action; the reducer's ordinary pour keeps
 * the filtrate there and writes no notebook entry, so the drain's flag and tag go and the step is done when the pour is.
 */
const SINK_STEP = "actions/#filtrate-to-sink";
export const wasteContainer = (flaskId) => ({
  role: "waste-receiver",
  replaces: "waste-drain",
  drop: [`${SINK_STEP}/parameters/toDrain`, `${SINK_STEP}/parameters/tag`],
  set: {
    [`${SINK_STEP}/atomId`]: "atom.transfer.filtrate-to-waste-container",
    [`${SINK_STEP}/label`]: "Pour the filtrate into the {{item.lab-sink-1}}",
    [`${SINK_STEP}/stateChanges/0`]: "Pour the filtrate into the {{item.lab-sink-1}}: changes the named equipment and contents only.",
    [`${SINK_STEP}/feedback/success`]: "The filtrate is in the {{item.lab-sink-1}}.",
    [`${SINK_STEP}/interaction/accessibleLabel`]: "Pour the filtrate into the {{item.lab-sink-1}}",
    "process/nodes/#filtrate-to-sink-node/description": `Pour the filtrate from the {{noun.${flaskId}}} into the {{item.lab-sink-1}}.`,
    "process/nodes/#filtrate-to-sink-node/validation/#filtrate-to-sink-node-done":
      node("filtrate-to-sink", "Pour away the filtrate", "").validation[0],
  },
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "drying",
  techniqueId: "drying-practice",
  description: "Dry the precipitate in two oven stages, handle it hot with tongs, and weigh it by difference.",
  family: "gravimetry",
  jobs: [
    { itemId: "drying-oven-1", label: "the drying oven" },
    { itemId: "funnel-stand-1", label: "the funnel in the ring stand, holding the paper and the filtrate" },
    { itemId: "filter-paper-1", label: "the filter paper with the washed solid" },
    { itemId: FLASK, label: "the vessel holding the filtrate" },
    { itemId: "analytical-balance-1", label: "the balance" },
    { itemId: "heat-safe-pad-1", label: "the pad the hot glass cools on" },
    { itemId: "lab-sink-1", label: "where the filtrate goes: the sink, or a waste container", alternatives: [wasteContainer(FLASK)] },
    { itemId: "watch-glass-1", label: "the watch glass the solid dries on" },
    { itemId: "crucible-tongs-1", label: "the tongs for the hot glass" },
    { itemId: SCOOP, label: "the tool that breaks up the solid" },
  ],
  words: [],
  // The washed solid is not offered: in an experiment the paper holds what the filtration collected.
  materials: [],
  capacity: [],
  // The values the experiments' setup page offers first (experiments/intro-filtration-demo.json).
  values: { precipitateMassG: 0.0075, paperMassG: 0.553 },
  // Labels and limits follow the experiments' setup fields that fill the slot (experiments/intro-filtration-demo.json
  // and experiments/hard-water-demo.json); a slot no experiment fills has no limits yet.
  settings: [
    { slot: "precipitateMassG", label: "Precipitate mass (the model's value)", unit: "g",
      help: "Only when the part is played alone: the solid on the paper. It is never shown to the student as a measurement." },
    { slot: "paperMassG", label: "Dry filter paper's mass", unit: "g", min: 0.1, max: 2, help: "What the balance shows for the dry 9 cm paper." },
    { slot: "watchGlassMassG", label: "Empty watch glass's mass", unit: "g", min: 1, max: 100,
      help: "What the balance shows for the clean, dry, labelled watch glass." },
    { slot: "firstDryingMinutes", label: "First drying stage", unit: "min", min: 10, max: 15,
      help: "Dry for 10 to 15 minutes; the second stage is 5 minutes." },
  ],
  needs: [{
    slot: "filterPaperMassMeasurementId", kind: "measurement", unit: "g", label: "the dry filter paper's mass, weighed before filtering",
    standIn: "note-paper-mass",
  }],
  // The calculation's record carries the step's unit, grams, the unit of the masses it subtracts (the reducer writes the
  // step's own `unit` for this template; the step had none until 2026-12-15, S12 4).
  results: [
    { name: "watch-glass-mass", kind: "measurement", unit: "g", label: "the empty watch glass's mass", actionId: "weigh-glass" },
    { name: "combined-mass", kind: "measurement", unit: "g", label: "the watch glass, paper and dry solid's mass", actionId: "weigh-combined" },
    { name: "precipitate-mass", kind: "calculation", unit: "g", label: "the dry solid's mass, by difference", actionId: "precipitate-by-difference" },
  ],
  handsOn: { receives: "filter-paper-1", passes: "filter-paper-1" },
  presets: [{
    // The composable twin a 3D lab composes (Pack 3 3a, 2026-10-10; D8's table "What each twin drops"). It drops
    // "Note the paper's mass", which stands in for Filtration's weighing, and the precipitate that only fills the
    // practice bench; the paper's and watch glass's masses and the first stage's time stay. The lab binds
    // `filterPaperMassMeasurementId` to Filtration's measurement.
    id: "drying-3d",
    composable: true,
    choices: { dropSteps: ["note-paper-mass"], dropSlots: ["precipitateMassG"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twin = applyPreset(built.part, built.sheet, "drying-3d");
