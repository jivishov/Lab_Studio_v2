import type { ProcessNode, RuntimeState } from "../../domain/types";
import { runtimeToScene } from "../adapters/runtimeToScene";
import { needWords, stepNeeds, unmetNeeds } from "../equipment3d/modelAbilities";
import { equipment3dReadiness } from "../equipment3d/readiness";
import type { BuiltExperiment } from "../experiment/build";
import { autoPlay, type AutoPlayStop } from "./autoPlay";
import { listText } from "../experiment/words";
import { HEAVY_BENCH, SLOW_BENCH, type BenchLine } from "./benchBudget";
import { benchCost, type BenchCost } from "./benchCost";
import { formatAmount, isDeclaredChange, ledgerChanges, ledgerOf, type Ledger } from "./conservation";

/**
 * Judges a built 3D experiment (stage S03 of the composable 3D plan, 2026-11-10): plays it with the automatic
 * player and reports, in sentences a teacher can read, where it stops, material that appears or vanishes, kinds
 * of equipment with no 3D model, items that do not fit on the shelf, placeholders left in the text, and steps the
 * player did not check. "Completes" is only ever said about the one path the player walked.
 */

/** Every kind of finding. A later stage adds a kind with one line here (S14 "cannot-show", S18 "heavy-bench"). */
export const FINDING_KINDS = [
  "stops", // the automatic player stopped short
  "appears", // material came from nowhere
  "vanishes", // material went nowhere
  "no-model", // a kind of equipment has no 3D model
  "bench-full", // an item does not fit on the shelf
  "placeholder", // `{{` left in text
  "shared-name", // two copies of a part use the same name for something each owns
  "unchecked-path", // a step the player never reached, or a branch it did not take
  "invalid", // a part that is not a valid technique
  "no-build", // the compiler or the validator refused the experiment
  "no-defaults", // a part that cannot build from its own bench and values
  "lost-result", // a copy of a part finished without its own result
  "overfull", // a choice of vessel that the part's own amounts do not fit (S05)
  "unreadable-need", // a result a part reads lands where the compiler renames it, so no connection can reach it (S08)
  "cannot-show", // a step's equipment has a model that lacks an ability the step needs (S14)
  "heavy-bench", // the starting bench is much heavier to draw than any shipped experiment's; a warning, never an error (S18)
] as const;

export type FindingKind = (typeof FINDING_KINDS)[number];

export interface Finding {
  severity: "error" | "warning";
  kind: FindingKind;
  /** One plain sentence a teacher can read. */
  message: string;
  instanceId?: string;
  nodeId?: string;
}

export interface ExperimentVerdict {
  completes: boolean;
  /** Steps the player completed. */
  steps: number;
  findings: Finding[];
}

export interface CheckOptions {
  /** By compiled action id: what a student writes where the player cannot work it out. */
  answers?: Record<string, string | number>;
}

/** The parts of a built experiment the checks read. */
export type CheckedExperiment = Pick<BuiltExperiment, "lab" | "parts">;

/** Where a step sits, for a message: `step "Wet the paper" of "Filtration"`. */
export const stepName = (built: CheckedExperiment, nodeId: string): string => {
  const node = built.lab.process.nodes.find((candidate) => candidate.id === nodeId);
  const part = built.parts.get(nodeId);
  return `step "${node?.title ?? nodeId}"${part ? ` of "${part.title}"` : ""}`;
};

const instanceOf = (built: CheckedExperiment, nodeId: string): string | undefined =>
  built.lab.compositionManifest?.origins.find((origin) => origin.nodeId === nodeId)?.instanceId;

const located = (built: CheckedExperiment, nodeId: string): Pick<Finding, "instanceId" | "nodeId"> => {
  const instanceId = instanceOf(built, nodeId);
  return { ...(instanceId ? { instanceId } : {}), nodeId };
};

const STOP_WORDS: Record<AutoPlayStop["kind"], string> = {
  refused: "the step was refused",
  "cannot-perform": "the player could not do the step",
  "needs-answer": "the step needs an answer the player was not given",
  "loop-limit": "the player gave up after too many tries",
};

export const stopFinding = (built: CheckedExperiment, stop: AutoPlayStop): Finding => ({
  severity: "error",
  kind: "stops",
  message: `The automatic player stopped at ${stepName(built, stop.nodeId)}: ${STOP_WORDS[stop.kind]} ("${stop.reason}").`,
  ...located(built, stop.nodeId),
});

/** Each `{{` in a string anywhere under `value`, with the path to it. */
const placeholdersIn = (value: unknown, path: string, out: Array<{ path: string; text: string }>): void => {
  if (typeof value === "string") {
    for (const match of value.matchAll(/\{\{[^}]*\}?\}?/g)) out.push({ path, text: match[0] });
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => placeholdersIn(item, `${path}[${index}]`, out));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) placeholdersIn(item, `${path}.${key}`, out);
  }
};

const placeholderFindings = (built: CheckedExperiment, state: RuntimeState): Finding[] => {
  const holes: Array<{ path: string; text: string }> = [];
  placeholdersIn(built.lab, "lab", holes);
  placeholdersIn(state.notebook, "notebook", holes);
  placeholdersIn(state.measurements, "measurements", holes);
  const nodes = built.lab.process.nodes;
  const actions = built.lab.actions;
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const hole of holes) {
    const nodeIndex = /^lab\.process\.nodes\[(\d+)\]/.exec(hole.path)?.[1];
    const actionIndex = /^lab\.actions\[(\d+)\]/.exec(hole.path)?.[1];
    const actionId = actionIndex !== undefined ? actions[Number(actionIndex)]?.id : undefined;
    const node: ProcessNode | undefined = nodeIndex !== undefined
      ? nodes[Number(nodeIndex)]
      : actionId ? nodes.find((candidate) => candidate.actionId === actionId) : undefined;
    const key = `${node?.id ?? hole.path}|${hole.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    findings.push({
      severity: "error",
      kind: "placeholder",
      message: node
        ? `The text of ${stepName(built, node.id)} still shows ${hole.text}.`
        : `The experiment's text still shows ${hole.text} (at ${hole.path}).`,
      ...(node ? located(built, node.id) : {}),
    });
  }
  return findings;
};

/** The player's one path: each step with more than one way on, and, when the run completed, each step it never reached. */
const pathFindings = (built: CheckedExperiment, completedNodeIds: string[], completes: boolean): Finding[] => {
  const { nodes, edges } = built.lab.process;
  const findings: Finding[] = [];
  const waysOn = new Map<string, number>();
  for (const edge of edges) waysOn.set(edge.from, (waysOn.get(edge.from) ?? 0) + 1);
  for (const node of nodes) {
    if ((waysOn.get(node.id) ?? 0) > 1) {
      findings.push({ severity: "warning", kind: "unchecked-path", message: `This experiment has a branch at ${stepName(built, node.id)} that was not checked.`, ...located(built, node.id) });
    }
  }
  if (completes) {
    const reached = new Set(completedNodeIds);
    for (const node of nodes) {
      if (!reached.has(node.id)) {
        findings.push({ severity: "warning", kind: "unchecked-path", message: `The automatic player never reached ${stepName(built, node.id)}, so it was not checked.`, ...located(built, node.id) });
      }
    }
  }
  return findings;
};

/**
 * Each step whose equipment has a 3D model that lacks an ability the step needs (S14): the model cannot show what the
 * step does, whatever the runtime allows. Every step is asked, reached or not. An item the step names that never
 * appeared is not judged, and a kind with no model at all is the "no-model" finding's.
 */
const cannotShowFindings = (
  built: CheckedExperiment,
  kinds: ReadonlyMap<string, string>,
  labels: ReadonlyMap<string, string>,
  definitionLabel: ReadonlyMap<string, string>,
  noModel: ReadonlySet<string>,
): Finding[] => {
  const findings: Finding[] = [];
  for (const node of built.lab.process.nodes) {
    const action = node.actionId ? built.lab.actions.find((candidate) => candidate.id === node.actionId) : undefined;
    if (!action) continue;
    for (const need of stepNeeds(action)) {
      const definitionId = need.instanceId ? kinds.get(need.instanceId) : need.definitionId;
      if (!definitionId || noModel.has(definitionId)) continue;
      const unmet = unmetNeeds(definitionId, need.needs);
      if (!unmet.length) continue;
      const name = (need.instanceId ? labels.get(need.instanceId) : undefined) ?? definitionLabel.get(definitionId) ?? definitionId;
      findings.push({
        severity: "error",
        kind: "cannot-show",
        message: `At ${stepName(built, node.id)}, ${name} (${definitionId}, the step's ${need.part}) must ${unmet.map(needWords).join(" and ")}, but its 3D model cannot, so the player cannot show the step.`,
        ...located(built, node.id),
      });
    }
  }
  return findings;
};

const COUNT = new Intl.NumberFormat("en-US");
const TIMES: Record<number, string> = { 2: "twice", 3: "three times", 4: "four times" };

/**
 * The starting bench, when it is past a line in `benchBudget.ts` (S18): a warning, never an error, since a heavy bench
 * that works is the teacher's choice. It gives the bench's counts, the line it crossed and its three heaviest kinds.
 * The lines are provisional until Emil agrees them or a measurement replaces them, and the message says so (M9 of the
 * S00–S20 fidelity review, 2026-11-27).
 */
export const PROVISIONAL_LINES = "These lines are provisional: how fast a bench draws has not yet been measured on a student's device.";

export const heavyBenchFinding = (cost: BenchCost): Finding | undefined => {
  const crossed = (line: BenchLine) => [
    ...(cost.triangles > line.triangles ? [`${COUNT.format(line.triangles)} triangles`] : []),
    ...(cost.draws > line.draws ? [`${COUNT.format(line.draws)} draws`] : []),
  ];
  const slow = crossed(SLOW_BENCH);
  const [line, past] = slow.length ? [SLOW_BENCH, slow] : [HEAVY_BENCH, crossed(HEAVY_BENCH)];
  if (!past.length) return undefined;
  const items = cost.heaviest.slice(0, 3).map((kind) => (kind.copies > 1
    ? `${kind.copies} × ${kind.name} (${COUNT.format(kind.triangles)} triangles together)`
    : `the ${kind.name} (${COUNT.format(kind.triangles)} triangles)`));
  const lead = slow.length ? "This bench will probably be slow to draw" : "This bench is heavy to draw";
  return {
    severity: "warning",
    kind: "heavy-bench",
    message: `${lead}: at the start it draws ${COUNT.format(cost.triangles)} triangles in ${COUNT.format(cost.draws)} draws, past the ${past.length > 1 ? "lines" : "line"} of ${listText(past)} (${TIMES[line.multiple] ?? `${line.multiple} times`} the heaviest experiment that ships). The heaviest items are ${listText(items)}. ${PROVISIONAL_LINES}`,
  };
};

/** The checks above, with the run's final state and stop (which `checkPart` reads for each copy's results). */
export const runExperimentChecks = (
  built: CheckedExperiment,
  options: CheckOptions = {},
): { verdict: ExperimentVerdict; state: RuntimeState; stop?: AutoPlayStop } => {
  const { lab } = built;
  const findings: Finding[] = [];
  const labels = new Map<string, string>();
  const kinds = new Map<string, string>();
  const definitionLabel = new Map<string, string>();
  const overflowing = new Set<string>();
  let ledger: Ledger | undefined;
  let start: RuntimeState | undefined;

  const result = autoPlay(lab, {
    answers: options.answers,
    observe: (state, node) => {
      if (!node) start = state;
      for (const instance of state.equipmentInstances) {
        labels.set(instance.id, instance.label);
        kinds.set(instance.id, instance.definitionId);
        if (!definitionLabel.has(instance.definitionId)) definitionLabel.set(instance.definitionId, instance.label);
      }
      for (const item of runtimeToScene(state, lab).tray) {
        if (!item.spot.overflow || overflowing.has(item.instanceId)) continue;
        overflowing.add(item.instanceId);
        findings.push({
          severity: "error",
          kind: "bench-full",
          message: `${item.label} does not fit on the shelf${node ? ` after ${stepName(built, node.id)}` : " at the start"}.`,
          ...(node ? located(built, node.id) : {}),
        });
      }
      const next = ledgerOf(state);
      if (node && ledger) {
        const action = node.actionId ? lab.actions.find((candidate) => candidate.id === node.actionId) : undefined;
        for (const change of ledgerChanges(ledger, next)) {
          if (isDeclaredChange(action, change)) continue;
          const names = (ids: string[]) => ids.map((id) => labels.get(id) ?? id).join(", ");
          const appears = change.amount > 0;
          const from = change.lostBy.length ? `it left ${names(change.lostBy)}` : "nothing lost it";
          const to = change.gainedBy.length ? `it reached ${names(change.gainedBy)}` : "nothing received it";
          findings.push({
            severity: "warning",
            kind: appears ? "appears" : "vanishes",
            message: `At ${stepName(built, node.id)}, ${formatAmount(change.amount, change.unit)} of ${change.label} ${appears ? "appeared" : "vanished"} (${appears ? `${to}; ${from}` : `${from}; ${to}`}).`,
            ...located(built, node.id),
          });
        }
      }
      ledger = next;
    },
  });

  if (result.stop) findings.push(stopFinding(built, result.stop));
  const noModel = equipment3dReadiness([...definitionLabel.keys()]).missing;
  for (const definitionId of noModel) {
    findings.push({ severity: "error", kind: "no-model", message: `There is no 3D model for ${definitionLabel.get(definitionId)} (${definitionId}), so the player cannot show it.` });
  }
  findings.push(...cannotShowFindings(built, kinds, labels, definitionLabel, new Set(noModel)));
  findings.push(...placeholderFindings(built, result.state));
  findings.push(...pathFindings(built, result.completedNodeIds, result.completes));
  const heavy = heavyBenchFinding(benchCost(lab, start));
  if (heavy) findings.push(heavy);
  return {
    verdict: { completes: result.completes, steps: result.completedNodeIds.length, findings },
    state: result.state,
    ...(result.stop ? { stop: result.stop } : {}),
  };
};

export const checkExperiment = (built: CheckedExperiment, options: CheckOptions = {}): ExperimentVerdict =>
  runExperimentChecks(built, options).verdict;

/** The command's output for one subject: a line for the subject, then each finding under it. */
export const formatVerdict = (subject: string, verdict: ExperimentVerdict): string[] => {
  const errors = verdict.findings.filter((finding) => finding.severity === "error").length;
  const warnings = verdict.findings.length - errors;
  const counts = [errors ? `${errors} error${errors === 1 ? "" : "s"}` : "", warnings ? `${warnings} warning${warnings === 1 ? "" : "s"}` : ""]
    .filter(Boolean).join(", ");
  const run = verdict.completes ? `completes in ${verdict.steps} steps` : `stops after ${verdict.steps} steps`;
  return [
    `${errors ? "FAIL" : "ok  "} ${subject}: ${run}${counts ? `; ${counts}` : ""}`,
    ...verdict.findings.map((finding) => `       ${finding.severity === "error" ? "error  " : "warning"} ${finding.kind}: ${finding.message}`),
  ];
};
