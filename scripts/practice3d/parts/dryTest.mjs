import { magnet, melting, qualitativePart } from "./qualitativeSteps.mjs";

/**
 * Test a Dry Solid: Magnetism and Melting, a generic part (stage S19, the qualitative tests pack, 2026-11-25). A small
 * portion of a solid in a dry test tube, the magnet held to it and the melting point apparatus: the shipped bonding
 * tests' dry line (`public/techniques/bonding-solids-tests.json`, `dispense-dry-microsample` to
 * `record-melting-behavior`), with the staging step folded into the reading. The magnet and the apparatus show what the
 * teacher set for the sample; the learner records it (C38). The tube is not emptied into a waste beaker, as shipped,
 * since a waste beaker holds no dry solid in the 3D bench: it stays for the teacher's solid waste (C38).
 */
const built = qualitativePart({
  id: "dry-test",
  techniqueId: "dry-test-3d",
  title: "Test a Dry Solid: Magnetism and Melting",
  learningGoal: "Test whether a solid is attracted to a magnet and whether it melts on gentle heating.",
  description: "Dry test: test a portion of a solid with a magnet and the melting point apparatus.",
  reads: [magnet, melting],
  dispose: false,
  tags: ["bonding", "dry-test"],
});

/** The part with the sheet's defaults: the composable part an experiment composes, `dry-test-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
