import { CYLINDER, FIRST, SOLID, STOCK, addSolid, equilibriumPart, item, liquid, measure, mix, pour, solid } from "./equilibriumSteps.mjs";
import { printedLabel, printedLabels, tooSmall } from "../common.mjs";

/**
 * Dissolve a Solid for an Equilibrium Mixture (stage S19, the qualitative tests pack, 2026-11-25): a liquid measured in
 * the 25 mL cylinder and poured into the stock beaker, the solid tipped in, then stirred. The shipped rainbow lab makes
 * its cobalt-chloride and copper-chloride stocks this way (`cobalt-measure-ethanol` to `cobalt-mix-stock`); the sheet's
 * defaults are the cobalt stock's, 2 g of CoCl2·6H2O in 25 mL of 95% ethanol. The shipped lab weighs the solid first
 * on a balance; here the vial holds it and the step moves the set mass (C39).
 */
const built = equilibriumPart({
  id: "solid-equilibrium-mixture",
  techniqueId: "solid-equilibrium-mixture-3d",
  title: "Dissolve a Solid for an Equilibrium Mixture",
  learningGoal: "Measure a solvent, add a solid and stir them into an even equilibrium mixture.",
  description: "A liquid measured in a 25 mL cylinder and poured into a beaker, a solid added, and the two stirred.",
  equipment: [
    item(FIRST, "reagent-bottle", "{{material.first}}", liquid("95% ethanol", 100)),
    item(SOLID, "small-vial", "{{material.solid}}", solid("Cobalt(II) chloride hexahydrate")),
    item(CYLINDER, "graduated-cylinder-25ml", "25 mL graduated cylinder"),
    item(STOCK, "beaker-250ml", "Stock beaker"),
  ],
  steps: [
    measure("measure-first", "Measure the liquid", FIRST, "reagent-bottle", "firstVolumeMl",
      `Measure {{config.firstVolumeMl}} mL of the {{item.${FIRST}}} in the {{item.${CYLINDER}}}; read the bottom of the meniscus at eye level.`),
    pour("pour-first", "Pour it into the stock beaker", "firstVolumeMl", `Pour the measured liquid into the {{item.${STOCK}}}.`),
    addSolid(`Tip {{config.solidMassG}} g of the {{item.${SOLID}}} into the liquid in the {{item.${STOCK}}}.`),
    mix(),
  ],
  slots: [
    { id: "firstVolumeMl", valueType: "number", required: true, defaultValue: 25 },
    { id: "solidMassG", valueType: "number", required: true, defaultValue: 2 },
    { id: "mixtureLook", valueType: "string", required: true, defaultValue: "equilibrium-violet" },
  ],
  settings: [
    { slot: "firstVolumeMl", label: "Liquid to measure", unit: "mL", min: 0, max: 25, help: "The shipped lab's 25 mL of 95% ethanol (cobalt) or water (copper chloride)." },
    { slot: "solidMassG", label: "Solid to add", unit: "g", min: 0, help: "The shipped lab's 2 g of CoCl2·6H2O or CuCl2·2H2O." },
    { slot: "mixtureLook", label: "How the stock looks once mixed", help: "The shipped lab's colour state, such as equilibrium-violet." },
  ],
  jobs: [
    { itemId: FIRST, label: "the bottle of the liquid",
      excludes: [printedLabel("propanol-bottle", "2-Propanol"), ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"), tooSmall("dropper-bottle", 30, "the bottle starts with 100 mL")] },
    { itemId: SOLID, label: "the vial of the solid" },
    { itemId: CYLINDER, label: "the 25 mL graduated cylinder", excludes: [{ kind: "graduated-cylinder-10ml", reason: "it holds 10 mL, and the student measures up to 25 mL in one go" }] },
    { itemId: STOCK, label: "the beaker the stock is made in", excludes: [{ kind: "funnel-stand", reason: "a funnel holds no stock" },
      { kind: "polystyrene-cup-8oz", reason: "a foam cup is a calorimeter's, not a vessel to make up and keep a stock in" },
      { kind: "hand-warmer-calorimeter", reason: "the calorimeter stand is fixed apparatus, not a beaker" }] },
  ],
  words: [
    { id: "mixtureLabel", label: "what the stock is called", defaultValue: "cobalt-chloride ethanol stock" },
    { id: "mixNote", label: "how to mix the stock",
      defaultValue: "Stir 2 g CoCl2·6H2O in 25 mL 95% ethanol with all flames off; the source notes a small amount of water in the ethanol." },
  ],
  materials: [
    { id: "first", label: "the liquid", type: "contents", accepts: ["liquid", "solution"], defaultValue: liquid("95% ethanol", 100), items: [FIRST] },
    { id: "solid", label: "the solid", type: "contents", accepts: ["solid"], defaultValue: solid("Cobalt(II) chloride hexahydrate"), items: [SOLID] },
  ],
  capacity: [{ itemId: CYLINDER, slots: ["firstVolumeMl"] }, { itemId: STOCK, slots: ["firstVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
