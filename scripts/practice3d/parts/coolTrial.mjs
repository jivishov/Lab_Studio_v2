import { COLD_BATH, STOCK, THERMOMETER, TUBE, coolInBath, equilibriumPart, item, liquid, placeThermometer, portion, stressSettings, stressSlots, stressWords } from "./equilibriumSteps.mjs";

/**
 * Cool an Equilibrium Mixture (S24-parts-2, 2026-12-14; gap G8 of the second design batch,
 * `planning/2026-09-23_lab-studio-3d/plan/designs/le-chatelier-cobalt-chloride.md`): Heat an Equilibrium Mixture's
 * trial in a cold bath. The thermometer set by the bath, a small portion of the stock into a test tube, and the tube
 * stood in the bath, where the mixture turns the colour the part's settings name. The bath is a 250 mL beaker of ice
 * and water, as the hot bath is a beaker of hot water and as the shipped Equilibrium Rainbow Inquiry's bench has it
 * ("Ice-water bath", `public/techniques/equilibrium-rainbow-inquiry.json`); its temperature is the teacher's, and
 * nothing here sets a number for it. The sheet's defaults are the cobalt chloride cold trial: cooling the endothermic
 * equilibrium favours the pink hydrated complex. Since the answers of 2026-12-15 (gap G11) the bath draws with the
 * shared registry's `ice-water-bath` tint, a paler clear-liquid, so it is told apart from the hot bath; it draws no ice.
 */
const BATH_CONTENTS = liquid("Ice-water bath", 180, "ice-water-bath");

const built = equilibriumPart({
  id: "cool-trial",
  techniqueId: "cool-trial-3d",
  title: "Cool an Equilibrium Mixture",
  learningGoal: "Cool a small portion of an equilibrium mixture in an ice-water bath and see which way the colour shifts.",
  description: "A small portion of a stock in a test tube, stood in an ice-water bath as a stress.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("Cobalt chloride in ethanol", 25, "equilibrium-violet", "solution")),
    item(TUBE, "test-tube", "Test tube"),
    item(COLD_BATH, "beaker-250ml", "{{material.bath}}", BATH_CONTENTS, "workbench"),
    item(THERMOMETER, "thermometer", "Thermometer"),
  ],
  steps: [
    placeThermometer(COLD_BATH),
    portion(),
    coolInBath(),
  ],
  slots: [
    { id: "portionVolumeMl", valueType: "number", required: true, defaultValue: 3 },
    ...stressSlots({ systemId: "cobalt-chloride", stressType: "temperature", resultLook: "equilibrium-pink", resultColour: "pink" }),
  ],
  settings: [
    { slot: "portionVolumeMl", label: "Stock in the trial tube", unit: "mL", min: 0,
      help: "The shipped lab says a small portion and names no volume; 3 mL is the 3D default (C39)." },
    ...stressSettings,
  ],
  jobs: [
    { itemId: STOCK, label: "the beaker of stock" },
    { itemId: TUBE, label: "the trial's test tube" },
    { itemId: COLD_BATH, label: "the cold bath" },
    { itemId: THERMOMETER, label: "the thermometer" },
  ],
  words: [
    { id: "bath", label: "the cold bath, as the steps name it", defaultValue: "ice-water bath" },
    // Observation only, as Heat an Equilibrium Mixture's (the fidelity review of 2026-12-14, F8).
    ...stressWords("cooled cobalt-chloride trial",
      "The colour in the cold bath is qualitative evidence; no temperature threshold or equilibrium constant is assigned."),
  ],
  materials: [
    { id: "mixture", label: "the stock", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Cobalt chloride in ethanol", 25, "equilibrium-violet", "solution"), items: [STOCK] },
    { id: "bath", label: "the cold water", type: "contents", accepts: ["liquid"], defaultValue: BATH_CONTENTS, items: [COLD_BATH] },
  ],
  capacity: [{ itemId: TUBE, slots: ["portionVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
