import { describe, expect, it } from "vitest";
import { configurationSlots } from "../../data/techniqueConfiguration";
import { fallbackSlotLabel, hasExplicitSlotLabel } from "../copy/slotLabels";
import { readTechnique } from "./support/publicFiles";

describe("teacher-facing slot labels (decision U10)", () => {
  it.each(["weighing", "measuring-volume", "making-solution", "dilution", "transmittance-dilution"])(
    "labels every %s slot explicitly",
    (id) => {
      for (const slot of configurationSlots(readTechnique(id))) {
        expect(hasExplicitSlotLabel(slot.id), slot.id).toBe(true);
      }
    },
  );

  it("falls back to a readable label with the unit from the id", () => {
    expect(fallbackSlotLabel("rinseVolumeMl")).toEqual({ label: "Rinse volume", unit: "mL" });
    expect(fallbackSlotLabel("dryMassMeasurementId")).toEqual({ label: "Dry mass record name" });
  });
});
