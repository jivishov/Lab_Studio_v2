import type { LabDefinition, ProcessNode } from "../../domain/types";
import type { Lab3DSummary } from "../labs3dSetup";

/**
 * Whether two built experiments are the same apart from names (stage S11 of the composable 3D plan, 2026-11-11).
 * A teacher who builds an experiment in the Studio names its parts and bench items differently from a shipped file,
 * so each experiment's names are first rewritten by position, and only then are the two compared.
 *
 * The names rewritten, everywhere they appear, compiled names included:
 * - each part, by the order its first step comes in the run ("part 1", "part 2"). A part's id stands at the front of
 *   every name the compiler gives inside it (`transfer--rinse-node`), and in fields that name a part
 *   (`instanceId`). Nowhere else: a part's id is often an ordinary word ("transfer" is also a verb);
 * - each bench item, by the order the run first uses it ("item 1", "item 2"); an item no step uses, by its kind and
 *   its place among the unused items of that kind ("unused funnel-stand 1"). An item's id is matched only as a
 *   whole value, which is how the compiler writes it;
 * - each step the experiment itself adds, outside any part, by its place in the run ("lab step 1");
 * - each setup field, by its place on the "Before you start" page ("setup field 1"), in the rules too (added in S11's
 *   step 2, when the rebuild's "targetVolumeMl" met the shipped file's hand-written "sampleVolumeMl"). The Studio
 *   makes a new field's id from the value it sets, and a teacher cannot change it, but the page does show it, as a
 *   grey tag beside the field's name. So a field whose id differs is reported apart, in `fieldIds` (the stage's
 *   fidelity review).
 *
 * What is compared: the parts' kinds in order; the steps in run order with their actions and parameters; how the
 * steps lead from one to the next; the starting bench (kinds, places, contents, amounts) as a set; the kinds of
 * equipment; the assessments; any models; the setup fields with their limits and targets; and the rules.
 *
 * What is left out: names, the experiment's id, its title and description, the parts' titles (all of which a
 * teacher may reword), the canvas layout (it is not in a built experiment) and the record-keeping metadata.
 *
 * Text a student or teacher reads (step titles and descriptions, labels, hints, feedback, questions, notes,
 * learning goals, safety notes) is compared too, but reported apart, in `wording`, because whether wording belongs
 * in "the same" is Emil's to decide (the stage brief's known unknowns). So is a bench holding the same items in
 * another order, in `benchOrder`, and a setup field with another id, in `fieldIds`. `same` reads `differences`
 * alone. Each entry is one plain sentence.
 */
export interface SameExperimentResult {
  same: boolean;
  /** What the experiments do differently. */
  differences: string[];
  /** Text a reader sees that differs, where the behaviour is the same. */
  wording: string[];
  /** The bench's items in another order, where the items are the same. */
  benchOrder: string[];
  /** Setup fields, matched by their place on the page, whose ids differ. */
  fieldIds: string[];
}

export type ComparedExperiment = { lab: LabDefinition; summary: Pick<Lab3DSummary, "parts" | "setup" | "rules"> };

/** Keys whose values are text a reader sees, at any depth. */
const WORDING_KEYS = new Set(["title", "description", "label", "hints", "feedback", "stateChanges", "invalidCases", "message",
  "help", "note", "audience", "learningGoals", "safetyNotes", "techniqueTitle"]);
const WORDING_SUFFIX = /(?:Label|Text|Prompt|Question|Note|Recovery|Provenance|Message|Feedback|Description|Title)$/;
const isWording = (key: string) => WORDING_KEYS.has(key) || WORDING_SUFFIX.test(key);
/** A key that holds a kind of equipment, never an item, whatever its value. */
const isKindKey = (key: string) => /definitionId$/i.test(key);

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The steps in the order a run meets them: from the start, following each step's ways on in their listed order. */
export const runOrder = (lab: LabDefinition): ProcessNode[] => {
  const byId = new Map(lab.process.nodes.map((node) => [node.id, node]));
  const next = new Map<string, string[]>();
  for (const edge of lab.process.edges) next.set(edge.from, [...(next.get(edge.from) ?? []), edge.to]);
  const seen = new Set<string>();
  const order: ProcessNode[] = [];
  const stack = [lab.process.startNodeId];
  while (stack.length) {
    const id = stack.pop()!;
    const node = byId.get(id);
    if (!node || seen.has(id)) continue;
    seen.add(id);
    order.push(node);
    stack.push(...[...(next.get(id) ?? [])].reverse());
  }
  return [...order, ...lab.process.nodes.filter((node) => !seen.has(node.id))];
};

interface Names {
  /** The value with every part, item and lab step renamed by position. */
  rename: <T>(value: T) => T;
  /** A renamed part name ("part 2") as a reader says it ("the 2nd part"). */
  partOf: (renamedNodeId: string) => string;
  /** Item names as a reader says them, by renamed name. */
  itemText: Map<string, string>;
}

export const ordinal = (n: number): string => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
};

/**
 * The renaming by position for one experiment. Exported so that a run's end state can be renamed the same way
 * before two runs are compared (the scripted rebuild, `milestoneA.test.ts`).
 */
export const namesByPosition = (experiment: ComparedExperiment): Names => {
  const { lab } = experiment;
  const order = runOrder(lab);
  const instanceOf = new Map((lab.compositionManifest?.origins ?? []).map((origin) => [origin.nodeId, origin.instanceId]));
  const parts = new Map<string, string>();
  const labSteps = new Map<string, string>();
  for (const node of order) {
    const instanceId = instanceOf.get(node.id);
    if (instanceId !== undefined) {
      if (!parts.has(instanceId)) parts.set(instanceId, `part ${parts.size + 1}`);
    } else {
      const name = `lab step ${labSteps.size + 1}`;
      labSteps.set(node.id, name);
      if (node.actionId) labSteps.set(node.actionId, `${name} action`);
    }
  }
  for (const instance of lab.compositionManifest?.instances ?? []) {
    if (!parts.has(instance.instanceId)) parts.set(instance.instanceId, `part ${parts.size + 1}`);
  }
  for (const part of experiment.summary.parts) {
    if (!part.nodeIds && !parts.has(part.instanceId)) parts.set(part.instanceId, `part ${parts.size + 1}`);
  }

  const bench = lab.initialState?.equipment ?? [];
  const itemIds = new Set(bench.map((item) => item.id));
  const items = new Map<string, string>();
  const actions = new Map(lab.actions.map((action) => [action.id, action]));
  const collect = (value: unknown, key = ""): void => {
    if (typeof value === "string") {
      if (!isKindKey(key) && itemIds.has(value) && !items.has(value)) items.set(value, `item ${items.size + 1}`);
    } else if (Array.isArray(value)) value.forEach((entry) => collect(entry, key));
    else if (value && typeof value === "object") for (const [k, entry] of Object.entries(value)) collect(entry, k);
  };
  for (const node of order) {
    collect(node);
    if (node.actionId) collect(actions.get(node.actionId));
  }
  const unusedOfKind = new Map<string, number>();
  for (const item of bench) {
    if (items.has(item.id)) continue;
    const count = (unusedOfKind.get(item.definitionId) ?? 0) + 1;
    unusedOfKind.set(item.definitionId, count);
    items.set(item.id, `unused ${item.definitionId} ${count}`);
  }

  const prefix = parts.size
    ? new RegExp(`(?<![A-Za-z0-9_-])(${[...parts.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|")})--`, "g")
    : undefined;
  const renameString = (value: string, key: string): string => {
    if (!isKindKey(key) && items.has(value)) return items.get(value)!;
    if (labSteps.has(value)) return labSteps.get(value)!;
    if (key === "instanceId" && parts.has(value)) return parts.get(value)!;
    return prefix ? value.replace(prefix, (_, id: string) => `${parts.get(id)}--`) : value;
  };
  const renameValue = (value: unknown, key: string): unknown => {
    if (typeof value === "string") return renameString(value, key);
    if (Array.isArray(value)) return value.map((entry) => renameValue(entry, key));
    if (value instanceof Map) return new Map([...value].map(([k, entry]) => [renameValue(k, key), renameValue(entry, key)]));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, entry]) => [renameString(k, ""), renameValue(entry, k)]));
    }
    return value;
  };

  const itemText = new Map<string, string>();
  for (const item of bench) {
    const name = items.get(item.id)!;
    itemText.set(name, name.startsWith("unused")
      ? `an item no step uses (${item.definitionId})`
      : `the ${ordinal(Number(name.slice(5)))} item the run uses (${item.definitionId})`);
  }
  return {
    rename: <T>(value: T): T => renameValue(value, "") as T,
    partOf: (renamedNodeId) => {
      const part = /^part (\d+)--/.exec(renamedNodeId)?.[1];
      return part ? `the ${ordinal(Number(part))} part` : "outside any part";
    },
    itemText,
  };
};

interface Change { path: string[]; a: unknown; b: unknown; wording: boolean }

/** Every place two values differ, with whether the place is text a reader sees. */
const diff = (a: unknown, b: unknown, path: string[] = [], wording = false, out: Change[] = []): Change[] => {
  if (Object.is(a, b)) return out;
  const bothArrays = Array.isArray(a) && Array.isArray(b);
  const bothObjects = !bothArrays && a !== null && b !== null && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b);
  if (bothArrays) {
    const [x, y] = [a as unknown[], b as unknown[]];
    const flat = [...x, ...y].every((entry) => entry === null || typeof entry !== "object");
    if (flat || x.length !== y.length) {
      if (JSON.stringify(x) !== JSON.stringify(y)) out.push({ path, a, b, wording });
      return out;
    }
    x.forEach((entry, index) => diff(entry, y[index], [...path, `#${index + 1}`], wording, out));
    return out;
  }
  if (bothObjects) {
    const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
    for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[key], y[key], [...path, key], wording || isWording(key), out);
    return out;
  }
  out.push({ path, a, b, wording });
  return out;
};

const shown = (value: unknown): string => {
  if (value === undefined) return "not set";
  const text = typeof value === "string" ? `“${value}”` : JSON.stringify(value);
  return text.length > 90 ? `${text.slice(0, 89)}…` : text;
};

const changeText = (where: string, field: string, change: Change) =>
  `${where}: ${field} is ${shown(change.a)} in the first experiment and ${shown(change.b)} in the second.`;

/** Longest common subsequence of two lists of keys, as pairs of indexes. */
const alignment = (a: string[], b: string[]): Array<[number, number]> => {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const pairs: Array<[number, number]> = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { pairs.push([i, j]); i += 1; j += 1; } else if (table[i + 1][j] >= table[i][j + 1]) i += 1; else j += 1;
  }
  return pairs;
};

/** The ways from step to step, with any step not in `keep` taken out and its ways joined across it. */
const waysThrough = (lab: LabDefinition, rename: Names["rename"], keep: Set<string>): Set<string> => {
  let edges = lab.process.edges.map((edge) => rename({ from: edge.from, to: edge.to, condition: edge.condition }));
  for (const node of lab.process.nodes.map((entry) => rename(entry.id)).filter((id) => !keep.has(id))) {
    const into = edges.filter((edge) => edge.to === node && edge.from !== node);
    const out = edges.filter((edge) => edge.from === node && edge.to !== node);
    edges = [
      ...edges.filter((edge) => edge.from !== node && edge.to !== node),
      ...into.flatMap((edge) => out.map((after) => ({ ...edge, to: after.to }))),
    ];
  }
  return new Set(edges.map((edge) => JSON.stringify([edge.from, edge.to, edge.condition])));
};

const conditionText = (condition: { type: string } & Record<string, unknown>) =>
  condition.type === "validationPassed" ? "once the step is done" : `when ${JSON.stringify(condition)}`;

export const sameExperiment = (first: ComparedExperiment, second: ComparedExperiment): SameExperimentResult => {
  const names = [namesByPosition(first), namesByPosition(second)] as const;
  const differences: string[] = [];
  const wording: string[] = [];
  const benchOrder: string[] = [];
  const fieldIds: string[] = [];
  const report = (where: string, field: (path: string[]) => string, a: unknown, b: unknown) => {
    for (const change of diff(a, b)) (change.wording ? wording : differences).push(changeText(where, field(change.path), change));
  };
  const plainPath = (path: string[]) => `“${path.join(" › ")}”`;

  // The parts' kinds, in run order.
  const kinds = [first, second].map((experiment, side) => {
    const rename = names[side].rename;
    return experiment.summary.parts.filter((part) => !part.nodeIds)
      .map((part) => ({ name: rename({ instanceId: part.instanceId }).instanceId, techniqueId: part.techniqueId }))
      .sort((x, y) => Number(x.name.slice(5)) - Number(y.name.slice(5)));
  });
  if (kinds[0].length !== kinds[1].length) {
    differences.push(`The first experiment has ${kinds[0].length} parts and the second ${kinds[1].length}.`);
  }
  kinds[0].forEach((part, index) => {
    const other = kinds[1][index];
    if (other && other.techniqueId !== part.techniqueId) {
      differences.push(`The ${ordinal(index + 1)} part is “${part.techniqueId}” in the first experiment and “${other.techniqueId}” in the second.`);
    }
  });

  // The steps in run order, each with its action.
  const steps = [first, second].map((experiment, side) => {
    const actions = new Map(experiment.lab.actions.map((action) => [action.id, action]));
    return runOrder(experiment.lab).map((node) => names[side].rename({ node, action: node.actionId ? actions.get(node.actionId) : undefined }));
  });
  const keys = steps.map((list) => list.map((step) => step.node.id));
  const pairs = alignment(keys[0], keys[1]);
  const stepText = (side: number, index: number) => {
    const { node } = steps[side][index];
    return `step ${index + 1}, “${node.title}” (${names[side].partOf(node.id)})`;
  };
  const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  const matched = [new Set(pairs.map(([i]) => i)), new Set(pairs.map(([, j]) => j))];
  for (const [side, other] of [[0, 1], [1, 0]] as const) {
    steps[side].forEach((step, index) => {
      if (matched[side].has(index)) return;
      const elsewhere = keys[other].indexOf(step.node.id);
      if (elsewhere < 0) {
        differences.push(`${capital(stepText(side, index))} is in the ${side === 0 ? "first" : "second"} experiment only.`);
      } else if (side === 0) {
        differences.push(`${capital(stepText(0, index))} in the first experiment is step ${elsewhere + 1} in the second.`);
      }
    });
  }
  for (const [i, j] of pairs) {
    report(capital(stepText(0, i)), (path) => {
      const [root, ...rest] = path;
      if (root === "action" && rest[0] === "parameters" && rest.length > 1) return `the action's parameter “${rest.slice(1).join(" › ")}”`;
      return root === "action" ? `the action's ${plainPath(rest)}` : `the step's ${plainPath(rest)}`;
    }, steps[0][i], steps[1][j]);
  }

  // How the steps they share lead from one to the next.
  const shared = new Set(pairs.map(([i]) => keys[0][i]));
  const ways = [first, second].map((experiment, side) => waysThrough(experiment.lab, names[side].rename, shared));
  const titleOf = new Map(steps[0].map((step, index) => [step.node.id, stepText(0, index)]));
  for (const [side, other] of [[0, 1], [1, 0]] as const) {
    for (const way of ways[side]) {
      if (ways[other].has(way)) continue;
      const [from, to, condition] = JSON.parse(way) as [string, string, { type: string }];
      differences.push(`In the ${side === 0 ? "first" : "second"} experiment only, ${titleOf.get(from) ?? `“${from}”`} leads to ${titleOf.get(to) ?? `“${to}”`} ${conditionText(condition)}.`);
    }
  }

  // The starting bench, as a set, then in order.
  const benches = [first, second].map((experiment, side) => (experiment.lab.initialState?.equipment ?? []).map((item) => names[side].rename(item)));
  const itemText = (name: string) => names[0].itemText.get(name) ?? names[1].itemText.get(name) ?? name;
  const byName = benches.map((items) => new Map(items.map((item) => [item.id, item])));
  for (const [side, other] of [[0, 1], [1, 0]] as const) {
    for (const item of benches[side]) {
      if (!byName[other].has(item.id)) differences.push(`The starting bench: ${itemText(item.id)} is in the ${side === 0 ? "first" : "second"} experiment only.`);
    }
  }
  for (const item of benches[0]) {
    const other = byName[1].get(item.id);
    if (other) report(`The starting bench, ${itemText(item.id)}`, plainPath, item, other);
  }
  const [orderA, orderB] = benches.map((items) => items.map((item) => item.id).filter((id) => byName[0].has(id) && byName[1].has(id)));
  const firstOut = orderA.findIndex((id, index) => orderB[index] !== id);
  if (firstOut >= 0) {
    benchOrder.push(`The starting bench holds the same items in another order, from the ${ordinal(firstOut + 1)} place on: ${itemText(orderA[firstOut])} in the first experiment, ${itemText(orderB[firstOut])} in the second.`);
  }

  // The kinds of equipment, the assessments and any models.
  const kindsOfEquipment = [first, second].map((experiment) => new Set(experiment.lab.equipment));
  for (const [side, other] of [[0, 1], [1, 0]] as const) {
    for (const kind of kindsOfEquipment[side]) {
      if (!kindsOfEquipment[other].has(kind)) differences.push(`The kinds of equipment: “${kind}” is in the ${side === 0 ? "first" : "second"} experiment only.`);
    }
  }
  const assessments = [first, second].map((experiment, side) => new Map(names[side].rename(experiment.lab.assessments).map((rule) => [rule.id, rule])));
  for (const [side, other] of [[0, 1], [1, 0]] as const) {
    for (const id of assessments[side].keys()) {
      if (!assessments[other].has(id)) differences.push(`The assessment “${id}” is in the ${side === 0 ? "first" : "second"} experiment only.`);
    }
  }
  for (const [id, rule] of assessments[0]) {
    if (assessments[1].has(id)) report(`The assessment “${id}”`, plainPath, rule, assessments[1].get(id));
  }
  const models = [first, second].map((experiment, side) => names[side].rename({
    titrationModels: experiment.lab.titrationModels,
    chromatographyModels: experiment.lab.chromatographyModels,
    kineticsModels: experiment.lab.kineticsModels,
  }));
  report("The models", plainPath, models[0], models[1]);

  // The experiment's own words for its readers.
  const own = (lab: LabDefinition) => ({ audience: lab.audience, learningGoals: lab.learningGoals, safetyNotes: lab.safetyNotes });
  report("The experiment", plainPath, own(first.lab), own(second.lab));

  // The setup fields and the rules, in order. A field's id is a name as well: the Studio makes it from the value the
  // field sets ("targetVolumeMl") and a teacher cannot choose it, so each field is named by its place. The page shows
  // the id as a grey tag, so an id that differs is reported apart.
  const fieldNames = [first, second].map((experiment) => new Map(experiment.summary.setup.map((field, index) => [field.id, `setup field ${index + 1}`])));
  const fieldName = (side: number, id: string) => fieldNames[side].get(id) ?? id;
  const setups = [first, second].map((experiment, side) => names[side].rename(experiment.summary.setup.map((field) => ({ ...field, id: fieldName(side, field.id) }))));
  if (setups[0].length !== setups[1].length) {
    differences.push(`The first experiment has ${setups[0].length} setup fields and the second ${setups[1].length}.`);
  }
  setups[0].forEach((field, index) => {
    if (setups[1][index]) report(`Setup field ${index + 1} (“${field.label}”)`, plainPath, field, setups[1][index]);
  });
  first.summary.setup.forEach((field, index) => {
    const other = second.summary.setup[index];
    if (other && other.id !== field.id) {
      fieldIds.push(`Setup field ${index + 1} (“${field.label}”) is called “${field.id}” in the first experiment and “${other.id}” in the second.`);
    }
  });
  // A rule's vessel (M7) is a bench item, named by its place as every item is.
  const rules = [first, second].map((experiment, side) => experiment.summary.rules.map((rule) => ({
    ...rule,
    fields: rule.fields.map((id) => fieldName(side, id)),
    atMost: typeof rule.atMost === "string" ? fieldName(side, rule.atMost) : rule.atMost,
    ...(rule.vessel !== undefined ? { vessel: names[side].rename(rule.vessel) } : {}),
  })));
  if (rules[0].length !== rules[1].length) {
    differences.push(`The first experiment has ${rules[0].length} rules and the second ${rules[1].length}.`);
  }
  rules[0].forEach((rule, index) => {
    if (rules[1][index]) report(`Rule ${index + 1}`, plainPath, rule, rules[1][index]);
  });

  return { same: differences.length === 0, differences, wording, benchOrder, fieldIds };
};
