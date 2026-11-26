import { describe, expect, it } from "vitest";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { drawnItem, runtimeToScene } from "../adapters/runtimeToScene";
import { autoPlay } from "../check/autoPlay";
import { readRepoJson } from "./support/publicFiles";

/**
 * Two drying ovens on one bench (C1, decided C62 on 2026-11-26): each step that puts the watch glass in an oven or
 * takes it out checks the door of the oven it names or the oven that holds the glass, not the first oven on the
 * bench. The shipped Dry and Weigh, with every step moved to a second oven and a first one left shut beside it.
 */
const twoOvens = (): TechniqueDefinition => {
  const shipped = readRepoJson("public/techniques-3d/drying-practice.json") as TechniqueDefinition;
  const technique = JSON.parse(JSON.stringify(shipped).replaceAll('"drying-oven-1"', '"drying-oven-2"')) as TechniqueDefinition;
  const oven = technique.initialState.equipment.find((item) => item.id === "drying-oven-2")!;
  // The idle oven comes first, where the old lookup looked; its door is never opened.
  technique.initialState.equipment.unshift({ ...structuredClone(oven), id: "drying-oven-1", x: (oven.x ?? 0) + 30 });
  return applyTechniqueConfiguration(technique, { precipitateMassG: "0.15", paperMassG: "0.552", watchGlassMassG: "30", firstDryingMinutes: "12" });
};

const glass = (state: RuntimeState) => state.equipmentInstances.find((item) => item.id === "watch-glass-1")!;

describe("Two drying ovens (C1)", () => {
  it("puts the glass in the oven the step names, takes it out of that oven, and draws it there", () => {
    const technique = twoOvens();
    let inOven: RuntimeState | undefined;
    let takenOut: RuntimeState | undefined;
    const result = autoPlay(technique, {
      observe: (state, node) => {
        if (node?.actionId === "glass-into-oven") inOven = state;
        if (inOven && !takenOut && glass(state).location !== "oven") takenOut = state;
      },
    });
    expect(result.stop).toBeUndefined();
    expect(result.completes).toBe(true);
    expect(result.state.apparatusStates?.["drying-oven-1"]?.door).not.toBe("open");

    expect(glass(inOven!)).toMatchObject({ location: "oven", instrumentInstanceId: "drying-oven-2" });
    const placement = drawnItem(runtimeToScene(inOven!, technique), "watch-glass-1")?.placement;
    expect(placement).toMatchObject({ kind: "seated", parentInstanceId: "drying-oven-2" });

    expect(glass(takenOut!).instrumentInstanceId).toBeUndefined();
  });
});
