import { describe, expect, it } from "vitest";
import { equipment3dEntry } from "../equipment3d/readiness";

// S19 titration pack (decided 2026-11-23, C23): the titration models fit each other through the registry's seats.
const anchorZ = (definitionId: string, zoneId: string): number => {
  const anchor = equipment3dEntry(definitionId)?.anchors[zoneId];
  if (!anchor) throw new Error(`${definitionId} has no ${zoneId} seat`);
  return anchor.positionMm[2];
};

describe("titration models fit together", () => {
  it("stands the pH meter's case on the bench when its electrode is seated in a flask on the burette stand's base", () => {
    const meter = equipment3dEntry("ph-meter");
    // The flask stands on the base; the meter hangs from the flask's probe seat; its case reaches down to the bench.
    const drop = anchorZ("ring-stand-clamp", "ring-stand-burette-receiver") + anchorZ("erlenmeyer-flask-250ml", "erlenmeyer-ph-probe-zone");
    expect(meter?.boundsMm?.min[2]).toBeCloseTo(-drop, 2);
    // At rest it stands on its case, lifted by the same drop, as it is carried and set down upright.
    expect(meter?.benchRest).toMatchObject({ rollDeg: 0 });
    expect(meter?.benchRest?.liftMm).toBeCloseTo(drop, 2);
  });
});
