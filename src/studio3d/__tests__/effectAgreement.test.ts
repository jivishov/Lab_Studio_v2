import { readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deriveActionEffectContract } from "../../domain/atomRegistry";
import { resolveActionInteraction } from "../../domain/interactions";
import type { ActionDefinition, RuntimeState } from "../../domain/types";
import { getActions, type RuntimeDefinition } from "../../runtime/createRuntime";
import { autoPlay } from "../check/autoPlay";
import type * as Labs3D from "../labs3d";
import { lab3DDefaults as defaults } from "../labs3dSetup";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { builtOf, EVIDENCE, evidence, library } from "./support/experimentLibrary";
import { modelAnswers } from "./support/modelAnswers";

/**
 * Does the runtime do only what the checker says each step does? (Composable 3D plan, stage S20, 2026-11-26.)
 *
 * `deriveActionEffectContract` in `src/domain/atomRegistry.ts` repeats by hand the order in which the runtime's
 * reducer picks a handler, and says which parts of a run's state a step may change: the items (equipment), what is
 * in them (material), the instruments, the measurements, the notebook (evidence) and the calculations. The Studio's
 * checks trust it. Nothing checked that the reducer keeps to it, so a branch added to one and not the other went
 * unnoticed.
 *
 * This plays every shipped 3D experiment and every experiment saved in the plan's evidence folder to the end with
 * the automatic player, and for each step compares what the step changed with what the checker allows. Items the
 * player puts on the bench before a step are not counted against it (`beforeStep`); where an item stands on the
 * bench is not counted at all, since the contract's "equipment" means fittings and states, not places.
 *
 * The step kinds below are where the two disagree today, found by this test's first run (C3D_S20_TIDY_UP_EVIDENCE.md
 * explains each). The test fails when a new disagreement appears, and when one listed here no longer happens, so the
 * list is always the current one: a fix deletes its line. A step kind is its atom, or its verb and interaction when
 * it has no atom.
 */
const KNOWN: Record<string, string> = {
  // The runtime writes a line in the notebook for these physical steps; the checker says they write nothing there.
  "atom.rinse.quantitative-transfer -> evidence": "notebook line",
  "atom.rinse.stirring-rod-into-vessel -> evidence": "notebook line",
  "atom.rinse.clean-titration-receiver -> evidence": "notebook line",
  "atom.rinse.wet-filter-medium -> evidence": "notebook line",
  "atom.rinse.wash-precipitate -> evidence": "notebook line",
  "atom.rinse.condition-burette -> evidence": "notebook line",
  "atom.filter.pour-through-medium -> evidence": "notebook line",
  "atom.transfer.filtrate-to-drain -> evidence": "notebook line",
  "transfer as pourInto -> evidence": "notebook line (a pour down the sink with no atom)",
  "atom.stressEquilibrium.reagent-stress -> evidence": "notebook line",
  "atom.stressEquilibrium.thermal-stress -> evidence": "notebook line",
  "atom.place.immersed-ph-probe -> evidence": "notebook line",
  // A typed record keeps the value as a measurement as well; the checker says only the notebook changes.
  "record as recordNotebook -> measurement-observation": "the recorded value is a measurement",
  "observe as recordNotebook -> measurement-observation": "the recorded value is a measurement",
  "atom.record.photometer-reading -> measurement-observation": "the recorded value is a measurement",
  // A delivery that names an output keeps the volume delivered as a measurement.
  "atom.transfer.dropwise-to-graduation -> measurement-observation": "volume delivered is a measurement",
  "atom.dilute.dropwise-to-mark -> measurement-observation": "final volume is a measurement",
  "atom.transfer.deliver-pipette-to-line -> measurement-observation": "volume delivered is a measurement",
  "atom.measure.photometric-aliquot -> measurement-observation": "volume drawn is a measurement",
  // Tipping a weighed solid into a calorimeter starts its temperature curve.
  "atom.transfer.weighed-sample-to-vessel -> measurement-observation": "the temperature series starts",
  // Readings and fittings the runtime keeps inside an item's contents, where the checker sees material.
  "atom.observe.titration-read-ph -> material": "the pH meter's readout is kept in the probe's contents",
  "atom.observe.close-developing-chamber -> material": "the lid's state is kept in the chamber's contents",
  "atom.observe.open-developing-chamber -> material": "the lid's state is kept in the chamber's contents",
  "atom.observe.extraction-layer-state -> material": "what was seen of the layers is kept in the funnel's contents",
  "atom.observe.identify-extraction-layers-from-evidence -> material": "the layer identity is kept in the funnel's contents",
  // A real change the checker misses: the syringe's contents change (look, label, temperature), and neither the
  // checker's order nor the atom allows material.
  "atom.stressEquilibrium.syringe-manipulation -> material": "the soda in the syringe changes",
  // The runtime's bug: an item in a fitting that two items on the bench share is attached to the first of them too.
  "atom.weigh.vessel-supported-balance-display -> equipment": "the second crucible also sits on the first balance",
  "record as recordTimeSeries -> equipment": "the stopper also sits in the first run's flask",
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The parts of the run's state a step changed, in the effect contract's words. */
const changedDomains = (before: RuntimeState, after: RuntimeState): Set<string> => {
  const changed = new Set<string>();
  const was = new Map(before.equipmentInstances.map((instance) => [instance.id, instance]));
  for (const now of after.equipmentInstances) {
    const old = was.get(now.id);
    if (!old || old.snapZoneId !== now.snapZoneId || old.interactionStatus !== now.interactionStatus) changed.add("equipment");
    if (old && !same(old.contents, now.contents)) changed.add("material");
  }
  if (!same(before.attachments, after.attachments) || !same(before.apparatusStates, after.apparatusStates)) changed.add("equipment");
  if (!same(before.contents, after.contents) || !same(before.solidStockInitializations, after.solidStockInitializations)) changed.add("material");
  if (!same(before.thermalControls, after.thermalControls) || !same(before.photometerCalibration, after.photometerCalibration)) changed.add("instrument");
  if (!same([before.measurements, before.dataSeries, before.temperatureEvidence], [after.measurements, after.dataSeries, after.temperatureEvidence])) {
    changed.add("measurement-observation");
  }
  const entries = (state: RuntimeState) => state.notebook.map(({ timestamp: _clock, ...entry }) => entry);
  if (!same(entries(before), entries(after))) changed.add("evidence");
  if (!same(before.calculations, after.calculations)) changed.add("calculation");
  return changed;
};

const kindOf = (action: ActionDefinition) => action.atomId ?? `${action.verb} as ${resolveActionInteraction(action)?.type}`;

/** Plays one experiment; gives the steps compared and each disagreement as "<step kind> -> <domain>", with where. */
const compare = (lab: RuntimeDefinition, answers: Record<string, string | number> | undefined) => {
  const actions = new Map(getActions(lab).map((action) => [action.id, action]));
  const found = new Map<string, string>();
  let steps = 0;
  let before: RuntimeState | undefined;
  const played = autoPlay(lab, {
    answers,
    beforeStep: (state) => { before = state; },
    observe: (state, node) => {
      const action = node?.actionId ? actions.get(node.actionId) : undefined;
      if (action && before) {
        steps += 1;
        const derived = deriveActionEffectContract(action);
        const allowed = new Set<string>(derived.contract?.targets.map(({ domain }) => domain) ?? []);
        if (allowed.has("analysis")) allowed.add("calculation");
        for (const domain of changedDomains(before, state)) {
          if (!allowed.has(domain)) found.set(`${kindOf(action)} -> ${domain}`, node!.id);
        }
      }
      before = undefined;
    },
  });
  return { played, found, steps };
};

let labs3d: typeof Labs3D;
beforeEach(async () => { ({ labs3d } = await useBundledFiles()); });
afterEach(releaseBundledFiles);

describe("the runtime and the checker's account of what each step does", () => {
  it("disagree only where KNOWN says, over every shipped and saved 3D experiment", async () => {
    const found = new Map<string, string>();
    const stopped: string[] = [];
    let steps = 0;
    const run = (name: string, lab: RuntimeDefinition, answers: Record<string, string | number> | undefined) => {
      const result = compare(lab, answers);
      if (!result.played.completes) stopped.push(name);
      for (const [kind, where] of result.found) if (!found.has(kind)) found.set(kind, `${name}: ${where}`);
      steps += result.steps;
    };
    for (const summary of await labs3d.loadLab3DSummaries()) {
      run(summary.id, (await labs3d.loadLab3D(summary, defaults(summary))).lab, modelAnswers[summary.id]);
    }
    const { build } = await library();
    for (const file of readdirSync(EVIDENCE).filter((name) => name.endsWith(".experiment.json")).sort()) {
      const saved = await evidence(file);
      run(file, builtOf(await build(saved)).lab, saved.modelAnswers);
    }
    // The Studio session's first save stops at a balance reading it was not given; every other experiment ends.
    expect(stopped).toEqual(["S11_browser_rebuild_before.experiment.json"]);
    expect(steps).toBeGreaterThan(4900);
    const unexpected = [...found].filter(([kind]) => !(kind in KNOWN)).map(([kind, where]) => `${kind} (${where})`);
    expect(unexpected, "a step changed what the checker says it cannot; see this file's comment").toEqual([]);
    expect(Object.keys(KNOWN).filter((kind) => !found.has(kind)), "no longer happens: delete its line from KNOWN").toEqual([]);
  }, 120_000);
});
