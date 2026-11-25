import { action, node } from "../common.mjs";
import { NAIL, STOCK, SYRINGE, TUBE, equilibriumPart, item, liquid, record } from "./equilibriumSteps.mjs";

/**
 * Lower the Pressure on a Gas Equilibrium (stage S19, the qualitative tests pack, 2026-11-25): the shipped rainbow lab's
 * soda-water trial (`soda-draw-syringe` to `soda-transfer-display-sample`). Soda water with methyl red is drawn into the
 * modified Luer Lock syringe, the gas pushed out and the valve closed, then the plunger pulled back and locked with the
 * nail; the lower pressure lets carbon dioxide leave the solution, and the mixture shifts from red towards orange and
 * yellow. The mixture then goes into a test tube for the display. Each handling of the syringe is the shipped step's,
 * with the colour the shipped step names on the syringe's mixture (C39).
 */
const SYSTEM = "soda-water";

/** One handling of the sealed syringe: a stress recorded in the notebook, with the colour the mixture then shows. */
const handle = (id, label, stressType, look, colour, resultLabel, note) => ({
  action: action(id, "stressEquilibrium", label, {
    targetDefinitionId: "luer-lock-syringe",
    targetInstanceId: SYRINGE,
    resultTargetInstanceId: SYRINGE,
    resultTargetDefinitionId: "luer-lock-syringe",
    systemId: SYSTEM,
    stressType,
    resultVisualState: look,
    resultColorName: colour,
    resultLabel,
    note,
    preserveSource: true,
  }, {
    atomId: "atom.stressEquilibrium.syringe-manipulation",
    evidence: ["observation"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    roles: { "equilibrium-vessel": "luer-lock-syringe" },
    success: "Done.",
  }),
  node: node(id, label, `${note}`),
});

/** Move the stock's mixture between the beaker, the syringe and the tube (`soda-draw-syringe`). */
const move = (id, label, from, fromKind, to, toKind, look, description) => ({
  action: action(id, "transfer", label, {
    sourceDefinitionId: fromKind,
    sourceInstanceId: from,
    targetDefinitionId: toKind,
    targetInstanceId: to,
    volumeMl: "{{config.drawVolumeMl}}",
    visualState: look,
  }, {
    atomId: "atom.transfer.equilibrium-mixture-portion",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: fromKind, targetDefinitionId: toKind, valueParameter: "volumeMl" },
    roles: { "equilibrium-mixture-source": fromKind, "equilibrium-mixture-receiver": toKind },
    success: "The mixture is moved.",
  }),
  node: node(id, label, description),
});

const lockNail = {
  action: action("insert-nail", "place", "Lock the plunger with the nail", {
    equipmentInstanceId: NAIL,
    equipmentDefinitionId: "locking-nail",
    targetInstanceId: SYRINGE,
    targetDefinitionId: "luer-lock-syringe",
    snapZoneId: "luer-lock-syringe-plunger-hole",
  }, {
    atomId: "atom.place.lock-syringe-plunger",
    evidence: ["placement"],
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "locking-nail", targetDefinitionId: "luer-lock-syringe", snapZoneId: "luer-lock-syringe-plunger-hole" },
    roles: { "locking-pin": "locking-nail", "equilibrium-vessel": "luer-lock-syringe" },
    success: "The plunger is locked out.",
  }),
  node: node("insert-nail", "Lock the plunger with the nail",
    `With the plunger held back, push the {{item.${NAIL}}} through the hole in the plunger so it stays out.`),
};

const built = equilibriumPart({
  id: "syringe-pressure",
  techniqueId: "syringe-pressure-3d",
  title: "Lower the Pressure on a Gas Equilibrium",
  learningGoal: "Lower the pressure over soda water in a sealed syringe and see the indicator show carbon dioxide leaving the solution.",
  description: "Soda water with methyl red in a sealed syringe, its plunger pulled back and locked, then moved into a test tube.",
  equipment: [
    item(STOCK, "beaker-250ml", "{{material.mixture}}", liquid("Soda water and methyl red", 21, "equilibrium-red", "solution")),
    item(SYRINGE, "luer-lock-syringe", "Modified Luer Lock syringe"),
    item(NAIL, "locking-nail", "Locking nail"),
    item(TUBE, "test-tube", "Test tube"),
  ],
  steps: [
    move("draw-mixture", "Draw the mixture into the syringe", STOCK, "beaker-250ml", SYRINGE, "luer-lock-syringe", "equilibrium-red",
      `Draw {{config.drawVolumeMl}} mL of the mixture from the {{item.${STOCK}}} into the {{item.${SYRINGE}}}.`),
    handle("invert-syringe", "Turn the syringe outlet up", "apparatus-state", "equilibrium-red", "red", "inverted soda and methyl red syringe",
      "The syringe is inverted before gas expulsion; the equilibrium stress has not yet been applied."),
    handle("expel-gas", "Push the plunger to expel the gas", "apparatus-state", "equilibrium-red", "red", "gas-expelled soda and methyl red syringe",
      "Gas is expelled while the outlet is upward and before the valve is closed."),
    handle("close-valve", "Close the Luer Lock valve", "apparatus-state", "equilibrium-red", "red", "sealed soda and methyl red syringe",
      "The valve is closed only after gas expulsion; pulling against an open valve would not create the intended pressure change."),
    record("point-away", "Point the syringe away from people",
      "The sealed syringe is directed toward the wall or floor before the plunger is pulled.", ["Syringe pointed away from people"]),
    handle("pull-plunger", "Pull the plunger back and hold it", "pressure-volume", "equilibrium-orange", "orange",
      "expanded lower-pressure soda and methyl red syringe",
      "Increasing gas volume lowers pressure and favors transfer of CO2 from solution to the gas phase; the color change is qualitative."),
    lockNail,
    record("observe-before-shake", "Look at the syringe's colour before shaking",
      "Record the visible red-to-orange or yellow progression after expansion without treating color as an exact pH or dissolved-CO2 measurement."),
    handle("shake-syringe", "Shake the locked syringe if needed", "pressure-volume", "equilibrium-yellow-orange", "orange",
      "pressure-shifted soda and methyl red mixture",
      "Shaking, if needed, improves gas-liquid equilibration after expansion; the observed state may be yellow or orange and is not a fixed numeric endpoint."),
    move("empty-into-tube", "Empty the syringe into the test tube", SYRINGE, "luer-lock-syringe", TUBE, "test-tube", "equilibrium-yellow-orange",
      `Take the nail out, open the valve and push the mixture into the {{item.${TUBE}}} for the display.`),
  ],
  slots: [{ id: "drawVolumeMl", valueType: "number", required: true, defaultValue: 10 }],
  settings: [{ slot: "drawVolumeMl", label: "Mixture drawn into the syringe", unit: "mL", min: 0, help: "The shipped lab's 10 mL." }],
  jobs: [
    { itemId: STOCK, label: "the beaker of soda water and methyl red" },
    { itemId: SYRINGE, label: "the modified Luer Lock syringe" },
    { itemId: NAIL, label: "the locking nail" },
    { itemId: TUBE, label: "the test tube for the display" },
  ],
  materials: [
    { id: "mixture", label: "the soda water and methyl red", type: "contents", accepts: ["liquid", "solution"],
      defaultValue: liquid("Soda water and methyl red", 21, "equilibrium-red", "solution"), items: [STOCK] },
  ],
  capacity: [{ itemId: SYRINGE, slots: ["drawVolumeMl"] }, { itemId: TUBE, slots: ["drawVolumeMl"] }],
  tags: ["gas-pressure"],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
