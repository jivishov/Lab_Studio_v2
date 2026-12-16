import { printedLabels } from "../common.mjs";
import { REAGENT, STOCK, TUBE, equilibriumPart, item, liquid, portion, reagentStress, stressSettings, stressSlots, stressWords } from "./equilibriumSteps.mjs";

/**
 * Stress an Equilibrium Mixture (stage S19, the qualitative tests pack, 2026-11-25): a small portion of the stock into a
 * test tube, then a reagent added to it, and the mixture turns the colour the shipped lab names for that stress
 * (`aliquot-tube-btb-acid`, `stress-btb-acid`). The reagent is a dropper bottle by default, and may be a vial of solid
 * or the distilled water bottle, as the shipped lab's iron(III) chloride, phosphate and cobalt water trials use. The
 * sheet's defaults are the bromothymol blue acid trial's.
 */
const built = equilibriumPart({
  id: "equilibrium-trial",
  techniqueId: "equilibrium-trial-3d",
  title: "Stress an Equilibrium Mixture",
  learningGoal: "Put a small portion of an equilibrium mixture in a test tube, add a reagent, and see which way the colour shifts.",
  description: "A small portion of a stock in a test tube, with a reagent added as a stress.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("Bromothymol blue stock", 26, "equilibrium-green", "solution")),
    item(TUBE, "test-tube", "Test tube"),
    item(REAGENT, "dropper-bottle", "{{material.reagent}}", liquid("0.10 M HCl", 15, "clear-solution", "solution")),
  ],
  steps: [
    portion(),
    reagentStress("Add the reagent to the test tube", TUBE, "test-tube",
      `Add the {{item.${REAGENT}}} to the {{item.${TUBE}}} a little at a time while stirring, and watch the colour. {{word.stressNote}}`),
  ],
  slots: [
    { id: "portionVolumeMl", valueType: "number", required: true, defaultValue: 3 },
    ...stressSlots({ systemId: "bromothymol-blue", stressType: "concentration", resultLook: "equilibrium-yellow", resultColour: "yellow" }),
  ],
  settings: [
    { slot: "portionVolumeMl", label: "Stock in each trial tube", unit: "mL", min: 0,
      help: "The shipped lab says a small portion and names no volume; 3 mL is the 3D default (C39)." },
    ...stressSettings,
  ],
  jobs: [
    { itemId: STOCK, label: "the beaker of stock" },
    { itemId: TUBE, label: "the trial's test tube" },
    { itemId: REAGENT, label: "the reagent added as the stress", excludes: printedLabels("unknown-acid-bottle") },
  ],
  words: stressWords("acid-stressed bromothymol blue trial",
    "The acid trial is recorded as a qualitative indicator-equilibrium shift; the simulator does not assign an endpoint volume or exact species concentration."),
  materials: [
    { id: "mixture", label: "the stock", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Bromothymol blue stock", 26, "equilibrium-green", "solution"), items: [STOCK] },
    { id: "reagent", label: "the reagent", type: "contents", accepts: ["liquid", "solution", "solid"],
      defaultValue: liquid("0.10 M HCl", 15, "clear-solution", "solution"), items: [REAGENT] },
  ],
  capacity: [{ itemId: TUBE, slots: ["portionVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
