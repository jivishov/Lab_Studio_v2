import { dilutionPart } from "./measuredDilution.mjs";

/**
 * Mix a Dilution from Measured Volumes, in mol/L, a generic part (stage S19, the brass pack, 2026-11-26). It is Mix a
 * Dilution from Measured Volumes (`measuredDilution.mjs`) with the concentration worked out in mol/L instead of
 * micromolar (`dilutedConcentration`, src/runtime/calculations.ts), for standards made from a stock in the tenths of a
 * mole per litre, where micromolar would read in the hundreds of thousands (C48).
 *
 * The defaults are the shipped Brass Spectrophotometry's 0.200 M standard (`public/techniques/brass-spectrophotometry
 * .json`, "standard-0p200"): 5.00 mL of the 0.400 M copper(II) standard made up to 10.0 mL with water,
 * 0.400 x 5.00 / 10.0 = 0.200 M. That technique measures the stock with a 10 mL graduated pipette; this part keeps the
 * 10 mL cylinder, as its micromolar twin does. The stock is drawn as "copper-blue-solution", the registry's copper look
 * (src/equipment/visualStateRegistry.json), and holds 40 mL x 0.400 mol/L = 0.0160 mol of copper(II).
 */
const built = dilutionPart({
  partId: "measured-dilution-molar",
  techniqueId: "measured-dilution-molar-practice",
  presetId: "measured-dilution-molar-3d",
  title: "Mix a Dilution from Measured Volumes (mol/L)",
  learningGoal: "Make one standard of a dilution series: measure stock and water with a graduated cylinder into a test tube, mix it, and work out its concentration in mol/L.",
  description: "Measure stock and water with a graduated cylinder into a test tube, stopper and invert it to mix, and work out the dilution's concentration in mol/L.",
  tags: ["technique", "dilution", "absorbance"],
  stockSolution: {
    label: "0.400 M copper(II) standard",
    kind: "solution",
    visualState: "copper-blue-solution",
    solutes: [{ id: "copper-ii", label: "Copper(II)", amount: 0.016, unit: "mol" }],
  },
  stockVolumeMl: 40,
  stockJobLabel: "the bottle of stock solution",
  stockWordLabel: "the stock, as the steps name it",
  stockWord: "copper(II) standard",
  values: {
    stockVolumeMl: 5,
    waterVolumeMl: 5,
    finalVolumeMl: 10,
    stockConcentrationM: 0.4,
  },
  concentration: {
    template: "dilutedConcentration",
    unit: "M",
    text: "Calculate the concentration of the dilution in mol/L from the stock's concentration, the stock volume and the final volume.",
    resultLabel: "the dilution's concentration, in mol/L",
    help: "Named in the measuring step and used in the calculation, in mol/L. More than 0.",
  },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
