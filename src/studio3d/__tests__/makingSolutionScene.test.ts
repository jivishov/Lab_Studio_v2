import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { resolveSolidStyle } from "../../equipment/solidRendering";
import { createRuntimeState } from "../../runtime";
import { runtimeToScene } from "../adapters/runtimeToScene";
import { playTo as playToStep } from "../check/autoPlay";
import { equipment3dEntry } from "../equipment3d/readiness";

/**
 * Make a Solution on the 3D bench (decided 2026-10-04): the flask shows the tipped solid as a heap,
 * then the rinse and half-fill water with the undissolved solid lying under it, then a clear solution
 * once it is swirled; the funnel is seated in the flask's neck; the weighing boat has a model. Written,
 * not run.
 */
const technique = applyTechniqueConfiguration(
  JSON.parse(readFileSync(join(process.cwd(), "public", "techniques", "making-solution.json"), "utf8")) as TechniqueDefinition,
  { soluteMassG: "2.5", solutionObservation: "Clear and colourless" },
);

/** The state just before a step; a rinse is three squirts (decided 2026-10-05), which the player sends until it is done. */
const playTo = (stopBefore: string): RuntimeState => playToStep(technique, { actionId: stopBefore });
const flaskIn = (state: RuntimeState) => runtimeToScene(state, technique).bench.find((item) => item.instanceId === "volumetric-flask-1")!;

describe("Make a Solution's flask on the bench", () => {
  it("has a model for every item, the weighing boat included", () => {
    expect(runtimeToScene(createRuntimeState(technique), technique).missingModels).toEqual([]);
    expect(equipment3dEntry("weigh-boat")?.solidRest).toBeDefined();
    expect(equipment3dEntry("weigh-boat")?.pour).toBeDefined();
  });

  it("seats the funnel at the flask's funnel seat, and draws the tipped solid as a heap at the flask's solid rest", () => {
    const state = playTo("rinse-boat-into-funnel");
    const funnel = runtimeToScene(state, technique).bench.find((item) => item.instanceId === "funnel-1")!;
    expect(funnel.placement).toMatchObject({ kind: "seated", parentInstanceId: "volumetric-flask-1", zoneId: "volumetric-flask-funnel-seat" });
    expect(flaskIn(state).contents).toMatchObject({ kind: "solid", massG: 2.5, restMm: equipment3dEntry("volumetric-flask")!.solidRest!.centreMm });
  });

  it("shows the undissolved solid lying under the water until the flask is swirled", () => {
    const beforeSwirl = flaskIn(playTo("swirl-to-dissolve")).contents;
    expect(beforeSwirl).toMatchObject({ kind: "liquid", volumeMl: 50 });
    expect(beforeSwirl.kind === "liquid" ? beforeSwirl.sediment : undefined).toMatchObject({
      style: resolveSolidStyle({ kind: "mixture", label: "", solutes: [], contamination: [], wetState: "wet", visualState: "dissolving-solid" }),
      restMm: equipment3dEntry("volumetric-flask")!.solidRest!.centreMm,
    });
    const afterSwirl = flaskIn(playTo("fill-water-below-mark")).contents;
    expect(afterSwirl).toMatchObject({ kind: "liquid", volumeMl: 50 });
    expect(afterSwirl.kind === "liquid" ? afterSwirl.sediment : "none").toBeUndefined();
  });
});
