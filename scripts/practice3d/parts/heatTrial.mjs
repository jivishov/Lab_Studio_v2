import { BATH, STOCK, THERMOMETER, TUBE, equilibriumPart, heatInBath, item, liquid, placeThermometer, portion, stressSettings, stressSlots, stressWords } from "./equilibriumSteps.mjs";

/**
 * Heat an Equilibrium Mixture (stage S19, the qualitative tests pack, 2026-11-25): the thermometer set by the hot water
 * bath, a small portion of the stock into a test tube, and the tube stood in the bath, where the mixture turns the
 * colour the shipped lab names (`place-thermometer`, `aliquot-tube-cobalt-hot`, `stress-cobalt-hot`). The bath's
 * temperature is the teacher's; nothing here sets a number for it. The sheet's defaults are the cobalt hot trial's.
 */
const built = equilibriumPart({
  id: "heat-trial",
  techniqueId: "heat-trial-3d",
  title: "Heat an Equilibrium Mixture",
  learningGoal: "Warm a small portion of an equilibrium mixture in a hot water bath and see which way the colour shifts.",
  description: "A small portion of a stock in a test tube, stood in a hot water bath as a stress.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("Cobalt chloride in ethanol", 25, "equilibrium-violet", "solution")),
    item(TUBE, "test-tube", "Test tube"),
    item(BATH, "beaker-250ml", "{{material.bath}}", liquid("Hot water bath", 180), "workbench"),
    item(THERMOMETER, "thermometer", "Thermometer"),
  ],
  steps: [
    placeThermometer(),
    portion(),
    heatInBath(),
  ],
  slots: [
    { id: "portionVolumeMl", valueType: "number", required: true, defaultValue: 3 },
    ...stressSlots({ systemId: "cobalt-chloride", stressType: "temperature", resultLook: "equilibrium-blue", resultColour: "blue" }),
  ],
  settings: [
    { slot: "portionVolumeMl", label: "Stock in the trial tube", unit: "mL", min: 0,
      help: "The shipped lab says a small portion and names no volume; 3 mL is the 3D default (C39)." },
    ...stressSettings,
  ],
  jobs: [
    { itemId: STOCK, label: "the beaker of stock" },
    { itemId: TUBE, label: "the trial's test tube" },
    { itemId: BATH, label: "the hot water bath" },
    { itemId: THERMOMETER, label: "the thermometer" },
  ],
  // Observation only: a default that names the heat change would give away what an experiment may ask the student to
  // work out, and claim a statement the experiment may not make (the fidelity review of 2026-12-14, F8).
  words: stressWords("heated cobalt-chloride trial",
    "The colour in the hot water bath is qualitative evidence; no temperature threshold or equilibrium constant is assigned."),
  materials: [
    { id: "mixture", label: "the stock", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Cobalt chloride in ethanol", 25, "equilibrium-violet", "solution"), items: [STOCK] },
    { id: "bath", label: "the hot water", type: "contents", accepts: ["liquid"], defaultValue: liquid("Hot water bath", 180), items: [BATH] },
  ],
  capacity: [{ itemId: TUBE, slots: ["portionVolumeMl"] }],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
