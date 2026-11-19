import { describe, expect, it } from "vitest";
import { v1InteractionZones } from "../../domain/interactionZones";
import { v1EquipmentCatalog } from "../catalog";

/**
 * Each attachment spot is declared in two places: in `src/domain/interactionZones.ts`, which says which kinds it
 * takes and is read by the 3D bench, the Studio and the content check, and on its item's `snapZones` in the
 * catalogue, which the runtime and the technique validator read. The catalogue copies `accepts` from the zone list
 * (S15, 2026-11-18). These tests keep the two declarations of each spot in step.
 */

const benchZoneId = (definitionId: string) => `${definitionId}-bench-zone`;

const declaredSpots = v1EquipmentCatalog.flatMap((definition) =>
  (definition.snapZones ?? [])
    .filter((snap) => snap.id !== benchZoneId(definition.id))
    .map((snap) => ({ ownerId: definition.id, snap })),
);

describe("attachment spots", () => {
  it("declares every interaction zone on the item that owns it", () => {
    const missing = v1InteractionZones
      .filter((zone) => !declaredSpots.some(({ ownerId, snap }) => ownerId === zone.ownerDefinitionId && snap.id === zone.id))
      .map((zone) => `${zone.ownerDefinitionId} / ${zone.id}`);
    expect(missing).toEqual([]);
  });

  it("gives every catalogue spot the owner and accepted kinds of its interaction zone", () => {
    const zones = new Map(v1InteractionZones.map((zone) => [zone.id, zone]));
    const mismatched = declaredSpots
      .filter(({ ownerId, snap }) => {
        const zone = zones.get(snap.id);
        return !zone || zone.ownerDefinitionId !== ownerId || JSON.stringify(zone.accepts) !== JSON.stringify(snap.accepts);
      })
      .map(({ ownerId, snap }) => `${ownerId} / ${snap.id}`);
    expect(mismatched).toEqual([]);
  });

  it("uses each spot id once across the catalogue", () => {
    const ids = v1EquipmentCatalog.flatMap((definition) => (definition.snapZones ?? []).map((snap) => snap.id));
    expect(ids.length).toBe(new Set(ids).size);
  });

  it("does not share an accepts list between the zone and the catalogue spot", () => {
    const zones = new Map(v1InteractionZones.map((zone) => [zone.id, zone]));
    for (const { snap } of declaredSpots) expect(snap.accepts).not.toBe(zones.get(snap.id)?.accepts);
  });
});
