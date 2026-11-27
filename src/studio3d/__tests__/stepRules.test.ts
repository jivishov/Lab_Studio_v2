import { describe, expect, it } from "vitest";
import type { ActionDefinition, ProcessNode, RuntimeState } from "../../domain/types";
import { stationLabel, stepFlow } from "../player/stepRules";

describe("stepRules keeps ProcessSidebar's wording", () => {
  it("labels an optional target by the step's station, as stationLabel does in 2D", () => {
    expect(stationLabel(undefined)).toBe("No target required");
    expect(stationLabel("shelf")).toBe("Equipment shelf");
    expect(stationLabel("workbench")).toBe("Workbench");
    expect(stationLabel("volumetric-flask")).toBe("Volumetric flask");
    expect(stationLabel("not-a-definition")).toBe("not-a-definition");
  });
});

describe("the step card's timed-series control (S19, the temperature-and-time pack)", () => {
  const action = { id: "record-series", verb: "record", label: "Record the gas volumes", parameters: {}, prerequisites: [] } as unknown as ActionDefinition;
  const node = { id: "record-series-node", actionId: "record-series" } as unknown as ProcessNode;
  const stateWith = (completedNodes: string[]) => ({ completedNodes, measurements: [], dataSeries: [], notebook: [], calculations: [],
    attemptHistory: [], equipmentInstances: [] }) as unknown as RuntimeState;
  const flow = (completedNodes: string[]) => stepFlow({ state: stateWith(completedNodes), node, action,
    interaction: { type: "recordTimeSeries", accessibleLabel: "Record the gas volumes" }, inputValue: "", showGuidance: true });

  it("offers Record the readings until the step is done, and never the bench's Confirm", () => {
    expect([flow([]).canRecordTimeSeries, flow([]).canConfirm]).toEqual([true, false]);
    expect(flow(["record-series-node"]).canRecordTimeSeries).toBe(false);
  });
});

describe("the temperature-change part's card steps (fidelity review, Low, 2026-11-27)", () => {
  const stateWith = (completedNodes: string[]) => ({ completedNodes, measurements: [], dataSeries: [], notebook: [], calculations: [],
    attemptHistory: [], equipmentInstances: [] }) as unknown as RuntimeState;
  const flowFor = (id: string, parameters: Record<string, unknown>, completedNodes: string[] = []) => stepFlow({
    state: stateWith(completedNodes), node: { id: `${id}-node`, actionId: id } as unknown as ProcessNode,
    action: { id, verb: "observe", label: id, parameters, prerequisites: [] } as unknown as ActionDefinition,
    interaction: { type: "recordNotebook", accessibleLabel: id }, inputValue: "", showGuidance: true });

  it("lets the student set the stirrer and read the extreme from the card, until the step is done", () => {
    const stir = { controlType: "stirrer", targetInstanceId: "hot-plate-stirrer-1", stirLevel: 3, splashThreshold: 7 };
    const extreme = { sourceInstanceId: "calorimeter-1", targetInstanceId: "probe-thermometer-1", temperatureEvidenceKind: "highest" };
    expect(flowFor("stir", stir).canRecordObservation).toBe(true);
    expect(flowFor("stir-off", { ...stir, stirLevel: 0 }).canRecordObservation).toBe(true);
    expect(flowFor("read-extreme", extreme).canRecordObservation).toBe(true);
    expect(flowFor("stir", stir, ["stir-node"]).canRecordObservation).toBe(false);
    // An observe step with nothing the runtime can do from its parameters still leaves the button off.
    expect(flowFor("look", { targetInstanceId: "calorimeter-1" }).canRecordObservation).toBe(false);
  });
});
