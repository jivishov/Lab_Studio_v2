import { qualitativePart } from "./qualitativeSteps.mjs";
import { tooSmall } from "../common.mjs";

/**
 * Test a Solid with a Reagent, a generic part (stage S19, the qualitative tests pack, 2026-11-25). A small portion of
 * a pure component in a test tube, the teacher's test reagent on it from the 1 L bottle, and what the learner sees in
 * their own words: the Quick Ache property tests' steps for one component (`public/techniques/
 * quick-ache-property-evidence.json`, `qar-transfer-sucrose-test-portion` to `qar-inspect-sucrose-property-result`).
 * Nothing is emptied, as shipped. The amounts are teacher settings (C38).
 */
const built = qualitativePart({
  id: "property-test",
  techniqueId: "property-test-3d",
  title: "Test a Solid with a Reagent",
  learningGoal: "Observe how a pure component responds to a teacher-approved test reagent, as evidence for identifying it in a mixture.",
  description: "Property test: add the teacher's test reagent to a portion of a pure component and describe what you see.",
  liquid: {
    kind: "reagent-bottle-1l", label: "Teacher-approved test reagent", stockMl: 1000,
    excludes: [["distilled-water-bottle", 500], ["naoh-bottle", 250], ["reagent-bottle", 250]]
      .map(([kind, holdsMl]) => tooSmall(kind, holdsMl, "the bottle starts with 1000 mL of reagent")),
  },
  observation: {
    label: "Directly observed property-test result",
    description: "Look closely at the test tube and describe what you see in your own words: whether the solid dissolves, any colour, bubbles or solid left.",
  },
  dispose: false,
  tags: ["quick-ache", "property-test"],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `property-test-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
