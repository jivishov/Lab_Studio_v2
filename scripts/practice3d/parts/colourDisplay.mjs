import { action, evidenceEffect, node } from "../common.mjs";
import { RACK, equilibriumPart, item, liquid } from "./equilibriumSteps.mjs";

/**
 * Set Out an Equilibrium Colour Display (stage S19, the qualitative tests pack, 2026-11-25): the shipped rainbow lab's
 * finale (`display-red-candidate` to `submit-final-display`). Six trial tubes go into the display rack's six slots in
 * rainbow order, and the display is shown to the teacher; the runtime checks each slot holds a tube of its colour. The
 * shipped steps let the learner pick any tube for a slot; here each slot names its tube, which an experiment binds to
 * the trial that gave that colour (C39).
 */
const COLOURS = ["red", "orange", "yellow", "green", "blue", "violet"];
const LOOKS = {
  red: "equilibrium-red",
  orange: "equilibrium-yellow-orange",
  yellow: "equilibrium-yellow",
  green: "equilibrium-green",
  blue: "equilibrium-blue",
  violet: "equilibrium-violet",
};
const tube = (i) => `display-tube-${i + 1}`;
const slot = (i) => `sample-rack-slot-${i + 1}`;

const place = (colour, i) => ({
  action: action(`display-${colour}`, "place", `Put the ${colour} tube in slot ${i + 1}`, {
    equipmentInstanceId: tube(i),
    equipmentDefinitionId: "test-tube",
    targetInstanceId: RACK,
    targetDefinitionId: "sample-rack",
    snapZoneId: slot(i),
  }, {
    atomId: "atom.place.equilibrium-display-tube",
    evidence: ["placement"],
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "test-tube", targetDefinitionId: "sample-rack", snapZoneId: slot(i) },
    roles: { "equilibrium-vessel": "test-tube", "equilibrium-rack": "sample-rack" },
    success: "The tube is in its slot.",
  }),
  node: node(`display-${colour}`, `Put the ${colour} tube in slot ${i + 1}`,
    `Stand the {{item.${tube(i)}}} in slot ${i + 1} of the {{item.${RACK}}}.`),
});

const submit = {
  action: action("submit-display", "observe", "Show the display to your teacher", {
    displayRackInstanceId: RACK,
    displaySlotIds: COLOURS.map((_, i) => slot(i)),
    displayColorNames: COLOURS,
    note: "Teacher review requested for a six-color display supported by predictions, approved stresses, observations, equations, chemical explanations, uncertainty, and a stress-diversity rationale.",
  }, {
    evidence: ["observation"],
    interaction: { type: "recordNotebook", valueParameter: "note" },
    success: "The display is complete.",
  }),
  node: node("submit-display", "Show the display to your teacher",
    "Check the six tubes run red, orange, yellow, green, blue and violet, then show the display to your teacher."),
  legacy: evidenceEffect("submit-display"),
};

const built = equilibriumPart({
  id: "colour-display",
  techniqueId: "colour-display-3d",
  title: "Set Out an Equilibrium Colour Display",
  learningGoal: "Arrange six stressed equilibrium mixtures in rainbow order as evidence for the shifts that made them.",
  description: "Six coloured trial tubes stood in a rack in rainbow order and shown to the teacher.",
  equipment: [
    item(RACK, "sample-rack", "Display rack", undefined, "workbench"),
    ...COLOURS.map((colour, i) => item(tube(i), "test-tube", `${colour[0].toUpperCase()}${colour.slice(1)} trial tube`,
      liquid(`${colour} equilibrium trial`, 3, LOOKS[colour], "solution"))),
  ],
  steps: [...COLOURS.map(place), submit],
  slots: [],
  settings: [],
  jobs: [
    { itemId: RACK, label: "the display rack" },
    ...COLOURS.map((colour, i) => ({ itemId: tube(i), label: `the ${colour} trial's test tube` })),
  ],
});

export default built.part;
export const sheet = built.sheet;
export const twins = [];
