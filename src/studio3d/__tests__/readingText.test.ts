import { describe, expect, it } from "vitest";
import type { ActionDefinition } from "../../domain/types";
import { formatEvidenceValue } from "../../player/evidenceFormatting";
import { measurementPlaces, placesOfStep, readingText, recordedPlaces } from "../player/readingText";

/**
 * The 3D notebook keeps the places a reading was taken to (the fidelity review of S00-S20, H5). The shipped sulfate
 * experiment weighs on the analytical balance to 0.0001 g: 30.5651 g, 30.0000 g and 0.5530 g leave 0.0121 g of barium
 * sulfate, which is 249.01 mg/L; at the 2D player's 0.001 g the notebook gave 0.012 g, and 246.95 mg/L, outside the
 * ±0.5 mg/L the answer is marked to (C3D_S12_MILESTONE_B_EVIDENCE.md).
 */

const weigh = {
  id: "s--weigh-paper", verb: "weigh", label: "Read the paper's mass", prerequisites: [], stateChanges: [],
  parameters: { inputMode: "numeric", inputRole: "studentResponse", inputLabel: "Balance display (g)", inputStep: 0.0001, unit: "g" },
  mass: { source: "action-input", outputMeasurementId: "s--filter-paper-mass" },
} as unknown as ActionDefinition;
const record = {
  id: "s--record-paper-mass", verb: "record", label: "Record the paper's mass", prerequisites: [], stateChanges: [],
  parameters: { measurementId: "s--filter-paper-mass", label: "Filter paper mass", unit: "g", copyExistingMeasurementOnly: true },
} as unknown as ActionDefinition;
const source = {
  actions: [weigh, record],
  process: { nodes: [{ id: "s--weigh-paper-node", actionId: weigh.id }, { id: "s--record-paper-mass-node", actionId: record.id }] },
};

describe("3D reading text", () => {
  it("reads a step's resolution as decimal places", () => {
    expect([placesOfStep(0.0001), placesOfStep(0.001), placesOfStep(0.01), placesOfStep(0.1), placesOfStep(1)]).toEqual([4, 3, 2, 1, 0]);
    expect([placesOfStep(1e-7), placesOfStep(0), placesOfStep(-0.1), placesOfStep("0.1")]).toEqual([7, undefined, undefined, undefined]);
  });

  it("never shows fewer places than the reading was taken to, and otherwise reads as the 2D player does", () => {
    expect(readingText(30.5651, "g", 4)).toBe("30.5651 g");
    expect(readingText(30, "g", 4)).toBe("30.0000 g");
    expect(readingText(0.553, "g", 4)).toBe("0.5530 g");
    // A burette read to 0.01 mL keeps its second place.
    expect(readingText(20.35, "mL", 2)).toBe("20.35 mL");
    // Never fewer places than the 2D player shows, and the 2D text when no resolution is known.
    expect(readingText(0.053, "g", 3)).toBe(formatEvidenceValue(0.053, "g"));
    expect(readingText(30.5651, "g")).toBe(formatEvidenceValue(30.5651, "g"));
    // A unit the 2D player writes as it is takes the places too; one it writes in exponent form is left alone.
    expect(readingText(22, "°C", 1)).toBe("22.0 °C");
    expect(readingText(1e-7, "mol", 4)).toBe(formatEvidenceValue(1e-7, "mol"));
  });

  it("finds the places from the weighing that took the mass, also once a record step has copied it", () => {
    expect(measurementPlaces(source, { id: "s--filter-paper-mass", nodeId: "s--weigh-paper-node", unit: "g" })).toBe(4);
    expect(measurementPlaces(source, { id: "s--filter-paper-mass", nodeId: "s--record-paper-mass-node", unit: "g" })).toBe(4);
    // A step whose field has another unit sets nothing, nor does a measurement no step takes.
    expect(measurementPlaces(source, { id: "s--filter-paper-mass", nodeId: "s--weigh-paper-node", unit: "mg" })).toBeUndefined();
    expect(measurementPlaces(source, { id: "nothing-takes-this", unit: "g" })).toBeUndefined();
  });

  it("gives the sulfate masses the student needs, so the notebook's numbers make the right answer", () => {
    const shown = [30.5651, 30, 0.553].map((value) => Number.parseFloat(readingText(value, "g", 4)));
    const precipitate = shown[0] - shown[1] - shown[2];
    expect(precipitate).toBeCloseTo(0.0121, 9);
  });

  it("takes a results file's places from the number, to four at most", () => {
    expect([recordedPlaces(30.5651), recordedPlaces(30), recordedPlaces(20.35), recordedPlaces(0.1 + 0.2)]).toEqual([4, 0, 2, 1]);
    expect(recordedPlaces(12.3456789)).toBe(4);
    expect(readingText(30.5651, "g", recordedPlaces(30.5651))).toBe("30.5651 g");
    expect(readingText(30, "g", recordedPlaces(30))).toBe("30.000 g");
  });
});
