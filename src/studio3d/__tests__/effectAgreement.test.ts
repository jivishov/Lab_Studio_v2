import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { compileBundledLabCompositionWithPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { deriveActionEffectContract } from "../../domain/atomRegistry";
import { benchOperationSpec } from "../../domain/benchOperations";
import { resolveActionInteraction } from "../../domain/interactions";
import { titrationOperations } from "../../domain/titrationOperations";
import type { ActionDefinition, RuntimeState } from "../../domain/types";
import { actionInputField } from "../../runtime/actionInputs";
import { getActions, type RuntimeDefinition } from "../../runtime/createRuntime";
import { autoPlay, type AutoPlayResult } from "../check/autoPlay";
import type * as Labs3D from "../labs3d";
import { lab3DDefaults as defaults } from "../labs3dSetup";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { builtOf, EVIDENCE, evidence, library } from "./support/experimentLibrary";
import { modelAnswers } from "./support/modelAnswers";
import { readRepoJson } from "./support/publicFiles";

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
 * player puts on the bench before a step are not counted against it (`beforeStep`). Where an item stands, its
 * `location` and place on the bench, counts as equipment, and so do the oven's hold on an item (instrument) and the
 * titration trial record (evidence): the golden review (C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md, §1 and G3)
 * found these written by steps whose effect the test could not see.
 *
 * Besides its contract, a step that names the measurement it produces (`measurementId` or `outputMeasurementId`, in
 * its parameters or its volume) may keep that value as a measurement (`namedMeasurement`). That rule lives here, not
 * in the checker, which stays what the Studio's checks use (S20 follow-up, C64, amended by C65 on 2026-11-26).
 *
 * The step kinds below are where the two still disagree (C3D_S20_TIDY_UP_EVIDENCE.md explains the first run's list).
 * The test fails when a new disagreement appears, and when one listed here no longer happens, so the list is always
 * the current one: a fix deletes its line. A step kind is its atom, or its verb and interaction when it has no atom.
 *
 * The fidelity review of S00-S20 (M8, 2026-11-27) adds the other direction and the branches no 3D experiment takes:
 *
 * - The other direction: a part of the state a step kind's contract allows, which no step of that kind changes in
 *   any run, is a promise the checker makes and the runtime never keeps (`unusedDomains`).
 * - The branches: each step is named by the branch of the checker's chain it takes (`branchOf`, in the chain's own
 *   order). The 2D labs that hold the branches the 3D experiments never take are played too (`WIDER`), compared by
 *   the same rules, with their free-text steps answered as `titrationLoop.test.ts` answers them; they need not reach
 *   the end. A branch no shipped step takes at all is listed (`unreachedBranches`), and so is each disagreement the
 *   2D labs show that KNOWN does not (`widerDisagreements`).
 *
 * Those lists are recorded in `golden/effectAgreement.json`, and the test fails both ways against them, as against
 * KNOWN: a change in either direction means the runtime or the checker changed. To write the file from what the runs
 * do now (it was not written when this was added, under the repository's rule that tests are run only when asked):
 *
 *   UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/effectAgreement.test.ts
 *
 * Read the lists it writes before keeping them: each line is either a contract to narrow or a branch to cover.
 */
const KNOWN: Record<string, string> = {
  // The runtime writes a line in the notebook for these physical steps; the checker says they write nothing there.
  // They stay listed, not allowed for every step, so a step that starts writing in the notebook is still noticed.
  "atom.rinse.quantitative-transfer -> evidence": "notebook line",
  "atom.rinse.stirring-rod-into-vessel -> evidence": "notebook line",
  "atom.rinse.clean-titration-receiver -> evidence": "notebook line",
  "atom.rinse.wet-filter-medium -> evidence": "notebook line",
  "atom.rinse.wash-precipitate -> evidence": "notebook line",
  "atom.rinse.condition-burette -> evidence": "notebook line",
  "atom.filter.pour-through-medium -> evidence": "notebook line",
  "atom.transfer.filtrate-to-drain -> evidence": "notebook line",
  "atom.transfer.calorimetry-solution-to-drain -> evidence": "notebook line",
  "atom.stressEquilibrium.reagent-stress -> evidence": "notebook line",
  "atom.stressEquilibrium.thermal-stress -> evidence": "notebook line",
  "atom.place.immersed-ph-probe -> evidence": "notebook line",
  // Tipping a weighed solid into a calorimeter starts its temperature curve.
  "atom.transfer.weighed-sample-to-vessel -> measurement-observation": "the temperature series starts",
  // Readings and fittings the runtime keeps inside an item's contents, where the checker sees material.
  "atom.observe.titration-read-ph -> material": "the pH meter's readout is kept in the probe's contents",
  "atom.observe.close-developing-chamber -> material": "the lid's state is kept in the chamber's contents",
  "atom.observe.open-developing-chamber -> material": "the lid's state is kept in the chamber's contents",
  "atom.observe.extraction-layer-state -> material": "what was seen of the layers is kept in the funnel's contents",
  "atom.observe.identify-extraction-layers-from-evidence -> material": "the layer identity is kept in the funnel's contents",
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The parts of the run's state a step changed, in the effect contract's words. */
const changedDomains = (before: RuntimeState, after: RuntimeState): Set<string> => {
  const changed = new Set<string>();
  const was = new Map(before.equipmentInstances.map((instance) => [instance.id, instance]));
  for (const now of after.equipmentInstances) {
    const old = was.get(now.id);
    if (!old || old.snapZoneId !== now.snapZoneId || old.interactionStatus !== now.interactionStatus) changed.add("equipment");
    // Where an item stands is equipment too: pours, measurements, spots, filtrations, development and stress write the
    // receiver's `location` (the golden review's G3d, 2026-11-29), and a placement writes its place and stacking.
    if (old && !same([old.location, old.x, old.y, old.zIndex, old.rotation], [now.location, now.x, now.y, now.zIndex, now.rotation])) {
      changed.add("equipment");
    }
    // An instrument holding a load: the oven keeps a drying assembly by `instrumentInstanceId`, set on the way in and
    // dropped by the placement that takes it out (G3c).
    if (old && old.instrumentInstanceId !== now.instrumentInstanceId) changed.add("instrument");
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
  // The titration trial record is evidence, as the notebook is: the readings recorded, the accepted endpoint and the
  // archive of rejected trials, written by `save` in `src/runtime/titrationProcedure.ts` (G3a).
  if (!same([before.titrationTrials, before.titrationRejectedTrials], [after.titrationTrials, after.titrationRejectedTrials])) {
    changed.add("evidence");
  }
  if (!same(before.calculations, after.calculations)) changed.add("calculation");
  return changed;
};

/**
 * A step that names the measurement it produces may keep it as a measurement. A titration record operation's
 * `measurementId` names a reading taken earlier, which it records in the trial and the notebook; it produces none
 * (`titrationProcedure.ts`, record-initial and record-final; record-point writes no measurement either), so it gets
 * no allowance (G3b).
 */
const namedMeasurement = (action: ActionDefinition): string[] => {
  const operation = action.parameters.titrationOperation;
  if (typeof operation === "string" && titrationOperations[operation] && operation.startsWith("record-")) return [];
  const named = (key: string) => {
    const value = action.parameters[key];
    return typeof value === "string" && value.trim() !== "";
  };
  return named("measurementId") || named("outputMeasurementId") || action.volume?.outputMeasurementId
    ? ["measurement-observation"]
    : [];
};

const kindOf = (action: ActionDefinition) => action.atomId ?? `${action.verb} as ${resolveActionInteraction(action)?.type}`;

/** The parts of the state `changedDomains` sees; the contract's others (pedagogy, configuration, approval) it cannot. */
const SEEN = new Set(["equipment", "material", "instrument", "measurement-observation", "evidence", "calculation"]);

/** What a step may change: its contract, with an analysis kept as a calculation, and a measurement it names. */
const allowedFor = (action: ActionDefinition): Set<string> => {
  const allowed = new Set<string>([
    ...(deriveActionEffectContract(action).contract?.targets.map(({ domain }) => domain) ?? []),
    ...namedMeasurement(action),
  ]);
  if (allowed.has("analysis")) allowed.add("calculation");
  return allowed;
};

const INTERACTIONS = [
  "dragToZone", "snapIntoTarget", "pourInto", "dispenseDrops", "spotOnto", "rinseTarget", "placeInInstrument", "readInstrument",
  "recordTimeSeries", "recordNotebook", "submitCalculation",
] as const;

/**
 * The branches of the checker's chain, in its order: `deriveActionEffectContract`'s typed handlers, then the observe
 * handlers (`observeHandlerEffectContract`), then the interaction's own contract. `branchOf` follows the chain in
 * `src/domain/atomRegistry.ts`; a branch added there and not here is named by its interaction until it is added.
 */
const BRANCHES: string[] = [
  "titration operation", "extraction identity", "fraction handling", "extraction drain", "extraction operation", "mix by inversion",
  "bench operation", "dissolve by swirling or stirring", "extraction observation", "source inventory", "material transition",
  "material transition, confirmed", "chromatogram development", "resulting final volume", "equilibrium stress",
  "observe: stirrer", "observe: timer", "observe: temperature evidence", "observe: chromatography operation", "observe: chamber operation",
  "observe: visual state", "observe: photometer configuration", "observe: configuration quantity",
  ...INTERACTIONS.map((type) => `interaction: ${type}`),
];

const text = (action: ActionDefinition, key: string): string | undefined => {
  const value = action.parameters[key];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
};

/** The branch of the checker's chain a step takes (see BRANCHES). */
const branchOf = (action: ActionDefinition): string => {
  const type = resolveActionInteraction(action)?.type;
  const { parameters } = action;
  if (typeof parameters.titrationOperation === "string" && titrationOperations[parameters.titrationOperation]) return "titration operation";
  if (action.extractionIdentity) return "extraction identity";
  if (action.fractionHandling) return "fraction handling";
  if (action.extractionDrain) return "extraction drain";
  if (action.extractionOperation) return "extraction operation";
  if (action.verb === "mix" && parameters.mixOperation === "invert") return "mix by inversion";
  if (benchOperationSpec(parameters.benchOperation) && type === "recordNotebook") return "bench operation";
  if (action.verb === "dissolve" && (parameters.mixOperation === "swirl" || parameters.mixOperation === "stir") && type === "recordNotebook") {
    return "dissolve by swirling or stirring";
  }
  if (action.extractionObservation) return "extraction observation";
  if (action.sourceInventory && ["liquid-volume", "solid-mass"].includes(action.sourceInventory.quantityKind ?? "liquid-volume")) return "source inventory";
  if (action.materialTransition) return action.verb === "observe" && type === "recordNotebook" ? "material transition, confirmed" : "material transition";
  if (action.verb === "developChromatogram" && action.atomId === "atom.developChromatogram.develop-strip" && type === "recordNotebook") {
    return "chromatogram development";
  }
  if (action.verb === "dilute" && action.atomId === "atom.dilute.record-resulting-final-volume" && action.volume?.outputMeasurementId) {
    return "resulting final volume";
  }
  if (action.verb === "stressEquilibrium" && type === "recordNotebook") return "equilibrium stress";
  if (action.verb === "observe") {
    if (text(action, "controlType") === "stirrer") return "observe: stirrer";
    if (parameters.waitSeconds !== undefined) return "observe: timer";
    if (text(action, "temperatureEvidenceKind")) return "observe: temperature evidence";
    if (text(action, "chromatographyOperation")) return "observe: chromatography operation";
    if (text(action, "chamberOperation")) return "observe: chamber operation";
    if (text(action, "visualStateTargetInstanceId") && text(action, "observedVisualState")) return "observe: visual state";
    const readFirst = type === "readInstrument" && (text(action, "phReadingMode") === "acceptedEndpoint"
      || text(action, "chromatographyMeasurementType") !== undefined || ["darkZero", "zero", "read"].includes(text(action, "photometerOperation") ?? ""));
    if (!readFirst && text(action, "configurationQuantity")) {
      const photometer = text(action, "photometerInstanceId") !== undefined
        && ["wavelength-scan", "approved-selected-wavelength"].includes(text(action, "photometerConfigurationMode") ?? "");
      return photometer ? "observe: photometer configuration" : "observe: configuration quantity";
    }
  }
  return `interaction: ${type}`;
};

/** What the runs showed, added up over the experiments played. */
interface Tally {
  /** Each disagreement ("<step kind> -> <domain>") and where it was first seen. */
  found: Map<string, string>;
  /** By step kind: what its contract allows (of what `changedDomains` sees), and what its steps changed. */
  allowed: Map<string, Set<string>>;
  changed: Map<string, Set<string>>;
  /** The branches the compared steps took. */
  branches: Set<string>;
  steps: number;
}

const emptyTally = (): Tally => ({ found: new Map(), allowed: new Map(), changed: new Map(), branches: new Set(), steps: 0 });

const into = (map: Map<string, Set<string>>, key: string, values: Iterable<string>) => {
  const set = map.get(key) ?? new Set<string>();
  for (const value of values) set.add(value);
  map.set(key, set);
};

/** Plays one experiment into the tally, comparing each step it completes; gives the run. */
const compare = (name: string, lab: RuntimeDefinition, answers: Record<string, string | number> | undefined, tally: Tally,
  maxActions?: number): AutoPlayResult => {
  const actions = new Map(getActions(lab).map((action) => [action.id, action]));
  let before: RuntimeState | undefined;
  return autoPlay(lab, {
    answers,
    ...(maxActions ? { maxActions } : {}),
    beforeStep: (state) => { before = state; },
    observe: (state, node) => {
      const action = node?.actionId ? actions.get(node.actionId) : undefined;
      if (action && before) {
        tally.steps += 1;
        const kind = kindOf(action);
        const allowed = allowedFor(action);
        const changed = changedDomains(before, state);
        tally.branches.add(branchOf(action));
        into(tally.allowed, kind, [...allowed].filter((domain) => SEEN.has(domain)));
        into(tally.changed, kind, changed);
        for (const domain of changed) {
          const key = `${kind} -> ${domain}`;
          if (!allowed.has(domain) && !tally.found.has(key)) tally.found.set(key, `${name}: ${node!.id}`);
        }
      }
      before = undefined;
    },
  });
};

/**
 * The 2D labs played for the branches no 3D experiment takes (found by reading every shipped step's branch,
 * 2026-11-27): the hand warmer's timed waits; the brass lab's photometer set-up, starting inventory and confirmed
 * material change; the Blue 1 lab's starting inventory. No shipped step takes "observe: visual state" or the
 * learner's own "material transition".
 */
const WIDER = ["hand-warmer-calorimetry", "brass-colorimetry", "blue1-spectroscopy"];

const compile2D = (labId: string): Promise<RuntimeDefinition> =>
  compileBundledLabCompositionWithPolicy({
    authority: "public-bundle", artifact: `public/labs/${labId}.json`, catalogSource: readRepoJson(`public/labs/${labId}.json`),
    resolveTechnique: async (id: string) => readRepoJson(`public/techniques/${id}.json`),
  } as Parameters<typeof compileBundledLabCompositionWithPolicy>[0]) as unknown as Promise<RuntimeDefinition>;

/** The student's written notes and the teacher's written approvals, as `titrationLoop.test.ts` gives them. */
const writtenEntries = (definition: RuntimeDefinition) => Object.fromEntries(getActions(definition)
  .filter((action) => {
    const field = actionInputField(action);
    return field?.required && field.mode !== "choice" && field.mode !== "numeric";
  })
  .map((action) => [action.id, "Recorded as instructed."]));

interface Recorded {
  /** By step kind: what its contract allows that none of its steps changed. */
  unusedDomains: Record<string, string[]>;
  /** The branches no compared step took, 3D or 2D. */
  unreachedBranches: string[];
  /** The disagreements only the 2D labs show, named as KNOWN names them. */
  widerDisagreements: string[];
  /** Where each 2D lab's run ended: "completes", or why and where it stopped. */
  widerRuns: Record<string, string>;
}

const GOLDEN = join(process.cwd(), "src", "studio3d", "__tests__", "golden", "effectAgreement.json");

let labs3d: typeof Labs3D;
beforeEach(async () => { ({ labs3d } = await useBundledFiles()); });
afterEach(releaseBundledFiles);

/** Every shipped and saved 3D experiment, played once for the whole file. */
let played3D: Promise<{ tally: Tally; stopped: string[] }> | undefined;
const play3D = () => played3D ??= (async () => {
  const tally = emptyTally();
  const stopped: string[] = [];
  for (const summary of await labs3d.loadLab3DSummaries()) {
    const run = compare(summary.id, (await labs3d.loadLab3D(summary, defaults(summary))).lab, modelAnswers[summary.id], tally);
    if (!run.completes) stopped.push(summary.id);
  }
  const { build } = await library();
  for (const file of readdirSync(EVIDENCE).filter((name) => name.endsWith(".experiment.json")).sort()) {
    const saved = await evidence(file);
    if (!compare(file, builtOf(await build(saved)).lab, saved.modelAnswers, tally).completes) stopped.push(file);
  }
  return { tally, stopped };
})();

describe("the runtime and the checker's account of what each step does", () => {
  it("disagree only where KNOWN says, over every shipped and saved 3D experiment", async () => {
    const { tally, stopped } = await play3D();
    // The Studio session's first save stops at a balance reading it was not given; every other experiment ends.
    expect(stopped).toEqual(["S11_browser_rebuild_before.experiment.json"]);
    expect(tally.steps).toBeGreaterThan(4900);
    const unexpected = [...tally.found].filter(([kind]) => !(kind in KNOWN)).map(([kind, where]) => `${kind} (${where})`);
    expect(unexpected, "a step changed what the checker says it cannot; see this file's comment").toEqual([]);
    expect(Object.keys(KNOWN).filter((kind) => !tally.found.has(kind)), "no longer happens: delete its line from KNOWN").toEqual([]);
  }, 120_000);

  it("keep to golden/effectAgreement.json in the other direction, and over the branches no 3D experiment takes", async () => {
    const { tally: tally3D } = await play3D();
    const wider = emptyTally();
    const widerRuns: Record<string, string> = {};
    for (const labId of WIDER) {
      const lab = await compile2D(labId);
      const run = compare(`2D ${labId}`, lab, writtenEntries(lab), wider, 20000);
      widerRuns[labId] = run.completes ? "completes" : run.stop ? `${run.stop.kind} at ${run.stop.nodeId}` : "stopped";
    }
    const allowed = new Map<string, Set<string>>();
    const changed = new Map<string, Set<string>>();
    for (const tally of [tally3D, wider]) {
      for (const [kind, domains] of tally.allowed) into(allowed, kind, domains);
      for (const [kind, domains] of tally.changed) into(changed, kind, domains);
    }
    const unusedDomains: Record<string, string[]> = {};
    for (const kind of [...allowed.keys()].sort()) {
      const unused = [...allowed.get(kind)!].filter((domain) => !changed.get(kind)?.has(domain)).sort();
      if (unused.length > 0) unusedDomains[kind] = unused;
    }
    const actual: Recorded = {
      unusedDomains,
      unreachedBranches: BRANCHES.filter((branch) => !tally3D.branches.has(branch) && !wider.branches.has(branch)),
      widerDisagreements: [...wider.found.keys()].filter((kind) => !(kind in KNOWN) && !tally3D.found.has(kind)).sort(),
      widerRuns,
    };
    // Every step's branch is one of BRANCHES: a name the list lacks means branchOf and BRANCHES drifted apart.
    expect([...tally3D.branches, ...wider.branches].filter((branch) => !BRANCHES.includes(branch))).toEqual([]);
    if (process.env.UPDATE_GOLDEN === "1") writeFileSync(GOLDEN, `${JSON.stringify(actual, null, 2)}\n`);
    expect(existsSync(GOLDEN), "golden/effectAgreement.json is missing; see this file's comment").toBe(true);
    const recorded = JSON.parse(readFileSync(GOLDEN, "utf8")) as Recorded;
    expect(actual.unusedDomains, "a contract allows what no step of its kind changes, or a step now changes it").toEqual(recorded.unusedDomains);
    expect(actual.unreachedBranches, "a branch of the checker's chain is newly taken, or no longer taken").toEqual(recorded.unreachedBranches);
    expect(actual.widerDisagreements, "a 2D lab's step changed what the checker says it cannot, or no longer does").toEqual(recorded.widerDisagreements);
    expect(actual.widerRuns).toEqual(recorded.widerRuns);
  }, 240_000);
});
