/**
 * The fourth formal pH-volume pairing, `curve-unknown-acid-strong-base` (Emil, 2026-12-25, option A of
 * `planning/2026-09-23_lab-studio-3d/plan/designs/gap-titration-curve-analysis.md`): Titration Curve Analysis's unknown
 * acid, so its Lab Studio 3D experiment can record an indicator-free pH curve with the 2D technique's own numbers. It is
 * an addition to `formalPhVolumeContexts` (`src/runtime/titrationProcedure.ts`): the three pairings already there take
 * and refuse exactly what they did, and no shipped 2D technique or lab names the new one.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import rawCurveTechnique from "../../../public/techniques/titration-curve-analysis.json";
import rawFormalTechnique from "../../../public/techniques/ph-volume-formal-titration-trial.json";
import { calculateAcidBasePh, findTitrationModel } from "../../domain/titrationModels";
import type { AcidBaseTitrationModel, TechniqueDefinition } from "../../domain/types";
import { createRuntimeState } from "../createRuntime";
import { executeTitrationStep } from "../titrationProcedure";

const PAIRING = "curve-unknown-acid-strong-base";
const REFUSED = "The bound chemistry model does not match the selected formal context identity, orientation, strength, or configured value.";

/** Titration Curve Analysis's model, read from the 2D technique as it ships. */
const curveModel = (rawCurveTechnique as unknown as TechniqueDefinition).titrationModels![0] as AcidBaseTitrationModel;

/** The shipped formal trial with Titration Curve Analysis's model added beside its three. */
const definition = (() => {
  const copy = structuredClone(rawFormalTechnique) as unknown as TechniqueDefinition;
  copy.titrationModels = [...(copy.titrationModels ?? []), structuredClone(curveModel)];
  return copy;
})();

/**
 * The formal trial's curve decision, set to a pairing and a model, with the shipped titration curves lab's settings
 * (25 mL aliquot, 0.1 to 5 mL additions, two changes of 0.12 pH or less, 6 mL past the steepest change, 1.2 times the
 * equivalence volume).
 */
const decision = (pairing: string, modelId: string) => {
  const decide = structuredClone(definition.actions.find((action) => action.parameters.titrationOperation === "decide-curve")!);
  Object.assign(decide.parameters, { formalContextId: pairing, formalContextModelId: modelId, indicatorPolicy: "indicator-free-formal",
    maximumIncrementMl: 5, maximumDeliveryMl: 50, stabilityDeltaPh: 0.12, stabilityConsecutiveReadings: 2, minimumPostSteepRegionMl: 6,
    minimumEquivalenceMultiple: 1.2 });
  return decide;
};

/** A trial at the last point's volume, with every point recorded. */
const stateAt = (decide: ReturnType<typeof decision>, points: Array<{ volumeMl: number; ph: number; color: string }>) => {
  const state = createRuntimeState(definition);
  state.titrationTrials = { [String(decide.parameters.trialReferenceId)]: { initial: 0, delivered: points.at(-1)!.volumeMl, aliquot: 25,
    revision: points.length, mixedRevision: points.length, observedRevision: points.length, recordedRevision: points.length, color: "clear",
    accepted: false, points: structuredClone(points), readingsRecorded: [String(decide.parameters.initialMeasurementId)], attempt: 1 } };
  return state;
};

/**
 * The first volume at which "Finish after stability review" is taken, adding 5 mL portions to a millilitre short of
 * equivalence, then 0.1 mL, then 1 mL once a millilitre past it (as `titrationProcedure.test.ts` does), or the refusal
 * when the pairing refuses the model.
 */
const finish = (pairing: string, modelId: string) => {
  const model = findTitrationModel(definition, modelId) as AcidBaseTitrationModel;
  const decide = decision(pairing, modelId);
  const equivalence = model.analyteMolarityM * 25 / model.titrantMolarityM;
  const phAt = (ml: number) => Number(calculateAcidBasePh({ ...model, analyteVolumeMl: 25 }, ml).ph.toFixed(model.phPrecision));
  const points = [{ volumeMl: 0, ph: phAt(0), color: "indicator-not-used" }];
  let last = "";
  while (points.at(-1)!.volumeMl < 50) {
    const at = points.at(-1)!.volumeMl, short = equivalence - at;
    const delivered = Number(Math.min(50, at + (short > 1.1 ? Math.min(5, short - 1) : short < -1 ? 1 : 0.1)).toFixed(2));
    points.push({ volumeMl: delivered, ph: phAt(delivered), color: "indicator-not-used" });
    const result = executeTitrationStep(definition, stateAt(decide, points), decide, { verb: "observe", note: "Finish after stability review" }, "decide");
    if (result.ok) return { delivered, equivalence };
    last = result.message;
    if (last === REFUSED) return { refused: last, equivalence };
  }
  return { last, equivalence };
};

describe("the formal pairing for Titration Curve Analysis's unknown acid", () => {
  it("is the 2D technique's model: 0.099 M acetic acid, Ka 1.753 × 10⁻⁵, titrated with 0.1 M sodium hydroxide", () => {
    expect(curveModel).toMatchObject({ id: "curve-unknown-acid", analyteMolarityM: 0.099, titrantMolarityM: 0.1,
      analyte: { formula: "CH3COOH", role: "acid", strength: "weak", equilibriumConstant: 1.753e-5 },
      titrant: { formula: "NaOH", role: "base", strength: "strong" } });
  });

  it("takes that model and finishes its curve past 1.2 times its 24.75 mL equivalence volume", () => {
    const { delivered, equivalence } = finish(PAIRING, "curve-unknown-acid");
    expect(equivalence).toBeCloseTo(24.75, 9);
    expect(delivered).toBeGreaterThanOrEqual(1.2 * equivalence);
    expect(delivered).toBeLessThanOrEqual(50);
  });

  it("refuses any other model, the shipped weak-acid model among them", () => {
    for (const modelId of ["formal-weak-acid-strong-base-model", "formal-strong-acid-strong-base-model", "formal-weak-base-strong-acid-model"]) {
      expect(finish(PAIRING, modelId).refused, modelId).toBe(REFUSED);
    }
  });

  it("leaves the three shipped pairings as they were: each takes its own model and refuses the unknown acid's", () => {
    expect(finish("weak-acid-strong-base", "formal-weak-acid-strong-base-model")).toEqual({ delivered: 26.1, equivalence: 20 });
    expect(finish("strong-acid-strong-base", "formal-strong-acid-strong-base-model")).toEqual({ delivered: 31.1, equivalence: 25 });
    expect(finish("weak-base-strong-acid", "formal-weak-base-strong-acid-model").delivered).toBeGreaterThanOrEqual(1.2 * 18.75);
    for (const pairing of ["weak-acid-strong-base", "strong-acid-strong-base", "weak-base-strong-acid"]) {
      expect(finish(pairing, "curve-unknown-acid").refused, pairing).toBe(REFUSED);
    }
  });

  it("is named by no shipped 2D technique or lab, and in 3D only by Titration Curve Analysis's experiment", () => {
    const root = process.cwd();
    const naming = (folder: string) => readdirSync(join(root, folder)).filter((name) => name.endsWith(".json"))
      .filter((name) => readFileSync(join(root, folder, name), "utf8").includes(`"${PAIRING}"`)).map((name) => `${folder}/${name}`);
    expect([...naming("public/techniques"), ...naming("public/labs")]).toEqual([]);
    const experiment = ["public/labs-3d/titration-curve-analysis-3d.json", "public/labs-3d/documents/titration-curve-analysis-3d.json"];
    expect([...naming("public/techniques-3d"), ...naming("public/labs-3d"), ...naming("public/labs-3d/documents")]
      .filter((file) => !experiment.includes(file))).toEqual([]);
  });
});
