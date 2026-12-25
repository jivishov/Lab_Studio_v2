import { action, emptyContents, item, node, technique } from "./common.mjs";
import { insertCuvette, PHOTOMETER, removeCuvette } from "./parts/photometerSteps.mjs";

/**
 * Beer's Law Calibration, 3D practice version (the answers of 2026-12-15, Emil's item 3: "If it's possible to fix
 * without fixing the 2D content, go ahead. Make it independent from 2d."). The 2D technique
 * (`public/techniques/beers-law-calibration.json`) plays alone in 2D. In 3D this version stands in for it
 * (`src/studio3d/standIns.ts`): `#/3d/technique/beers-law-calibration` opens this one and never reads the 2D file, and
 * the Studio's library marks the 2D one "Not yet in 3D". The 2D file and the 2D player are unchanged.
 *
 * The steps are the 2D technique's, in its order: place the spectrophotometer, make one standard from the blue dye
 * stock and water, set the wavelength in percent-transmittance mode, fill, note, insert and zero on the blank, then
 * fill, note, insert and read the standard, record its percent transmittance, take it out, and work out its
 * absorbance. They are written as Analyze Transmittance of a Dilution (`transmittance-dilution.json`) and Mix a
 * Dilution from Measured Volumes (`parts/measuredDilution.mjs`) write the same steps, which play in 3D. What differs
 * from the 2D file, and why:
 * - the cuvette defects that D4 exception 6 fixed in Analyze Transmittance and left open here (DECISIONS.md, decided
 *   2026-09-26): each insert names the spectrophotometer's cuvette slot, so the cuvette is seated and the blanking
 *   finds it, and each removal moves the cuvette to the bench, not the spectrophotometer (`photometerSteps.mjs`);
 * - the three volumes the 2D steps ask for while the student plays are teacher settings with defaults, as D4
 *   exception 3 made them in Analyze Transmittance; the 3D bench cannot pour an amount nobody has set;
 * - the display shows the reading the teacher prepared (`teacherPreparedReading`, decided 2026-09-25), so the
 *   spectrophotometer never shows an invented reading; the 2D step has no reading to show;
 * - the wash bottle holds 500 mL of deionized water, as Analyze Transmittance's does; the 2D file starts it empty,
 *   and water is measured from it;
 * - the 10 mL cylinder, which Mix a Dilution from Measured Volumes uses for volumes of 10 mL or less, in place of the
 *   2D file's 100 mL one;
 * - the standard is mixed by stoppering the tube and inverting it ten times, and unstoppered before it is drawn, as
 *   D4 exception 11 decided for the same tube; the 2D "dilute and mix" is a single pour;
 * - each cuvette is filled from a Beral pipette, the blank's drawn from 20 mL poured into a 150 mL beaker, as D4
 *   exception 7 decided ("One can't fill the cuvette from the bottle"); the 2D file pours from the 1 L bottle and the
 *   tube straight into the cuvettes;
 * - the data collection interface is left off the bench: no 2D step uses it, and the spectrophotometer shows its own
 *   reading.
 * The record names (stock volume, final volume, wavelength, the notes' tags) are fixed, so the teacher is never asked
 * for them; in 2D they are settings.
 *
 * The defaults are the Blue #1 numbers the parts library already uses (`parts/photometerTransmittance.mjs`, from
 * Emil's Blue #1 spectrophotometry app, decided 2026-11-23, C22): 630 nm; 4 mL of stock and 6 mL of water, 10 mL in
 * all; and 77 %T, the app's reading for that standard. Each is a setting a teacher can change. The stock is the 2D
 * file's "Blue dye stock", which names no concentration: the display shows the teacher's reading, so no step reads
 * one.
 */
const STOCK = "sample-bottle-1";
const CYLINDER = "graduated-cylinder-1";
const TUBE = "prepared-receiver-1";
const WASH = "wash-bottle-1";
const STOPPER = "rubber-stopper-set-1";
const CUVETTE = "cuvette-1";
const BLANK_SOURCE = "blank-source-1";
const BLANK_CUVETTE = "blank-cuvette-1";
const BLANK_BEAKER = "blank-beaker-1";
const BLANK_PIPETTE = "blank-pipette-1";
const STANDARD_PIPETTE = "standard-pipette-1";

const INSTRUMENT = { "photometer-instrument": "spectrophotometer" };
const INSTRUMENT_AND_CUVETTE = { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" };
const STOPPER_SEAT = "test-tube-stopper-seat";
const ZERO_TAG = "generic-photometer-blanked";

const solution = (label, volumeMl, visualState) => ({ ...emptyContents(), kind: "solution", label, volumeMl, wetState: "wet", visualState });

const equipment = [
  item(STOCK, "sample-bottle-1l", "Blue dye stock (1 L stock)", solution("Blue dye stock", 1000, "blue-dye-solution")),
  item(CYLINDER, "graduated-cylinder-10ml", "10 mL graduated cylinder"),
  item(TUBE, "test-tube", "Standard tube"),
  item(WASH, "wash-bottle", "Wash bottle", { ...emptyContents(), kind: "liquid", label: "Deionized water", volumeMl: 500, wetState: "wet", visualState: "clear-liquid" }),
  item(STOPPER, "rubber-stopper-set", "Tube stopper"),
  item(CUVETTE, "cuvette", "Standard cuvette"),
  item(PHOTOMETER, "spectrophotometer", "Spectrophotometer"),
  item(BLANK_SOURCE, "sample-bottle-1l", "Teacher-approved blank source (1 L stock)", solution("Teacher-approved blank", 1000, "clear-liquid")),
  item(BLANK_CUVETTE, "cuvette", "Blank cuvette"),
  item(BLANK_BEAKER, "beaker-150ml", "Blank beaker"),
  item(BLANK_PIPETTE, "beral-pipette", "Blank pipette"),
  item(STANDARD_PIPETTE, "beral-pipette", "Standard pipette"),
];

/** A note on how a cuvette was held, wiped and faced in the light path: the student's own words, as in 2D. */
const opticalFaces = (id, cuvetteId, which) => action(id, "observe", `Record the ${which} cuvette's optical-face rule`, {
  cuvetteInstanceId: cuvetteId,
  requiresStudentNote: true,
  inputMode: "text",
  inputRole: "studentResponse",
  inputRequired: true,
  inputLabel: `Describe the optical-face rule used for the ${which} cuvette`,
  tag: `${which}-optical-faces`,
}, {
  atomId: "atom.observe.prepare-cuvette-optical-faces",
  interaction: { type: "recordNotebook", valueParameter: "tag" },
  roles: { "photometer-sample-holder": "cuvette" },
  success: `The ${which} cuvette's optical-face rule is in the notebook.`,
});

/** A fresh Beral pipette filled from an open vessel, never from a stock bottle (D4 exception 7). */
const drawInto = (id, label, sourceId, sourceKind, pipetteId, success) => ({
  ...action(id, "transfer", label, { sourceInstanceId: sourceId, targetInstanceId: pipetteId }, {
    atomId: "atom.transfer.draw-into-transfer-pipette",
    interaction: { type: "pourInto", sourceDefinitionId: sourceKind, targetDefinitionId: "beral-pipette" },
    roles: { "pipette-liquid-source": sourceKind, "transfer-pipette": "beral-pipette" },
    success,
  }),
  volume: { source: "target-fill-fraction", fraction: 1 },
});

/** A cuvette filled about three-quarters full from its pipette (the 2D file's fill fraction). */
const fillCuvette = (id, label, pipetteId, cuvetteId, success) => ({
  ...action(id, "transfer", label, { sourceInstanceId: pipetteId, targetInstanceId: cuvetteId }, {
    atomId: "atom.transfer.fill-cuvette",
    interaction: { type: "pourInto", sourceDefinitionId: "beral-pipette", targetDefinitionId: "cuvette" },
    roles: { "sample-source": "beral-pipette", "photometer-sample-holder": "cuvette" },
    success,
  }),
  volume: { source: "target-fill-fraction", fraction: 0.75 },
});

const stopperAttached = {
  requiredAttachmentState: "attached",
  attachmentParentDefinitionId: "test-tube",
  attachmentChildDefinitionId: "rubber-stopper-set",
  attachmentSnapZoneId: STOPPER_SEAT,
  attachmentParentInstanceId: TUBE,
  attachmentChildInstanceId: STOPPER,
};
const TUBE_AND_STOPPER = { "final-volume-vessel": "test-tube", "vessel-stopper": "rubber-stopper-set" };

const actions = [
  action("place-spectrophotometer", "place", "Place the spectrophotometer", { equipmentInstanceId: PHOTOMETER }, {
    atomId: "atom.place.photometer",
    interaction: { type: "dragToZone", sourceDefinitionId: "spectrophotometer", stationId: "workbench" },
    roles: INSTRUMENT,
    success: "The spectrophotometer is on the bench.",
  }),
  {
    ...action("measure-stock", "measureVolume", "Measure the stock aliquot", { sourceInstanceId: STOCK, targetInstanceId: CYLINDER, measurementId: "stock-volume" }, {
      atomId: "atom.measure.variable-volume",
      interaction: { type: "pourInto", sourceDefinitionId: "sample-bottle-1l", targetDefinitionId: "graduated-cylinder-10ml" },
      roles: { "variable-volume-measuring-device": "graduated-cylinder-10ml", "liquid-source": "sample-bottle-1l" },
      success: "The stock aliquot is measured in the cylinder.",
    }),
    volume: { source: "literal", valueMl: "{{config.stockAliquotVolumeMl}}" },
  },
  {
    ...action("transfer-stock", "transfer", "Transfer the measured stock aliquot", { sourceInstanceId: CYLINDER, targetInstanceId: TUBE }, {
      atomId: "atom.transfer.measured-liquid",
      interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-10ml", targetDefinitionId: "test-tube" },
      roles: { "measured-solvent-source": "graduated-cylinder-10ml", "receiving-vessel": "test-tube" },
      success: "The measured stock is in the standard tube.",
    }),
    volume: { source: "measurement", referenceId: "stock-volume" },
  },
  {
    ...action("measure-water", "measureVolume", "Measure the dilution water", { sourceInstanceId: WASH, targetInstanceId: CYLINDER, measurementId: "water-volume" }, {
      atomId: "atom.measure.variable-volume",
      interaction: { type: "pourInto", sourceDefinitionId: "wash-bottle", targetDefinitionId: "graduated-cylinder-10ml" },
      roles: { "variable-volume-measuring-device": "graduated-cylinder-10ml", "liquid-source": "wash-bottle" },
      success: "The water is measured in the cylinder.",
    }),
    volume: { source: "literal", valueMl: "{{config.waterVolumeMl}}" },
  },
  {
    ...action("dilute-standard", "dilute", "Dilute the standard to its final volume", {
      sourceInstanceId: CYLINDER,
      targetInstanceId: TUBE,
      sourceDefinitionId: "graduated-cylinder-10ml",
      // The standard keeps the stock's look, as Mix a Dilution's does (the fidelity review of S00-S20, H4).
      keepVisualState: true,
    }, {
      atomId: "atom.dilute.record-resulting-final-volume",
      interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-10ml", targetDefinitionId: "test-tube" },
      roles: { "measured-solvent-source": "graduated-cylinder-10ml", "receiving-vessel": "test-tube" },
      success: "The standard is at its final volume.",
    }),
    volume: { source: "literal", valueMl: "{{config.finalVolumeMl}}", outputMeasurementId: "final-volume" },
  },
  action("stopper-tube", "place", "Stopper the standard tube", {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    targetDefinitionId: "test-tube",
    snapZoneId: STOPPER_SEAT,
    enforceInstanceIdentity: true,
    sourceInstanceId: STOPPER,
    targetInstanceId: TUBE,
  }, {
    atomId: "atom.place.stopper-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "rubber-stopper-set", targetDefinitionId: "test-tube", snapZoneId: STOPPER_SEAT },
    roles: { "vessel-stopper": "rubber-stopper-set", "final-volume-vessel": "test-tube" },
    success: "The standard tube is stoppered.",
  }),
  action("invert-to-mix", "mix", "Invert the standard tube to mix", {
    mixOperation: "invert",
    vesselInstanceId: TUBE,
    sourceInstanceId: TUBE,
    vesselDefinitionId: "test-tube",
    inversions: 10,
    tag: "standard-mixed-by-inversion",
    ...stopperAttached,
  }, {
    atomId: "atom.mix.invert-stoppered-vessel",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: TUBE_AND_STOPPER,
    success: "The standard is mixed.",
  }),
  action("set-wavelength", "observe", "Set the wavelength and percent-transmittance mode", {
    photometerInstanceId: PHOTOMETER,
    measurementId: "wavelength",
    configurationQuantity: "measurement wavelength",
    inputMode: "numeric",
    inputRole: "teacherConfiguration",
    inputRequired: false,
    inputLabel: "Approved measurement wavelength (nm)",
    inputMin: 0,
    inputMinExclusive: true,
    configuredValue: "{{config.wavelengthNm}}",
    unit: "nm",
    photometricMode: "percentTransmittance",
    tag: "generic-photometer-configured",
  }, {
    atomId: "atom.observe.configure-photometer",
    interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
    roles: INSTRUMENT,
    success: "The wavelength and percent-transmittance mode are set.",
  }),
  {
    ...action("pour-blank", "transfer", "Pour a working portion of the blank into a beaker", { sourceInstanceId: BLANK_SOURCE, targetInstanceId: BLANK_BEAKER }, {
      atomId: "atom.transfer.working-portion",
      interaction: { type: "pourInto", sourceDefinitionId: "sample-bottle-1l", targetDefinitionId: "beaker-150ml" },
      roles: { "liquid-source": "sample-bottle-1l", "working-portion-vessel": "beaker-150ml" },
      success: "A working portion of the blank is in the beaker.",
    }),
    // About 20 mL, as Analyze Transmittance pours its blank (D4 exception 7).
    volume: { source: "literal", valueMl: 20 },
  },
  drawInto("draw-blank", "Draw the blank into a Beral pipette", BLANK_BEAKER, "beaker-150ml", BLANK_PIPETTE, "The blank pipette is filled."),
  fillCuvette("fill-blank-cuvette", "Fill the blank cuvette", BLANK_PIPETTE, BLANK_CUVETTE, "The blank cuvette is about three-quarters full."),
  opticalFaces("blank-optical-faces", BLANK_CUVETTE, "blank"),
  insertCuvette("insert-blank", BLANK_CUVETTE, "Insert the blank cuvette", "The blank is in the cuvette slot."),
  action("zero-on-blank", "observe", "Blank the spectrophotometer", {
    photometerInstanceId: PHOTOMETER,
    cuvetteInstanceId: BLANK_CUVETTE,
    wavelengthMeasurementId: "wavelength",
    photometerOperation: "zero",
    tag: ZERO_TAG,
  }, {
    atomId: "atom.observe.blank-photometer",
    interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
    roles: INSTRUMENT_AND_CUVETTE,
    success: "The spectrophotometer is zeroed on the blank.",
  }),
  removeCuvette("remove-blank", BLANK_CUVETTE, "Remove the blank cuvette", "The blank cuvette is on the bench."),
  action("unstopper-tube", "place", "Remove the stopper", {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    location: "workbench",
    ...stopperAttached,
    enforceInstanceIdentity: true,
    sourceInstanceId: STOPPER,
  }, {
    atomId: "atom.place.remove-stopper",
    interaction: { type: "dragToZone", sourceDefinitionId: "rubber-stopper-set", stationId: "workbench" },
    roles: TUBE_AND_STOPPER,
    success: "The stopper is out and on the bench.",
  }),
  drawInto("draw-standard", "Draw the standard into a fresh Beral pipette", TUBE, "test-tube", STANDARD_PIPETTE, "The standard pipette is filled."),
  fillCuvette("fill-standard-cuvette", "Fill the standard cuvette", STANDARD_PIPETTE, CUVETTE, "The standard cuvette is about three-quarters full."),
  opticalFaces("standard-optical-faces", CUVETTE, "standard"),
  insertCuvette("insert-standard", CUVETTE, "Insert the standard cuvette", "The standard is in the cuvette slot."),
  action("read-percent-transmittance", "observe", "Read the standard's percent transmittance", {
    photometerInstanceId: PHOTOMETER,
    cuvetteInstanceId: CUVETTE,
    wavelengthMeasurementId: "wavelength",
    requiresZeroNotebookTag: ZERO_TAG,
    photometerOperation: "read",
    measurementId: "percent-transmittance",
    photometricQuantity: "percentTransmittance",
    teacherPreparedReading: "{{config.samplePercentTransmittance}}",
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputRequired: true,
    inputLabel: "Percent transmittance shown by the spectrophotometer (%T)",
    inputMin: 0,
    inputMinExclusive: true,
    inputMax: 100,
    unit: "%T",
  }, {
    atomId: "atom.observe.read-photometer",
    interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
    roles: INSTRUMENT_AND_CUVETTE,
    success: "The standard's percent transmittance is read.",
  }),
  action("record-percent-transmittance", "record", "Record the standard's percent transmittance", { measurementId: "percent-transmittance", unit: "%T" }, {
    atomId: "atom.record.photometer-reading",
    interaction: { type: "recordNotebook", valueParameter: "measurementId" },
    roles: INSTRUMENT_AND_CUVETTE,
    success: "The percent transmittance is in the notebook.",
  }),
  removeCuvette("remove-standard", CUVETTE, "Remove the standard cuvette", "The standard cuvette is on the bench."),
  action("calculate-absorbance", "calculate", "Calculate absorbance from the recorded transmittance", {
    calculationId: "absorbance",
    template: "absorbanceFromPercentT",
    percentTransmittanceMeasurementId: "percent-transmittance",
  }, {
    evidence: [],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "The standard's absorbance is calculated.",
  }),
];

const nodes = [
  node("place-spectrophotometer", "Place the spectrophotometer", "Place the spectrophotometer on the bench."),
  node("measure-stock", "Measure the stock aliquot",
    "Pour the blue dye stock into the 10 mL graduated cylinder up to the {{config.stockAliquotVolumeMl}} mL line.", { measurementId: "stock-volume" }),
  node("transfer-stock", "Transfer the stock aliquot", "Pour all of the measured stock from the cylinder into the standard tube."),
  node("measure-water", "Measure the dilution water", "Measure {{config.waterVolumeMl}} mL of deionized water in the same cylinder.",
    { measurementId: "water-volume" }),
  node("dilute-standard", "Dilute the standard", "Pour the water into the standard tube, to a total of {{config.finalVolumeMl}} mL.",
    { measurementId: "final-volume" }),
  node("stopper-tube", "Stopper the standard tube", "Twist the rubber stopper gently into the mouth of the standard tube."),
  node("invert-to-mix", "Invert to mix",
    "Holding the stopper in place, turn the standard tube upside down and back about ten times, so the standard is uniform.",
    { notebookTag: "standard-mixed-by-inversion" }),
  node("set-wavelength", "Set the wavelength",
    "Set the spectrophotometer to {{config.wavelengthNm}} nm, the wavelength your teacher approved, in percent-transmittance mode.",
    { measurementId: "wavelength" }, "observation"),
  node("pour-blank", "Pour the blank into a beaker",
    "Pour about 20 mL of the blank from its bottle into the 150 mL beaker. Never put a pipette into a stock bottle."),
  node("draw-blank", "Draw the blank into a pipette", "Squeeze the blank pipette, dip its tip into the beaker, and release to draw up the blank."),
  node("fill-blank-cuvette", "Fill the blank cuvette", "Deliver the blank from its pipette into the blank cuvette, about three-quarters full."),
  node("blank-optical-faces", "Record the blank cuvette's optical-face rule",
    "Write down the rule you followed for the blank cuvette: which faces you held, which you wiped, and which faced the light path.",
    { notebookTag: "blank-optical-faces" }, "observation"),
  node("insert-blank", "Insert the blank cuvette", "Put the blank cuvette into the spectrophotometer's cuvette slot."),
  node("zero-on-blank", "Blank the spectrophotometer", "With the blank in the slot, zero the spectrophotometer.", undefined, "observation"),
  node("remove-blank", "Remove the blank cuvette", "Take the blank cuvette out of the spectrophotometer and set it on the bench."),
  node("unstopper-tube", "Remove the stopper", "Take the stopper out of the standard tube and set it on the bench, just before drawing the standard."),
  node("draw-standard", "Draw the standard into a pipette", "With a fresh Beral pipette, draw up the diluted standard from the standard tube."),
  node("fill-standard-cuvette", "Fill the standard cuvette", "Deliver the standard from its pipette into the standard cuvette, about three-quarters full."),
  node("standard-optical-faces", "Record the standard cuvette's optical-face rule",
    "Write down the rule you followed for the standard cuvette: which faces you held, which you wiped, and which faced the light path.",
    { notebookTag: "standard-optical-faces" }, "observation"),
  node("insert-standard", "Insert the standard cuvette", "Put the standard cuvette into the spectrophotometer's cuvette slot."),
  node("read-percent-transmittance", "Read the percent transmittance",
    "Read the percent transmittance the spectrophotometer shows for the standard, and enter it.", { measurementId: "percent-transmittance" }, "observation"),
  node("record-percent-transmittance", "Record the percent transmittance", "Record the standard's percent transmittance in your notebook.",
    { measurementId: "percent-transmittance" }, "observation"),
  node("remove-standard", "Remove the standard cuvette", "Take the standard cuvette out of the spectrophotometer and set it on the bench."),
  node("calculate-absorbance", "Calculate absorbance", "Calculate the standard's absorbance from the percent transmittance you recorded."),
];

const practice = technique({
  id: "beers-law-calibration-practice",
  title: "Beer's Law Calibration",
  learningGoal: "Prepare a dye standard, measure transmittance, and convert it to absorbance evidence.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "stockAliquotVolumeMl", valueType: "number", required: true, defaultValue: 4 },
    { id: "waterVolumeMl", valueType: "number", required: true, defaultValue: 6 },
    { id: "finalVolumeMl", valueType: "number", required: true, defaultValue: 10 },
    { id: "wavelengthNm", valueType: "number", required: true, defaultValue: 630 },
    { id: "samplePercentTransmittance", valueType: "number", required: true, defaultValue: 77 },
  ],
  evidenceOutputs: [
    { id: "percent-transmittance", kind: "measurement", actionId: "read-percent-transmittance", referenceId: "percent-transmittance" },
    { id: "absorbance", kind: "calculation", actionId: "calculate-absorbance", referenceId: "absorbance" },
  ],
  successActionId: "calculate-absorbance",
  tags: ["spectroscopy", "beers-law"],
  legacyActionEffects: [
    { actionId: "calculate-absorbance", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } },
  ],
});

export default practice;
