import { describe, expect, it } from "vitest";
import { assessBundledTechniqueCatalogPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import { resolveActionInteraction } from "../../domain/interactions";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { performRuntimeAction } from "../../runtime";
import { resolveActionInput } from "../../runtime/actionInputs";
import { resolveInteractionIntent, type RuntimeInteractionIntent } from "../../runtime/interactionIntents";
import { benchMoveRequest, intentTypeForInteraction, mergeActionInput } from "../adapters/sceneToIntent";
import { attemptStep, autoPlay } from "../check/autoPlay";
import { stepFlow } from "../player/stepRules";
import { shelfObserver } from "./shelfLayout";
import { readRepoJson } from "./support/publicFiles";

/**
 * Pack 2's 3D practice versions (decided 2026-10-05, PACK2_ATOMIZATION.md): each is listed only in the
 * 3D practice list, validates and passes the catalogue policy, and plays to completion through the
 * process control with the free moves a student makes; the Heat and Reweigh burner refuses what a lab
 * refuses. Written; run with the suite.
 */
const listed = readRepoJson("public/techniques-3d/index.json") as Array<{ id: string; file: string; basedOn: string; pack: number }>;
/** Pack 2's entries; Pack 3's practice versions are tested in `pack3Practice.test.ts`. */
const practiceIndex = listed.filter((entry) => entry.pack === 2);
const catalogue = readRepoJson("public/techniques/index.json") as Array<{ id: string }>;

/**
 * Each practice version's setup. The automatic player reads the balance, sets the oven within its range, works out
 * the calculation and makes the free moves itself (S02): the paper off the pan, the watch glass off it, the tongs and
 * the scoop from the shelf.
 */
const PLAYS: Record<string, { config: Record<string, string> }> = {
  "transfer-practice": { config: { transferObservation: "The cylinder drained into the beaker." } },
  "hard-water-precipitation-practice": {
    config: { reagentVolumeMl: "15", precipitateMassG: "0.15", precipitateObservation: "A white precipitate formed.", completenessObservation: "No new cloudiness." },
  },
  "filtration-practice": { config: { precipitateMassG: "0.15", paperMassG: "0.552" } },
  "drying-practice": { config: { precipitateMassG: "0.15", paperMassG: "0.552", watchGlassMassG: "30", firstDryingMinutes: "12" } },
  "thermal-decomposition-mass-loss-practice": { config: {} },
};

type Play = (typeof PLAYS)[string];

const load = (id: string, play: Play = PLAYS[id]): TechniqueDefinition =>
  applyTechniqueConfiguration(readRepoJson(`public/techniques-3d/${practiceIndex.find((entry) => entry.id === id)!.file}`) as TechniqueDefinition, play.config);

const errorAdded = (before: RuntimeState, after: RuntimeState) =>
  after.feedbackQueue.slice(before.feedbackQueue.length).find((entry) => entry.severity === "error");

/** Plays the technique up to (not including) the step of `stopBefore`, or to its end, checking the 3D shelf at every step. */
const playTo = (id: string, stopBefore?: string, play: Play = PLAYS[id]): { technique: TechniqueDefinition; state: RuntimeState } => {
  const technique = load(id, play);
  const result = autoPlay(technique, { untilActionId: stopBefore, observe: shelfObserver(technique, id) });
  expect(result.stop, id).toBeUndefined();
  return { technique, state: result.state };
};

describe("Pack 2 3D practice versions", () => {
  it("lists five practice versions, none of them in the 2D catalogue", () => {
    expect(practiceIndex.map((entry) => entry.id)).toEqual(Object.keys(PLAYS));
    // Pack 2's come first in the list, ahead of Pack 3's.
    expect(listed.slice(0, 5).map((entry) => entry.id)).toEqual(Object.keys(PLAYS));
    for (const entry of practiceIndex) {
      expect(entry.pack).toBe(2);
      expect(catalogue.some((technique) => technique.id === entry.id)).toBe(false);
      expect(catalogue.some((technique) => technique.id === entry.basedOn)).toBe(true);
    }
  });

  it.each(Object.keys(PLAYS))("%s validates and passes the catalogue policy", async (id) => {
    const raw = readRepoJson(`public/techniques-3d/${id}.json`);
    expect(validateTechniqueDefinition(raw).errors ?? []).toEqual([]);
    await expect(assessBundledTechniqueCatalogPolicy("public-bundle", `public/techniques-3d/${id}.json`, raw)).resolves.toBeDefined();
    expect(validateTechniqueDefinition(load(id)).ok).toBe(true);
  });

  it.each(Object.keys(PLAYS))("%s plays to completion", (id) => {
    const { technique, state } = playTo(id);
    expect(state.completedNodes).toHaveLength(technique.process.nodes.length);
  });

  it("Heat and Reweigh works out the configured composition from the recorded masses", () => {
    const { technique, state } = playTo("thermal-decomposition-mass-loss-practice");
    const value = (calculationId: string) => state.calculations.find((entry) => entry.id === calculationId)?.value;
    expect(value("composition-analysis")).toBeCloseTo(0.443, 3);
    expect(value("composition-analysis-nahco3-percent")).toBeCloseTo(60, 0);
    // The composition is worked out for the weighed sample, not the planned one (M11, 2026-11-27).
    const calculation = technique.actions.find((action) => action.id === "calculate-composition")!;
    expect(calculation.parameters).toMatchObject({ sampleMassFrom: "weighings", emptyMassMeasurementId: "empty-crucible-mass" });
    expect(calculation.parameters).not.toHaveProperty("sampleMassG");
  });

  it("offers Submit again after a wrong calculation, and takes the corrected one (2026-10-10)", () => {
    const id = "drying-practice";
    const played = playTo(id, "precipitate-by-difference");
    // Asked of the student, as Pack 3's hardness will be (`requireStudentValue`); the practice version works it out.
    const technique = { ...played.technique, actions: played.technique.actions.map((candidate) => candidate.id === "precipitate-by-difference"
      ? { ...candidate, parameters: { ...candidate.parameters, requireStudentValue: true } } : candidate) };
    const state = played.state;
    const node = technique.process.nodes.find((candidate) => candidate.id === state.currentNodeId)!;
    const action = technique.actions.find((candidate) => candidate.id === node.actionId)!;
    const flowAt = (current: RuntimeState) =>
      stepFlow({ state: current, node, action, interaction: resolveActionInteraction(action), inputValue: "0.150", showGuidance: true });
    const answer = (current: RuntimeState, value: string) =>
      attemptStep(technique, current, { answers: { "precipitate-by-difference": value } }).state;
    expect(flowAt(state).canSubmitCalculation).toBe(true);
    const wrong = answer(state, "0.250");
    expect(wrong.calculations.find((entry) => entry.id === "precipitate-mass")?.passed).toBe(false);
    expect(wrong.completedNodes).not.toContain(node.id);
    expect(flowAt(wrong).canSubmitCalculation).toBe(true);
    const corrected = answer(wrong, "0.150");
    expect(corrected.calculations.find((entry) => entry.id === "precipitate-mass")?.passed).toBe(true);
    // The record and the notebook carry the step's unit, grams (S12 4, Emil's answers of 2026-12-15).
    expect(corrected.calculations.find((entry) => entry.id === "precipitate-mass")?.unit).toBe("g");
    expect(corrected.notebook.filter((entry) => entry.tags.includes("precipitate-mass")).at(-1)?.value).toMatch(/^0\.15\d* g$/);
    expect(corrected.completedNodes).toContain(node.id);
    expect(flowAt(corrected).canSubmitCalculation).toBe(false);
  });

  it("Filter a Precipitate pours the last portion exactly, at a mixture volume that leaves float noise (54.05 mL)", () => {
    // The decanted portions leave 6.049999999999997 mL; the last portion used to round to 6.05 mL and throw.
    const play = { config: { mixtureVolumeMl: "54.05", precipitateMassG: "0.0075", paperMassG: "0.912" } };
    const { technique, state } = playTo("filtration-practice", undefined, play);
    expect(state.completedNodes).toHaveLength(technique.process.nodes.length);
    const byId = (id: string) => state.equipmentInstances.find((instance) => instance.id === id)!;
    expect(byId("filter-paper-1").contents.precipitate?.massG).toBeCloseTo(0.0075, 6);
    expect(byId("erlenmeyer-flask-250ml-1").contents.volumeMl).toBeCloseTo(54.05 + 18 + 5, 6);
  });

  it("Filter a Precipitate puts the flask under the funnel before wetting the paper, so the water drains into it (C2)", () => {
    const flaskIn = (state: RuntimeState) => ({
      seat: state.attachments.find((relation) => relation.childInstanceId === "erlenmeyer-flask-250ml-1"),
      volumeMl: state.equipmentInstances.find((instance) => instance.id === "erlenmeyer-flask-250ml-1")!.contents.volumeMl ?? 0,
    });
    const beforeWetting = flaskIn(playTo("filtration-practice", "wet-paper").state);
    expect(beforeWetting.seat).toMatchObject({ parentInstanceId: "funnel-stand-1", zoneId: "funnel-receiving-vessel-zone" });
    expect(beforeWetting.volumeMl).toBe(0);
    expect(flaskIn(playTo("filtration-practice", "pour-through-filter").state).volumeMl).toBeCloseTo(5, 6);
  });

  it("Precipitation rinses the rod back into the beaker, losing none of the precipitate", () => {
    const { state } = playTo("hard-water-precipitation-practice", "remove-stirring-rod");
    const byId = (id: string) => state.equipmentInstances.find((instance) => instance.id === id)!;
    expect(byId("beaker-250ml-1").contents.precipitate?.massG).toBeCloseTo(0.15, 6);
    expect(byId("stirring-rod-1").contents.wetState).toBe("rinsed");
  });

  it("each weighing practice zeros the empty balance before its first weighing", () => {
    for (const id of ["filtration-practice", "drying-practice", "thermal-decomposition-mass-loss-practice"]) {
      const technique = load(id);
      const order = technique.process.nodes.map((node) => technique.actions.find((candidate) => candidate.id === node.actionId)!);
      const zero = order.findIndex((action) => action.atomId === "atom.observe.zero-empty-balance");
      const firstWeighing = order.findIndex((action) => action.verb === "weigh");
      expect(zero, id).toBeGreaterThanOrEqual(0);
      expect(zero, id).toBeLessThan(firstWeighing);
      expect(order[zero].parameters.sourceInstanceId, id).toBeUndefined();
    }
  });

  it("reads Pack 2's analytical-balance weighings to 0.0001 g (Pack 3 decision 9), Heat and Reweigh's too since the fidelity review", () => {
    const steps = (id: string) => load(id).actions.filter((action) => action.verb === "weigh").map((action) => [action.id, action.parameters.inputStep]);
    expect(steps("filtration-practice")).toEqual([["weigh-paper", 0.0001]]);
    expect(steps("drying-practice")).toEqual([["weigh-glass", 0.0001], ["weigh-combined", 0.0001]]);
    expect(new Set(steps("thermal-decomposition-mass-loss-practice").map(([, step]) => step))).toEqual(new Set([0.0001]));
    // Weigh a Solid is not in Pack 2, but weighs on the same balance.
    const weighSolid = readRepoJson("public/techniques-3d/weighing-practice.json") as TechniqueDefinition;
    expect(weighSolid.actions.filter((action) => action.verb === "weigh").map((action) => action.parameters.inputStep)).toEqual([0.0001]);
    const zero = (id: string) => load(id).actions.find((action) => action.atomId === "atom.observe.zero-empty-balance")!.parameters.note;
    expect(zero("drying-practice")).toBe("The empty balance reads 0.0000 g.");
    expect(zero("thermal-decomposition-mass-loss-practice")).toBe("The empty balance reads 0.0000 g.");
  });

  it("Dry and Weigh keeps the oven door shut while the solid is broken up and while it cools", () => {
    const breakUp = playTo("drying-practice", "break-up").state;
    expect(breakUp.apparatusStates?.["drying-oven-1"]?.door).toBe("closed");
    const cooling = playTo("drying-practice", "cool").state;
    expect(cooling.apparatusStates?.["drying-oven-1"]?.door).toBe("closed");
  });

  it("Heat and Reweigh returns the left-over mixture to Unused Sample, apart from the product (EX-08, S-07)", () => {
    const { state } = playTo("thermal-decomposition-mass-loss-practice");
    const byId = (id: string) => state.equipmentInstances.find((instance) => instance.id === id)!;
    expect(byId("working-sample-portion-1").contents.kind).toBe("empty");
    expect(byId("unused-sample-recovery-1").contents.massG).toBeCloseTo(0.5, 6);
    expect(byId("heated-product-recovery-1").contents.massG).toBeCloseTo(1.557, 6);
  });
});

describe("Heat and Reweigh's burner and crucible", () => {
  const id = "thermal-decomposition-mass-loss-practice";
  const patch = (state: RuntimeState, instanceId: string, values: Record<string, string | boolean>): RuntimeState =>
    ({ ...state, apparatusStates: { ...state.apparatusStates, [instanceId]: { ...state.apparatusStates?.[instanceId], ...values } } });

  it("records the burner lit yellow, then blue, then off", () => {
    const { state } = playTo(id, "warm-gently");
    expect(state.apparatusStates?.["bunsen-burner-1"]).toMatchObject({ gas: "on", collar: "open", flame: "blue" });
    expect(state.apparatusStates?.["crucible-with-lid-1"]).toMatchObject({ lid: "askew" });
    const off = playTo(id, "first-to-pad").state;
    expect(off.apparatusStates?.["bunsen-burner-1"]).toMatchObject({ gas: "off", flame: "off" });
    expect(off.apparatusStates?.["crucible-with-lid-1"]).toMatchObject({ glow: false });
  });

  it("glows under strong heat and leaves the sodium carbonate residue", () => {
    const { state } = playTo(id, "turn-off-1");
    const crucible = state.equipmentInstances.find((instance) => instance.id === "crucible-with-lid-1")!;
    expect(state.apparatusStates?.["crucible-with-lid-1"]?.glow).toBe(true);
    expect(crucible.contents.massG).toBeCloseTo(1.557, 6);
    expect(crucible.contents.solutes).toEqual([{ id: "sodium-carbonate", label: "Sodium carbonate", amount: 1.557, unit: "g" }]);
  });

  it("refuses to light the burner with the lid not askew", () => {
    const { technique, state } = playTo(id, "light-burner-1");
    const result = attemptStep(technique, patch(state, "crucible-with-lid-1", { lid: "closed" }));
    expect(result.refusal).toBe("The crucible's lid is not askew.");
  });

  it("refuses to heat over a yellow flame", () => {
    const { technique, state } = playTo(id, "warm-gently");
    const result = attemptStep(technique, patch(state, "bunsen-burner-1", { flame: "yellow", collar: "nearly-closed" }));
    expect(result.refusal).toBe("The flame is still yellow.");
  });

  it("refuses to move the crucible off a lit burner and leaves it seated", () => {
    const { technique, state } = playTo(id, "first-to-pad");
    const lit = performRuntimeAction(technique, patch(state, "bunsen-burner-1", { flame: "blue" }),
      benchMoveRequest("crucible-tongs-1", { x: 300, y: 380 }, 50));
    const result = attemptStep(technique, lit);
    expect(result.refusal).toBe("The burner is still lit.");
    expect(result.state.attachments.some((relation) => relation.childInstanceId === "crucible-with-lid-1"
      && relation.zoneId === "ring-stand-crucible-seat")).toBe(true);
  });

  it("refuses a weighing on the other balance (EX-01) and leaves the crucible where it was", () => {
    const { technique, state } = playTo(id, "first-on-balance");
    const withB = performRuntimeAction(technique, state, benchMoveRequest("analytical-balance-b", { x: 600, y: 198 }, 50));
    const action = technique.actions.find((candidate) => candidate.id === "first-on-balance")!;
    const intent = mergeActionInput({ origin: "keyboard", type: intentTypeForInteraction[resolveActionInteraction(action)!.type],
      targetInstanceId: "analytical-balance-b" } as RuntimeInteractionIntent, resolveActionInput(action, ""), action);
    const resolved = resolveInteractionIntent(technique, withB, intent);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    const next = performRuntimeAction(technique, withB, resolved.request);
    expect(errorAdded(withB, next)?.message).toBe("Every weighing in this run is made on balance A.");
    expect(next.attachments.some((relation) => relation.childInstanceId === "crucible-with-lid-1" && relation.parentInstanceId === "heat-safe-pad-1")).toBe(true);
  });

  it("refuses to take the hot crucible to the pad by hand", () => {
    const { technique, state } = playTo(id, "first-to-pad");
    const result = attemptStep(technique, state);
    expect(result.refusal).toBe("Use the crucible tongs.");
  });
});

describe("a reagent portion's message (M2 of the fidelity review of S00–S20, 2026-11-27)", () => {
  it("is what the portion's step authored, so the runtime never names a colour of its own", () => {
    const { state } = playTo("hard-water-precipitation-practice");
    const messages = state.feedbackQueue.map((entry) => entry.message);
    expect(messages).toContain("The first portion is in: a white precipitate forms.");
    expect(messages).toContain("The second portion is in; the precipitate grows.");
    expect(messages.some((message) => /^Portion \d of \d is in/.test(message))).toBe(false);
  });
});
