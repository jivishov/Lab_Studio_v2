import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveLiquidStyle } from "../../equipment/liquidRendering/styles";
import { resolveSolidStyle } from "../../equipment/solidRendering";
import { getInitialEquipment, performRuntimeAction } from "../../runtime";
import { autoPlay, playTo } from "../check/autoPlay";
import { buildShippedExperiment, shippedModelAnswers } from "../check/shipped";
import { v1EquipmentCatalog } from "../../equipment/catalog";
import { studio3dEquipmentCatalog } from "../equipment3d/catalogue3d";
import { readPublic } from "./support/publicFiles";

/**
 * The shared-code additions Emil approved on 2026-12-15, as the shipped 3D experiments use them. The runtime's own
 * behaviour, and that it is unchanged without the new settings, is tested in `src/runtime/__tests__`.
 */
const built = async (id: string) => {
  const result = await buildShippedExperiment(readPublic, id);
  if (!result.ok) throw new Error(result.diagnostics[0]?.message);
  return { lab: result.built.lab, answers: (await shippedModelAnswers(readPublic))[id] ?? {} };
};

describe("F7: the molar volume's final gas reading is held to the recorded table", () => {
  it("refuses a misread and accepts the table's last volume", async () => {
    const { lab, answers } = await built("molar-volume-of-hydrogen");
    const read = lab.actions.find((action) => action.parameters.sourceDataSeriesId !== undefined)!;
    expect(read.parameters.tolerance).toBe(0.5);
    const before = playTo(lab, { actionId: read.id }, { answers });
    const series = before.dataSeries.find((entry) => entry.id === read.parameters.sourceDataSeriesId)!;
    const last = series.points.at(-1)!.y;
    expect(last).toBe(40);

    const misread = performRuntimeAction(lab, before, { actionId: read.id, verb: "record", value: last + 1 });
    expect(misread.measurements.some((measurement) => measurement.id === read.parameters.measurementId)).toBe(false);
    expect(misread.feedbackQueue.at(-1)?.severity).toBe("error");

    const right = performRuntimeAction(lab, before, { actionId: read.id, verb: "record", value: last });
    expect(right.measurements.find((measurement) => measurement.id === read.parameters.measurementId)?.value).toBe(last);
  }, 60_000);
});

describe("the heated-residue settings: Heat a Solid to Constant Mass records what the heating leaves", () => {
  const heatedCrucible = async (id: string) => {
    const { lab, answers } = await built(id);
    const heat = lab.actions.find((action) => action.parameters.residueSoluteId !== undefined)!;
    const before = playTo(lab, { actionId: heat.id }, { answers });
    const after = performRuntimeAction(lab, before, { actionId: heat.id, verb: "heat" });
    return after.equipmentInstances.find((instance) => instance.id === heat.parameters.crucibleInstanceId)!.contents;
  };

  it("the hydrate leaves anhydrous copper(II) sulfate alone", async () => {
    const contents = await heatedCrucible("percent-water-in-a-hydrate");
    expect(contents.solutes).toEqual([{ id: "copper-sulfate", label: "Copper(II) sulfate", amount: 1.2785, unit: "g" }]);
    expect(contents.label).toBe("Anhydrous copper(II) sulfate");
  }, 60_000);

  it("sodium hydrogen carbonate leaves sodium carbonate alone, under the label that does not give the answer away", async () => {
    const contents = await heatedCrucible("heating-sodium-hydrogen-carbonate");
    expect(contents.solutes).toEqual([{ id: "sodium-carbonate", label: "Sodium carbonate", amount: 1.2617, unit: "g" }]);
    expect(contents.label).toBe("White solid left after heating");
  }, 60_000);
});

describe("G11: the shared registry's blue crystalline solid and ice-water bath", () => {
  it("the hydrate draws blue until it is heated, and near white after", async () => {
    const { lab, answers } = await built("percent-water-in-a-hydrate");
    const vial = getInitialEquipment(lab).find((instance) => instance.contents.label === "Copper(II) sulfate pentahydrate")!;
    expect(vial.contents.visualState).toBe("blue-crystalline-solid");
    expect(resolveSolidStyle(vial.contents).fill).toBe("rgba(34, 132, 198, 0.95)");

    const heat = lab.actions.find((action) => action.parameters.residueSoluteId !== undefined)!;
    const before = playTo(lab, { actionId: heat.id }, { answers });
    const crucible = (state: typeof before) =>
      state.equipmentInstances.find((instance) => instance.id === heat.parameters.crucibleInstanceId)!.contents;
    expect(crucible(before).visualState).toBe("blue-crystalline-solid");
    const after = performRuntimeAction(lab, before, { actionId: heat.id, verb: "heat" });
    expect(crucible(after).visualState).toBe("heated-residue");
  }, 60_000);

  it("the Le Chatelier ice-water bath draws paler than the hot bath", async () => {
    const { lab } = await built("le-chatelier-cobalt-chloride");
    const benches = getInitialEquipment(lab);
    const ice = benches.find((instance) => instance.id === "ice-water-bath")!;
    const hot = benches.find((instance) => instance.id === "hot-water-bath")!;
    expect(ice.contents.visualState).toBe("ice-water-bath");
    expect(hot.contents.visualState).toBe("clear-liquid");
    expect(resolveLiquidStyle(ice.contents).fill).toBe("rgba(232, 250, 255, 0.46)");
    expect(resolveLiquidStyle(ice.contents).fill).not.toBe(resolveLiquidStyle(hot.contents).fill);
  }, 60_000);
});

describe("G4: the enthalpy of neutralization pours its base in to react", () => {
  it("starts the calorimeter's curve from the acid's temperature when the base goes in, and marks ΔH from the student's heat", async () => {
    // Emil's answers of 2026-12-24, item 3: Mix Two Solutions in a Calorimeter's second pour carries
    // `thermalResponseMode` "reaction", approved on 2026-12-15.
    const { lab, answers } = await built("enthalpy-of-neutralization");
    const pour = lab.actions.find((action) => action.parameters.thermalResponseMode === "reaction")!;
    expect(pour.id).toBe("neutralize--pour-second");
    // The verifiers' C3 of 2026-12-25: the base is measured in a cylinder of its own, never the acid's unrinsed one.
    const measured = (id: string) => lab.actions.find((action) => action.id === id)!.parameters.targetInstanceId;
    expect([measured("neutralize--measure-first"), measured("neutralize--measure-second"), pour.parameters.sourceInstanceId])
      .toEqual(["graduated-cylinder-1", "graduated-cylinder-2", "graduated-cylinder-2"]);
    const before = playTo(lab, { actionId: pour.id }, { answers });
    const cup = (state: typeof before) => state.equipmentInstances.find((instance) => instance.id === "calorimeter-1")!.contents;
    expect([cup(before).volumeMl, cup(before).temperatureC]).toEqual([50, 20]);
    const after = performRuntimeAction(lab, before, { actionId: pour.id, verb: "transfer" });
    const curve = after.dataSeries.find((series) => series.id === pour.parameters.dataSeriesId)!;
    expect(curve.metadata?.initialTemperatureC).toBe(20);
    expect(Math.max(...curve.points.map((point) => point.y))).toBe(26.3);
    expect(cup(after).volumeMl).toBe(100);
    expect(cup(after).temperatureC).toBe(curve.points.at(-1)!.y);

    const end = autoPlay(lab, { answers }).state;
    const value = (id: string) => end.calculations.find((calculation) => calculation.id === id)?.value;
    expect(value("neutralize--temperature-change")).toBeCloseTo(6.3, 6);
    // ΔH = −(the heat) ÷ 0.0500 mol ÷ 1000: the cup's heat capacity as the calibration found it, the 100 g of solution.
    expect(value("enthalpy--calculated-result")).toBeCloseTo(-value("neutralize--reaction-heat")! / 50, 6);
    expect(value("enthalpy--calculated-result")).toBeCloseTo(-55.69, 2);
  }, 60_000);
});

describe("the pH paper atom (Emil, 2026-12-24): each form of the screen reads the solution its beaker starts with", () => {
  // The verifiers' S1, S3 and C2 of 2026-12-25: the strip shows the model's pH for one of its solutions, so which one
  // and what the beaker starts holding are fixed together in each form, and neither is a teacher's setting.
  it.each([
    ["ph-paper-screen-3d", "analyte", "Unknown acid", 3],
    ["ph-paper-screen-titrant-3d", "titrant", "0.100 M sodium hydroxide", 13],
  ])("%s dips into the %s, labelled %s, and reads %i", async (id, solution, label, reading) => {
    const part = (await readPublic("techniques-3d", `${id}.json`)) as Parameters<typeof autoPlay>[0] & {
      composition?: { configurationSlots?: unknown[] };
    };
    expect(part.composition?.configurationSlots ?? []).toEqual([]);
    const dip = part.actions.find((action) => action.parameters.benchOperation === "dip-ph-paper")!;
    expect(dip.parameters.phModelSolution).toBe(solution);
    const beaker = getInitialEquipment(part).find((instance) => instance.id === dip.parameters.vesselInstanceId)!;
    expect(beaker.contents.label).toBe(label);
    const end = autoPlay(part);
    expect(end.completes).toBe(true);
    expect(end.state.apparatusStates?.[String(dip.parameters.sourceInstanceId)]).toEqual({ phPaperReading: reading, phPaperDippedIn: beaker.id });
  });

  it("puts no strip on a bench with the dispenser, whose lid's older chart shows pH 9 blue, not the strip's blue-green", () => {
    // The verifiers' C4 of 2026-12-25: the dispenser's lid (`tools/blender/equipment/ph_paper.py`) prints six swatches
    // in the viewer's nearest colours, made before `src/domain/universalIndicator.ts`; until a model package remakes
    // them from that chart, no shipped bench shows both charts.
    const root = join(process.cwd(), "public");
    const kinds = (value: unknown, found = new Set<string>()): Set<string> => {
      if (Array.isArray(value)) value.forEach((entry) => kinds(entry, found));
      else if (value && typeof value === "object") {
        for (const [key, entry] of Object.entries(value)) {
          if (key === "definitionId" && typeof entry === "string") found.add(entry);
          else kinds(entry, found);
        }
      }
      return found;
    };
    const both = ["techniques-3d", "labs-3d"].flatMap((folder) => readdirSync(join(root, folder))
      .filter((file) => file.endsWith(".json"))
      .filter((file) => {
        const found = kinds(JSON.parse(readFileSync(join(root, folder, file), "utf8")));
        return found.has("ph-paper") && found.has("ph-paper-strip");
      })
      .map((file) => `${folder}/${file}`));
    expect(both).toEqual([]);
  });

  it("offers the strip in the 3D Studio's equipment lists, though the catalogue 2D lists leaves it out", () => {
    // The verifiers' S2 of 2026-12-25: the strip is kept out of `v1EquipmentCatalog`, which the 2D Teacher Studio and
    // the Studio assistant list (`src/runtime/__tests__/phPaperScreen.test.ts` holds that list to its state before the
    // strip). The 3D Studio's library and its "Add equipment" list read every kind, the strip last.
    const ids = studio3dEquipmentCatalog.map((definition) => definition.id);
    expect(v1EquipmentCatalog.some((definition) => definition.id === "ph-paper-strip")).toBe(false);
    expect(ids).toEqual([...v1EquipmentCatalog.map((definition) => definition.id), "ph-paper-strip"]);
  });
});
