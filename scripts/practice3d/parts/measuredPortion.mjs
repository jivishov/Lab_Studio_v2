import { dilutionPart } from "./measuredDilution.mjs";

/**
 * Pour a Measured Portion into a Test Tube, a generic part (stage S19, the brass pack, 2026-11-26). A measured volume of
 * a solution is poured into a test tube, so a spectrophotometer reading can be taken from the tube: Mix a Dilution
 * from Measured Volumes (`measuredDilution.mjs`) without the water, the stopper, the inversion or the calculation.
 * Read a Sample's Absorbance pours its cuvette from a test tube, so a standard used as it is, or a sample made up in a
 * volumetric flask, needs this step first (C49).
 *
 * The defaults are the shipped Brass Spectrophotometry's 0.400 M standard (`public/techniques/brass-spectrophotometry
 * .json`, "standard-0p400-stock-transfer-action"): 10.0 mL of the 0.400 M copper(II) standard, as it is, in its tube.
 * That technique measures it with a 10 mL graduated pipette; this part uses the 10 mL cylinder, as the dilutions do.
 *
 * As a part it receives the bottle or flask and hands on the tube. When the solution arrives in a flask an earlier
 * part left stoppered (Make a Solution's, or Rinse a Solution into a Volumetric Flask's), the part begins by taking
 * that stopper out (C20). Its preset, the composable twin, changes nothing.
 */
const built = dilutionPart({
  portion: true,
  partId: "measured-portion",
  techniqueId: "measured-portion-practice",
  presetId: "measured-portion-3d",
  title: "Pour a Measured Portion into a Test Tube",
  learningGoal: "Measure a portion of a solution with a graduated cylinder and pour all of it into a test tube.",
  description: "Measure a portion of a solution with a graduated cylinder and pour it into a test tube, ready to be read.",
  tags: ["technique", "transfer", "absorbance"],
  stockSolution: {
    label: "0.400 M copper(II) standard",
    kind: "solution",
    visualState: "copper-blue-solution",
    solutes: [{ id: "copper-ii", label: "Copper(II)", amount: 0.016, unit: "mol" }],
  },
  stockVolumeMl: 40,
  stockJobLabel: "the bottle or flask the portion is measured from",
  stockWordLabel: "the solution, as the steps name it",
  stockWord: "copper(II) standard",
  values: { stockVolumeMl: 10 },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
