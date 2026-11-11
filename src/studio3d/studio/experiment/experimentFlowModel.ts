import { stepName } from "../../check/checkExperiment";
import { catalogueTechnique, type Catalogue } from "../../experiment/catalogue";
import type { DocumentPart, DocumentStepGroup, ExperimentDocument } from "../../experiment/document";
import { NODE_WIDTH } from "../flowModel";
import { needPoints, resultPoints, type NeedPoint, type ResultPoint } from "./partConnections";
import { capacityWarnings, takesOverText } from "./partEquipment";
import type { ExperimentCheck } from "./useExperimentDraft";

/**
 * The experiment canvas's cards (stage S09 of the composable 3D plan, 2026-11-10): one card per part and one per
 * group of lab steps, in the order the experiment runs them, each with what the last check said about it. Pure, so
 * it is tested without React Flow.
 */

export type RunStatusTone = "ok" | "warn" | "err" | "neutral";

export interface RunStatus {
  tone: RunStatusTone;
  /** A word or two for the card's chip. */
  label: string;
  /** One sentence: why it stops, does not build, or what it warns of. */
  reason?: string;
}

export interface RunCard {
  kind: "part" | "group";
  /** The part's instance id or the group's id. */
  id: string;
  title: string;
  /** The library's name for a part's kind; "Lab steps" for a group. */
  eyebrow: string;
  /** How many steps it has, when the part has been made. */
  steps?: number;
  /** The kinds of equipment a part uses, for the card's thumbnails. */
  equipment: string[];
  status: RunStatus;
  /** What a part takes over from the parts before it, as one sentence (S10), such as "Takes over the 250 mL beaker from “Transfer the sample”." */
  takesOver?: string;
  /** Where the part puts more into a vessel than it holds, one sentence each with both numbers (S10). */
  capacity?: string[];
  /** The values a part reads from a part before it, as points on the card's left (S10). */
  needs?: NeedPoint[];
  /** The results a part records that a later part can read, as points on the card's right (S10). */
  results?: ResultPoint[];
  /** Where the canvas draws it: the teacher's place for it, or its place in the row. */
  position: { x: number; y: number };
}

export type RunEntry = { part: DocumentPart } | { group: DocumentStepGroup };

/**
 * The run, as compose runs it: the groups before the first part, then each part followed by the groups after it. A
 * group after something that is not a part comes last, where the check names it.
 */
export const runOrder = (document: ExperimentDocument): RunEntry[] => {
  const groups = document.steps ?? [];
  const placed = (after?: string): RunEntry[] => groups.filter((group) => group.after === after).map((group) => ({ group }));
  const parts = new Set(document.parts.map((part) => part.instanceId));
  return [
    ...placed(undefined),
    ...document.parts.flatMap((part): RunEntry[] => [{ part }, ...placed(part.instanceId)]),
    ...groups.filter((group) => group.after !== undefined && !parts.has(group.after)).map((group) => ({ group })),
  ];
};

export const entryId = (entry: RunEntry): string => ("part" in entry ? entry.part.instanceId : entry.group.id);

/** The space between two cards in the row. */
const ROW_STEP = NODE_WIDTH + 72;

/** Where something the check names belongs on the canvas: a part's instance id or a group's id. */
export const ownerOf = (document: ExperimentDocument, check: ExperimentCheck | undefined, at: { instanceId?: string; nodeId?: string }): string | undefined => {
  const groups = document.steps ?? [];
  if (at.instanceId && (document.parts.some((part) => part.instanceId === at.instanceId) || groups.some((group) => group.id === at.instanceId))) return at.instanceId;
  const nodeId = at.nodeId;
  if (!nodeId) return undefined;
  const part = document.parts.find((candidate) => nodeId.startsWith(`${candidate.instanceId}--`));
  if (part) return part.instanceId;
  // A group's compiled steps, as the build names them; before a build, as compose names them.
  const built = check?.built?.summary.parts.find((entry) => entry.nodeIds?.includes(nodeId));
  if (built) return built.instanceId;
  return groups.find((group) => group.steps.some((step) => `${step.id}-node` === nodeId))?.id;
};

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** One thing the last check said, with the part or group it belongs to when it names one. */
export interface CheckItem {
  severity: "error" | "warning";
  message: string;
  owner?: string;
}

/**
 * Everything the last check said, once each and in the order it was found: the parts the library would not make,
 * the build's own words, then the automatic player's findings.
 */
export const checkItems = (document: ExperimentDocument, check: ExperimentCheck | undefined): CheckItem[] => {
  if (!check) return [];
  const items: CheckItem[] = [];
  const seen = new Set<string>();
  const add = (severity: CheckItem["severity"], message: string, owner: string | undefined) => {
    const key = `${severity}\u0000${owner ?? ""}\u0000${message}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ severity, message, ...(owner ? { owner } : {}) });
  };
  for (const [owner, message] of check.refusals) add("error", message, owner);
  for (const diagnostic of check.diagnostics) add(diagnostic.severity, diagnostic.message, ownerOf(document, check, diagnostic));
  for (const finding of check.verdict?.findings ?? []) add(finding.severity, finding.message, ownerOf(document, check, finding));
  return items;
};

/**
 * Each card's status from the last check: a part the library would not make; an error that stops the build; where
 * the automatic player stopped, and what it never reached after that; the other problems and warnings; or that it
 * plays through. Before any check, nothing is claimed.
 */
const statuses = (document: ExperimentDocument, run: RunEntry[], check: ExperimentCheck | undefined): Map<string, RunStatus> => {
  const result = new Map<string, RunStatus>();
  const ids = run.map(entryId);
  if (!check) {
    for (const id of ids) result.set(id, { tone: "neutral", label: "Not checked yet" });
    return result;
  }
  const notes = new Map<string, Array<{ severity: "error" | "warning"; message: string; kind?: string }>>();
  const note = (at: { instanceId?: string; nodeId?: string }, entry: { severity: "error" | "warning"; message: string; kind?: string }) => {
    const owner = ownerOf(document, check, at);
    if (owner) notes.set(owner, [...(notes.get(owner) ?? []), entry]);
  };
  for (const diagnostic of check.diagnostics) note(diagnostic, diagnostic);
  const stop = check.verdict?.findings.find((finding) => finding.kind === "stops");
  const stoppedAt = stop ? ownerOf(document, check, stop) : undefined;
  const stopIndex = stoppedAt ? ids.indexOf(stoppedAt) : -1;
  for (const finding of check.verdict?.findings ?? []) if (finding !== stop) note(finding, finding);

  ids.forEach((id, index) => {
    const refusal = check.refusals.get(id);
    const own = notes.get(id) ?? [];
    const errors = own.filter((entry) => entry.severity === "error");
    const warnings = own.filter((entry) => entry.severity === "warning");
    if (refusal) result.set(id, { tone: "err", label: "Cannot be made", reason: refusal });
    // A part added since the last check finished.
    else if ("part" in run[index] && !check.techniques.has(id)) result.set(id, { tone: "neutral", label: "Not checked yet" });
    else if (!check.built && errors.length) result.set(id, { tone: "err", label: "Does not build", reason: errors[0].message });
    else if (!check.built) result.set(id, warnings.length ? { tone: "warn", label: plural(warnings.length, "warning"), reason: warnings[0].message } : { tone: "neutral", label: "Not played" });
    else if (id === stoppedAt) result.set(id, { tone: "err", label: "Stops here", reason: stop!.message });
    // The player never got this far, so "never reached" says nothing more about it.
    else if (stopIndex >= 0 && index > stopIndex) result.set(id, { tone: "neutral", label: "Not reached" });
    else if (errors.length) result.set(id, { tone: "err", label: plural(errors.length, "problem"), reason: errors[0].message });
    else if (warnings.length) result.set(id, { tone: "warn", label: plural(warnings.length, "warning"), reason: warnings[0].message });
    else result.set(id, { tone: "ok", label: "Plays through" });
  });
  return result;
};

/** What the last check means for students (handoff §4.2's top bar), and the part or group it points at. */
export interface RunVerdict {
  tone: RunStatusTone;
  /** A few words, for a chip. */
  label: string;
  /** One sentence, for the top bar. */
  text: string;
  /** The part or group to select, when the verdict names one on the canvas. */
  owner?: string;
}

/**
 * The last check in one sentence: students can complete it, with how many steps; where the automatic player stops,
 * as the part, the step within it and the reason; that it plays through but a problem still needs fixing; or that it
 * does not build, with the first error. Nothing is claimed before the first check, and a failing verdict is never
 * softened: "Students can complete this" is said only when the player completes and no error was found.
 */
export const runVerdict = (document: ExperimentDocument, check: ExperimentCheck | undefined, cards: RunCard[]): RunVerdict => {
  if (!check) return { tone: "neutral", label: "Not checked yet", text: "Not checked yet." };
  const titleOf = (owner: string | undefined) => cards.find((card) => card.id === owner)?.title;
  const pointing = (owner: string | undefined) => (owner && titleOf(owner) ? { owner } : {});
  const { built, verdict } = check;
  if (!built || !verdict) {
    const first = checkItems(document, check).find((item) => item.severity === "error");
    return { tone: "err", label: "Does not build", text: first ? `Does not build: ${first.message}` : "Does not build.", ...pointing(first?.owner) };
  }
  const steps = plural(verdict.steps, "step");
  const stop = verdict.findings.find((finding) => finding.kind === "stops");
  if (stop?.nodeId) {
    const owner = ownerOf(document, check, stop);
    // The step's place among its part's or group's steps, in the order the experiment runs them.
    const index = built.lab.process.nodes.filter((node) => ownerOf(document, check, { nodeId: node.id }) === owner).findIndex((node) => node.id === stop.nodeId);
    const where = [titleOf(owner), owner && index >= 0 ? `step ${index + 1}` : undefined].filter(Boolean).join(", ");
    const prefix = `The automatic player stopped at ${stepName(built, stop.nodeId)}: `;
    const reason = stop.message.startsWith(prefix) ? stop.message.slice(prefix.length) : stop.message;
    return { tone: "err", label: `Stops after ${steps}`, text: `Stops at ${where || stepName(built, stop.nodeId)}: ${reason}`, ...pointing(owner) };
  }
  const problems = verdict.findings.filter((finding) => finding.severity === "error");
  if (!verdict.completes) {
    return { tone: "err", label: `Stops after ${steps}`, text: problems[0]?.message ?? `The automatic player stopped after ${steps}.`, ...pointing(problems[0] && ownerOf(document, check, problems[0])) };
  }
  if (problems.length) {
    const needs = problems.length === 1 ? "a problem needs" : `${problems.length} problems need`;
    return { tone: "err", label: "Not ready for students", text: `Plays through ${steps}, but ${needs} fixing first: ${problems[0].message}`, ...pointing(ownerOf(document, check, problems[0])) };
  }
  return { tone: "ok", label: `Plays through: ${steps}`, text: `Students can complete this: ${steps}` };
};

export const runCards = (document: ExperimentDocument, catalogue: Catalogue | undefined, check: ExperimentCheck | undefined): RunCard[] => {
  const run = runOrder(document);
  const status = statuses(document, run, check);
  const kinds = new Map(document.bench.map((item) => [item.id, item.definitionId]));
  const cards = run.map((entry, index): RunCard => {
    const id = entryId(entry);
    const position = document.layout?.[id] ?? { x: index * ROW_STEP, y: 0 };
    if ("group" in entry) {
      return { kind: "group", id, title: entry.group.title, eyebrow: "Lab steps", steps: entry.group.steps.length, equipment: [], status: status.get(id)!, position };
    }
    const { part } = entry;
    const technique = check?.techniques.get(id);
    const library = catalogue ? catalogueTechnique(catalogue, part.part) : undefined;
    const equipment = [...new Set(Object.values(part.items).map((benchId) => kinds.get(benchId)).filter((kind): kind is string => Boolean(kind)))];
    const capacity = library ? capacityWarnings(document, id, library) : [];
    const needs = catalogue ? needPoints(document, id, catalogue) : [];
    const results = catalogue ? resultPoints(document, id, catalogue) : [];
    return {
      kind: "part",
      id,
      title: part.title ?? technique?.title ?? library?.part.title ?? part.part,
      eyebrow: library?.part.title ?? part.part,
      ...(technique ? { steps: technique.process.nodes.length } : {}),
      equipment,
      status: status.get(id)!,
      ...(capacity.length ? { capacity } : {}),
      ...(needs.length ? { needs } : {}),
      ...(results.length ? { results } : {}),
      position,
    };
  });
  const titleOf = (instanceId: string) => cards.find((card) => card.id === instanceId)?.title ?? instanceId;
  return cards.map((card) => {
    const takesOver = card.kind === "part" ? takesOverText(document, card.id, titleOf) : undefined;
    return takesOver ? { ...card, takesOver } : card;
  });
};
