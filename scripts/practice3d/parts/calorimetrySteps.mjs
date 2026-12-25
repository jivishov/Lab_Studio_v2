import { action, emptyContents, item, node, printedLabel, printedLabels, tooSmall } from "../common.mjs";

/**
 * Steps the two calorimetry parts share (S19 pack 9, temperature and time, 2026-11-26, C57): Find a Calorimeter's
 * Heat Capacity and Measure a Temperature Change on Dissolving, the hand warmer experiment's two parts.
 *
 * The calorimeter is the foam cup calorimeter (two nested 8 oz foam cups under a cover with a thermometer hole, one
 * item, C56). The probe thermometer (C58) goes in through the cover's hole and stays there while the cup is read. A reading is
 * two steps, as the shipped Hand Warmer's are (`public/techniques/hand-warmer-calorimetry.json`, P1-26 and P1-27):
 * the probe is read (the runtime keeps the reading and the probe's window shows it) and the student records the number, which must match it
 * to 0.05 °C. A used cup is poured down the bench sink, as the teacher directs: the 250 mL waste beaker cannot hold
 * the six runs of an experiment, and the shipped lab leaves the waste route to the teacher too.
 */
export const CAL = "calorimeter-1";
export const CAL_KIND = "foam-cup-calorimeter";
export const PLATE = "hot-plate-stirrer-1";
export const THERMOMETER = "probe-thermometer-1";
export const PROBE_KIND = "probe-thermometer";
export const CYLINDER = "graduated-cylinder-1";
export const WATER = "water-bottle-1";
export const SINK = "lab-sink-1";

const at = (instance, x, y) => ({ ...instance, x, y });

/** Distilled water at the bench's starting temperature, a teacher's setting (the simulator's water, not a reading). */
export const water = (volumeMl) => ({
  ...emptyContents(), kind: "liquid", label: "Distilled water", volumeMl, wetState: "wet", visualState: "clear-liquid",
  temperatureC: "{{config.waterTemperatureC}}",
});

/** The items both parts start with: the calorimeter and hot plate on the bench, the sink at its edge. */
export const sharedEquipment = () => [
  item(CAL, CAL_KIND, "Foam cup calorimeter", undefined, "workbench"),
  item(PLATE, "hot-plate-stirrer", "Hot plate stirrer", undefined, "workbench"),
  item(THERMOMETER, PROBE_KIND, "Probe thermometer"),
  item(CYLINDER, "graduated-cylinder", "Graduated cylinder"),
  // 250 mL: the calibration's two 100 mL portions with some to spare; an experiment sets its own bottles.
  item(WATER, "distilled-water-bottle", "Distilled water", water(250)),
  at(item(SINK, "lab-sink", "Sink", undefined, "workbench"), 604, 0),
];

export const sharedJobs = [
  { itemId: CAL, label: "the foam cup calorimeter" },
  { itemId: PLATE, label: "the hot plate stirrer" },
  { itemId: THERMOMETER, label: "the probe thermometer" },
  { itemId: CYLINDER, label: "the cylinder the water is measured in" },
  // The bottle starts with a fixed 250 mL, so the smaller kinds are left out, and a bottle printed with another
  // liquid's name cannot hold the water (the fidelity review of S00-S20, H3).
  { itemId: WATER, label: "the bottle of distilled water", excludes: [printedLabel("propanol-bottle", "2-Propanol"),
    ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"),
    ...[["dropper-bottle", 30], ["sample-bottle", 125], ["volumetric-flask", 100]].map(([kind, holdsMl]) => tooSmall(kind, holdsMl, "the bottle starts with 250 mL of water"))] },
  { itemId: SINK, label: "the sink the used water goes down" },
];

export const waterSettings = [
  { slot: "waterVolumeMl", label: "Water for each portion", unit: "mL", min: 0,
    help: "The shipped Hand Warmer uses 100 mL for each portion; it must fit in the 100 mL cylinder." },
  { slot: "waterTemperatureC", label: "Starting water temperature", unit: "°C",
    help: "The bottle's water on this bench, a simulator setting, not a reading. 20 °C is drawn, not from a source." },
];

export const waterSlots = [
  { id: "waterVolumeMl", valueType: "number", required: true },
  { id: "waterTemperatureC", valueType: "number", required: true },
];

/**
 * Measure the water in the cylinder (`measurementId` keeps the volume for the calculations). `liquid` names what is
 * measured (S24-parts-2, G9: Measure a Temperature Change on Dissolving names its liquid); the calibration's is water.
 * `from` measures from another bottle, to another line (Emil's answers of 2026-12-24, item 3: Mix Two Solutions in a
 * Calorimeter measures its two solutions from their own bottles), and into another cylinder (`target`; the verifiers'
 * C3 of 2026-12-25: its second solution has a cylinder of its own); without it the step is as it shipped.
 */
export const measureWater = (id, label, measurementId, liquid = "water",
  { source = WATER, sourceKind = "distilled-water-bottle", volumeMl = "{{config.waterVolumeMl}}", target = CYLINDER } = {}) => ({
  ...action(id, "measureVolume", label, {
    sourceInstanceId: source,
    targetInstanceId: target,
    measurementId,
  }, {
    atomId: "atom.measure.variable-volume",
    interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: "graduated-cylinder" },
    roles: { "variable-volume-measuring-device": "graduated-cylinder", "liquid-source": sourceKind },
    success: `The ${liquid} is measured.`,
  }),
  volume: { source: "literal", valueMl: volumeMl },
});

/** Pour a measured portion from `source` into `target`; `extra` adds parameters (the mixing's calorimeter constant). */
export const pourMeasured = (id, label, source, sourceKind, target, targetKind, measurementId, success, extra = {}) => ({
  ...action(id, "transfer", label, {
    sourceInstanceId: source,
    targetInstanceId: target,
    ...extra,
  }, {
    atomId: "atom.transfer.measured-liquid",
    interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: targetKind },
    roles: { "measured-solvent-source": sourceKind, "receiving-vessel": targetKind },
    success,
  }),
  volume: { source: "measurement", referenceId: measurementId },
});

export const thermometerIn = (id = "thermometer-in", liquid = "water") => action(id, "place", "Put the probe in through the cover", {
  equipmentDefinitionId: PROBE_KIND,
  equipmentInstanceId: THERMOMETER,
  targetDefinitionId: CAL_KIND,
  targetInstanceId: CAL,
  location: "snapZone",
  snapZoneId: "foam-cup-calorimeter-probe-hole",
}, {
  atomId: "atom.place.assemble-calorimeter",
  interaction: { type: "snapIntoTarget", sourceDefinitionId: PROBE_KIND, targetDefinitionId: CAL_KIND, snapZoneId: "foam-cup-calorimeter-probe-hole" },
  roles: { "calorimeter-vessel": CAL_KIND, "immersed-probe-instrument": PROBE_KIND },
  success: `The probe's tip is in the ${liquid}, clear of the cup's wall and floor.`,
});

export const thermometerInNode = (id = "thermometer-in", liquid = "water") => node(id, "Put the probe in",
  `Push the {{noun.${THERMOMETER}}} through the hole in the cover until its tip is in the ${liquid}, clear of the cup's wall and floor.`);

/** Read the probe in `vessel` and keep what it shows, as `kind` evidence (stable, or the extreme of a curve). */
export const readTemperature = (id, label, vessel, vesselKind, evidenceId, kind, extra = {}, atomId = "atom.observe.read-immersed-probe") =>
  action(id, "observe", label, {
    sourceInstanceId: vessel,
    sourceDefinitionId: vesselKind,
    targetInstanceId: THERMOMETER,
    targetDefinitionId: PROBE_KIND,
    temperatureEvidenceKind: kind,
    evidenceId,
    ...extra,
  }, {
    atomId,
    evidence: ["observe", "temperature"],
    interaction: atomId === "atom.observe.read-immersed-probe"
      ? { type: "readInstrument", sourceDefinitionId: vesselKind, stationId: PROBE_KIND }
      : { type: "recordNotebook" },
    roles: { "immersed-probe-instrument": PROBE_KIND, "immersed-probe-vessel": vesselKind },
    success: "The probe is read.",
  });

/** The student writes down the reading the probe's window shows; it must match what the runtime recorded. */
export const recordTemperature = (id, label, measurementId, evidenceId) => action(id, "observe", label, {
  inputMode: "numeric",
  inputRole: "studentResponse",
  inputLabel: `${label} (°C)`,
  inputRequired: true,
  inputStep: 0.1,
  unit: "°C",
  measurementId,
  temperatureEvidenceId: evidenceId,
  instrumentInstanceId: THERMOMETER,
  measurementTolerance: 0.05,
}, {
  evidence: ["observe", "notebook"],
  interaction: { type: "recordNotebook", valueParameter: "measurementId" },
  success: "The temperature is recorded.",
});

export const recordTemperatureNode = (id, title, description, measurementId) =>
  node(id, title, description, { measurementId }, "observation");

export const thermometerOut = (id = "thermometer-out") => action(id, "place", "Take the probe out", {
  equipmentDefinitionId: PROBE_KIND,
  equipmentInstanceId: THERMOMETER,
  location: "workbench",
}, { atomId: "atom.place.remove-calorimeter-probe", roles: { "immersed-probe-instrument": PROBE_KIND },
  interaction: { type: "dragToZone", sourceDefinitionId: PROBE_KIND, stationId: "workbench" },
  success: "The probe is out and on the bench." });

export const thermometerOutNode = (id = "thermometer-out") => node(id, "Take the probe out",
  `Pull the {{noun.${THERMOMETER}}} out of the cover, rinse its tip, and lay it on the bench.`);

/** Pour `vessel`'s contents down the sink, as the teacher directs. */
export const toSink = (id, label, vessel, vesselKind, tag) => action(id, "transfer", label, {
  sourceDefinitionId: vesselKind,
  sourceInstanceId: vessel,
  targetDefinitionId: "lab-sink",
  targetInstanceId: SINK,
  toDrain: true,
  tag,
}, {
  atomId: "atom.transfer.calorimetry-solution-to-drain",
  evidence: ["transfer", "disposal"],
  interaction: { type: "pourInto", sourceDefinitionId: vesselKind, targetDefinitionId: "lab-sink" },
  roles: { "calorimeter-vessel": vesselKind, "waste-drain": "lab-sink" },
  success: "It is down the sink.",
});

/** Water's specific heat and density, as the formulas use them. */
export const WATER_CONSTANTS = {
  c: { value: 4.184, label: "water's specific heat, J/(g·°C)",
    source: "The value chemistry textbooks give for liquid water near room temperature; the simulator's mixing uses the same number." },
  density: { value: 1, label: "water's density, g/mL",
    source: "0.998 g/mL at 20 °C (CRC Handbook of Chemistry and Physics), taken as 1.00 g/mL, as the simulator's mixing does." },
};

/** A formula calculation step and its node. */
export const formulaStep = (id, label, calculationId, unit, tolerance, formula, question) => ({
  action: {
    ...action(id, "calculate", label, {
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputLabel: `${label} (${unit})`,
      requireStudentValue: true,
      calculationId,
      template: "formula",
      unit,
      tolerance,
    }, {
      evidence: ["calculate"],
      interaction: { type: "submitCalculation", valueParameter: "calculationId" },
      success: "The calculation is within tolerance.",
    }),
    formula,
  },
  node: node(id, label, question, { calculationId }, "calculation"),
});

/** The effects the runtime derives for the shared atomless steps. */
export const calculationEffect = (actionId) => ({ actionId,
  effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } });
export const equipmentEffect = (actionId) => ({ actionId,
  effect: { classes: ["apparatus-material-instrument-state"], targets: [{ domain: "equipment" }] } });
