import { CYLINDER, FIRST, SECOND, STOCK, equilibriumPart, item, liquid, measure, mix, pour } from "./equilibriumSteps.mjs";
import { printedLabel, printedLabels, tooSmall } from "../common.mjs";

/**
 * Make an Equilibrium Mixture (stage S19, the qualitative tests pack, 2026-11-25): two liquids measured in turn in the
 * 25 mL cylinder and poured into the stock beaker, then stirred. The shipped rainbow lab makes its bromothymol blue,
 * iron-thiocyanate and soda-water stocks this way (`btb-measure-water` to `btb-mix-stock`); the sheet's defaults are
 * the bromothymol blue stock's, 1 mL of indicator in 25 mL of water.
 */
const built = equilibriumPart({
  id: "equilibrium-mixture",
  techniqueId: "equilibrium-mixture-3d",
  title: "Make an Equilibrium Mixture",
  learningGoal: "Measure two liquids in a graduated cylinder and combine them into an even equilibrium mixture.",
  description: "Two liquids measured in a 25 mL cylinder, poured into a beaker and stirred.",
  equipment: [
    item(FIRST, "distilled-water-bottle", "{{material.first}}", liquid("Distilled water", 100)),
    item(SECOND, "dropper-bottle", "{{material.second}}", liquid("Bromothymol blue indicator", 30, "equilibrium-green", "solution")),
    item(CYLINDER, "graduated-cylinder-25ml", "25 mL graduated cylinder"),
    item(STOCK, "beaker-250ml", "Stock beaker"),
  ],
  steps: [
    measure("measure-first", "Measure the first liquid", FIRST, "distilled-water-bottle", "firstVolumeMl",
      `Measure {{config.firstVolumeMl}} mL of the {{item.${FIRST}}} in the {{item.${CYLINDER}}}; read the bottom of the meniscus at eye level.`),
    pour("pour-first", "Pour it into the stock beaker", "firstVolumeMl", `Pour the measured liquid into the {{item.${STOCK}}}.`),
    measure("measure-second", "Measure the second liquid", SECOND, "dropper-bottle", "secondVolumeMl",
      `Measure {{config.secondVolumeMl}} mL of the {{item.${SECOND}}} in the {{item.${CYLINDER}}}.`),
    pour("pour-second", "Add it to the stock beaker", "secondVolumeMl", `Pour it into the liquid in the {{item.${STOCK}}}.`, "{{config.mixtureLook}}"),
    mix(),
  ],
  slots: [
    { id: "firstVolumeMl", valueType: "number", required: true, defaultValue: 25 },
    { id: "secondVolumeMl", valueType: "number", required: true, defaultValue: 1 },
    { id: "mixtureLook", valueType: "string", required: true, defaultValue: "equilibrium-green" },
  ],
  settings: [
    { slot: "firstVolumeMl", label: "First liquid to measure", unit: "mL", min: 0, max: 25,
      help: "The shipped lab's 25 mL of water for bromothymol blue, 20 mL of 0.10 M KSCN for iron-thiocyanate, or 20 mL of soda water." },
    { slot: "secondVolumeMl", label: "Second liquid to measure", unit: "mL", min: 0, max: 25,
      help: "The shipped lab's 1 mL of indicator, or 20 mL of water for iron-thiocyanate." },
    { slot: "mixtureLook", label: "How the stock looks once mixed", help: "The shipped lab's colour state, such as equilibrium-green." },
  ],
  jobs: [
    { itemId: FIRST, label: "the bottle of the first liquid",
      excludes: [printedLabel("propanol-bottle", "2-Propanol"), ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"), tooSmall("dropper-bottle", 30, "the bottle starts with 100 mL")] },
    { itemId: SECOND, label: "the bottle of the second liquid", excludes: [printedLabel("propanol-bottle", "2-Propanol"), ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l")] },
    { itemId: CYLINDER, label: "the 25 mL graduated cylinder", excludes: [{ kind: "graduated-cylinder-10ml", reason: "it holds 10 mL, and the student measures up to 25 mL in one go" }] },
    { itemId: STOCK, label: "the beaker the stock is made in", excludes: [{ kind: "funnel-stand", reason: "a funnel holds no stock" },
      { kind: "polystyrene-cup-8oz", reason: "a foam cup is a calorimeter's, not a vessel to make up and keep a stock in" },
      { kind: "hand-warmer-calorimeter", reason: "the calorimeter stand is fixed apparatus, not a beaker" }] },
  ],
  words: [{ id: "mixNote", label: "how to mix the stock", defaultValue: "Stir until visually uniform; this stock is 1 mL bromothymol blue in 25 mL water." }],
  materials: [
    { id: "first", label: "the first liquid", type: "contents", accepts: ["liquid", "solution"], defaultValue: liquid("Distilled water", 100), items: [FIRST] },
    { id: "second", label: "the second liquid", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Bromothymol blue indicator", 30, "equilibrium-green", "solution"), items: [SECOND] },
  ],
  capacity: [
    { itemId: CYLINDER, slots: ["firstVolumeMl"] },
    { itemId: CYLINDER, slots: ["secondVolumeMl"] },
    { itemId: STOCK, slots: ["firstVolumeMl", "secondVolumeMl"] },
  ],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
