import { conductivity, ph, qualitativePart } from "./qualitativeSteps.mjs";

/**
 * Test a Solid in Water: Solubility, Conductivity and pH, a generic part (stage S19, the qualitative tests pack,
 * 2026-11-25). A small portion of a solid in a test tube, distilled water on it, a look at whether it dissolves, the
 * conductivity tester's lamp and the pH paper, then the tube to the aqueous waste: the shipped bonding tests' water line
 * (`public/techniques/bonding-solids-tests.json`, `dispense-water-microsample` to `dispose-water-test-line`). The
 * tester and the paper show what the teacher set for the sample; the learner records it (C38).
 */
const built = qualitativePart({
  id: "water-test",
  techniqueId: "water-test-3d",
  title: "Test a Solid in Water: Solubility, Conductivity and pH",
  learningGoal: "Test whether a solid dissolves in water, and whether its solution conducts and is acidic, neutral or basic.",
  description: "Water test: dissolve a portion of a solid in water, then test the solution with the conductivity tester and pH paper.",
  liquid: { kind: "distilled-water-bottle", label: "Distilled water", stockMl: 250 },
  observation: {
    label: "Record whether the solid dissolves in water",
    description: "Look at the test tube against a dark background. Record whether the solid dissolves, partly dissolves or does not dissolve.",
    options: ["Dissolves", "Partly dissolves", "Does not dissolve"],
  },
  reads: [conductivity, ph],
  wasteNote: "Use the aqueous waste beaker.",
  tags: ["bonding", "water-test"],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `water-test-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
