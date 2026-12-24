import { CYLINDER, STOCK, equilibriumPart, item, liquid, measure, pour } from "./equilibriumSteps.mjs";
import { printedLabel, printedLabels, tooSmall } from "../common.mjs";

/**
 * Measure Out a Prepared Stock (the answers of 2026-12-15: Emil, "For cobalt chloride, it should experiments in both
 * experiments, student should use the teacher's stock solution"): a stock the teacher has made up, measured from its
 * bottle in the 25 mL cylinder and poured into the stock beaker, where the portions and trials take it from. These are
 * the first two steps of Dissolve a Solid for an Equilibrium Mixture, as the shipped rainbow lab measures and pours its
 * ethanol (`cobalt-measure-ethanol`, `cobalt-transfer-ethanol`), with no solid to weigh or dissolve: the students never
 * handle the solid. The sheet's defaults are the cobalt-chloride stock's: the 25 mL the shipped lab makes, 2 g of
 * CoCl2·6H2O in 25 mL of 95% ethanol, from a bottle of 100 mL, as the other equilibrium parts' bottles start.
 */
const BOTTLE = "stock-bottle-1";
const STOCK_CONTENTS = liquid("Cobalt chloride in ethanol", 100, "equilibrium-violet", "solution");

const built = equilibriumPart({
  id: "prepared-stock",
  techniqueId: "prepared-stock-3d",
  title: "Measure Out a Prepared Stock",
  learningGoal: "Measure a stock the teacher prepared in a graduated cylinder and pour it into a beaker for the trials.",
  description: "A prepared stock measured from its bottle in a 25 mL cylinder and poured into a beaker.",
  equipment: [
    item(BOTTLE, "reagent-bottle", "{{material.stock}}", STOCK_CONTENTS),
    item(CYLINDER, "graduated-cylinder-25ml", "25 mL graduated cylinder"),
    item(STOCK, "beaker-250ml", "Stock beaker"),
  ],
  steps: [
    measure("measure-stock", "Measure the stock", BOTTLE, "reagent-bottle", "stockVolumeMl",
      `Measure {{config.stockVolumeMl}} mL of the {{item.${BOTTLE}}} in the {{item.${CYLINDER}}}; read the bottom of the meniscus at eye level.`),
    pour("pour-stock", "Pour it into the stock beaker", "stockVolumeMl", `Pour the measured stock into the {{item.${STOCK}}}.`),
  ],
  slots: [{ id: "stockVolumeMl", valueType: "number", required: true, defaultValue: 25 }],
  settings: [
    { slot: "stockVolumeMl", label: "Stock to measure", unit: "mL", min: 0, max: 25,
      help: "The shipped lab makes 25 mL of its cobalt-chloride stock: 2 g of CoCl2·6H2O in 25 mL of 95% ethanol." },
  ],
  jobs: [
    { itemId: BOTTLE, label: "the bottle of the prepared stock",
      excludes: [printedLabel("propanol-bottle", "2-Propanol"), printedLabel("distilled-water-bottle", "Distilled water"), ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle starts with 100 mL")] },
    { itemId: CYLINDER, label: "the 25 mL graduated cylinder", excludes: [{ kind: "graduated-cylinder-10ml", reason: "it holds 10 mL, and the student measures up to 25 mL in one go" }] },
    { itemId: STOCK, label: "the beaker the stock is poured into", excludes: [{ kind: "funnel-stand", reason: "a funnel holds no stock" },
      { kind: "polystyrene-cup-8oz", reason: "a foam cup is a calorimeter's, not a vessel to keep a stock in" },
      { kind: "hand-warmer-calorimeter", reason: "the calorimeter stand is fixed apparatus, not a beaker" }] },
  ],
  materials: [
    { id: "stock", label: "the prepared stock", type: "contents", accepts: ["liquid", "solution"], defaultValue: STOCK_CONTENTS, items: [BOTTLE] },
  ],
  capacity: [{ itemId: CYLINDER, slots: ["stockVolumeMl"] }, { itemId: STOCK, slots: ["stockVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
