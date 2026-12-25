import { describe, expect, it } from "vitest";
import { v1EquipmentCatalog } from "../../equipment/catalog";
import { studio3dEquipmentCatalog } from "../equipment3d/catalogue3d";
import registryJson from "../equipment3d/registry.json";
import {
  equipment3dEntry,
  equipment3dReadiness,
  equipment3dRegistry,
  parseEquipment3DRegistry,
} from "../equipment3d/readiness";
import { clone } from "./support/clone";

describe("equipment3d registry", () => {
  it("parses the generated registry and indexes entries by definition id", () => {
    expect(equipment3dRegistry.entries.length).toBeGreaterThan(0);
    expect(equipment3dEntry("wash-bottle")?.fill?.capacityMl).toBe(500);
  });

  it("keeps contents out of models: the wash bottle declares a fill profile, not baked liquid", () => {
    const entry = equipment3dEntry("wash-bottle");
    expect(entry?.fill?.innerProfileMm?.length).toBeGreaterThan(2);
    expect(entry?.displays).toEqual([]);
  });

  it("gives every kind made for the 3D player only a model, since it has no 2D picture (S15)", () => {
    // The S15 sizes are in the catalogue 2D lists, the pH paper strip only in the 3D Studio's (the verifiers' S2).
    const threeDOnly = studio3dEquipmentCatalog.filter((definition) => definition.threeDOnly).map((definition) => definition.id);
    expect(threeDOnly).toContain("ph-paper-strip");
    expect(equipment3dReadiness(threeDOnly)).toEqual({ ready: true, missing: [] });
  });

  it("has the sixteen models of S23-models-1, containers with fill profiles and displays blank but for prepared readings", () => {
    const added = [
      "brass-color-depth-comparison", "brass-fume-hood-digestion", "data-collection-interface", "distilled-water-bottle-1l",
      "distilled-water-bottle-2l", "hand-warmer-calorimeter", "luer-lock-syringe-locked", "magnetic-stir-bar", "marble-chips",
      "permanent-marker", "polystyrene-cup-8oz", "rubbing-alcohol-bottle", "stopwatch", "unknown-acid-bottle", "wire-gauze",
      "wooden-calorimeter-cover",
    ];
    expect(equipment3dReadiness(added)).toEqual({ ready: true, missing: [] });
    for (const id of ["distilled-water-bottle-1l", "distilled-water-bottle-2l", "hand-warmer-calorimeter", "luer-lock-syringe-locked",
      "polystyrene-cup-8oz", "rubbing-alcohol-bottle", "unknown-acid-bottle"]) {
      expect(equipment3dEntry(id)?.fill?.capacityMl, id).toBe(v1EquipmentCatalog.find((definition) => definition.id === id)?.capacity.amount);
    }
    expect(equipment3dEntry("luer-lock-syringe-locked")?.graduations).toMatchObject({ unit: "mL", minor: 1, maxMl: 60 });
    for (const id of ["stopwatch", "data-collection-interface"]) {
      expect(equipment3dEntry(id)?.displays.map((display) => display.policy)).toEqual(["teacher-prepared-reading"]);
    }
    expect(Object.keys(equipment3dEntry("polystyrene-cup-8oz")?.anchors ?? {}).sort()).toEqual([
      "polystyrene-cup-cover-seat", "polystyrene-cup-inner-nest", "polystyrene-cup-stir-bar-zone",
    ]);
    expect(Object.keys(equipment3dEntry("wooden-calorimeter-cover")?.anchors ?? {})).toEqual(["wooden-cover-probe-hole"]);
  });

  it("has the strip of pH paper the pH paper atom dips (2026-12-24): bare paper, its end's colour drawn from runtime state", () => {
    const strip = equipment3dEntry("ph-paper-strip");
    expect(strip?.footprintMm).toEqual({ shape: "rect", width: 8, depth: 65 });
    expect(strip?.indicatorPad).toEqual({ stateKey: "phPaperReading", objects: ["Strip_pad"] });
    expect(strip?.restsOn).toBe("white-tile");
    expect(strip?.displays).toEqual([]);
    expect(strip?.fill).toBeUndefined();
    expect(strip?.provenance.generator).toBe("tools/blender/equipment/ph_paper_strip.py");
  });

  it("reports missing models without treating readiness as sufficient", () => {
    expect(equipment3dReadiness(["wash-bottle", "wash-bottle"])).toEqual({ ready: true, missing: [] });
    expect(equipment3dReadiness(["wash-bottle", "not-a-definition"])).toEqual({
      ready: false,
      missing: ["not-a-definition"],
    });
  });

  it("rejects widened or malformed literal fields", () => {
    const bad = clone(registryJson) as { entries: Array<Record<string, any>> };
    bad.entries[0].footprintMm.shape = "blob";
    expect(() => parseEquipment3DRegistry(bad)).toThrow(/footprintMm.shape/);
    const badLip = clone(registryJson) as { entries: Array<Record<string, any>> };
    badLip.entries.find((entry) => entry.pour)!.pour.lipMm = [1, 2];
    expect(() => parseEquipment3DRegistry(badLip)).toThrow(/pour.lipMm/);
  });
});
