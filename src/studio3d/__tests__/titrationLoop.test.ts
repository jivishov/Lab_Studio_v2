import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileBundledLabCompositionWithPolicy } from "../../data/bundledCatalogPolicyBoundary";
import type { ActionDefinition, RuntimeState } from "../../domain/types";
import { actionInputField } from "../../runtime/actionInputs";
import { getActions, getProcess, type RuntimeDefinition } from "../../runtime/createRuntime";
import { autoPlay, type AutoPlayResult } from "../check/autoPlay";
import { waitBeforeMs } from "../check/answers";

/**
 * The automatic player plays a titration (S19, the titration pack, 2026-11-23; C23 in the plan's decisions). It
 * adds titrant in large portions and then small ones near the equivalence volume, swirls, watches, records, and
 * decides from the trial the runtime keeps; before accepting a faint pink it waits the endpoint's persistence time,
 * as a student does. No 3D titration part exists yet (the burette has no model), so this plays the four shipped 2D
 * titration experiments, compiled, through the same step path the 3D player uses.
 *
 * Each has its first "drain any residual titrant" step taken out, as C23 recommends the 3D part does: the burette
 * is empty then, and the intent check refuses a pour from an empty vessel before the runtime's own allowance for
 * it (src/runtime/interactionIntents.ts, src/runtime/reducer.ts). The last test pins that refusal.
 */

const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), ...path.split("/")), "utf8"));

const compileShipped = (labId: string): Promise<RuntimeDefinition> =>
  compileBundledLabCompositionWithPolicy({
    authority: "public-bundle", artifact: `public/labs/${labId}.json`, catalogSource: read(`public/labs/${labId}.json`),
    resolveTechnique: async (id: string) => read(`public/techniques/${id}.json`),
  } as Parameters<typeof compileBundledLabCompositionWithPolicy>[0]) as unknown as Promise<RuntimeDefinition>;

/** The definition with one step taken out: the steps that led to it lead to the one after it. */
const withoutStep = (definition: RuntimeDefinition, nodeId: string): RuntimeDefinition => {
  const process = getProcess(definition);
  const onward = process.edges.filter((edge) => edge.from === nodeId);
  if (onward.length !== 1) throw new Error(`${nodeId} has ${onward.length} ways on`);
  const next = onward[0].to;
  return {
    ...definition,
    process: {
      ...process,
      nodes: process.nodes.filter((node) => node.id !== nodeId),
      edges: process.edges.filter((edge) => edge.from !== nodeId).map((edge) => (edge.to === nodeId ? { ...edge, to: next } : edge)),
    },
  } as RuntimeDefinition;
};

/** The student's written notes and the teacher's written approvals, which the runtime records and does not mark. */
const writtenEntries = (definition: RuntimeDefinition) => Object.fromEntries(getActions(definition)
  .filter((action) => {
    const field = actionInputField(action);
    return field?.required && field.mode !== "choice" && field.mode !== "numeric";
  })
  .map((action) => [action.id, "Recorded as instructed."]));

const play = (definition: RuntimeDefinition, observe?: (state: RuntimeState, nodeId: string | undefined) => void): AutoPlayResult =>
  autoPlay(definition, { answers: writtenEntries(definition), maxActions: 20000, observe: (state, node) => observe?.(state, node?.id) });

const trials = (state: RuntimeState) => Object.values(state.titrationTrials ?? {});

describe("the automatic player titrates", () => {
  it("plays Acid-Base Titration to a faint pink at the equivalence volume and the right acid molarity", async () => {
    const definition = withoutStep(await compileShipped("acid-base-titration"), "condition-burette-drain-residual-node");
    const shown: string[] = [];
    const realNow = Date.now;
    const run = play(definition, (state, nodeId) => {
      const trial = state.titrationTrials?.["deliver-titrant"];
      if (nodeId === "deliver-titrant-decide-node" && trial?.accepted && shown.length === 0) {
        shown.push(String(state.equipmentInstances.find((instance) => instance.id === "erlenmeyer-flask-250ml-1")?.contents.visualState));
      }
    });
    expect(run.stop).toBeUndefined();
    expect(run.completes).toBe(true);
    expect(Date.now).toBe(realNow);

    // The experiment's model: 25 mL of 0.0992 M acetic acid against 0.100 M NaOH, 1:1, so 24.8 mL.
    const trial = run.state.titrationTrials?.["deliver-titrant"];
    expect(trial?.accepted).toBe(true);
    expect(trial?.endpointVolumeMl).toBeCloseTo(0.0992 * 25 / 0.1, 6);
    expect(shown).toEqual(["titration-pale-pink"]);
    // The pH meter shows a pH the runtime worked out, inside the indicator's colour change (8.2 to 10).
    const readout = run.state.equipmentInstances.find((instance) => instance.id === "ph-meter-1")?.contents.instrumentReadout;
    expect(readout?.provenance).toBe("simulator-generated");
    expect(readout?.value).toBeGreaterThanOrEqual(8.2);
    expect(readout?.value).toBeLessThanOrEqual(10);
    expect(run.state.calculations.find((entry) => entry.id === "acid-molarity")).toMatchObject({ value: 0.0992, passed: true });
  });

  it("plays the hydrogen peroxide experiment: a practice run, three standardisations and two samples twice", async () => {
    const definition = withoutStep(await compileShipped("hydrogen-peroxide-redox-titration"), "condition-redox-burette-drain-residual-node");
    const run = play(definition);
    expect(run.stop).toBeUndefined();
    expect(run.completes).toBe(true);
    expect(trials(run.state)).toHaveLength(8);
    expect(trials(run.state).every((trial) => trial.accepted)).toBe(true);
    // 10 mL of 0.100 M iron(II) against the 0.0204 M permanganate, 5:1, so 9.8 mL.
    expect(run.state.titrationTrials?.["dispense-standardization-1-permanganate"]?.endpointVolumeMl).toBeCloseTo(9.8, 6);
    expect(run.state.calculations.length).toBeGreaterThan(0);
    expect(run.state.calculations.every((entry) => entry.passed)).toBe(true);
  });

  it("plays the fruit juice experiment: the practice runs, then each beverage's pH curve, equivalence point and concentration", async () => {
    const definition = withoutStep(await compileShipped("beverage-acidity"), "beverage-a-sample-trial-1-condition-burette-drain-residual-node");
    const run = play(definition);
    expect(run.stop).toBeUndefined();
    expect(run.completes).toBe(true);
    expect(trials(run.state).every((trial) => trial.accepted)).toBe(true);
    const curves = trials(run.state).filter((trial) => trial.equivalenceVolumeMl !== undefined);
    expect(curves).toHaveLength(4);
    for (const trial of curves) {
      // The curve goes past the endpoint before it is finished, and the picked equivalence point is the endpoint.
      expect(trial.points.some((point) => point.volumeMl > trial.endpointVolumeMl!)).toBe(true);
      expect(trial.equivalenceVolumeMl).toBe(trial.endpointVolumeMl);
    }
    expect(run.state.calculations.filter((entry) => entry.id.endsWith("-concentration"))).toHaveLength(4);
    expect(run.state.calculations.every((entry) => entry.passed)).toBe(true);
  });

  it("plays the titration curves experiment's formal trial to its stability review, then stops at the 2D-only analysis", async () => {
    const definition = withoutStep(await compileShipped("acid-base-titration-curves"), "formal-trial-condition-burette-drain-residual-node");
    const run = play(definition);
    expect(trials(run.state)).toHaveLength(1);
    expect(trials(run.state)[0].accepted).toBe(true);
    // Its own analysis questions record into measurements only its 2D page makes; in 3D they become notebook steps.
    expect(run.stop).toMatchObject({ kind: "refused", nodeId: "ACID-ANALYSIS-01-node", reason: "No measurement is available to record." });
  });

  it("waits the endpoint's persistence time before accepting, and before nothing else", async () => {
    const definition = await compileShipped("acid-base-titration");
    const action = (id: string) => getActions(definition).find((candidate) => candidate.id === id) as ActionDefinition;
    expect(waitBeforeMs(action("deliver-titrant-decide"), "Accept endpoint")).toBe(5000);
    expect(waitBeforeMs(action("deliver-titrant-decide"), "Continue delivery")).toBe(0);
    expect(waitBeforeMs(action("deliver-titrant"), "0.05")).toBe(0);
  });

  it("is refused at the first drain step as shipped, where the burette is still empty", async () => {
    const run = play(await compileShipped("acid-base-titration"));
    expect(run.stop).toMatchObject({
      kind: "refused",
      nodeId: "condition-burette-drain-residual-node",
      reason: "The source does not contain enough material for this interaction.",
    });
  });
});
