import { action, emptyContents, item, node } from "../common.mjs";

/**
 * The spectrophotometer's blanking steps (stage S19, the colour and absorbance pack, 2026-11-22), shared by the parts
 * Blank the Spectrophotometer, which is these steps, and Read a Sample's Absorbance, whose practice version plays
 * them as stand-ins for the blanking part before it. Not a part of its own: `build.mjs` lists only the part modules.
 *
 * The steps are the shipped crystal violet calibration's (`public/techniques/crystal-violet-spectrophotometer
 * -calibration.json`, cv11-place-spectrophotometer to cv11-remove-blank): place the instrument, set the approved
 * wavelength, put the blank cuvette in, zero, take it out. That calibration starts the blank cuvette holding 3 mL and
 * leaves what the blank is to the teacher ("Teacher-approved blank; composition intentionally remains unspecified"),
 * as Analyze Transmittance of a Dilution does ("Teacher-approved blank source"), so the blank here is named that way
 * and a teacher may rename it. The actions' parameters, interactions and role bindings are Analyze Transmittance's
 * (`public/techniques/transmittance-dilution.json`), which plays in 3D as it is; its blank is poured, drawn into a
 * pipette and filled into the cuvette, the calibration's is ready in its cuvette, and this follows the calibration.
 *
 * The wavelength defaults to 590 nm, the value usually quoted for crystal violet: no shipped file gives one, and Emil
 * accepted the commonly quoted values as teacher settings (C21, 2026-11-22: "go with recommended default wavelength
 * values"); they are not figures from his handouts.
 *
 * Two names cross from the blanking to each reading. The wavelength is a result: the reading part reads it through a
 * need. The zero's notebook name is a setting both parts hold (`zeroNotebookTag`), written as a whole `{{config.x}}`,
 * which the compiler keeps as written at `tag` and `requiresZeroNotebookTag` (src/data/compileLabComposition.ts,
 * rewriteBoundValue), so a reading in one part finds the zero made in another, as the runtime and the 3D display
 * require (src/runtime/reducer.ts, the photometer read; src/studio3d/adapters/instrumentDisplay.ts).
 */
export const PHOTOMETER = "spectrophotometer-1";
export const BLANK_CUVETTE = "blank-cuvette-1";
const SLOT = "spectrophotometer-cuvette-slot";
const INSTRUMENT = { "photometer-instrument": "spectrophotometer" };
const INSTRUMENT_AND_CUVETTE = { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" };

/** The wavelength C21 accepted for crystal violet. */
export const CRYSTAL_VIOLET_NM = 590;
/** The zero's notebook name, which both parts' settings start with. */
export const ZERO_TAG = "photometer-blanked";

/** What the blank cuvette holds: 3 mL, as the calibration starts it; what the blank is, is the teacher's. */
export const blankMaterial = { label: "Teacher-approved blank", kind: "solution", visualState: "clear-liquid" };
const blankContents = { ...emptyContents(), ...blankMaterial, solutes: [], volumeMl: 3, wetState: "wet" };

/** The spectrophotometer and the blank cuvette, both on the tray. */
export const photometerItems = () => [
  item(PHOTOMETER, "spectrophotometer", "Spectrophotometer"),
  item(BLANK_CUVETTE, "cuvette", "{{material.blank}}", blankContents),
];

/** A cuvette into the instrument's slot, or out onto the bench. */
export const insertCuvette = (id, cuvetteId, label, success) => action(id, "place", label, {
  equipmentInstanceId: cuvetteId,
  targetInstanceId: PHOTOMETER,
  snapZoneId: SLOT,
}, {
  atomId: "atom.place.insert-cuvette",
  interaction: { type: "snapIntoTarget", sourceDefinitionId: "cuvette", targetDefinitionId: "spectrophotometer", snapZoneId: SLOT },
  roles: INSTRUMENT_AND_CUVETTE,
  success,
});
export const removeCuvette = (id, cuvetteId, label, success) => action(id, "place", label, {
  equipmentInstanceId: cuvetteId,
  equipmentDefinitionId: "cuvette",
  location: "workbench",
}, {
  atomId: "atom.place.remove-cuvette",
  interaction: { type: "dragToZone", sourceDefinitionId: "cuvette", stationId: "workbench" },
  roles: INSTRUMENT_AND_CUVETTE,
  success,
});

/**
 * The five blanking steps and their nodes. `wavelengthId` is the name the wavelength is recorded under and read back
 * by the zero: the blanking part's own result, or the reading part's need when the steps stand in for that part.
 */
export const blankingSteps = (wavelengthId) => ({
  actions: [
    action("place-spectrophotometer", "place", "Place the spectrophotometer", { equipmentInstanceId: PHOTOMETER }, {
      atomId: "atom.place.photometer",
      interaction: { type: "dragToZone", sourceDefinitionId: "spectrophotometer", stationId: "workbench" },
      roles: INSTRUMENT,
      success: "The spectrophotometer is on the bench.",
    }),
    action("set-wavelength", "observe", "Set the wavelength", {
      photometerInstanceId: PHOTOMETER,
      measurementId: wavelengthId,
      configurationQuantity: "measurement wavelength",
      inputMode: "numeric",
      inputRole: "teacherConfiguration",
      inputRequired: false,
      inputLabel: "Measurement wavelength (nm)",
      inputMin: 0,
      inputMinExclusive: true,
      configuredValue: "{{config.wavelengthNm}}",
      configurationProvenance: "teacher-configured",
      unit: "nm",
      photometricMode: "absorbance",
      tag: "photometer-configured",
    }, {
      atomId: "atom.observe.configure-photometer",
      interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
      roles: INSTRUMENT,
      success: "The wavelength is set.",
    }),
    insertCuvette("insert-blank", BLANK_CUVETTE, "Put the blank in", "The blank is in the cuvette slot."),
    action("zero-on-blank", "observe", "Zero on the blank", {
      photometerInstanceId: PHOTOMETER,
      cuvetteInstanceId: BLANK_CUVETTE,
      wavelengthMeasurementId: wavelengthId,
      photometerOperation: "zero",
      tag: "{{config.zeroNotebookTag}}",
    }, {
      atomId: "atom.observe.blank-photometer",
      interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
      roles: INSTRUMENT_AND_CUVETTE,
      success: "The spectrophotometer is zeroed on the blank.",
    }),
    removeCuvette("remove-blank", BLANK_CUVETTE, "Take the blank out", "The blank cuvette is on the bench."),
  ],
  nodes: [
    node("place-spectrophotometer", "Place the spectrophotometer", `Place the {{noun.${PHOTOMETER}}} on the bench.`),
    node("set-wavelength", "Set the wavelength",
      `Set the {{noun.${PHOTOMETER}}} to {{config.wavelengthNm}} nm, the wavelength your teacher chose, to read absorbance.`,
      { measurementId: wavelengthId }, "observation"),
    node("insert-blank", "Put the blank in", `Put the {{item.${BLANK_CUVETTE}}} into the {{noun.${PHOTOMETER}}}'s cuvette slot.`),
    node("zero-on-blank", "Zero on the blank", `With the blank in the slot, zero the {{noun.${PHOTOMETER}}}.`, undefined, "observation"),
    node("remove-blank", "Take the blank out", `Take the {{item.${BLANK_CUVETTE}}} out of the {{noun.${PHOTOMETER}}} and set it on the bench.`),
  ],
});

/** The two settings the blanking steps read, as a sheet lists them. */
export const blankingSettings = [
  { slot: "wavelengthNm", label: "Wavelength", unit: "nm", min: 0,
    help: "The wavelength the spectrophotometer is set to and shows. 590 nm is the value usually quoted for crystal violet, and 630 nm for Blue #1. More than 0." },
  { slot: "zeroNotebookTag", label: "The blank's name in the notebook",
    help: "The zeroing writes it and each reading looks for it. Leave it as it is, unless two spectrophotometers are on the bench." },
];

/** The blanking steps' two slots. */
export const blankingSlots = [
  { id: "wavelengthNm", valueType: "number", required: true },
  { id: "zeroNotebookTag", valueType: "string", required: true },
];

/** The blank as a material a teacher may rename (only its name and look; it stays 3 mL). */
export const blankMaterialInput = {
  id: "blank", label: "the blank", type: "contents", accepts: ["solution", "liquid"], defaultValue: blankMaterial, items: [BLANK_CUVETTE],
};
