import type { Equipment3DEntry } from "../../equipment3d/types";

/**
 * How high above the surface under it a carried item's origin is drawn, in millimetres, given the
 * carry's lift. An item is carried with its origin `liftMm` up. One that rests upright and lifted
 * (a `benchRest` with no turn: the pH meter, whose case hangs 167 mm below its electrode's top) is
 * raised by its resting lift as well, so it is dragged standing on its case instead of mostly under
 * the bench top (decided 2026-11-23, C25). Items that rest turned over or lying flat (a funnel
 * mouth-down, a pipette on its side) are carried in their working pose, as before.
 */
export const carriedOriginLiftMm = (entry: Pick<Equipment3DEntry, "benchRest"> | undefined, liftMm: number): number => {
  const rest = entry?.benchRest;
  return rest && rest.rollDeg === 0 ? liftMm + rest.liftMm : liftMm;
};
