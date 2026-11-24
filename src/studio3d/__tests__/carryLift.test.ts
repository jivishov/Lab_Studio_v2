import { describe, expect, it } from "vitest";
import { carriedOriginLiftMm } from "../bench/scene/carryLift";
import { equipment3dRegistry, equipment3dEntry } from "../equipment3d/readiness";

// Decided 2026-11-23 (C25): an item that rests upright and lifted is carried raised by its resting lift.
describe("how high a carried item is drawn", () => {
  const carryLiftMm = 16;

  it("carries the pH meter standing on its case, raised by its resting lift", () => {
    const meter = equipment3dEntry("ph-meter");
    expect(meter?.benchRest).toMatchObject({ rollDeg: 0, liftMm: 167 });
    const origin = carriedOriginLiftMm(meter, carryLiftMm);
    expect(origin).toBe(carryLiftMm + 167);
    // Its case's foot is then the carry's lift above the surface, as any upright item's base is.
    expect(origin + (meter?.boundsMm?.min[2] ?? NaN)).toBeCloseTo(carryLiftMm, 6);
  });

  it("carries every other model as before, at the carry's own lift", () => {
    const raised = equipment3dRegistry.entries.filter((entry) => carriedOriginLiftMm(entry, carryLiftMm) !== carryLiftMm);
    expect(raised.map((entry) => entry.definitionId)).toEqual(["ph-meter"]);
    // Turned rests are carried in their working pose: a funnel mouth-up, a pipette tip-down.
    expect(carriedOriginLiftMm(equipment3dEntry("funnel"), carryLiftMm)).toBe(carryLiftMm);
    expect(carriedOriginLiftMm(equipment3dEntry("graduated-pipette-10ml"), carryLiftMm)).toBe(carryLiftMm);
    expect(carriedOriginLiftMm(equipment3dEntry("beaker-250ml"), carryLiftMm)).toBe(carryLiftMm);
    expect(carriedOriginLiftMm(undefined, carryLiftMm)).toBe(carryLiftMm);
  });
});
