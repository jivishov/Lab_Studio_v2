/**
 * A liquid poured into a calorimeter to react (Lab Studio 3D gap G4, approved by Emil on 2026-12-15). With
 * `thermalResponseMode: "reaction"` on the pour, the runtime averages the two liquids' temperatures as before, then
 * makes the calorimeter's temperature curve from that average, with the same function and settings as a tipped-in
 * solid's (`thermalResponseMode: "dissolution"`), and leaves the cup at the curve's last temperature. A pour without
 * the setting only averages, as every pour did before. The curve-writing lines are one helper both modes call.
 */
import { describe, expect, it } from "vitest";
import { emptyContents } from "../../domain/types";
import type { ActionDefinition, ContentState, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { generateTemperatureResponse } from "../calculations";
import { createRuntimeState, performRuntimeAction } from "../index";

const solution = (label: string, soluteId: string, temperatureC: number): ContentState => ({
  ...emptyContents(),
  kind: "solution",
  label,
  volumeMl: 50,
  solutes: [{ id: soluteId, label, amount: 0.05, unit: "mol" }],
  concentration: { value: 1, unit: "M" },
  temperatureC,
  wetState: "wet",
  visualState: "clear-liquid",
});

const CURVE = {
  dataSeriesId: "reaction-curve",
  dataSeriesLabel: "Temperature, neutralization",
  idealPeakTemperatureC: 26.3,
  responseSeed: 7,
  durationS: 120,
  sampleEveryS: 1,
  lagSeconds: 8,
  peakTimeS: 24,
  coolingTimeConstantS: 100,
  noiseAmplitudeC: 0.05,
  precisionC: 0.1,
};

const pour = (extra: ActionDefinition["parameters"]): ActionDefinition => ({
  id: "pour-base",
  verb: "transfer",
  label: "Pour the base into the calorimeter",
  parameters: {
    sourceDefinitionId: "graduated-cylinder",
    sourceInstanceId: "cylinder-1",
    targetDefinitionId: "foam-cup-calorimeter",
    targetInstanceId: "cup-1",
    volumeMl: 50,
    ...extra,
  },
  prerequisites: [],
  stateChanges: [],
  invalidCases: [],
  feedback: { success: "The base is in.", invalid: "The base is not in." },
  evidence: ["transfer"],
});

const technique = (action: ActionDefinition, baseTemperatureC = 20): TechniqueDefinition => ({
  id: "reaction-pour-fixture",
  title: "Reaction pour fixture",
  learningGoal: "Pour a base into an acid in a calorimeter.",
  requiredEquipment: ["foam-cup-calorimeter", "graduated-cylinder"],
  initialState: {
    equipment: [
      { id: "cup-1", definitionId: "foam-cup-calorimeter", label: "Calorimeter", location: "workbench",
        contents: solution("Hydrochloric acid", "hydrochloric-acid", 20) },
      { id: "cylinder-1", definitionId: "graduated-cylinder", label: "Cylinder", location: "workbench",
        contents: solution("Sodium hydroxide", "sodium-hydroxide", baseTemperatureC) },
    ],
  },
  actions: [action],
  process: {
    startNodeId: "pour-base-node",
    nodes: [{
      id: "pour-base-node", type: "action", title: "Pour", description: "Pour", actionId: "pour-base",
      config: {}, validation: [], hints: [], feedback: { success: "ok", retry: "retry" },
    }],
    edges: [],
  },
  successCriteria: [],
  commonMistakes: [],
  resetBehavior: "resetTechnique",
  metadata: { version: "1.0.0", author: "fixture", updatedAt: "2026-12-15T00:00:00.000Z", tags: [] },
});

const poured = (definition: TechniqueDefinition): RuntimeState =>
  performRuntimeAction(definition, createRuntimeState(definition), { actionId: "pour-base", verb: "transfer" });

const cup = (state: RuntimeState) => state.equipmentInstances.find((instance) => instance.id === "cup-1")!;

describe("a pour with thermalResponseMode \"reaction\"", () => {
  it("makes the calorimeter's curve from the averaged temperature and leaves the cup at its last point", () => {
    const state = poured(technique(pour({ thermalResponseMode: "reaction", ...CURVE })));
    const series = state.dataSeries.find((entry) => entry.id === "reaction-curve");
    expect(series).toBeDefined();
    const expected = generateTemperatureResponse(20, 26.3, 7, {
      durationS: 120, sampleEveryS: 1, lagSeconds: 8, peakTimeS: 24, coolingTimeConstantS: 100, noiseAmplitudeC: 0.05, precisionC: 0.1,
    });
    expect(series).toMatchObject({
      label: "Temperature, neutralization",
      xUnit: "s",
      yUnit: "°C",
      points: expected,
      sourceActionId: "pour-base",
      nodeId: "pour-base-node",
      metadata: { equipmentInstanceId: "cup-1", initialTemperatureC: 20 },
    });
    expect(Math.max(...series!.points.map((point) => point.y))).toBeGreaterThan(25);
    expect(cup(state).contents.temperatureC).toBe(expected.at(-1)!.y);
    expect(cup(state).contents.volumeMl).toBe(100);
    expect(state.completedNodes).toContain("pour-base-node");
  });

  it("starts the curve from the two liquids' average when they differ", () => {
    const state = poured(technique(pour({ thermalResponseMode: "reaction", ...CURVE }), 22));
    expect(state.dataSeries.find((entry) => entry.id === "reaction-curve")?.metadata?.initialTemperatureC).toBeCloseTo(21, 10);
  });

  it("is refused, with nothing poured, when the curve has no peak to head for", () => {
    const { idealPeakTemperatureC: _peak, ...withoutPeak } = CURVE;
    const state = poured(technique(pour({ thermalResponseMode: "reaction", ...withoutPeak })));
    expect(state.feedbackQueue.at(-1)?.severity).toBe("error");
    expect(cup(state).contents.volumeMl).toBe(50);
    expect(state.dataSeries).toEqual([]);
  });
});

describe("a pour without the setting", () => {
  it("only averages the two temperatures and writes no curve, as before, even with the curve's settings present", () => {
    const state = poured(technique(pour({ ...CURVE }), 22));
    expect(state.dataSeries).toEqual([]);
    expect(cup(state).contents.temperatureC).toBeCloseTo(21, 10);
    expect(cup(state).contents.volumeMl).toBe(100);
  });
});
