import { describe, expect, it } from "vitest";
import { performRuntimeAction } from "../../runtime";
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
