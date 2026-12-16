/**
 * A value read off a recorded series, held to the series (Lab Studio 3D fidelity review F7, approved by Emil on
 * 2026-12-15). A `record` step that names the series it is read from (`sourceDataSeriesId`) and a `tolerance` refuses
 * a typed value farther than the tolerance from the series' last point. A step without the tolerance records whatever
 * is typed, as every `record` step did before.
 *
 * Each fixture holds exactly the steps its test performs, in order, because `performRuntimeAction` refuses a step that
 * is not the current one.
 */
import { describe, expect, it } from "vitest";
import type { ActionDefinition, GasSyringeKineticsModel, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { createRuntimeState, performRuntimeAction } from "../index";

const MODEL: GasSyringeKineticsModel = {
  id: "fixture-gas-model",
  type: "gasSyringe",
  timepointsS: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45],
  baseMaxVolumeMl: 70.9,
  baseRateConstant: 0.055,
  readingStepMl: 1,
  defaultVariable: "acidConcentration",
  controlled: { acidVolumeMl: 50, marbleMassG: 0.29, acidConcentrationM: 4, chipSize: "medium", temperatureC: 25 },
  conditions: [{ id: "guided", label: "Guided", variable: "acidConcentration", acidConcentrationM: 4, chipSize: "medium", temperatureC: 25, rateFactor: 1 }],
};

const step = (id: string, parameters: ActionDefinition["parameters"]): ActionDefinition => ({
  id,
  verb: "record",
  label: id,
  parameters,
  prerequisites: [],
  stateChanges: [],
  invalidCases: [],
  feedback: { success: `${id} ok`, invalid: `${id} invalid` },
  evidence: ["record"],
});

const RECORD_SERIES = step("record-series", {
  kineticsModelId: MODEL.id,
  conditionId: "guided",
  dataSeriesId: "gas-series",
  label: "Gas volumes",
  xUnit: "s",
  yUnit: "mL",
});

const readFinalVolume = (extra: ActionDefinition["parameters"]) => step("read-final-volume", {
  measurementId: "final-gas-volume",
  sourceDataSeriesId: "gas-series",
  label: "Final gas volume",
  unit: "mL",
  ...extra,
});

const technique = (read: ActionDefinition): TechniqueDefinition => ({
  id: "series-reading-fixture",
  title: "Series reading fixture",
  learningGoal: "Read the last volume off a recorded table.",
  requiredEquipment: [],
  initialState: { equipment: [] },
  kineticsModels: [MODEL],
  actions: [RECORD_SERIES, read],
  process: {
    startNodeId: "record-series-node",
    nodes: [RECORD_SERIES, read].map((action) => ({
      id: `${action.id}-node`,
      type: "action" as const,
      title: action.id,
      description: action.id,
      actionId: action.id,
      config: {},
      validation: [],
      hints: [],
      feedback: { success: "ok", retry: "retry" },
    })),
    edges: [{ from: "record-series-node", to: "read-final-volume-node", label: "Next", condition: { type: "validationPassed" } }],
  },
  successCriteria: [],
  commonMistakes: [],
  resetBehavior: "resetTechnique",
  metadata: { version: "1.0.0", author: "fixture", updatedAt: "2026-12-15T00:00:00.000Z", tags: [] },
});

const recorded = (definition: TechniqueDefinition): RuntimeState =>
  performRuntimeAction(definition, createRuntimeState(definition), { actionId: "record-series", verb: "record" });

const lastVolume = (state: RuntimeState) => state.dataSeries.find((series) => series.id === "gas-series")!.points.at(-1)!.y;

const read = (definition: TechniqueDefinition, state: RuntimeState, value: number) =>
  performRuntimeAction(definition, state, { actionId: "read-final-volume", verb: "record", value });

const finalVolume = (state: RuntimeState) => state.measurements.find((measurement) => measurement.id === "final-gas-volume");

describe("a record step held to the series it is read from", () => {
  const held = technique(readFinalVolume({ tolerance: 0.5 }));

  it("validates", () => {
    expect(validateTechniqueDefinition(held).errors).toEqual([]);
  });

  it("records a value within the tolerance of the series' last point, the edge included", () => {
    const before = recorded(held);
    const last = lastVolume(before);
    for (const value of [last, last + 0.5, last - 0.5]) {
      const after = read(held, before, value);
      expect(finalVolume(after)?.value).toBe(value);
      expect(after.completedNodes).toContain("read-final-volume-node");
    }
  });

  it("refuses a value farther than the tolerance, with the runtime's usual feedback, and records nothing", () => {
    const before = recorded(held);
    const after = read(held, before, lastVolume(before) + 1);
    expect(finalVolume(after)).toBeUndefined();
    expect(after.completedNodes).not.toContain("read-final-volume-node");
    const refusal = after.feedbackQueue.at(-1);
    expect(refusal?.severity).toBe("error");
    expect(refusal?.message).toBe(`${lastVolume(before) + 1} is not the last value in the table "Gas volumes".`);
  });
});

describe("without the tolerance, nothing changes", () => {
  const free = technique(readFinalVolume({}));

  it("records any typed value, as before", () => {
    const before = recorded(free);
    const value = lastVolume(before) + 10;
    const after = read(free, before, value);
    expect(finalVolume(after)?.value).toBe(value);
    expect(after.completedNodes).toContain("read-final-volume-node");
  });
});

describe("the validation of the pair", () => {
  it("refuses a negative tolerance and a series no step records", () => {
    const errors = validateTechniqueDefinition(technique(readFinalVolume({ tolerance: -1, sourceDataSeriesId: "no-such-series" }))).errors;
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining("parameters.sourceDataSeriesId must reference an authored data series"),
      expect.stringContaining("parameters.tolerance must be a non-negative number"),
    ]));
  });

  it("leaves a series name without a tolerance unchecked, as before", () => {
    expect(validateTechniqueDefinition(technique(readFinalVolume({ sourceDataSeriesId: "no-such-series" }))).errors).toEqual([]);
  });
});
