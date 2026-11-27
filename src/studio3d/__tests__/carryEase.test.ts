import { describe, expect, it } from "vitest";
import { absorbJump, addPose, CARRY_EASE, decayOffset, offsetSettled, ZERO_POSE, type CarryPose } from "../bench/scene/carryEase";

/**
 * How a carried item is drawn between where it was and where the carry aims it (S20 follow-up, the carry's jitter): a
 * smooth move is followed one to one, a jump in the aim glides, and the glide ends exactly on the aim. Presentation
 * only; what a release does is resolved from the aim, never from the drawn pose.
 */

const pose = (xMm: number, yMm: number, liftMm = 0, tiltDeg = 0): CarryPose => ({ xMm, yMm, liftMm, tiltDeg });

describe("the carry's glide (carryEase)", () => {
  it("follows a smooth move at once", () => {
    expect(absorbJump(ZERO_POSE, pose(0, 0, 25), pose(10, 5, 25))).toEqual(ZERO_POSE);
  });

  it("absorbs a jump sideways (a seat pulled to), so the item is first drawn where it was", () => {
    const prev = pose(0, 0, 25);
    const next = pose(80, 0, 25);
    expect(addPose(next, absorbJump(ZERO_POSE, prev, next))).toEqual(prev);
  });

  it("absorbs a change of surface: the small sideways move and the lift glide together", () => {
    const prev = pose(0, 0, 25);
    const next = pose(3, 2, 65);
    expect(addPose(next, absorbJump(ZERO_POSE, prev, next))).toEqual(prev);
  });

  it("absorbs the pour cue's tilt alone, and follows the move that came with it", () => {
    expect(absorbJump(ZERO_POSE, pose(0, 0, 25, 0), pose(5, 0, 25, 30))).toEqual(pose(0, 0, 0, -30));
  });

  it("keeps what is left of an earlier glide through a smooth move", () => {
    const left = pose(-20, 10, -5, 0);
    expect(absorbJump(left, pose(0, 0, 25), pose(4, 3, 25))).toEqual(left);
  });

  it("decays toward the aim and ends exactly on it", () => {
    let offset = decayOffset(pose(-80, 0, -40, -30), CARRY_EASE.seconds);
    expect(offset.xMm).toBeCloseTo(-80 * Math.exp(-1));
    expect(offset.tiltDeg).toBeCloseTo(-30 * Math.exp(-1));
    expect(offsetSettled(offset)).toBe(false);
    for (let frame = 0; frame < 60; frame += 1) offset = decayOffset(offset, 1 / 60);
    expect(offsetSettled(offset)).toBe(true);
    expect(offset).toEqual(ZERO_POSE);
  });

  it("does not move on a frame of no time, or a negative one", () => {
    const offset = pose(-10, 0, 0, 0);
    expect(decayOffset(offset, 0)).toEqual(offset);
    expect(decayOffset(offset, -1)).toEqual(offset);
  });
});
