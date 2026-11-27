import { describe, expect, it } from "vitest";
import rawTechnique from "../../../public/techniques/titration-endpoint.json";
import rawFormalTechnique from "../../../public/techniques/ph-volume-formal-titration-trial.json";
import { calculateAcidBasePh, findTitrationModel } from "../../domain/titrationModels";
import type { ActionDefinition, TechniqueDefinition } from "../../domain/types";
import { createRuntimeState } from "../createRuntime";
import { makeAttachmentRelation } from "../attachments";
import { executeTitrationStep } from "../titrationProcedure";

// Authored for the shared contract; intentionally not executed under the repository QA ceiling.
function fixture() {
  const definition = rawTechnique as unknown as TechniqueDefinition;
  const action = structuredClone(definition.actions.find(a => a.parameters.titrationOperation === "deliver")!);
  Object.assign(action.parameters, { maximumIncrementMl: 1, maximumDeliveryMl: 45, endpointWindowMl: 0.05, persistenceSeconds: 5 });
  const p = action.parameters;
  const state = createRuntimeState(definition);
  const source = state.equipmentInstances.find(e => e.id === p.buretteInstanceId)!;
  const receiver = state.equipmentInstances.find(e => e.id === p.receiverInstanceId)!;
  const stand = state.equipmentInstances.find(e => e.definitionId === "ring-stand-clamp")!;
  source.contents = { ...source.contents, kind: "liquid", volumeMl: 50 };
  receiver.contents = { ...receiver.contents, kind: "liquid", volumeMl: 25 };
  state.attachments = [makeAttachmentRelation(stand.id, source.id, "ring-stand-burette-clamp")!, makeAttachmentRelation(stand.id, receiver.id, "ring-stand-burette-receiver")!];
  state.titrationTrials = { [String(p.trialReferenceId)]: { initial: 0, delivered: 0, aliquot: 25, revision: 0, mixedRevision: 0, observedRevision: -1, recordedRevision: -1, color: "clear", accepted: false, points: [], readingsRecorded: [String(p.initialMeasurementId)], attempt: 1 } };
  return { definition, action, state, source, receiver };
}

describe("atomic titration evidence", () => {
  it("conserves the learner-selected delivery and rejects a second unrecorded addition", () => {
    const { definition, state, action, source, receiver } = fixture();
    const result = executeTitrationStep(definition, state, action, { verb: "transfer", value: 0.4 }, "delivery");
    expect(result.ok).toBe(true);
    expect(result.state.equipmentInstances.find(e => e.id === source.id)!.contents.volumeMl).toBeCloseTo(49.6);
    expect(result.state.equipmentInstances.find(e => e.id === receiver.id)!.contents.volumeMl).toBeCloseTo(25.4);
    expect(source.contents.volumeMl).toBe(50);
    expect(executeTitrationStep(definition, result.state, action, { verb: "transfer", value: 0.4 }, "delivery").ok).toBe(false);
  });

  it("cannot acquire a final reading or accept an overshot trial", () => {
    const { definition, state, action } = fixture();
    const trial = state.titrationTrials![String(action.parameters.trialReferenceId)];
    const read: ActionDefinition = { ...action, verb: "observe", parameters: { ...action.parameters, titrationOperation: "read-final", measurementId: "final" } };
    expect(executeTitrationStep(definition, state, read, { verb: "observe" }, "final").ok).toBe(false);
    Object.assign(trial, { color: "overshot", recordedRevision: 0, observedRevision: 0, observedAt: 0 });
    const decide: ActionDefinition = { ...read, parameters: { ...read.parameters, titrationOperation: "decide" } };
    expect(executeTitrationStep(definition, state, decide, { verb: "observe", note: "Accept endpoint" }, "decision").ok).toBe(false);
    expect(state.measurements).toHaveLength(0);
    expect(trial.accepted).toBe(false);
  });

  it("does not let request parameters relax the authored delivery limit", () => {
    const { definition, state, action } = fixture();
    const result = executeTitrationStep(definition, state, action, { verb: "transfer", value: 5, parameters: { maximumIncrementMl: 10 } }, "delivery");
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
  });

  it("does not equate stoichiometric equivalence with the configured indicator color", () => {
    const { definition, state, action } = fixture();
    const trial = state.titrationTrials![String(action.parameters.trialReferenceId)];
    trial.delivered = 24.8;
    const mix: ActionDefinition = {...action,verb:"mix",parameters:{...action.parameters,titrationOperation:"mix",indicatorStartPh:10,indicatorStrongPh:12}};
    const result = executeTitrationStep(definition,state,mix,{verb:"mix"},"mix");
    expect(result.ok).toBe(true);
    expect(result.state.titrationTrials![String(action.parameters.trialReferenceId)].color).toBe("clear");
  });

  it("requires instructor interpretation approval and learner arithmetic after curve selection", () => {
    const { definition, state, action } = fixture();
    const trial = state.titrationTrials![String(action.parameters.trialReferenceId)];
    trial.accepted = true;
    trial.readingsRecorded.push(String(action.parameters.finalMeasurementId));
    trial.points = [{volumeMl:0,ph:3,color:"clear"},{volumeMl:24.8,ph:8.7,color:"faint-pink"},{volumeMl:25,ph:10.6,color:"overshot"}];
    const select: ActionDefinition = {...action,verb:"observe",parameters:{...action.parameters,titrationOperation:"select-equivalence",calculationId:"curve-result"}};
    const selected = executeTitrationStep(definition,state,select,{verb:"observe",value:24.8},"selection");
    expect(selected.ok).toBe(true);
    expect(selected.state.calculations).toHaveLength(0);
    const calculate: ActionDefinition = {...select,verb:"calculate",parameters:{...select.parameters,titrationOperation:"calculate-curve"}};
    expect(executeTitrationStep(definition,selected.state,calculate,{verb:"calculate",value:0.0992},"calculation").ok).toBe(false);
    const approve: ActionDefinition = {...select,parameters:{...select.parameters,titrationOperation:"approve-equivalence"}};
    const approved = executeTitrationStep(definition,selected.state,approve,{verb:"observe",note:"Approve justified inference"},"review");
    expect(executeTitrationStep(definition,approved.state,calculate,{verb:"calculate",value:1},"calculation").ok).toBe(false);
    expect(executeTitrationStep(definition,approved.state,calculate,{verb:"calculate",value:0.0992},"calculation").ok).toBe(true);
  });
});

describe("the formal pH curve's stability review (C27)", () => {
  // The shipped titration curves lab's settings: 25 mL aliquot, 0.1-5 mL additions, two changes of 0.12 pH or less,
  // 6 mL past the steepest interval.
  const pairings = {
    "strong-acid-strong-base": "formal-strong-acid-strong-base-model",
    "weak-acid-strong-base": "formal-weak-acid-strong-base-model",
    "weak-base-strong-acid": "formal-weak-base-strong-acid-model",
  } as const;
  type Pairing = keyof typeof pairings;

  /** The first volume at which "Finish after stability review" is taken, adding by `next` and recording every pH. */
  const finishesAt = (pairing: Pairing, next: (deliveredMl: number, equivalenceMl: number) => number, extra: Record<string, number> = {}) => {
    const definition = rawFormalTechnique as unknown as TechniqueDefinition;
    const decide = structuredClone(definition.actions.find(a => a.parameters.titrationOperation === "decide-curve")!);
    Object.assign(decide.parameters, { formalContextId: pairing, formalContextModelId: pairings[pairing], indicatorPolicy: "indicator-free-formal",
      maximumIncrementMl: 5, maximumDeliveryMl: 50, stabilityDeltaPh: 0.12, stabilityConsecutiveReadings: 2, minimumPostSteepRegionMl: 6, ...extra });
    const model = findTitrationModel(definition, pairings[pairing]);
    if (model?.type !== "acidBase") throw new Error(`No acid-base model for ${pairing}`);
    const equivalence = model.analyteMolarityM * 25 / model.titrantMolarityM;
    const phAt = (ml: number) => Number(calculateAcidBasePh({ ...model, analyteVolumeMl: 25 }, ml).ph.toFixed(model.phPrecision));
    const points: { volumeMl: number; ph: number; color: string }[] = [{ volumeMl: 0, ph: phAt(0), color: "indicator-not-used" }];
    while (points.at(-1)!.volumeMl < 50) {
      const delivered = Number(Math.min(50, points.at(-1)!.volumeMl + next(points.at(-1)!.volumeMl, equivalence)).toFixed(2));
      points.push({ volumeMl: delivered, ph: phAt(delivered), color: "indicator-not-used" });
      const state = createRuntimeState(definition);
      state.titrationTrials = { [String(decide.parameters.trialReferenceId)]: { initial: 0, delivered, aliquot: 25, revision: points.length,
        mixedRevision: points.length, observedRevision: points.length, recordedRevision: points.length, color: "clear", accepted: false,
        points: structuredClone(points), readingsRecorded: [String(decide.parameters.initialMeasurementId)], attempt: 1 } };
      if (executeTitrationStep(definition, state, decide, { verb: "observe", note: "Finish after stability review" }, "decide").ok) return { delivered, equivalence };
    }
    return { delivered: undefined, equivalence };
  };
  /** 5 mL portions to a millilitre short of equivalence, then 0.1 mL, then 1 mL once a millilitre past it. */
  const closeIn = (delivered: number, equivalence: number) => {
    const short = equivalence - delivered;
    return short > 1.1 ? Math.min(5, short - 1) : short < -1 ? 1 : 0.1;
  };

  it("no longer takes a large first addition for a weak pairing's steep rise", () => {
    // Judged per addition, the first 5 mL (1.35 pH) was the steep part, and the curve finished short of equivalence:
    // at 19.20 mL of 20.00 (acetic acid) and 17.95 of 18.75 (ammonia). Judged per mL, it runs through the jump.
    expect(finishesAt("weak-acid-strong-base", closeIn)).toEqual({ delivered: 26.1, equivalence: 20 });
    expect(finishesAt("weak-base-strong-acid", closeIn)).toEqual({ delivered: 24.85, equivalence: 18.75 });
  });

  it("no longer finishes a strong acid's curve on a large first addition followed by small ones", () => {
    // Judged per addition, the first 5 mL (0.18 pH) was the steep part and the curve finished at 11 mL of 25.
    expect(finishesAt("strong-acid-strong-base", (delivered) => delivered === 0 ? 5 : 0.5)).toEqual({ delivered: 31, equivalence: 25 });
  });

  it("finishes the shipped strong acid run where it did, 6 mL past the jump", () => {
    expect(finishesAt("strong-acid-strong-base", closeIn)).toEqual({ delivered: 31.1, equivalence: 25 });
    expect(finishesAt("strong-acid-strong-base", () => 1)).toEqual({ delivered: 31, equivalence: 25 });
  });

  // H6 of the 3D fidelity review (2026-11-27): a first millilitre, then half-millilitre additions. Per mL, the first
  // addition is the weak acid's steepest change, the buffer region levels off, and the review passes near 7 mL, short
  // of the 10 mL half-equivalence point. The opt-in equivalence multiple holds the curve open past equivalence.
  const firstMlThenHalves = (delivered: number) => delivered === 0 ? 1 : 0.5;

  it("can finish a weak acid's curve before half-equivalence without the equivalence multiple", () => {
    const { delivered, equivalence } = finishesAt("weak-acid-strong-base", firstMlThenHalves);
    expect(equivalence).toBe(20);
    expect(delivered).toBeLessThan(equivalence / 2);
  });

  it("finishes it only at the configured multiple of the equivalence volume or later when the multiple is set", () => {
    const acid = finishesAt("weak-acid-strong-base", firstMlThenHalves, { minimumEquivalenceMultiple: 1.2 });
    expect(acid.delivered).toBeGreaterThanOrEqual(1.2 * acid.equivalence);
    const base = finishesAt("weak-base-strong-acid", firstMlThenHalves, { minimumEquivalenceMultiple: 1.2 });
    expect(base.delivered).toBeGreaterThanOrEqual(1.2 * base.equivalence);
    // The shipped 3D runs already went past 1.2 times equivalence, so they finish where they did.
    expect(finishesAt("weak-acid-strong-base", closeIn, { minimumEquivalenceMultiple: 1.2 })).toEqual({ delivered: 26.1, equivalence: 20 });
    expect(finishesAt("strong-acid-strong-base", closeIn, { minimumEquivalenceMultiple: 1.2 })).toEqual({ delivered: 31.1, equivalence: 25 });
  });

  it("refuses an equivalence multiple under 1", () => {
    expect(finishesAt("strong-acid-strong-base", closeIn, { minimumEquivalenceMultiple: 0.5 }).delivered).toBeUndefined();
  });
});
