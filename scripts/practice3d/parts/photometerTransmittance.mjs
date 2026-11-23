import { readingPart } from "./photometerReading.mjs";

/**
 * Read a Sample's Percent Transmittance, a generic part (stage S19, the colour and absorbance pack, 2026-11-23). It is
 * Read a Sample's Absorbance (`photometerReading.mjs`) reading percent transmittance instead: 3 mL of the sample
 * poured from its tube into a cuvette, the cuvette put in, the percent transmittance read off the display and
 * recorded, the cuvette taken out. One copy per sample; Blue #1's standards are read this way.
 *
 * The read is the shipped Blue #1 Percent-Transmittance Measurement's (`public/techniques/blue1-percent-transmittance
 * .json`): a numeric reading of photometric quantity percentTransmittance, in %T, from 0 to 100, at the wavelength the
 * spectrophotometer was zeroed at; the parameters, interactions and role bindings are Analyze Transmittance of a
 * Dilution's (`public/techniques/transmittance-dilution.json`), which reads percent transmittance the same way and
 * plays in 3D as it is. The record step names the reading as recorded, in %T, which the shipped decimal
 * transmittance calculation reads (`blue1-class-calibration.json`, T = (%T)/100).
 *
 * The defaults are from Emil's Blue #1 spectrophotometry app (virtual_lab/experiments/spectrophotometry_3D/v2-studio,
 * decided 2026-11-23, C22), and every one is a setting a teacher can change:
 * - the wavelength, 630 nm (src/model.js line 6, `TARGET_WAVELENGTH`; C21's default for Blue #1);
 * - the sample, the 4 mL stock / 6 mL water standard, 10 mL at 2.31 x 4/10 = 0.924 micromolar (src/model.js line 5,
 *   `STOCK_CONCENTRATION` = 2.31 micromolar, and lines 16 to 20, the dilution), so its tube holds
 *   10 mL x 0.924 x 10^-6 mol/L = 9.24 x 10^-9 mol of dye;
 * - the reading, 77 %T, the app's own for 0.924 micromolar (src/model.js line 11, `LOOKUP`).
 * The sample is drawn as "blue-dye-solution", the registry's look for Blue #1 stock (src/equipment/
 * visualStateRegistry.json); the look is qualitative and never a concentration.
 */
const BLUE_1_NM = 630;

// The app's 4 mL stock / 6 mL water standard: 10 mL at 0.924 micromolar, 9.24 x 10^-9 mol of Blue #1.
const sampleMaterial = {
  label: "0.924 micromolar Blue #1",
  kind: "solution",
  visualState: "blue-dye-solution",
  solutes: [{ id: "blue-1", label: "Blue #1", amount: 0.00000000924, unit: "mol" }],
};

const built = readingPart({
  partId: "photometer-transmittance",
  techniqueId: "photometer-transmittance-practice",
  presetId: "photometer-transmittance-3d",
  title: "Read a Sample's Percent Transmittance",
  learningGoal: "Read one sample's percent transmittance on a zeroed spectrophotometer and record it.",
  description: "Pour a sample into a cuvette, read its percent transmittance on the zeroed spectrophotometer, and record it.",
  sampleMaterial,
  sampleWord: "0.924 micromolar standard",
  wavelengthNm: BLUE_1_NM,
  reading: {
    stepSuffix: "percent-transmittance",
    noun: "percent transmittance",
    measurementId: "percent-transmittance",
    quantity: "percentTransmittance",
    unit: "%T",
    tag: "percent-transmittance",
    inputLabel: "Percent transmittance shown by the spectrophotometer (%T)",
    inputMax: 100,
    slot: "percentTransmittanceReading",
    defaultValue: 77,
    resultLabel: "the sample's percent transmittance",
    setting: { label: "The percent transmittance the display shows", unit: "%T", min: 0, max: 100,
      help: "What the spectrophotometer shows for this sample once it is zeroed; the student types it in, and the entry is not marked against it. The Blue #1 spectrophotometry app gives 77 %T for its 0.924 micromolar standard (4 mL of stock, 6 mL of water)." },
  },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
