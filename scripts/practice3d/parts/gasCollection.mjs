import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";

/**
 * Collect a Gas in a Syringe, a generic part (S19 pack 9, temperature and time, 2026-11-26, C53). One timed run of a
 * solid reacting with an acid, the gas it gives collected in a gas syringe: the marble statue experiment's run.
 *
 * The steps are the shipped Marble Gas-Syringe Kinetics' (`public/techniques/marble-gas-syringe-kinetics.json`): the
 * acid measured in a graduated cylinder and poured into the 250 mL reaction flask, the gas path checked with the
 * syringe at zero, the weighed solid tipped into the acid (time zero), the stopper with its delivery tube pushed in at
 * once, the gas volumes recorded every 5 s, and the initial rate worked out from them. On the 3D bench the syringe
 * stands clamped on its stand and the flask stands at its seat beside it (gas_syringe.py), so seating the stopper is
 * connecting the syringe: the 2D technique's separate connect step is not a step here. The solid comes weighed on a
 * weighing boat from Weigh a Solid before it, not on a watch glass, as every 3D weighing is. No stopwatch is on the
 * bench (C21).
 *
 * The readings are the part's kinetics model's, as the 2D technique's are: the step card's Record the readings writes
 * the whole series at once (the plunger is not animated), and the step says it is simulator output. The series is not
 * scaled to the weighed mass (no mass contract): the model's conditions already hold the mass. The part carries its
 * own copy of the 2D technique's model (4 M acid); an experiment binds the slot to each run's own condition. At the
 * end the stopper comes out and the flask comes off the seat, so the next run can stand its own flask there.
 */
const SYRINGE = "gas-syringe-1";
const FLASK = "reaction-flask-1";
const STOPPER = "delivery-stopper-1";
const ACID_BOTTLE = "acid-bottle-1";
const CYLINDER = "graduated-cylinder-1";
const BOAT = "weigh-boat-1";
const MODEL = "marble-gas-syringe-model";
const FLASK_KIND = "erlenmeyer-flask-250ml";

// The marble and the most gas it gives (the fidelity review of S00-S20, M13, 2026-11-27). The 2D technique's 1.3 g of
// calcium carbonate gives about 318 mL of carbon dioxide, three times the 100 mL syringe, against its model's 70 mL.
// 0.29 g (0.002897 mol at 100.0869 g/mol, chemistry/substances.json) gives 70.9 mL at 25 °C and 1 atm, the model's
// temperature: RT/p is 24.47 L/mol (CODATA 2022 R). The acid stays in excess: 50 mL of even 2 M acid is 0.10 mol of
// HCl, against the 0.0058 mol the marble uses. The marble is taken as calcium carbonate, and all the gas reaches
// the syringe.
const MARBLE_G = 0.29;
const PLATEAU_ML = 70.9;
// The syringe is read to its scale's division, 1 mL, the gas syringe's catalogue precision (gas_syringe.py), not to
// 0.1 mL as the 2D technique's series is (the runtime's opt-in `readingStepMl`; the fidelity review of S00-S20, M13,
// the shared-code change approved 2026-11-27).
const READING_STEP_ML = 1;

// 4 M hydrochloric acid, 100 mL in a reagent bottle (0.400 mol), the 2D technique's guided concentration; and
// 0.29 g of marble chips on the boat, as Weigh a Solid leaves them, when the part is played alone.
const ACID = { label: "4 M hydrochloric acid", kind: "solution", visualState: "clear-liquid",
  solutes: [{ id: "hydrochloric-acid", label: "Hydrochloric acid", amount: 0.4, unit: "mol" }] };
const MARBLE = { ...emptyContents(), kind: "solid", label: "Marble chips", massG: MARBLE_G,
  solutes: [{ id: "marble", label: "Marble chips", amount: MARBLE_G, unit: "g" }], visualState: "solid" };

/**
 * The part, made from a variant: Collect a Gas in a Syringe with none. With `finalVolume` it is Collect a Gas and Read
 * its Volume (S24-parts-1, 2026-12-14; gap G2 of the first design batch, `plan/designs/molar-volume-of-hydrogen.md`):
 * the same run, but in place of the initial rate the student reads the last gas volume from the recorded table and
 * records it, a measurement in mL that a later calculation reads (the molar volume of a gas). The reading is the
 * student's, but the runtime holds it to the table: a value more than half the syringe's 1 mL division from the
 * series' last volume is refused (`sourceDataSeriesId` with `tolerance`, the fidelity review's F7, approved by Emil on
 * 2026-12-15). The gas is named in the readings' unit (`{{word.gas}}`), so a run that makes hydrogen does not label its
 * volumes CO2.
 */
const gasCollectionPart = ({ finalVolume = false } = {}) => {
const equipment = [
  item(SYRINGE, "gas-syringe", "Gas syringe", undefined, "workbench"),
  item(FLASK, FLASK_KIND, "Reaction flask"),
  item(STOPPER, "rubber-stopper-delivery-tube", "Stopper with delivery tube"),
  item(ACID_BOTTLE, "reagent-bottle", "{{material.acid}}", { ...emptyContents(), kind: ACID.kind, label: ACID.label, volumeMl: 100,
    solutes: ACID.solutes, wetState: "wet", visualState: ACID.visualState }),
  item(CYLINDER, "graduated-cylinder", "Graduated cylinder"),
  item(BOAT, "weigh-boat", "Weighing boat", MARBLE, "workbench"),
];

const atBench = (id, kind, instance, label, atomId, roles, success) => action(id, "place", label, {
  equipmentDefinitionId: kind,
  equipmentInstanceId: instance,
  location: "workbench",
}, { ...(atomId ? { atomId } : {}), interaction: { type: "dragToZone", sourceDefinitionId: kind, stationId: "workbench" }, ...(roles ? { roles } : {}), success });
/** Taking the apparatus down after the run: the stopper out, then the flask off the seat (C60). */
const TAKE_DOWN = "atom.place.take-down-gas-collection-apparatus";
const TAKE_DOWN_ROLES = { "reaction-vessel": FLASK_KIND, "gas-delivery-connector": "rubber-stopper-delivery-tube" };
const card = (id, label, note, tag, success) => action(id, "observe", label, { note, tag }, {
  evidence: ["observe", "notebook"], interaction: { type: "recordNotebook", valueParameter: "note" }, success });

const actions = [
  action("seat-flask", "place", "Stand the flask at the gas syringe", {
    equipmentDefinitionId: FLASK_KIND,
    equipmentInstanceId: FLASK,
    targetDefinitionId: "gas-syringe",
    targetInstanceId: SYRINGE,
    location: "snapZone",
    snapZoneId: "gas-syringe-flask-seat",
  }, { atomId: "atom.place.select-clean-dry-receiving-vessel", roles: { "receiving-vessel": FLASK_KIND },
    success: "The flask stands beside the syringe, under the end of its tube." }),
  atBench("place-cylinder", "graduated-cylinder", CYLINDER, "Place the graduated cylinder", "atom.place.variable-volume-device",
    { "variable-volume-measuring-device": "graduated-cylinder" }, "The cylinder is on the bench."),
  {
    ...action("measure-acid", "measureVolume", "Measure the acid", {
      sourceInstanceId: ACID_BOTTLE,
      targetInstanceId: CYLINDER,
      measurementId: "acid-volume",
    }, {
      atomId: "atom.measure.variable-volume",
      interaction: { type: "pourInto", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "graduated-cylinder" },
      roles: { "variable-volume-measuring-device": "graduated-cylinder", "liquid-source": "reagent-bottle" },
      success: "The acid is measured.",
    }),
    volume: { source: "literal", valueMl: "{{config.acidVolumeMl}}" },
  },
  {
    ...action("pour-acid", "transfer", "Pour the acid into the flask", {
      sourceInstanceId: CYLINDER,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.transfer.measured-liquid",
      interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder", targetDefinitionId: FLASK_KIND },
      roles: { "measured-solvent-source": "graduated-cylinder", "receiving-vessel": FLASK_KIND },
      success: "The acid is in the flask.",
    }),
    volume: { source: "measurement", referenceId: "acid-volume" },
  },
  card("check-path", "Check the gas path",
    "The syringe reads 0 mL and its plunger slides freely; the tube is not kinked and reaches the nozzle.", "gas-path-checked",
    "The gas path is clear and the syringe reads zero."),
  {
    ...action("start-reaction", "transfer", "Tip the solid into the acid: time zero", {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: FLASK_KIND,
      targetInstanceId: FLASK,
    }, {
      // The weighed sample's tip into a vessel, as Dissolve a Solid's; the shipped "initiate solid-reactant contact"
      // takes its solid only from the marble-chip stock, not from a weighing boat.
      atomId: "atom.transfer.weighed-sample-to-vessel",
      interaction: { type: "pourInto", sourceDefinitionId: "weigh-boat", targetDefinitionId: FLASK_KIND },
      roles: { "weighed-sample-source": "weigh-boat", "receiving-vessel": FLASK_KIND },
      success: "The solid is in the acid; the time starts now.",
    }),
    solidTransfer: { mode: "whole-remaining", destinationRepresentation: "physical", requireNonEmptySource: true },
  },
  action("seat-stopper", "place", "Push the stopper in", {
    equipmentDefinitionId: "rubber-stopper-delivery-tube",
    equipmentInstanceId: STOPPER,
    targetDefinitionId: FLASK_KIND,
    targetInstanceId: FLASK,
    location: "snapZone",
    snapZoneId: "erlenmeyer-stopper-neck",
  }, { atomId: "atom.place.gas-collection-apparatus",
    roles: { "reaction-vessel": FLASK_KIND, "gas-delivery-connector": "rubber-stopper-delivery-tube", "gas-collection-instrument": "gas-syringe" },
    success: "The flask is closed; the gas goes to the syringe." }),
  action("record-series", "record", "Record the gas volumes", {
    kineticsModelId: MODEL,
    conditionId: "guided-configuration",
    dataSeriesId: "gas-series",
    label: "{{config.seriesLabel}}",
    xUnit: "s",
    yUnit: finalVolume ? "mL {{word.gas}}" : "mL CO2",
    valueProvenance: "simulator-generated",
    firstRecordedTimeS: 0,
    timeZeroProvenance: "first-reactant-contact",
  }, {
    atomId: "atom.record.modelled-gas-volume-series",
    roles: { "gas-collection-instrument": "gas-syringe" },
    evidence: ["time-series", "simulator-generated"],
    interaction: { type: "recordTimeSeries", sourceDefinitionId: "gas-syringe", stationId: "gas-syringe", valueParameter: "dataSeriesId" },
    success: "The gas volumes are recorded.",
  }),
  finalVolume ? action("read-final-volume", "record", "Read the final gas volume", {
    measurementId: "final-gas-volume",
    // The series the reading is taken from. The runtime refuses a value farther than `tolerance` from its last volume
    // (F7, 2026-12-15): half the syringe's division, the reading's own uncertainty; the automatic player reads it too.
    sourceDataSeriesId: "gas-series",
    tolerance: READING_STEP_ML / 2,
    label: "Final gas volume",
    unit: "mL",
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "Last gas volume in the table (mL)",
    inputMin: 0,
    inputMinExclusive: true,
    inputStep: READING_STEP_ML,
    inputRequired: true,
    studentValueRequired: true,
  }, { evidence: ["record", "measurement"], interaction: { type: "recordNotebook", valueParameter: "measurementId" },
    success: "The final gas volume is recorded." }) : action("calculate-rate", "calculate", "Work out the initial rate", {
    calculationId: "initial-rate",
    template: "initialRateMlPerS",
    dataSeriesId: "gas-series",
    tolerance: 0.01,
    unit: "mL/s",
    intervalS: "{{config.rateIntervalS}}",
  }, {
    evidence: ["calculation", "initial-rate"],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "The initial rate is worked out from the readings.",
  }),
  atBench("remove-stopper", "rubber-stopper-delivery-tube", STOPPER, "Take the stopper out", TAKE_DOWN, TAKE_DOWN_ROLES,
    "The stopper is out and the flask is open."),
  atBench("clear-flask", FLASK_KIND, FLASK, "Take the flask off the seat", TAKE_DOWN, TAKE_DOWN_ROLES,
    "The flask is off the seat; the syringe is ready for the next run."),
];

const nodes = [
  node("seat-flask", "Stand the flask at the syringe",
    `Stand the clean, dry {{noun.${FLASK}}} on the bench at the {{noun.${SYRINGE}}}'s flask seat, under the end of its tube.`),
  node("place-cylinder", "Place the cylinder", `Place the {{item.${CYLINDER}}} on the bench.`),
  node("measure-acid", "Measure the acid",
    `Pour the {{material.acid}} into the {{noun.${CYLINDER}}} up to the {{config.acidVolumeMl}} mL line.`, { measurementId: "acid-volume" }),
  node("pour-acid", "Pour in the acid", `Pour all of the measured acid into the {{noun.${FLASK}}}.`),
  node("check-path", "Check the gas path",
    `Before the reactants meet: check the {{noun.${SYRINGE}}} reads 0 mL and its plunger slides freely, and the stopper's tube is not kinked and reaches the nozzle.`,
    { notebookTag: "gas-path-checked" }, "observation"),
  node("start-reaction", "Start the reaction",
    `Tip all of the {{word.solid}} from the {{noun.${BOAT}}} into the acid. The moment it touches the acid is time zero.`),
  node("seat-stopper", "Push the stopper in",
    `At once, push the {{noun.${STOPPER}}} firmly into the flask's neck, so the gas goes along the tube into the syringe.`),
  node("record-series", "Record the gas volumes",
    "Read the syringe every 5 s from time zero, to the nearest 1 mL mark, and record the gas volumes. On this bench the readings come from the run's rate model, not a real syringe.",
    { action: "record-series" }),
  finalVolume ? node("read-final-volume", "Read the final gas volume",
    "Read the last gas volume in your table, when the reaction has finished and the syringe has stopped moving, and record it to the nearest 1 mL.",
    { measurementId: "final-gas-volume" }) : node("calculate-rate", "Work out the initial rate",
    "Work out the initial rate: the gas collected from time zero to {{config.rateIntervalS}} s, divided by that time, in mL per second. The reaction slows as the marble is used up, so this average falls below the rate at time zero; the shorter the interval, the closer it comes.",
    { calculationId: "initial-rate" }, "calculation"),
  node("remove-stopper", "Take the stopper out", `Take the {{noun.${STOPPER}}} out of the flask and set it on the bench.`),
  node("clear-flask", "Clear the seat",
    `Lift the {{noun.${FLASK}}} off the seat and set it aside, and push the syringe's plunger back to 0 mL for the next run.`),
];

const definition = technique({
  id: finalVolume ? "gas-volume-3d" : "gas-collection-3d",
  title: finalVolume ? "Collect a Gas and Read its Volume" : "Collect a Gas in a Syringe",
  learningGoal: finalVolume
    ? "Start a reaction at a known time zero, collect the gas it gives in a gas syringe, and record the final volume of gas."
    : "Start a reaction at a known time zero, collect the gas it gives in a gas syringe, and work out the initial rate from the timed volumes.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "acidVolumeMl", valueType: "number", required: true },
    ...(finalVolume ? [] : [{ id: "rateIntervalS", valueType: "number", required: true }]),
    { id: "seriesLabel", valueType: "string", required: true },
  ],
  evidenceOutputs: [
    { id: "acid-volume", kind: "measurement", actionId: "measure-acid", referenceId: "acid-volume" },
    finalVolume
      ? { id: "final-gas-volume", kind: "measurement", actionId: "read-final-volume", referenceId: "final-gas-volume" }
      : { id: "initial-rate", kind: "calculation", actionId: "calculate-rate", referenceId: "initial-rate" },
  ],
  successActionId: finalVolume ? "read-final-volume" : "calculate-rate",
  tags: ["technique", "kinetics", "gas-collection"],
  // The atomless steps' effects, as the runtime derives them: the notebook card and the rate (or the reading).
  legacyActionEffects: [
    evidenceEffect("check-path"),
    finalVolume ? evidenceEffect("read-final-volume")
      : { actionId: "calculate-rate", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } },
  ],
});
// The part binds the reaction's rate model through its slot, as the shipped technique does, and carries its own copy:
// the 2D technique's guided 4 M model, with the marble and plateau above in place of its 1.3 g and 70 mL.
definition.composition.modelSlots = [{ id: MODEL, kind: "kinetics", sourceModelId: MODEL, required: true }];
definition.kineticsModels = [{
  id: MODEL,
  type: "gasSyringe",
  timepointsS: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45],
  baseMaxVolumeMl: PLATEAU_ML,
  baseRateConstant: 0.055,
  readingStepMl: READING_STEP_ML,
  defaultVariable: "acidConcentration",
  controlled: { acidVolumeMl: 50, marbleMassG: MARBLE_G, acidConcentrationM: 4, chipSize: "medium", temperatureC: 25 },
  conditions: [{ id: "guided-configuration", label: "Guided simulator configuration", variable: "acidConcentration",
    acidConcentrationM: 4, chipSize: "medium", temperatureC: 25, rateFactor: 1 }],
}];
const template = asComposable(definition);

return partFrom(template, {
  schemaVersion: 1,
  id: finalVolume ? "gas-volume" : "gas-collection",
  techniqueId: finalVolume ? "gas-volume-3d" : "gas-collection-3d",
  description: finalVolume
    ? "Pour a measured acid into the flask at the gas syringe, tip a weighed solid in and stopper it at once, record the gas volumes every 5 s, and read the final volume of gas."
    : "Pour a measured acid into the flask at the gas syringe, tip a weighed solid in and stopper it at once, record the gas volumes every 5 s, and work out the initial rate.",
  family: "kinetics",
  jobs: [
    { itemId: SYRINGE, label: "the gas syringe on its stand" },
    { itemId: FLASK, label: "the flask the reaction runs in" },
    { itemId: STOPPER, label: "the stopper with its delivery tube" },
    { itemId: ACID_BOTTLE, label: "the bottle of acid",
      excludes: [printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
        tooSmall("dropper-bottle", 30, "the bottle of acid starts with 100 mL")] },
    { itemId: CYLINDER, label: "the cylinder the acid is measured in",
      excludes: [tooSmall("graduated-cylinder-10ml", 10, "the run measures 50 mL of acid"),
        tooSmall("graduated-cylinder-25ml", 25, "the run measures 50 mL of acid")] },
    { itemId: BOAT, label: "the weighing boat holding the weighed solid" },
  ],
  words: [
    { id: "solid", label: "the solid, as the steps name it", defaultValue: "marble chips" },
    ...(finalVolume ? [{ id: "gas", label: "the gas, as the readings' unit names it", defaultValue: "CO2" }] : []),
  ],
  materials: [
    { id: "acid", label: "the acid", type: "contents", accepts: ["solution"], defaultValue: ACID, items: [ACID_BOTTLE] },
  ],
  capacity: [
    { itemId: CYLINDER, slots: ["acidVolumeMl"] },
    { itemId: FLASK, slots: ["acidVolumeMl"] },
  ],
  values: {
    // The 2D technique's guided configuration (marble-statue-kinetics.json): 50 mL of acid. The rate is taken over the
    // first reading, 0 to 5 s, not the 2D technique's 0 to 15 s: over 15 s the average is about 68% of the model's
    // slope at time zero (70.9 mL × 0.055 per s), and over 5 s about 87% (the fidelity review of S00-S20, M13, 2026-11-27).
    acidVolumeMl: 50,
    ...(finalVolume ? {} : { rateIntervalS: 5 }),
    seriesLabel: "Gas volume, 4 M acid",
  },
  settings: [
    { slot: "acidVolumeMl", label: "Acid measured", unit: "mL", min: 0,
      help: "The line the acid is poured to in the cylinder; it must fit in the cylinder and the flask. The marble statue experiment uses 50 mL." },
    ...(finalVolume ? [] : [{ slot: "rateIntervalS", label: "Initial-rate interval", unit: "s", min: 5,
      help: "The rate is the gas collected from time zero to this time, divided by it; it must be one of the readings' times (every 5 s to 45 s). The reaction slows as it goes, so the first reading, 5 s, comes closest to the rate at time zero." }]),
    { slot: "seriesLabel", label: "Name of the readings", help: "How the notebook names this run's gas volumes." },
  ],
  needs: [],
  results: [
    { name: "acid-volume", kind: "measurement", unit: "mL", label: "the acid's volume", actionId: "measure-acid" },
    finalVolume
      ? { name: "final-gas-volume", kind: "measurement", unit: "mL", label: "the final volume of gas, as the student reads it", actionId: "read-final-volume" }
      : { name: "initial-rate", kind: "calculation", unit: "mL/s", label: "the initial rate", actionId: "calculate-rate" },
  ],
  handsOn: { receives: BOAT },
  presets: [],
});
};

/** Collect a Gas and Read its Volume (S24-parts-1), for `gasVolume.mjs`. */
export const gasVolumePart = () => gasCollectionPart({ finalVolume: true });

const built = gasCollectionPart();
/** The part with the sheet's defaults: the composable part an experiment composes, `gas-collection-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
