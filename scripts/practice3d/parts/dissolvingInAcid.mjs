import { emptyContents, printedLabel, printedLabels, tooSmall } from "../common.mjs";
import { dissolvingPart } from "./dissolving.mjs";

/**
 * Dissolve a Metal in Acid, a generic part (stage S19, the brass pack, 2026-11-26). It is Dissolve a Solid
 * (`dissolving.mjs`) with a metal and an acid: the weighed metal is tipped into a beaker and its boat rinsed in, a
 * measured portion of acid is poured on, and the rod stirs until no metal is left. The solution takes the dissolved
 * metal's name and look, two settings Dissolve a Solid does not have, so the experiments saved with that part keep
 * their settings (C46).
 *
 * The defaults are the shipped Brass Spectrophotometry's digestion (`public/techniques/brass-spectrophotometry.json`
 * and `public/labs/brass-colorimetry.json`): 1.500 g of brass in about 6 mL of 15.8 M nitric acid, the 3.98 mL a
 * gram and a half of copper needs and about 2 mL more, in the fume hood. There the teacher adds the acid and covers
 * the beaker with a watch glass; here the student does it, and nothing is covered (C46). The brown nitrogen dioxide is
 * the student's observation, not drawn. The solution is the "Brass digest", in the registry's copper look
 * (src/equipment/visualStateRegistry.json); the brass is drawn in the registry's own "brass-sample" look.
 *
 * About 6 mL is measured, so the 10 mL cylinder may measure it as well as the 25 mL one. The bottle is a reagent
 * bottle: the two bottles printed with water are left out, as the 2-propanol bottle is.
 */
const nitricAcid = { label: "Nitric acid, 15.8 M", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const brass = {
  ...emptyContents(),
  kind: "solid",
  label: "Brass",
  massG: "{{config.soluteMassG}}",
  solutes: [{ id: "brass", label: "Brass", amount: "{{config.soluteMassG}}", unit: "g" }],
  visualState: "brass-sample",
};

const built = dissolvingPart({
  partId: "dissolving-in-acid",
  techniqueId: "dissolving-in-acid-practice",
  presetId: "dissolving-in-acid-3d",
  title: "Dissolve a Metal in Acid",
  learningGoal: "Dissolve a weighed metal in a measured portion of acid in the fume hood: tip it into a beaker and rinse it in, add the acid, and stir until no metal is left.",
  description: "Tip a weighed metal into a beaker, add a measured portion of acid in the fume hood, and stir until it dissolves.",
  tags: ["solution", "dissolving", "acid"],
  solid: brass,
  bottleKind: "reagent-bottle",
  solvent: nitricAcid,
  solventNoun: "acid",
  solidWord: "brass",
  solventWord: "nitric acid",
  bottleExcludes: [
    printedLabel("propanol-bottle", "2-Propanol"),
    printedLabel("distilled-water-bottle", "Distilled water"),
    ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
    tooSmall("dropper-bottle", 30, "the acid bottle starts with 100 mL"),
  ],
  cylinderExcludes: [],
  values: {
    soluteMassG: 1.5,
    soluteId: "brass",
    solventVolumeMl: 6,
    solutionObservation: "It fizzes and gives off reddish-brown gas; no metal is left, and the solution is clear and blue.",
  },
  solution: { label: "Brass digest", look: "copper-blue-solution" },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
