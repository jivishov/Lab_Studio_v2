import { applyPreset } from "../../../src/studio3d/experiment/specialise.ts";
import { solutionMixingPart } from "./temperatureChange.mjs";

/**
 * Mix Two Solutions in a Calorimeter, a generic part (Emil's answers of 2026-12-24, item 3: "Also build the calorimeter
 * mixing part"; gap G4, `planning/2026-09-23_lab-studio-3d/plan/designs/gap-mix-solutions-calorimeter.md`): Measure a
 * Temperature Change on Dissolving's trial with a second measured solution poured in to react in place of the weighed
 * solid, and the heat worked out from both volumes. The pour starts the calorimeter's curve through the runtime's
 * `thermalResponseMode` "reaction" (commit d43c6dc, approved by Emil on 2026-12-15). The steps are made in
 * `temperatureChange.mjs`, from the same code as that part.
 */
const built = solutionMixingPart();

/** The part played alone (`solution-mixing-practice`), the teacher's heat capacity standing in for the calibration's. */
export default built.part;
export const sheet = built.sheet;
/** As an experiment composes it after the calibration, `solution-mixing-3d`: the stand-in goes, the need stays. */
export const twins = [applyPreset(built.part, built.sheet, "solution-mixing-3d")];
