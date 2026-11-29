import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique } from "../common.mjs";
import {
  blankingSettings, blankingSlots, blankingSteps, blankMaterialInput, CRYSTAL_VIOLET_NM, insertCuvette, PHOTOMETER, photometerItems, ZERO_TAG,
} from "./photometerSteps.mjs";

/**
 * Read Absorbance at a Set Time, a generic part (stage S19, the colour and absorbance pack, 2026-11-22). The reacting
 * mixture is already in the spectrophotometer; at the set time the student notes the time, reads the absorbance and
 * records it. Eight copies after Start a Timed Reaction give the crystal violet fading's eight time and absorbance
 * pairs.
 *
 * The steps are the shipped Crystal Violet Timed Kinetics' scheduled-reading procedure (`public/techniques/crystal
 * -violet-kinetics.json`, wait-for-cv-scheduled-time to record-cv-scheduled-absorbance): the elapsed time recorded,
 * the absorbance read from the cuvette left in the instrument, and the reading copied into the notebook. As there,
 * the reading is the teacher's configured instrument response (`instrumentReadingValue`), recorded by the read step,
 * and the record step only copies it. The numbers are the shipped Rate Law of Crystal Violet Fading's bindings
 * (`public/labs/crystal-violet-rate-law.json`, kinetics-reading-1 to -8): 15 s and 0.397 for the first reading.
 *
 * The spectrophotometer's display shows the same reading (`teacherPreparedReading`). The 3D display takes it from the
 * cuvette's next read step not yet done (src/studio3d/adapters/instrumentDisplay.ts, C22, 2026-11-23), so a cuvette
 * read at eight times shows each time's reading in turn.
 *
 * No clock is on the bench (C21): the time is the set time, as the shipped step records it.
 *
 * Played alone, it first blanks the spectrophotometer and puts a cuvette of reacting mixture in, as stand-ins for the
 * parts before it; its preset, the composable twin, drops them. It receives the cuvette and hands it on, still in the
 * instrument, so the next reading reads the same mixture.
 */
const CUVETTE = "reaction-cuvette-1";
const blanking = blankingSteps("{{config.wavelengthMeasurementId}}");
const STAND_INS = [...blanking.actions.map((entry) => entry.id), "insert-cuvette"];

// Played alone: 3 mL of the reacting mixture, ready in its cuvette, as Start a Timed Reaction leaves it.
const mixture = { label: "Reacting crystal violet and sodium hydroxide", kind: "solution", visualState: "purple-solution" };
const mixtureContents = { ...emptyContents(), ...mixture, solutes: [], volumeMl: 3, wetState: "wet" };

const actions = [
  ...blanking.actions,
  insertCuvette("insert-cuvette", CUVETTE, "Put the cuvette in", "The reacting mixture is in the cuvette slot."),
  action("note-time", "record", "Note the time", {
    measurementId: "elapsed-time",
    label: "Elapsed time",
    value: "{{config.elapsedTimeS}}",
    unit: "s",
  }, {
    interaction: { type: "recordNotebook", valueParameter: "measurementId" },
    success: "The time is noted.",
  }),
  action("read-absorbance", "observe", "Read the absorbance", {
    photometerInstanceId: PHOTOMETER,
    cuvetteInstanceId: CUVETTE,
    wavelengthMeasurementId: "{{config.wavelengthMeasurementId}}",
    requiresZeroNotebookTag: "{{config.zeroNotebookTag}}",
    photometerOperation: "read",
    measurementId: "absorbance",
    label: "Absorbance",
    photometricQuantity: "absorbance",
    instrumentReadingValue: "{{config.absorbanceReading}}",
    teacherPreparedReading: "{{config.absorbanceReading}}",
    unit: "absorbance",
  }, {
    atomId: "atom.observe.read-photometer",
    interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
    roles: { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" },
    success: "The absorbance is read.",
  }),
  action("record-absorbance", "record", "Record the absorbance", {
    measurementId: "absorbance",
    unit: "absorbance",
    copyExistingMeasurementOnly: true,
  }, {
    atomId: "atom.record.photometer-reading",
    interaction: { type: "recordNotebook", valueParameter: "measurementId" },
    roles: { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" },
    success: "The absorbance is in the notebook.",
  }),
];

const nodes = [
  ...blanking.nodes,
  node("insert-cuvette", "Put the cuvette in", `Put the {{item.${CUVETTE}}} into the {{noun.${PHOTOMETER}}}'s cuvette slot.`),
  node("note-time", "Note the time", "When {{config.elapsedTimeS}} s have passed since time zero, note the time.",
    { measurementId: "elapsed-time" }, "observation"),
  node("read-absorbance", "Read the absorbance", `Read the absorbance of the mixture in the {{noun.${PHOTOMETER}}} now, at {{config.elapsedTimeS}} s.`,
    { measurementId: "absorbance" }, "observation"),
  node("record-absorbance", "Record the absorbance", "Record the absorbance next to its time in your notebook.", { measurementId: "absorbance" }, "observation"),
];

const template = technique({
  id: "timed-reading-practice",
  title: "Read Absorbance at a Set Time",
  learningGoal: "At a set time after the reaction started, note the time and read and record the absorbance of the mixture in the spectrophotometer.",
  equipment: [...photometerItems(), item(CUVETTE, "cuvette", "Reaction cuvette", mixtureContents)],
  actions,
  nodes,
  slots: [
    { id: "wavelengthMeasurementId", valueType: "string", required: true, defaultValue: "wavelength" },
    ...blankingSlots,
    { id: "elapsedTimeS", valueType: "number", required: true },
    { id: "absorbanceReading", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "wavelength", kind: "measurement", actionId: "set-wavelength", referenceId: "{{config.wavelengthMeasurementId}}" },
    { id: "elapsed-time", kind: "measurement", actionId: "note-time", referenceId: "elapsed-time" },
    { id: "absorbance", kind: "measurement", actionId: "read-absorbance", referenceId: "absorbance" },
  ],
  successActionId: "record-absorbance",
  tags: ["technique", "spectrophotometry", "kinetics"],
  // The noted line is the notebook's, as the shipped steps record it; it changes nothing on the bench.
  legacyActionEffects: [evidenceEffect("note-time")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "timed-reading",
  techniqueId: "timed-reading-practice",
  description: "At a set time after the reaction started, note the time and read and record the absorbance of the mixture in the spectrophotometer.",
  family: "spectrophotometry",
  jobs: [
    { itemId: PHOTOMETER, label: "the spectrophotometer, zeroed before" },
    { itemId: "blank-cuvette-1", label: "the blank cuvette, which only the part played alone uses" },
    { itemId: CUVETTE, label: "the cuvette of reacting mixture in the spectrophotometer" },
  ],
  words: [],
  materials: [
    blankMaterialInput,
    { id: "mixture", label: "the reacting mixture, played alone", type: "contents", accepts: ["solution", "liquid"], defaultValue: mixture, items: [CUVETTE] },
  ],
  capacity: [],
  values: { wavelengthNm: CRYSTAL_VIOLET_NM, zeroNotebookTag: ZERO_TAG, elapsedTimeS: 15, absorbanceReading: 0.397 },
  settings: [
    ...blankingSettings.map((setting) => (setting.slot === "wavelengthNm"
      ? { ...setting, help: `Only when the part is played alone; in an experiment Blank the Spectrophotometer sets it. ${setting.help}` }
      : setting)),
    { slot: "elapsedTimeS", label: "Time of the reading", unit: "s", min: 0,
      help: "Seconds after time zero when this reading is taken; the student notes it. The crystal violet fading reads every 30 s from 15 s to 225 s." },
    { slot: "absorbanceReading", label: "The absorbance at that time", unit: "absorbance", min: 0,
      help: "The reading the display shows at that time, and the one recorded in the notebook. The crystal violet fading's profile gives 0.397 at 15 s. Like the calibration's, it is the teacher's simulator profile, read at 590 nm, crystal violet's peak, where real crystal violet absorbs more than twice as strongly." },
  ],
  needs: [
    { slot: "wavelengthMeasurementId", kind: "measurement", unit: "nm", label: "the wavelength the spectrophotometer was zeroed at", standIn: "set-wavelength" },
  ],
  results: [
    { name: "elapsed-time", kind: "measurement", unit: "s", label: "the time of the reading", actionId: "note-time" },
    { name: "absorbance", kind: "measurement", unit: "absorbance", label: "the absorbance at that time", actionId: "read-absorbance" },
  ],
  handsOn: { receives: CUVETTE, passes: CUVETTE },
  presets: [{
    // The composable twin: the parts before it blank the spectrophotometer and put the cuvette in.
    id: "timed-reading-3d",
    composable: true,
    choices: { dropSteps: STAND_INS, dropSlots: ["wavelengthNm"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "timed-reading-3d")];
