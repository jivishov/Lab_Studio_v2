import { STOCK, TUBE, equilibriumPart, item, liquid, portion } from "./equilibriumSteps.mjs";

/**
 * Keep a Portion of an Equilibrium Mixture (the fidelity review of S00-S20, M13, 2026-11-27): a small portion of the
 * stock poured into a clean test tube and left unstressed, as the shipped lab's portion step does
 * (`aliquot-tube-btb-acid`), so the stock's own colour can stand beside the stressed trials or in the display. The
 * Equilibrium Rainbow's violet is the cobalt-chloride stock's own, kept this way, now that its chloride trial uses
 * 12 M hydrochloric acid and turns blue. The sheet's defaults are the bromothymol blue stock's.
 */
const built = equilibriumPart({
  id: "equilibrium-portion",
  techniqueId: "equilibrium-portion-3d",
  title: "Keep a Portion of an Equilibrium Mixture",
  learningGoal: "Put a small portion of an equilibrium mixture in a test tube, unstressed, to compare its colour with the stressed trials.",
  description: "A small portion of a stock in a test tube, kept unstressed for comparison.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("Bromothymol blue stock", 26, "equilibrium-green", "solution")),
    item(TUBE, "test-tube", "Test tube"),
  ],
  steps: [portion()],
  slots: [{ id: "portionVolumeMl", valueType: "number", required: true, defaultValue: 3 }],
  settings: [
    { slot: "portionVolumeMl", label: "Stock in the comparison tube", unit: "mL", min: 0,
      help: "The shipped lab says a small portion and names no volume; 3 mL is the 3D default (C39), as in the trials." },
  ],
  jobs: [
    { itemId: STOCK, label: "the beaker of stock" },
    { itemId: TUBE, label: "the comparison test tube" },
  ],
  materials: [
    { id: "mixture", label: "the stock", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Bromothymol blue stock", 26, "equilibrium-green", "solution"), items: [STOCK] },
  ],
  capacity: [{ itemId: TUBE, slots: ["portionVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
