import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { technique } from "../common.mjs";
import {
  BLANK_CUVETTE, blankingSettings, blankingSlots, blankingSteps, blankMaterialInput, CRYSTAL_VIOLET_NM, PHOTOMETER, photometerItems, ZERO_TAG,
} from "./photometerSteps.mjs";

/**
 * Blank the Spectrophotometer, a generic part (stage S19, the colour and absorbance pack, 2026-11-22). It readies
 * the instrument for the readings after it: the spectrophotometer placed, set to the teacher's wavelength, zeroed on
 * the blank, and the blank taken out. The steps and their sources are in `photometerSteps.mjs`.
 *
 * Its result is the wavelength, which each Read a Sample's Absorbance after it reads, so the reading is taken at the
 * wavelength the instrument was zeroed at. It hands on the spectrophotometer.
 */
const { actions, nodes } = blankingSteps("wavelength");

const template = technique({
  id: "photometer-blank-practice",
  title: "Blank the Spectrophotometer",
  learningGoal: "Set the spectrophotometer to the chosen wavelength and zero it on the blank before any sample is read.",
  equipment: photometerItems(),
  actions,
  nodes,
  slots: blankingSlots,
  evidenceOutputs: [{ id: "wavelength", kind: "measurement", actionId: "set-wavelength", referenceId: "wavelength" }],
  successActionId: "zero-on-blank",
  tags: ["technique", "spectrophotometry", "absorbance"],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "photometer-blank",
  techniqueId: "photometer-blank-practice",
  description: "Place the spectrophotometer, set the wavelength, and zero it on the blank before the samples are read.",
  family: "spectrophotometry",
  jobs: [
    { itemId: PHOTOMETER, label: "the spectrophotometer" },
    { itemId: BLANK_CUVETTE, label: "the cuvette holding the blank" },
  ],
  words: [],
  materials: [blankMaterialInput],
  capacity: [],
  values: { wavelengthNm: CRYSTAL_VIOLET_NM, zeroNotebookTag: ZERO_TAG },
  settings: blankingSettings,
  needs: [],
  results: [
    { name: "wavelength", kind: "measurement", unit: "nm", label: "the wavelength the spectrophotometer is zeroed at", actionId: "set-wavelength" },
  ],
  handsOn: { passes: PHOTOMETER },
  presets: [{
    // The composable twin an experiment composes: every slot is the experiment's, so it changes nothing.
    id: "photometer-blank-3d",
    composable: true,
    choices: {},
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "photometer-blank-3d")];
