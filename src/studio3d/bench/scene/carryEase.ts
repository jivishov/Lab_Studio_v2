/**
 * How a carried item is drawn between where it was and where the carry aims it (S20 follow-up, the carry's jitter).
 * The aim itself jumps: the pointer's ray goes from the bench onto another item's surface (the point straight below the
 * hit, at the hit's height) or off it again, a seat that accepts the item pulls the aim to its centre, and a pick-up
 * starts from the item's rest or its spot on the shelf. Drawn as aimed, the item teleported at each of those, and
 * flickered between two places when the pointer sat on an item's edge.
 *
 * So the drawn pose is the aim plus an offset. A jump between two aims is absorbed into the offset, so the item does not
 * move at once, and the offset decays to nothing in about 150 ms. A pointer moving smoothly changes the aim by less than
 * a jump, so the item follows it one to one with no lag. Presentation only: the carry's own point, which the release
 * resolves (`useBenchCarry`, `sceneToIntent`), is always the aim, never the drawn pose.
 */
export interface CarryPose {
  xMm: number;
  yMm: number;
  /** How high the item is carried above the bench, before `carriedOriginLiftMm`. */
  liftMm: number;
  /** The pour cue's tilt, degrees; 0 when the item is upright. */
  tiltDeg: number;
}

export const CARRY_EASE = {
  /** The glide's time constant, seconds: 95% of a jump is made up in three of them. */
  seconds: 0.05,
  /** Between two aims, a sideways move larger than this is a jump (a seat pulled to, or the aim leaving an item). */
  jumpMm: 40,
  /** As is a change of lift larger than this (onto or off another item's surface or seat). */
  liftJumpMm: 4,
  /** As is a change of tilt larger than this (the pour cue on or off). */
  tiltJumpDeg: 5,
  /** Under these the offset is dropped, so the glide ends exactly on the aim. */
  restMm: 0.05,
  restDeg: 0.05,
} as const;

export const ZERO_POSE: CarryPose = { xMm: 0, yMm: 0, liftMm: 0, tiltDeg: 0 };

/**
 * The offset after the aim moves from `prev` to `next`: a jump is absorbed, so the drawn pose (aim plus offset) stays
 * where it was for that part of the move; a smaller move is followed at once.
 */
export const absorbJump = (offset: CarryPose, prev: CarryPose, next: CarryPose): CarryPose => {
  const dx = next.xMm - prev.xMm, dy = next.yMm - prev.yMm, dLift = next.liftMm - prev.liftMm, dTilt = next.tiltDeg - prev.tiltDeg;
  // A change of surface moves the aim both up and sideways: the two glide together.
  const jumped = Math.hypot(dx, dy) > CARRY_EASE.jumpMm || Math.abs(dLift) > CARRY_EASE.liftJumpMm;
  return {
    xMm: jumped ? offset.xMm - dx : offset.xMm,
    yMm: jumped ? offset.yMm - dy : offset.yMm,
    liftMm: jumped ? offset.liftMm - dLift : offset.liftMm,
    tiltDeg: Math.abs(dTilt) > CARRY_EASE.tiltJumpDeg ? offset.tiltDeg - dTilt : offset.tiltDeg,
  };
};

/** The offset `dt` seconds later; each part is dropped once it is too small to see. */
export const decayOffset = (offset: CarryPose, dt: number): CarryPose => {
  const keep = Math.exp(-Math.max(0, dt) / CARRY_EASE.seconds);
  const mm = (value: number) => (Math.abs(value * keep) < CARRY_EASE.restMm ? 0 : value * keep);
  const deg = Math.abs(offset.tiltDeg * keep) < CARRY_EASE.restDeg ? 0 : offset.tiltDeg * keep;
  return { xMm: mm(offset.xMm), yMm: mm(offset.yMm), liftMm: mm(offset.liftMm), tiltDeg: deg };
};

export const offsetSettled = (offset: CarryPose): boolean => !offset.xMm && !offset.yMm && !offset.liftMm && !offset.tiltDeg;

export const addPose = (a: CarryPose, b: CarryPose): CarryPose =>
  ({ xMm: a.xMm + b.xMm, yMm: a.yMm + b.yMm, liftMm: a.liftMm + b.liftMm, tiltDeg: a.tiltDeg + b.tiltDeg });
