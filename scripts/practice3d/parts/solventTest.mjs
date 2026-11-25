import { qualitativePart } from "./qualitativeSteps.mjs";

/**
 * Test a Solid in a Liquid, a generic part (stage S19, the qualitative tests pack, 2026-11-25). A small portion of a
 * solid in a test tube, a test liquid on it, a look at whether it dissolves or reacts, then the tube to its waste: the
 * shipped bonding tests' ethanol, hexanes, hydrochloric acid and sodium hydroxide lines
 * (`public/techniques/bonding-solids-tests.json`), which differ only in the liquid and its waste. The liquid's bottle
 * is a reagent bottle; an experiment swaps it for the sodium hydroxide bottle or the water bottle (C38).
 */
const built = qualitativePart({
  id: "solvent-test",
  techniqueId: "solvent-test-3d",
  title: "Test a Solid in a Liquid",
  learningGoal: "Test whether a solid dissolves in, or reacts with, a test liquid.",
  description: "Liquid test: add a test liquid to a portion of a solid and record whether it dissolves.",
  liquid: { kind: "reagent-bottle", label: "Hexanes", stockMl: 250 },
  observation: {
    label: "Record what the solid does in the liquid",
    description: "Look at the test tube against a dark background. Record whether the solid dissolves, partly dissolves or does not dissolve.",
    options: ["Dissolves", "Partly dissolves", "Does not dissolve"],
  },
  resultLook: "dissolving-solid",
  wasteNote: "Use the organic waste beaker.",
  tags: ["bonding", "solvent-test"],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `solvent-test-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
