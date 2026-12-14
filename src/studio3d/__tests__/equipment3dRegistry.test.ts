import { describe, expect, it } from "vitest";
import { v1EquipmentCatalog } from "../../equipment/catalog";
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
    const threeDOnly = v1EquipmentCatalog.filter((definition) => definition.threeDOnly).map((definition) => definition.id);
    expect(equipment3dReadiness(threeDOnly)).toEqual({ ready: true, missing: [] });
  });

  it("has the ten models S23-models-1 landed, with displays blank but for prepared readings", () => {
    // Six more were built and held back (S23-models-1 status): giving them models would widen the parts catalogue.
    const added = [
      "brass-color-depth-comparison", "brass-fume-hood-digestion", "data-collection-interface", "luer-lock-syringe-locked",
      "magnetic-stir-bar", "marble-chips", "permanent-marker", "stopwatch", "wire-gauze", "wooden-calorimeter-cover",
    ];
    expect(equipment3dReadiness(added)).toEqual({ ready: true, missing: [] });
    expect(equipment3dEntry("luer-lock-syringe-locked")?.fill?.capacityMl).toBe(60);
    expect(equipment3dEntry("luer-lock-syringe-locked")?.graduations).toMatchObject({ unit: "mL", minor: 1, maxMl: 60 });
    for (const id of ["stopwatch", "data-collection-interface"]) {
      expect(equipment3dEntry(id)?.displays.map((display) => display.policy)).toEqual(["teacher-prepared-reading"]);
    }
    expect(Object.keys(equipment3dEntry("wooden-calorimeter-cover")?.anchors ?? {})).toEqual(["wooden-cover-probe-hole"]);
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
