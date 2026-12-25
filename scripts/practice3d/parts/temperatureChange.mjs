import { applyPreset, asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";
import {
  CAL, CAL_KIND, CYLINDER, PLATE, SINK, WATER, WATER_CONSTANTS, calculationEffect, formulaStep, measureWater,
  pourMeasured, readTemperature, recordTemperature, recordTemperatureNode, sharedEquipment, sharedJobs, thermometerIn,
  thermometerInNode, thermometerOut, thermometerOutNode, toSink, waterSettings, waterSlots,
} from "./calorimetrySteps.mjs";

/**
 * Measure a Temperature Change on Dissolving, a generic part (S19 pack 9, temperature and time, 2026-11-26, C57): one
 * trial of the hand warmer experiment.
 *
 * The steps are the shipped Hand Warmer's Part 1 (`public/techniques/hand-warmer-calorimetry.json`, P1-04 to P1-27):
 * the calorimeter on the stirrer, a measured portion of water in it and stirred gently, the probe in through the
 * cover, the starting temperature read, the weighed solid tipped in all at once, and the highest temperature the
 * curve reached read and recorded. The solid comes weighed on a weighing boat from Weigh a Solid before it, as every
 * 3D weighing hands it on. The stir bar is not drawn: the stirring step says to drop it in.
 *
 * The temperature curve is the shipped dissolution model's (lag 8 s, peak at 24 s, cooling over 100 s, 0.05 °C
 * noise, read to 0.1 °C): the teacher sets where it heads (`idealExtremeC`), as the shipped lab's
 * `hand-warmer-practice-peak-temperature-c`. A solid that cools the water, ammonium nitrate, is read at its lowest
 * point instead (`extremeKind` "lowest", a reading kind added for it, C57). Then the student works out the change and
 * the heat the water and cup took in, (water's mass × 4.184 + the calorimeter's heat capacity) × the change, from the
 * heat capacity found in Find a Calorimeter's Heat Capacity: a need. Played alone, the teacher's value stands in.
 */
const BOAT = "weigh-boat-1";
// The liquid in the cup, as the steps name it (S24-parts-2, 2026-12-14; gap G9 of the second design batch,
// `plan/designs/hess-law-sodium-hydroxide.md`): "water" by default, so the part's files are as they shipped, and
// "hydrochloric acid" when an experiment dissolves the solid in an acid. The bottle the cylinder is filled from is
// named by its own label (`{{item.water-bottle-1}}`). The heat is still worked out with water's density and specific
// heat, as the shipped Hand Warmer does for its solutions.
const LIQUID = "{{word.liquid}}";

// Played alone: the shipped lab's 5.00 g of anhydrous magnesium sulfate on the boat (P1-17, P1-18).
const MAGNESIUM_SULFATE = {
  ...emptyContents(), kind: "solid", label: "Anhydrous magnesium sulfate", massG: 5,
  solutes: [{ id: "magnesium-sulfate", label: "Magnesium sulfate", amount: 5, unit: "g" }], visualState: "powder",
};

// Mix Two Solutions in a Calorimeter (Emil's answers of 2026-12-24, item 3; gap G4, `plan/designs/gap-mix-solutions-
// calorimeter.md`): the first solution's bottle and the second's. The first is measured and poured into the cup and
// read; the second is measured in a cylinder of its own and poured in to react. Its own cylinder, not the first's
// unrinsed (the verifiers' C3 of 2026-12-25): the film of acid left in the first would neutralise some of the base
// outside the calorimeter, so bench practice measures the second solution in a separate cylinder.
const FIRST = "first-bottle-1";
const SECOND = "second-bottle-1";
const SECOND_CYLINDER = "second-cylinder-1";
const FIRST_SOLUTION = "{{word.first}}";
const SECOND_SOLUTION = "{{word.second}}";

// Played alone: the enthalpy of neutralization's two solutions (`plan/designs/enthalpy-of-neutralization.md`), 1.00 M
// hydrochloric acid and 1.00 M sodium hydroxide, 250 mL of each in a reagent bottle (0.25 mol), at the bench's
// starting temperature, a teacher's setting.
const solution = (label, soluteId, soluteLabel) => ({
  ...emptyContents(), kind: "solution", label, volumeMl: 250,
  solutes: [{ id: soluteId, label: soluteLabel, amount: 0.25, unit: "mol" }],
  concentration: { value: 1, unit: "M" }, wetState: "wet", visualState: "clear-solution",
  temperatureC: "{{config.solutionTemperatureC}}",
});

// A bottle of solution: none printed with another liquid's name, none smaller than the 250 mL it starts with (as the
// bottle of distilled water's job leaves them out, `calorimetrySteps.mjs`).
const bottleExcludes = (startsWith) => [
  printedLabel("distilled-water-bottle", "Distilled water"), printedLabel("propanol-bottle", "2-Propanol"),
  ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
  ...[["dropper-bottle", 30], ["sample-bottle", 125], ["volumetric-flask", 100]].map(([kind, holdsMl]) => tooSmall(kind, holdsMl, startsWith)),
];

// The curve the second solution's pour starts (the runtime's `thermalResponseMode` "reaction", commit d43c6dc, approved
// by Emil on 2026-12-15): the same function and settings as the dissolving's tipped-in solid, from the temperature the
// two solutions average to.
const reactionCurve = {
  thermalResponseMode: "reaction",
  idealPeakTemperatureC: "{{config.idealExtremeC}}",
  dataSeriesId: "temperature-curve",
  dataSeriesLabel: "{{config.seriesLabel}}",
  responseSeed: "{{config.responseSeed}}",
  durationS: 120,
  sampleEveryS: 1,
  lagSeconds: 8,
  peakTimeS: 24,
  coolingTimeConstantS: 100,
  noiseAmplitudeC: 0.05,
  precisionC: 0.1,
};

const stirrer = (id, label, stirLevel, success) => action(id, "observe", label, {
  controlType: "stirrer",
  targetInstanceId: PLATE,
  targetDefinitionId: "hot-plate-stirrer",
  stirLevel,
  splashThreshold: 7,
}, {
  atomId: "atom.observe.control-calorimetry-stirrer",
  interaction: { type: "recordNotebook" },
  roles: { "stirring-device": "hot-plate-stirrer", "calorimeter-vessel": CAL_KIND },
  success,
});

/**
 * The part, made from a variant: Measure a Temperature Change on Dissolving with none. With `mixing` it is Mix Two
 * Solutions in a Calorimeter (Emil's answers of 2026-12-24, item 3; gap G4): in place of the water and the weighed
 * solid, a first solution measured in the cylinder and poured into the cup, its starting temperature read, then a
 * second solution measured in a second cylinder and poured in at once to react. The pour starts the calorimeter's
 * curve (the runtime's `thermalResponseMode` "reaction"); the student reads its highest (or lowest) temperature and
 * works out the heat from both volumes, ((first + second) × 1.00 g/mL × 4.184 + the cup's heat capacity) × the
 * change. Both solutions start at the bench's one starting temperature, as the design leaves out averaging two.
 */
const temperatureChangePart = ({ mixing = false } = {}) => {
const equipment = mixing
  ? [
    ...sharedEquipment().filter((entry) => entry.id !== WATER && entry.id !== SINK),
    item(SECOND_CYLINDER, "graduated-cylinder", "Second graduated cylinder"),
    item(FIRST, "reagent-bottle", "1.00 M hydrochloric acid", solution("1.00 M hydrochloric acid", "hydrochloric-acid", "Hydrochloric acid")),
    item(SECOND, "reagent-bottle", "1.00 M sodium hydroxide", solution("1.00 M sodium hydroxide", "sodium-hydroxide", "Sodium hydroxide")),
    ...sharedEquipment().filter((entry) => entry.id === SINK),
  ]
  : [
    ...sharedEquipment(),
    item(BOAT, "weigh-boat", "Weighing boat", MAGNESIUM_SULFATE, "workbench"),
  ];

const temperatureChange = formulaStep("calculate-change", "The temperature change", "temperature-change", "°C", 0.05, {
  tree: { op: "sub", args: [{ input: "extreme" }, { input: "start" }] },
  inputs: {
    extreme: { sourceMeasurementId: "extreme-temperature", label: "the highest or lowest temperature" },
    start: { sourceMeasurementId: "start-temperature", label: "the starting temperature" },
  },
}, `Work out the temperature change: the {{word.extreme}} temperature minus the starting temperature, in °C. It is negative when the ${mixing ? "mixture" : LIQUID} cooled.`);

const heat = mixing
  ? formulaStep("calculate-heat", "Heat the solution and cup took in", "reaction-heat", "J", 5, {
    tree: {
      op: "mul",
      args: [
        { op: "add", args: [
          { op: "mul", args: [{ op: "add", args: [{ input: "first" }, { input: "second" }] }, { constant: "density" }, { constant: "c" }] },
          { input: "calorimeter" },
        ] },
        { input: "change" },
      ],
    },
    inputs: {
      first: { sourceMeasurementId: "first-volume", label: `the ${FIRST_SOLUTION}'s volume` },
      second: { sourceMeasurementId: "second-volume", label: `the ${SECOND_SOLUTION}'s volume` },
      calorimeter: { sourceCalculationId: "{{config.calorimeterConstantCalculationId}}", label: "the calorimeter's heat capacity" },
      change: { sourceCalculationId: "temperature-change", label: "the temperature change" },
    },
    constants: WATER_CONSTANTS,
  }, "Work out the heat the solution and the cup took in: (the two volumes added together, 1.00 g per mL, × 4.184 J/(g·°C) + the calorimeter's heat capacity) × the temperature change, in J. The reaction gave out that much heat; when it is negative, the reaction took heat in from the solution.")
  : formulaStep("calculate-heat", `Heat the ${LIQUID} and cup took in`, "dissolving-heat", "J", 5, {
  tree: {
    op: "mul",
    args: [
      { op: "add", args: [{ op: "mul", args: [{ input: "volume" }, { constant: "density" }, { constant: "c" }] }, { input: "calorimeter" }] },
      { input: "change" },
    ],
  },
  inputs: {
    volume: { sourceMeasurementId: "water-volume", label: `the ${LIQUID}'s volume` },
    calorimeter: { sourceCalculationId: "{{config.calorimeterConstantCalculationId}}", label: "the calorimeter's heat capacity" },
    change: { sourceCalculationId: "temperature-change", label: "the temperature change" },
  },
  constants: WATER_CONSTANTS,
}, `Work out the heat the ${LIQUID} and the cup took in: (the ${LIQUID}'s mass, 1.00 g per mL, × 4.184 J/(g·°C) + the calorimeter's heat capacity) × the temperature change, in J. The dissolving gave out that much heat; when it is negative, the dissolving took heat in from the ${LIQUID}.`);

// Played alone: the calorimeter's heat capacity the teacher gives, noted, then taken as the calibration's result.
const standIn = [
  action("note-constant", "observe", "Note the calorimeter's heat capacity", {
    measurementId: "noted-calorimeter-constant",
    inputMode: "numeric",
    inputRole: "teacherConfiguration",
    inputLabel: "Calorimeter's heat capacity (J/°C)",
    inputMin: 0,
    unit: "J/°C",
    configuredValue: "{{config.givenCalorimeterConstantJPerC}}",
    configurationQuantity: "calorimeter heat capacity",
    configurationProvenance: "teacher-configured",
    tag: "note-constant-done",
  }, { atomId: "atom.observe.record-teacher-configured-numeric-value", evidence: ["observe", "notebook"], success: "The heat capacity is noted." }),
  {
    ...action("take-constant", "calculate", "Take the noted heat capacity as the calibration's", {
      calculationId: "{{config.calorimeterConstantCalculationId}}",
      template: "formula",
      unit: "J/°C",
      tolerance: 0,
    }, { evidence: ["calculate"], success: "The heat capacity is ready for this trial." }),
    formula: {
      tree: { input: "noted" },
      inputs: { noted: { sourceMeasurementId: "noted-calorimeter-constant", label: "the noted heat capacity" } },
    },
  },
];

// The first liquid in the cup, its stirring and its starting temperature: the water, or the first solution.
const firstLiquid = mixing
  ? [
    measureWater("measure-first", `Measure the ${FIRST_SOLUTION}`, "first-volume", FIRST_SOLUTION,
      { source: FIRST, sourceKind: "reagent-bottle", volumeMl: "{{config.firstVolumeMl}}" }),
    pourMeasured("pour-first", `Pour the ${FIRST_SOLUTION} into the calorimeter`, CYLINDER, "graduated-cylinder", CAL, CAL_KIND, "first-volume",
      `The ${FIRST_SOLUTION} is in the calorimeter.`),
    stirrer("stir", "Stir gently", 3, `The ${FIRST_SOLUTION} is stirring gently, without splashing.`),
    thermometerIn(undefined, FIRST_SOLUTION),
  ]
  : [
    measureWater("measure-water", `Measure the ${LIQUID}`, "water-volume", LIQUID),
    pourMeasured("pour-water", `Pour the ${LIQUID} into the calorimeter`, CYLINDER, "graduated-cylinder", CAL, CAL_KIND, "water-volume",
      `The ${LIQUID} is in the calorimeter.`),
    stirrer("stir", "Stir gently", 3, `The ${LIQUID} is stirring gently, without splashing.`),
    thermometerIn(undefined, LIQUID),
  ];

// What starts the curve: the second solution measured and poured in to react, or the weighed solid tipped in.
const start = mixing
  ? [
    measureWater("measure-second", `Measure the ${SECOND_SOLUTION}`, "second-volume", SECOND_SOLUTION,
      { source: SECOND, sourceKind: "reagent-bottle", volumeMl: "{{config.secondVolumeMl}}", target: SECOND_CYLINDER }),
    pourMeasured("pour-second", `Pour the ${SECOND_SOLUTION} in`, SECOND_CYLINDER, "graduated-cylinder", CAL, CAL_KIND, "second-volume",
      "The two solutions are mixing and reacting; the probe follows the temperature.", reactionCurve),
  ]
  : [{
    ...action("add-solid", "transfer", "Tip the solid in", {
      sourceDefinitionId: "weigh-boat",
      sourceInstanceId: BOAT,
      targetDefinitionId: CAL_KIND,
      targetInstanceId: CAL,
      targetLabel: "{{config.solutionLabel}}",
      visualState: "dissolving-solid",
      emptyRemainingSolid: true,
      requireNonEmptySolidSource: true,
      thermalResponseMode: "dissolution",
      idealPeakTemperatureC: "{{config.idealExtremeC}}",
      dataSeriesId: "temperature-curve",
      dataSeriesLabel: "{{config.seriesLabel}}",
      responseSeed: "{{config.responseSeed}}",
      durationS: 120,
      sampleEveryS: 1,
      lagSeconds: 8,
      peakTimeS: 24,
      coolingTimeConstantS: 100,
      noiseAmplitudeC: 0.05,
      precisionC: 0.1,
    }, {
      atomId: "atom.transfer.weighed-sample-to-vessel",
      interaction: { type: "pourInto", sourceDefinitionId: "weigh-boat", targetDefinitionId: CAL_KIND },
      roles: { "weighed-sample-source": "weigh-boat", "receiving-vessel": CAL_KIND },
      success: "The solid is in and dissolving; the probe follows the temperature.",
    }),
  }];

const actions = [
  ...standIn,
  action("calorimeter-on-stirrer", "place", "Stand the calorimeter on the stirrer", {
    equipmentDefinitionId: CAL_KIND,
    equipmentInstanceId: CAL,
    targetDefinitionId: "hot-plate-stirrer",
    targetInstanceId: PLATE,
    location: "snapZone",
    snapZoneId: "hot-plate-stirrer-deck",
  }, {
    atomId: "atom.place.assemble-calorimeter",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: CAL_KIND, targetDefinitionId: "hot-plate-stirrer", snapZoneId: "hot-plate-stirrer-deck" },
    roles: { "calorimeter-vessel": CAL_KIND, "stirring-device": "hot-plate-stirrer" },
    success: "The calorimeter stands on the stirrer, the heat off.",
  }),
  ...firstLiquid,
  readTemperature("read-start", "Read the starting temperature", CAL, CAL_KIND, "start-temperature", "stable"),
  recordTemperature("record-start", "The starting temperature", "start-temperature", "start-temperature"),
  ...start,
  readTemperature("read-extreme", "Find the highest or lowest temperature", CAL, CAL_KIND, "extreme-temperature",
    "{{config.extremeKind}}", { dataSeriesId: "temperature-curve" }, "atom.observe.identify-temperature-peak"),
  recordTemperature("record-extreme", "The highest or lowest temperature", "extreme-temperature", "extreme-temperature"),
  stirrer("stir-off", "Switch the stirrer off", 0, "The stirrer is off."),
  temperatureChange.action,
  heat.action,
  thermometerOut(),
  toSink("empty-calorimeter", "Pour the solution down the sink", CAL, CAL_KIND, "trial-solution-disposed"),
];

const firstLiquidNodes = mixing
  ? [
    node("measure-first", `Measure the ${FIRST_SOLUTION}`,
      `Pour {{item.${FIRST}}} into the {{item.${CYLINDER}}} up to the {{config.firstVolumeMl}} mL line.`, { measurementId: "first-volume" }),
    node("pour-first", `Pour in the ${FIRST_SOLUTION}`, `Pour all of it into the {{noun.${CAL}}}'s inner cup.`),
    node("stir", "Stir gently",
      `Drop the stir bar into the ${FIRST_SOLUTION}, put the cover on, and set the stirrer to a gentle speed that does not splash. The heat stays off.`),
    thermometerInNode(undefined, FIRST_SOLUTION),
  ]
  : [
    node("measure-water", `Measure the ${LIQUID}`,
      `Pour {{item.${WATER}}} into the {{noun.${CYLINDER}}} up to the {{config.waterVolumeMl}} mL line.`, { measurementId: "water-volume" }),
    node("pour-water", `Pour in the ${LIQUID}`, `Pour all of it into the {{noun.${CAL}}}'s inner cup.`),
    node("stir", "Stir gently",
      `Drop the stir bar into the ${LIQUID}, put the cover on, and set the stirrer to a gentle speed that does not splash. The heat stays off.`),
    thermometerInNode(undefined, LIQUID),
  ];

const startNodes = mixing
  ? [
    node("measure-second", `Measure the ${SECOND_SOLUTION}`,
      `Pour {{item.${SECOND}}} into the {{item.${SECOND_CYLINDER}}} up to the {{config.secondVolumeMl}} mL line.`, { measurementId: "second-volume" }),
    node("pour-second", `Pour in the ${SECOND_SOLUTION}`,
      `Lift the cover a little and pour all of the ${SECOND_SOLUTION} into the ${FIRST_SOLUTION} at once, then put the cover back. Keep stirring.`),
  ]
  : [
    node("add-solid", "Tip the solid in",
      `Lift the cover a little and tip all of the {{word.solid}} from the weighing boat into the ${LIQUID} at once, then put the cover back. Keep stirring.`),
  ];

const nodes = [
  node("note-constant", "Note the calorimeter's heat capacity", "Note the calorimeter's heat capacity your teacher gives.",
    { measurementId: "noted-calorimeter-constant" }, "observation"),
  node("take-constant", "Take it as the calibration's", "The heat this trial gives out is worked out with it.",
    { calculationId: "{{config.calorimeterConstantCalculationId}}" }, "calculation"),
  node("calorimeter-on-stirrer", "Stand the calorimeter on the stirrer",
    `With the heat off, stand the {{noun.${CAL}}} on the {{noun.${PLATE}}}'s top.`),
  ...firstLiquidNodes,
  node("read-start", "Read the starting temperature", "Read the probe once its reading stops changing.", { action: "read-start" }, "observation"),
  recordTemperatureNode("record-start", "Record the starting temperature",
    "Write down the temperature the probe shows, to 0.1 °C.", "start-temperature"),
  ...startNodes,
  node("read-extreme", "Find the highest or lowest temperature",
    "Watch the probe's window: the temperature changes, turns, and drifts back. Find the {{word.extreme}} temperature it reached.",
    { action: "read-extreme" }, "observation"),
  recordTemperatureNode("record-extreme", "Record the highest or lowest temperature",
    "Write down the {{word.extreme}} temperature, to 0.1 °C.", "extreme-temperature"),
  node("stir-off", "Switch the stirrer off", "Turn the stirrer's speed to zero."),
  temperatureChange.node,
  heat.node,
  thermometerOutNode(),
  node("empty-calorimeter", "Empty the calorimeter",
    `Lift the {{noun.${CAL}}} off the stirrer, take out the stir bar, and pour the solution down the sink with plenty of water, as your teacher directs. Rinse and dry the inner cup.`),
];

const heatResult = mixing ? "reaction-heat" : "dissolving-heat";
const definition = technique({
  id: mixing ? "solution-mixing-practice" : "temperature-change-practice",
  title: mixing ? "Mix Two Solutions in a Calorimeter" : "Measure a Temperature Change on Dissolving",
  learningGoal: mixing
    ? "Pour a measured solution into another in a calorimeter, find the highest (or lowest) temperature the reaction reaches, and work out the heat it gave out."
    : "Dissolve a weighed solid in water in a calorimeter, find the highest (or lowest) temperature it reaches, and work out the heat the dissolving gave out.",
  equipment,
  actions,
  nodes,
  slots: [
    ...(mixing
      ? [
        { id: "firstVolumeMl", valueType: "number", required: true },
        { id: "secondVolumeMl", valueType: "number", required: true },
        { id: "solutionTemperatureC", valueType: "number", required: true },
      ]
      : waterSlots),
    { id: "idealExtremeC", valueType: "number", required: true },
    { id: "extremeKind", valueType: "string", required: true },
    { id: "responseSeed", valueType: "number", required: true },
    { id: "seriesLabel", valueType: "string", required: true },
    ...(mixing ? [] : [{ id: "solutionLabel", valueType: "string", required: true }]),
    { id: "calorimeterConstantCalculationId", valueType: "string", required: true, defaultValue: "calorimeter-constant" },
    { id: "givenCalorimeterConstantJPerC", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "start-temperature", kind: "measurement", actionId: "record-start", referenceId: "start-temperature" },
    { id: "extreme-temperature", kind: "measurement", actionId: "record-extreme", referenceId: "extreme-temperature" },
    { id: "temperature-change", kind: "calculation", actionId: "calculate-change", referenceId: "temperature-change" },
    { id: heatResult, kind: "calculation", actionId: "calculate-heat", referenceId: heatResult },
  ],
  successActionId: "calculate-heat",
  tags: ["technique", "calorimetry", "temperature", mixing ? "mixing" : "dissolving"],
  // The atomless steps' effects, as the runtime derives them: the stand-in's calculation, the two temperature records,
  // the two calculations, the probe back on the bench and the solution down the sink.
  legacyActionEffects: [
    calculationEffect("take-constant"),
    ...["record-start", "record-extreme"].map((actionId) => ({ actionId,
      effect: { classes: ["evidence-recording"], targets: [{ domain: "evidence" }] } })),
    ...["calculate-change", "calculate-heat"].map(calculationEffect),
  ],
});
const template = asComposable(definition);

const extremeSettings = (example) => [
  { slot: "idealExtremeC", label: "Where the temperature heads", unit: "°C",
    help: `The temperature the simulator's curve heads for; the reading stops a little short of it as the cup cools. ${example}` },
  { slot: "extremeKind", label: "Which reading",
    help: `"peak" for a ${mixing ? "reaction" : "solid"} that warms the ${mixing ? "solution" : "water"}, "lowest" for one that cools it${mixing ? "" : " (ammonium nitrate)"}; match the word "extreme" to it.` },
  { slot: "responseSeed", label: "Curve's noise pattern", help: `Any whole number; two trials of the same ${mixing ? "solutions" : "solid"} read slightly differently with different numbers.` },
  { slot: "seriesLabel", label: "Name of the readings", help: "How the notebook names this trial's temperatures." },
];
const givenConstant = { slot: "givenCalorimeterConstantJPerC", label: "Calorimeter's heat capacity (played alone)", unit: "J/°C", min: 0,
  help: "Only when the part is played alone; in an experiment Find a Calorimeter's Heat Capacity works it out." };
const need = { slot: "calorimeterConstantCalculationId", kind: "calculation", unit: "J/°C", label: "the calorimeter's heat capacity", standIn: "take-constant" };
const temperatureResults = [
  { name: "start-temperature", kind: "measurement", unit: "°C", label: "the starting temperature", actionId: "record-start" },
  { name: "extreme-temperature", kind: "measurement", unit: "°C", label: "the highest or lowest temperature", actionId: "record-extreme" },
  { name: "temperature-change", kind: "calculation", unit: "°C", label: "the temperature change", actionId: "calculate-change" },
];

if (mixing) {
  return partFrom(template, {
    schemaVersion: 1,
    id: "solution-mixing",
    techniqueId: "solution-mixing-practice",
    description: "Pour a measured solution into a stirred foam cup calorimeter and read its temperature, pour a measured second solution in at once to react, record the highest (or lowest) temperature, and work out the heat from both volumes.",
    family: "calorimetry",
    jobs: [
      ...sharedJobs.filter((job) => job.itemId !== CYLINDER && job.itemId !== WATER && job.itemId !== SINK),
      { itemId: CYLINDER, label: "the cylinder the first solution is measured in",
        excludes: [tooSmall("graduated-cylinder-10ml", 10, "the part measures 50 mL of each solution"),
          tooSmall("graduated-cylinder-25ml", 25, "the part measures 50 mL of each solution")] },
      { itemId: SECOND_CYLINDER, label: "the cylinder the second solution is measured in, not the first's",
        excludes: [tooSmall("graduated-cylinder-10ml", 10, "the part measures 50 mL of each solution"),
          tooSmall("graduated-cylinder-25ml", 25, "the part measures 50 mL of each solution")] },
      { itemId: FIRST, label: "the bottle of the first solution, poured into the cup first",
        excludes: bottleExcludes("the bottle of the first solution starts with 250 mL") },
      { itemId: SECOND, label: "the bottle of the second solution, poured in to react",
        excludes: bottleExcludes("the bottle of the second solution starts with 250 mL") },
      ...sharedJobs.filter((job) => job.itemId === SINK),
    ],
    words: [
      { id: "first", label: "the first solution, as the steps name it", defaultValue: "hydrochloric acid" },
      { id: "second", label: "the second solution, as the steps name it", defaultValue: "sodium hydroxide solution" },
      { id: "extreme", label: "which temperature is read: highest, or lowest for a reaction that cools the solution", defaultValue: "highest" },
    ],
    materials: [],
    capacity: [
      { itemId: CYLINDER, slots: ["firstVolumeMl"] },
      { itemId: SECOND_CYLINDER, slots: ["secondVolumeMl"] },
      { itemId: CAL, slots: ["firstVolumeMl", "secondVolumeMl"] },
    ],
    values: {
      // The enthalpy of neutralization's amounts (`plan/designs/enthalpy-of-neutralization.md`): 50.0 mL of 1.00 M
      // hydrochloric acid and 50.0 mL of 1.00 M sodium hydroxide from 20 °C, in a 25 J/°C cup. Where the temperature
      // heads: 0.0500 mol × 55.815 kJ/mol (the CODATA key values) ÷ (100 g × 4.184 J/(g·°C) + 25 J/°C) = 6.29 °C,
      // so 26.3 °C.
      firstVolumeMl: 50,
      secondVolumeMl: 50,
      solutionTemperatureC: 20,
      idealExtremeC: 26.3,
      extremeKind: "peak",
      responseSeed: 12,
      seriesLabel: "Temperature, acid and base",
      givenCalorimeterConstantJPerC: 25,
    },
    settings: [
      { slot: "firstVolumeMl", label: "First solution measured", unit: "mL", min: 0,
        help: "The line the first solution is poured to in the cylinder; it must fit in the cylinder, and with the second in the cup. The enthalpy of neutralization uses 50.0 mL." },
      { slot: "secondVolumeMl", label: "Second solution measured", unit: "mL", min: 0,
        help: "The line the second solution is poured to in its own cylinder; it must fit in that cylinder. The enthalpy of neutralization uses 50.0 mL." },
      { slot: "solutionTemperatureC", label: "Starting temperature of the solutions", unit: "°C",
        help: "The bottles' solutions on this bench, both at the same temperature, a simulator setting, not a reading. 20 °C is drawn, not from a source." },
      ...extremeSettings("For 50.0 mL each of 1.00 M hydrochloric acid and 1.00 M sodium hydroxide from 20 °C in a 25 J/°C cup, the CODATA key values' −55.82 kJ/mol give 26.3 °C."),
      givenConstant,
    ],
    needs: [need],
    results: [
      ...temperatureResults,
      { name: "reaction-heat", kind: "calculation", unit: "J", label: "the heat the solution and cup took in", actionId: "calculate-heat" },
    ],
    handsOn: {},
    presets: [{
      // The part as an experiment composes it after the calibration: the stand-in goes, the need stays.
      id: "solution-mixing-3d",
      composable: true,
      choices: { dropSteps: ["note-constant", "take-constant"], dropSlots: ["givenCalorimeterConstantJPerC"] },
    }],
  });
}

return partFrom(template, {
  schemaVersion: 1,
  id: "temperature-change",
  techniqueId: "temperature-change-practice",
  description: "Dissolve a weighed solid in measured water in a stirred foam cup calorimeter, record the starting and the highest (or lowest) temperatures, and work out the heat.",
  family: "calorimetry",
  jobs: [...sharedJobs, { itemId: BOAT, label: "the weighing boat holding the weighed solid" }],
  words: [
    { id: "solid", label: "the solid, as the steps name it", defaultValue: "magnesium sulfate" },
    { id: "extreme", label: "which temperature is read: highest, or lowest for a solid that cools the water", defaultValue: "highest" },
    // S24-parts-2 (2026-12-14), G9.
    { id: "liquid", label: "the liquid in the cup, as the steps name it (\"hydrochloric acid\")", defaultValue: "water" },
  ],
  materials: [],
  capacity: [
    { itemId: CYLINDER, slots: ["waterVolumeMl"] },
    { itemId: CAL, slots: ["waterVolumeMl"] },
  ],
  values: {
    // The shipped Hand Warmer's Part 1: 100 mL of water and 5.00 g of anhydrous magnesium sulfate (P1-04, P1-18).
    waterVolumeMl: 100,
    waterTemperatureC: 20,
    idealExtremeC: 28.2,
    extremeKind: "peak",
    responseSeed: 12,
    seriesLabel: "Temperature, magnesium sulfate",
    solutionLabel: "Magnesium sulfate solution",
    givenCalorimeterConstantJPerC: 25,
  },
  settings: [
    ...waterSettings,
    ...extremeSettings("For 5.00 g in 100 mL from 20 °C in a 25 J/°C cup, the CRC Handbook's enthalpies of solution give: magnesium sulfate 28.2, calcium chloride 27.9, sodium acetate 22.3, ammonium nitrate 16.5 °C."),
    { slot: "solutionLabel", label: "Name of the solution", help: "What the calorimeter holds once the solid is in." },
    givenConstant,
  ],
  needs: [need],
  results: [
    ...temperatureResults,
    { name: "dissolving-heat", kind: "calculation", unit: "J", label: "the heat the water and cup took in", actionId: "calculate-heat" },
  ],
  handsOn: { receives: BOAT },
  presets: [{
    // The part as an experiment composes it after the calibration: the stand-in goes, the need stays.
    id: "temperature-change-3d",
    composable: true,
    choices: { dropSteps: ["note-constant", "take-constant"], dropSlots: ["givenCalorimeterConstantJPerC"] },
  }],
});
};

/** Mix Two Solutions in a Calorimeter (Emil's answers of 2026-12-24, item 3), for `solutionMixing.mjs`. */
export const solutionMixingPart = () => temperatureChangePart({ mixing: true });

const built = temperatureChangePart();
/** The part played alone (`temperature-change-practice`), and as an experiment composes it (`temperature-change-3d`). */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "temperature-change-3d")];
