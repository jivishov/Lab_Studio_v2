import { printedLabels } from "../common.mjs";
import { REAGENT, STOCK, equilibriumPart, item, liquid, reagentStress, stressSettings, stressSlots, stressWords } from "./equilibriumSteps.mjs";

/**
 * Add a Reagent to an Equilibrium Mixture (stage S19, the qualitative tests pack, 2026-11-25): a reagent added to the
 * whole stock in its beaker, which turns the colour the shipped lab names. The shipped rainbow lab finishes its
 * iron-thiocyanate stock this way, with five drops of 0.20 M Fe(NO3)3 (`iron-add-five-drops`); the sheet's defaults are
 * that step's.
 */
const built = equilibriumPart({
  id: "equilibrium-addition",
  techniqueId: "equilibrium-addition-3d",
  title: "Add a Reagent to an Equilibrium Mixture",
  learningGoal: "Add a reagent to an equilibrium mixture and see the colour it gives.",
  description: "A reagent added to a stock in its beaker.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("KSCN and water", 40, "clear-solution", "solution")),
    item(REAGENT, "dropper-bottle", "{{material.reagent}}", liquid("0.20 M Fe(NO3)3", 15, "equilibrium-pale-yellow", "solution")),
  ],
  steps: [
    reagentStress("Add the reagent to the stock", STOCK, "beaker-250ml",
      `Add the {{item.${REAGENT}}} to the {{item.${STOCK}}} as your teacher set it, and stir. {{word.stressNote}}`),
  ],
  slots: stressSlots({ systemId: "iron-thiocyanate", stressType: "stock-preparation", resultLook: "equilibrium-orange", resultColour: "orange" }),
  settings: stressSettings,
  jobs: [
    { itemId: STOCK, label: "the beaker of stock" },
    { itemId: REAGENT, label: "the reagent added", excludes: printedLabels("unknown-acid-bottle") },
  ],
  words: stressWords("prepared iron-thiocyanate stock",
    "The stock contains about 20 mL 0.10 M KSCN, 20 mL water, and exactly five drops of 0.20 M Fe(NO3)3; no drop volume is invented."),
  materials: [
    { id: "mixture", label: "the stock", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("KSCN and water", 40, "clear-solution", "solution"), items: [STOCK] },
    { id: "reagent", label: "the reagent", type: "contents", accepts: ["liquid", "solution", "solid"],
      defaultValue: liquid("0.20 M Fe(NO3)3", 15, "equilibrium-pale-yellow", "solution"), items: [REAGENT] },
  ],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
