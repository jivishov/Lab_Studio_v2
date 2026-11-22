import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { runtimeToScene } from "../adapters/runtimeToScene";
import { playTo as playToStep } from "../check/autoPlay";
import { usePlayer3D } from "../player/usePlayer3D";

/**
 * Dissolve a Solid on the 3D bench (C19, decided 2026-11-22): the weighed solid lies under the water in the beaker until
 * the student stirs it with the rod standing there, by the step card's Stir or a click on the beaker. Then the rod
 * stirs, and the beaker is drawn as it was until near the end of the stir, then as a clear solution.
 */
const technique = applyTechniqueConfiguration(
  JSON.parse(readFileSync(join(process.cwd(), "public", "techniques-3d", "dissolving-practice.json"), "utf8")) as TechniqueDefinition,
  // The sheet's defaults (scripts/practice3d/parts/dissolving.mjs).
  { soluteMassG: "2.037", soluteId: "sodium-carbonate", solventVolumeMl: "20", solutionObservation: "Clear, with no solid left" },
);
const BEAKER = "beaker-250ml-1";

/** The state just before a step; a rinse is three squirts, which the player sends until it is done. */
const playTo = (stopBefore: string): RuntimeState => playToStep(technique, { actionId: stopBefore });
const benchItem = (state: RuntimeState, id: string) => runtimeToScene(state, technique).bench.find((item) => item.instanceId === id)!;
const heldIn = (state: RuntimeState, id: string) => state.equipmentInstances.find((item) => item.id === id)!.contents;

describe("Dissolve a Solid's stir on the 3D bench", () => {
  it("shows the solid lying under the water, the rod standing in the beaker, until it is stirred", () => {
    const state = playTo("stir-to-dissolve");
    const contents = benchItem(state, BEAKER).contents;
    expect(contents).toMatchObject({ kind: "liquid" });
    expect(contents.kind === "liquid" ? contents.sediment : undefined).toBeDefined();
    expect(benchItem(state, "stirring-rod-1").placement)
      .toMatchObject({ kind: "seated", parentInstanceId: BEAKER, zoneId: "beaker-250ml-stirring-rod-rest" });
  });

  it("stirs with the rod when the step is done, and draws the solid dissolving into a clear solution", () => {
    const start = playTo("stir-to-dissolve");
    const { result } = renderHook(() => usePlayer3D(technique, "guided", undefined, { state: start }));
    expect(result.current.runtime.expectedAction?.id).toBe("stir-to-dissolve");
    act(() => { result.current.recordEvidence(); });

    // The runtime has dissolved the sodium carbonate in the beaker, its mass kept.
    const after = heldIn(result.current.runtime.state, BEAKER);
    expect(after.kind).toBe("solution");
    expect(after.solutes).toContainEqual(expect.objectContaining({ id: "sodium-carbonate", amount: 2.037, unit: "g" }));
    expect(result.current.runtime.state.completedNodes).toContain("stir-to-dissolve-node");

    // The bench stirs with the rod, with no clock, the beaker's contents drawn changing from the solid under the water
    // to the clear solution.
    const run = result.current.benchOpRun;
    expect(run).toMatchObject({ operation: "stir", vesselId: BEAKER, label: "Stirring", dissolves: true });
    expect(run?.clockSeconds).toBeUndefined();
    expect(run?.before.kind === "liquid" ? run.before.sediment : undefined).toBeDefined();
    expect(run?.after).toMatchObject({ kind: "liquid" });
    expect(run?.after.kind === "liquid" ? run.after.sediment : "none").toBeUndefined();
  });

  it("refuses the stir when the beaker holds none of the solid the step names", () => {
    const start = playTo("stir-to-dissolve");
    const other = applyTechniqueConfiguration(
      JSON.parse(readFileSync(join(process.cwd(), "public", "techniques-3d", "dissolving-practice.json"), "utf8")) as TechniqueDefinition,
      { soluteMassG: "2.037", soluteId: "calcium-chloride", solventVolumeMl: "20", solutionObservation: "Clear, with no solid left" },
    );
    const { result } = renderHook(() => usePlayer3D(other, "guided", undefined, { state: start }));
    act(() => { result.current.recordEvidence(); });
    expect(result.current.runtime.state.completedNodes).not.toContain("stir-to-dissolve-node");
    expect(heldIn(result.current.runtime.state, BEAKER).solutes).not.toContainEqual(expect.objectContaining({ id: "calcium-chloride" }));
    expect(result.current.benchOpRun).toBeUndefined();
  });
});
