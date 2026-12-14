import { gasVolumePart } from "./gasCollection.mjs";

/**
 * Collect a Gas and Read its Volume, a generic part (S24-parts-1, 2026-12-14; gap G2 of the first design batch,
 * `planning/2026-09-23_lab-studio-3d/plan/designs/molar-volume-of-hydrogen.md`): Collect a Gas in a Syringe's run, with
 * the final gas volume recorded as a measurement in place of the initial rate, so a calculation can read it (the
 * molar volume of hydrogen). The steps are made in `gasCollection.mjs`, from the same code as that part.
 */
const built = gasVolumePart();

/** The part with the sheet's defaults: the composable part an experiment composes, `gas-volume-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twins = [];
