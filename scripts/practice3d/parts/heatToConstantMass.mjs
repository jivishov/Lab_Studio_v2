import { applyPreset } from "../../../src/studio3d/experiment/specialise.ts";
import { heatToConstantMassPart } from "./thermalDecomposition.mjs";

/**
 * Heat a Solid to Constant Mass, a generic part (S24-parts-2, 2026-12-14; gap G6 of the second design batch,
 * `planning/2026-09-23_lab-studio-3d/plan/designs/percent-water-in-a-hydrate.md`): Heat and Reweigh a Carbonate
 * Mixture's run for any solid, its name and its product's name set by the experiment, with no calculation of its own.
 * It hands on its four weighings, and the experiment's Calculate from Earlier Results works its answer out. The steps
 * are made in `thermalDecomposition.mjs`, from the same code as that part.
 */
const built = heatToConstantMassPart();

/** The part with the sheet's defaults, played alone: the carbonate part's mixture. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it, `heat-to-constant-mass-3d`: one copy is one sample heated. */
export const twins = [applyPreset(built.part, built.sheet, "heat-to-constant-mass-3d")];
