import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, item, node, technique } from "../common.mjs";
import {
  CAL, CAL_KIND, CYLINDER, PLATE, WATER_CONSTANTS, calculationEffect, equipmentEffect, formulaStep, measureWater,
  pourMeasured, readTemperature, recordTemperature, recordTemperatureNode, sharedEquipment, sharedJobs, thermometerIn,
  thermometerInNode, thermometerOut, thermometerOutNode, toSink, waterSettings, waterSlots,
} from "./calorimetrySteps.mjs";

/**
 * Find a Calorimeter's Heat Capacity, a generic part (S19 pack 9, temperature and time, 2026-11-26, C57): the hand
 * warmer experiment's calibration by mixing.
 *
 * The steps are the shipped Hand Warmer's Part 2 (`public/techniques/hand-warmer-calorimetry.json`, P2-H01 to P2-M15):
 * a measured portion of cool water in the calorimeter, its temperature read; a second portion heated to about 50 °C in
 * the 150 mL beaker on the hot plate, read, and poured in; the mixture read. Here the cool water goes in first, so the
 * hot water is read just before it is poured. The mixture is read once it stops rising (a stable reading), not 15 s
 * after mixing: no stopwatch is on the bench (C21), and the simulator mixes at once. The probe stays in the
 * cover; for the hot water's reading the steps say to dip it in the beaker, which the bench does not draw.
 *
 * The runtime mixes the two portions with the calorimeter's true heat capacity, the teacher's setting
 * (`calorimeterConstantJPerC`, as the shipped lab's `hand-warmer-simulator-calorimeter-constant`), and the student
 * works it back out: the heat the hot water lost, the heat the cool water gained, and the difference shared by the
 * cup over its temperature rise. Each formula works from the numbers the student recorded. Played alone, the part
 * is one calibration; the shipped lab does three and averages them.
 */
const BEAKER = "beaker-150ml-1";
const BEAKER_KIND = "beaker-150ml";

const equipment = [
  ...sharedEquipment(),
  item(BEAKER, BEAKER_KIND, "150 mL beaker"),
];

const water = (measurementId) => ({ sourceMeasurementId: measurementId, label: "the water's volume" });
const temperature = (measurementId, label) => ({ sourceMeasurementId: measurementId, label });
const heatOfWater = (volumeInput, from, to) => ({
  op: "mul", args: [{ input: volumeInput }, { constant: "density" }, { constant: "c" }, { op: "sub", args: [{ input: from }, { input: to }] }],
});

const qCold = formulaStep("calculate-heat-gained", "Heat the cool water gained", "cool-water-heat", "J", 5, {
  tree: heatOfWater("volume", "mixture", "cool"),
  inputs: {
    volume: water("cool-water-volume"),
    mixture: temperature("mixture-temperature", "the mixture's temperature"),
    cool: temperature("cool-water-temperature", "the cool water's temperature"),
  },
  constants: WATER_CONSTANTS,
}, "Work out the heat the cool water gained: its mass (1.00 g per mL) × 4.184 J/(g·°C) × its temperature rise, the mixture's temperature minus the cool water's, in J.");

const qHot = formulaStep("calculate-heat-lost", "Heat the hot water lost", "hot-water-heat", "J", 5, {
  tree: heatOfWater("volume", "hot", "mixture"),
  inputs: {
    volume: water("hot-water-volume"),
    hot: temperature("hot-water-temperature", "the hot water's temperature"),
    mixture: temperature("mixture-temperature", "the mixture's temperature"),
  },
  constants: WATER_CONSTANTS,
}, "Work out the heat the hot water lost: its mass × 4.184 J/(g·°C) × its temperature fall, the hot water's temperature minus the mixture's, in J.");

const constant = formulaStep("calculate-constant", "The calorimeter's heat capacity", "calorimeter-constant", "J/°C", 0.5, {
  tree: {
    op: "div",
    args: [
      { op: "sub", args: [{ input: "lost" }, { input: "gained" }] },
      { op: "sub", args: [{ input: "mixture" }, { input: "cool" }] },
    ],
  },
  inputs: {
    lost: { sourceCalculationId: "hot-water-heat", label: "the heat the hot water lost" },
    gained: { sourceCalculationId: "cool-water-heat", label: "the heat the cool water gained" },
    mixture: temperature("mixture-temperature", "the mixture's temperature"),
    cool: temperature("cool-water-temperature", "the cool water's temperature"),
  },
}, "The heat the hot water lost that the cool water did not gain went into the cup. Divide it by the cup's temperature rise (it started at the cool water's temperature) to get the calorimeter's heat capacity, in J/°C.");

const actions = [
  measureWater("measure-cool-water", "Measure the cool water", "cool-water-volume"),
  pourMeasured("pour-cool-water", "Pour the cool water into the calorimeter", CYLINDER, "graduated-cylinder", CAL, CAL_KIND,
    "cool-water-volume", "The cool water is in the calorimeter."),
  thermometerIn(),
  readTemperature("read-cool-water", "Read the cool water's temperature", CAL, CAL_KIND, "cool-water-temperature", "stable"),
  recordTemperature("record-cool-water", "The cool water's temperature", "cool-water-temperature", "cool-water-temperature"),
  measureWater("measure-hot-water", "Measure the water to heat", "hot-water-volume"),
  pourMeasured("pour-hot-water", "Pour it into the beaker", CYLINDER, "graduated-cylinder", BEAKER, BEAKER_KIND,
    "hot-water-volume", "The water is in the beaker."),
  action("beaker-on-plate", "place", "Stand the beaker on the hot plate", {
    equipmentDefinitionId: BEAKER_KIND,
    equipmentInstanceId: BEAKER,
    targetDefinitionId: "hot-plate-stirrer",
    targetInstanceId: PLATE,
    location: "snapZone",
    snapZoneId: "hot-plate-stirrer-deck",
  }, {
    atomId: "atom.place.calorimetry-heating-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: BEAKER_KIND, targetDefinitionId: "hot-plate-stirrer", snapZoneId: "hot-plate-stirrer-deck" },
    roles: { "heated-liquid-vessel": BEAKER_KIND, "heating-instrument": "hot-plate-stirrer" },
    success: "The beaker stands on the hot plate, the heat still off.",
  }),
  action("heat-water", "heat", "Heat the water", {
    thermalMode: "targetTemperature",
    sourceInstanceId: BEAKER,
    sourceDefinitionId: BEAKER_KIND,
    targetInstanceId: PLATE,
    targetDefinitionId: "hot-plate-stirrer",
    // A fixed 50 °C: the validator needs a number here, and the shipped lab heats to about 50 °C (P2-H09).
    targetTemperatureC: 50,
    toleranceC: 3,
  }, {
    atomId: "atom.heat.calorimetry-liquid-to-target",
    interaction: { type: "placeInInstrument", sourceDefinitionId: BEAKER_KIND, targetDefinitionId: "hot-plate-stirrer", stationId: "heating" },
    roles: { "heated-liquid-vessel": BEAKER_KIND, "heating-instrument": "hot-plate-stirrer" },
    success: "The water is hot and the heat is off.",
  }),
  action("beaker-off-plate", "place", "Take the beaker off the hot plate", {
    equipmentDefinitionId: BEAKER_KIND,
    equipmentInstanceId: BEAKER,
    location: "workbench",
  }, {
    atomId: "atom.place.remove-calorimetry-heating-vessel",
    interaction: { type: "dragToZone", sourceDefinitionId: BEAKER_KIND, stationId: "workbench" },
    roles: { "heated-liquid-vessel": BEAKER_KIND },
    success: "The hot beaker is on the bench.",
  }),
  readTemperature("read-hot-water", "Read the hot water's temperature", BEAKER, BEAKER_KIND, "hot-water-temperature", "stable"),
  recordTemperature("record-hot-water", "The hot water's temperature", "hot-water-temperature", "hot-water-temperature"),
  pourMeasured("mix", "Pour the hot water into the calorimeter", BEAKER, BEAKER_KIND, CAL, CAL_KIND, "hot-water-volume",
    "The hot and cool water are mixing in the calorimeter.", { calorimeterConstantJPerC: "{{config.calorimeterConstantJPerC}}" }),
  readTemperature("read-mixture", "Read the mixture's temperature", CAL, CAL_KIND, "mixture-temperature", "stable"),
  recordTemperature("record-mixture", "The mixture's temperature", "mixture-temperature", "mixture-temperature"),
  qCold.action,
  qHot.action,
  constant.action,
  thermometerOut(),
  toSink("empty-calorimeter", "Pour the water down the sink", CAL, CAL_KIND, "calibration-water-disposed"),
];

const nodes = [
  node("measure-cool-water", "Measure the cool water",
    `Pour distilled water into the {{noun.${CYLINDER}}} up to the {{config.waterVolumeMl}} mL line.`, { measurementId: "cool-water-volume" }),
  node("pour-cool-water", "Pour in the cool water", `Pour all of it into the {{noun.${CAL}}} and put its cover on.`),
  thermometerInNode(),
  node("read-cool-water", "Read the cool water", "Read the probe once its reading stops changing.", { action: "read-cool-water" }, "observation"),
  recordTemperatureNode("record-cool-water", "Record the cool water's temperature",
    "Write down the temperature the probe shows, to 0.1 °C.", "cool-water-temperature"),
  node("measure-hot-water", "Measure the water to heat",
    `Measure another {{config.waterVolumeMl}} mL of distilled water in the {{noun.${CYLINDER}}}.`, { measurementId: "hot-water-volume" }),
  node("pour-hot-water", "Pour it into the beaker", `Pour it into the {{noun.${BEAKER}}}.`),
  node("beaker-on-plate", "Stand the beaker on the hot plate",
    `With the heat off, stand the {{noun.${BEAKER}}} on the {{noun.${PLATE}}}'s top.`),
  node("heat-water", "Heat the water",
    "Turn the heat on and warm the water to about 50 °C (within 3 °C), then turn the heat off. Hot surface: touch only the knobs."),
  node("beaker-off-plate", "Take the beaker off", `Lift the hot {{noun.${BEAKER}}} off the hot plate with a beaker holder and stand it on the bench.`),
  node("read-hot-water", "Read the hot water",
    "Lift the cover off the calorimeter, dip the probe in the hot water, and read it once it stops changing. Then put the cover and probe back on the cup.",
    { action: "read-hot-water" }, "observation"),
  recordTemperatureNode("record-hot-water", "Record the hot water's temperature",
    "Write down the hot water's temperature, to 0.1 °C.", "hot-water-temperature"),
  node("mix", "Pour the hot water in", `At once, lift the cover a little and pour all of the hot water into the {{noun.${CAL}}}. Put the cover back and swirl gently.`),
  node("read-mixture", "Read the mixture", "Read the probe once the temperature stops rising.", { action: "read-mixture" }, "observation"),
  recordTemperatureNode("record-mixture", "Record the mixture's temperature",
    "Write down the mixture's temperature, to 0.1 °C.", "mixture-temperature"),
  qCold.node,
  qHot.node,
  constant.node,
  thermometerOutNode(),
  node("empty-calorimeter", "Empty the calorimeter",
    `Pour the water in the {{noun.${CAL}}} down the sink, and dry the inner cup for the next run.`),
];

const definition = technique({
  id: "calorimeter-calibration-3d",
  title: "Find a Calorimeter's Heat Capacity",
  learningGoal: "Mix a measured portion of hot water into cool water in a calorimeter, and work out how much heat the calorimeter itself takes up per degree.",
  equipment,
  actions,
  nodes,
  slots: [
    ...waterSlots,
    { id: "calorimeterConstantJPerC", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "calorimeter-constant", kind: "calculation", actionId: "calculate-constant", referenceId: "calorimeter-constant" },
  ],
  successActionId: "calculate-constant",
  tags: ["technique", "calorimetry", "temperature"],
  // The atomless steps' effects, as the runtime derives them: the three temperature records, the three calculations,
  // the probe back on the bench and the water down the sink.
  legacyActionEffects: [
    ...["record-cool-water", "record-hot-water", "record-mixture"].map((actionId) => ({ actionId,
      effect: { classes: ["evidence-recording"], targets: [{ domain: "evidence" }] } })),
    ...["calculate-heat-gained", "calculate-heat-lost", "calculate-constant"].map(calculationEffect),
    equipmentEffect("thermometer-out"),
    { actionId: "empty-calorimeter", effect: { classes: ["apparatus-material-instrument-state"], targets: [{ domain: "equipment" }, { domain: "material" }] } },
  ],
});
const template = asComposable(definition);

const built = partFrom(template, {
  schemaVersion: 1,
  id: "calorimeter-calibration",
  techniqueId: "calorimeter-calibration-3d",
  description: "Mix hot water into cool water in a foam cup calorimeter, read the three temperatures, and work out the calorimeter's heat capacity.",
  family: "calorimetry",
  jobs: [...sharedJobs, { itemId: BEAKER, label: "the beaker the water is heated in" }],
  words: [],
  materials: [],
  capacity: [
    { itemId: CYLINDER, slots: ["waterVolumeMl"] },
    { itemId: BEAKER, slots: ["waterVolumeMl"] },
  ],
  values: {
    // The shipped Hand Warmer's calibration: 100 mL portions, the hot one heated to about 50 °C (P2-H02, P2-H09).
    waterVolumeMl: 100,
    waterTemperatureC: 20,
    calorimeterConstantJPerC: 25,
  },
  settings: [
    ...waterSettings,
    { slot: "calorimeterConstantJPerC", label: "The cup's true heat capacity", unit: "J/°C", min: 0,
      help: "How much heat the simulator's calorimeter takes up per °C, which the student works out. 25 J/°C is drawn, not from a source; the shipped lab leaves it to the teacher too." },
  ],
  needs: [],
  results: [
    { name: "calorimeter-constant", kind: "calculation", unit: "J/°C", label: "the calorimeter's heat capacity", actionId: "calculate-constant" },
  ],
  handsOn: {},
  presets: [],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `calorimeter-calibration-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
