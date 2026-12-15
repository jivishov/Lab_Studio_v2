import { describe, expect, it } from "vitest";
import { resolveLiquidStyle } from "../../equipment/liquidRendering/styles";
import { resolveSolidStyle } from "../../equipment/solidRendering";
import { getInitialEquipment, performRuntimeAction } from "../../runtime";
import { playTo } from "../check/autoPlay";
import { buildShippedExperiment, shippedModelAnswers } from "../check/shipped";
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
