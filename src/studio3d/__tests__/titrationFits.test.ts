import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ActionDefinition } from "../../domain/types";
import { stepNeeds, unmetNeeds } from "../equipment3d/modelAbilities";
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

  it("clamps the burette so its tip drains 10 mm inside the neck of a 250 mL flask on the stand's base", () => {
    const burette = equipment3dEntry("burette-50ml");
    const flask = equipment3dEntry("erlenmeyer-flask-250ml");
    // Titrant leaves through the tip, straight down: the burette's pour lip is its origin and it is never tipped. It
    // drains through its stopcock where it is clamped, the receiver brought under it (2026-12-13).
    expect(burette?.pour).toMatchObject({ lipMm: [0, 0, 0], tiltDeg: 0, style: "stopcock" });
    const tipZ = anchorZ("ring-stand-clamp", "ring-stand-burette-clamp") + (burette?.pour?.lipMm[2] ?? NaN);
    const rimZ = anchorZ("ring-stand-clamp", "ring-stand-burette-receiver") + (flask?.boundsMm?.max[2] ?? NaN);
    expect(rimZ - tipZ).toBeCloseTo(10, 0);
    // Lines every 0.1 mL, as real 50 mL burettes have; the catalogue's 0.05 mL is how finely they are read (C24).
    expect(burette?.graduations).toMatchObject({ unit: "mL", minor: 0.1, major: 1, maxMl: 50, direction: "delivered-from-top" });
  });

  it("adds indicator from the dropping bottle's spout tip, as the shipped titration's step asks", () => {
    const technique = JSON.parse(readFileSync(join(process.cwd(), "public", "techniques", "titration-endpoint.json"), "utf8"));
    const step = (technique.actions as ActionDefinition[]).find((action) => action.id === "add-indicator");
    if (!step) throw new Error("titration-endpoint has no add-indicator step");
    const source = stepNeeds(step).find((need) => need.part === "source");
    expect(source?.instanceId).toBe("phenolphthalein-dropper-1");
    expect(unmetNeeds("phenolphthalein-dropper", source?.needs ?? [])).toEqual([]);
    // The drops leave the tip of the spout, on the bottle's axis at its very top, above the liquid it holds.
    const dropper = equipment3dEntry("phenolphthalein-dropper");
    expect(dropper?.pour).toMatchObject({ lipMm: [0, 0, dropper?.boundsMm?.max[2]], style: "pour" });
    expect(dropper?.pour?.lipMm[2]).toBeGreaterThan(dropper?.fill?.innerProfileMm?.at(-1)?.[1] ?? Infinity);
    expect(dropper?.fill?.capacityMl).toBe(30);
  });
});
