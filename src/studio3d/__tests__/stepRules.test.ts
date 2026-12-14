import { describe, expect, it } from "vitest";
import type { ActionDefinition, ProcessNode, RuntimeState } from "../../domain/types";
import { parksAfterPour, stationLabel, stepFlow } from "../player/stepRules";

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

describe("the source a pour sets down afterwards (seated pour location, 2026-11-29)", () => {
  const flask = (location: string) => ({ id: "titration-flask-1", definitionId: "erlenmeyer-flask-250ml", label: "Flask", location });
  const seat = { id: "seat-1", parentInstanceId: "ring-stand-1", childInstanceId: "titration-flask-1", zoneId: "ring-stand-burette-receiver",
    relationType: "receiving", renderMode: "independent" };
  const stateWith = (location: string, attachments: unknown[]) =>
    ({ equipmentInstances: [flask(location)], attachments }) as unknown as Pick<RuntimeState, "equipmentInstances" | "attachments">;

  it("leaves a vessel still held in its seat where it is, even when a pour into it left it reading \"workbench\"", () => {
    expect(parksAfterPour(stateWith("workbench", [seat]), "titration-flask-1")).toBe(false);
  });

  it("sets down a vessel that stands free on the bench", () => {
    expect(parksAfterPour(stateWith("workbench", []), "titration-flask-1")).toBe(true);
  });

  it("leaves a vessel in a snap zone where it is", () => {
    expect(parksAfterPour(stateWith("snapZone", [seat]), "titration-flask-1")).toBe(false);
    expect(parksAfterPour(stateWith("snapZone", []), "titration-flask-1")).toBe(false);
  });
});

describe("the step card's Source and Target in guided mode (S12 friction 9, 2026-12-14)", () => {
  // The sulfate experiment's "Pour the filtrate from the flask into the barium waste": the card named the kinds
  // ("250 mL Erlenmeyer flask", "Waste beaker") where the Bench list named the items ("Receiving flask", "Barium waste").
  const item = (id: string, definitionId: string, label: string) => ({ id, definitionId, label, location: "workbench", contents: {} });
  const state = { completedNodes: [], measurements: [], dataSeries: [], notebook: [], calculations: [], attemptHistory: [], equipmentInstances: [
    item("erlenmeyer-flask-250ml-1", "erlenmeyer-flask-250ml", "Receiving flask"),
    item("beaker-250ml-1", "beaker-250ml", "Rinse beaker"),
    item("beaker-250ml-2", "beaker-250ml", "Barium waste"),
  ] } as unknown as RuntimeState;
  const node = { id: "pour-waste-node", actionId: "pour-waste" } as unknown as ProcessNode;
  const flowFor = (parameters: Record<string, unknown>, showGuidance = true) => stepFlow({ state, node,
    action: { id: "pour-waste", verb: "pour", label: "Pour the filtrate into the barium waste", parameters, prerequisites: [] } as unknown as ActionDefinition,
    interaction: { type: "pourInto", accessibleLabel: "Pour", sourceDefinitionId: "erlenmeyer-flask-250ml", targetDefinitionId: "beaker-250ml" },
    inputValue: "", showGuidance });

  it("names the item the step names, and the only one of its kind, by its bench label", () => {
    const flow = flowFor({ targetInstanceId: "beaker-250ml-2" });
    expect(flow.source).toMatchObject({ definitionId: "erlenmeyer-flask-250ml", label: "Receiving flask", missing: false });
    expect(flow.target).toMatchObject({ definitionId: "beaker-250ml", instanceId: "beaker-250ml-2", label: "Barium waste", missing: false });
  });

  it("names the kind when several could do and the step names none, and says nothing of either in assessment mode", () => {
    expect(flowFor({}).target.label).toBe("250 mL beaker");
    expect(flowFor({ targetInstanceId: "beaker-250ml-2" }, false).target.label).toBe("Choose…");
  });
});
