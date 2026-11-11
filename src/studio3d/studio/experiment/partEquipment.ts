import type { CatalogueFile, CatalogueJob, CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentBenchItem, DocumentPart, ExperimentDocument } from "../../experiment/document";
import { assignJob, kindName, newItemForJob } from "./experimentEdits";

/**
 * What the experiment inspector shows about a part's equipment (stage S10 of the composable 3D plan, 2026-11-11):
 * each job of the part with the bench item doing it, the other bench items and new kinds that could do it, and the
 * parts that share a bench item. Pure, so the tests read it without React; the changes are in `experimentEdits.ts`.
 */

/** One entry in a job's list: a bench item already on the bench (`item:<id>`), or a new one of a kind (`new:<kind>`). */
export interface JobChoice {
  value: string;
  label: string;
}

export interface JobRow {
  job: CatalogueJob;
  /** The bench item doing the job now, by its id in the document's bench. */
  benchId: string;
  item?: DocumentBenchItem;
  /** The other parts that use the same bench item, in the order they run, by instance id. */
  sharedWith: string[];
  /** What could do the job instead; left out when the job allows one kind only, so there is no choice to offer. */
  choices?: JobChoice[];
}

/** The parts that use a bench item, in the order they run. */
export const usersOf = (document: ExperimentDocument, benchId: string): DocumentPart[] =>
  document.parts.filter((part) => Object.values(part.items).includes(benchId));

/** A job the parts library does not declare (it should declare every one): the item's own kind, and only that. */
const undeclaredJob = (itemId: string, item: DocumentBenchItem | undefined): CatalogueJob => ({
  itemId, label: itemId, kind: item?.definitionId ?? itemId, allowedKinds: item ? [item.definitionId] : [],
} as CatalogueJob);

/** How a bench item reads in a job's list: its label, its kind when the label does not say it, and its other parts. */
const itemChoiceLabel = (document: ExperimentDocument, part: DocumentPart, item: DocumentBenchItem, titleOf: (instanceId: string) => string): string => {
  const kind = kindName(item.definitionId);
  const others = usersOf(document, item.id).filter((other) => other !== part).map((other) => titleOf(other.instanceId));
  return [item.label, item.label.toLowerCase() === kind.toLowerCase() ? undefined : kind, others.length ? `in ${others.join(", ")}` : undefined]
    .filter(Boolean).join(" · ");
};

/**
 * Each job of a part, in the parts library's order. A job that allows more than one kind lists, first, the bench
 * items already on the bench of a kind it allows (not one that does another job in this part), then a new item of
 * each kind it allows; a new item of the kind it has now is offered only to stop sharing it with another part.
 */
export const jobRows = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique, titleOf: (instanceId: string) => string): JobRow[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  const declared = entry.part.jobs.filter((job) => job.itemId in part.items);
  const rest = Object.keys(part.items).filter((itemId) => !declared.some((job) => job.itemId === itemId));
  return [...declared.map((job) => job.itemId), ...rest].map((itemId) => {
    const benchId = part.items[itemId];
    const item = document.bench.find((candidate) => candidate.id === benchId);
    const job = declared.find((candidate) => candidate.itemId === itemId) ?? undeclaredJob(itemId, item);
    const sharedWith = usersOf(document, benchId).filter((other) => other !== part).map((other) => other.instanceId);
    const row: JobRow = { job, benchId, ...(item ? { item } : {}), sharedWith };
    if (job.allowedKinds.length < 2) return row;
    const busy = new Set(Object.entries(part.items).filter(([other]) => other !== itemId).map(([, id]) => id));
    const onBench = document.bench.filter((candidate) => job.allowedKinds.includes(candidate.definitionId) && !busy.has(candidate.id));
    const kinds = job.allowedKinds.filter((kind) => !(item && kind === item.definitionId && !sharedWith.length));
    return {
      ...row,
      choices: [
        ...onBench.map((candidate) => ({ value: `item:${candidate.id}`, label: itemChoiceLabel(document, part, candidate, titleOf) })),
        ...kinds.map((kind) => ({ value: `new:${kind}`, label: `Add a new ${kindName(kind)}` })),
      ],
    };
  });
};

/** The change a job's list makes: the bench item chosen (`item:<id>`), or a new one of the kind chosen (`new:<kind>`). */
export const chooseForJob = (document: ExperimentDocument, instanceId: string, job: CatalogueJob, value: string): ExperimentDocument =>
  value.startsWith("new:") ? newItemForJob(document, instanceId, job, value.slice(4)) : assignJob(document, instanceId, job, value.replace(/^item:/, ""));

/** How many of the parts library's jobs offer a real choice of kind, of how many jobs in all. */
export const jobsWithChoice = (catalogue: Pick<CatalogueFile, "parts">): { choice: number; all: number } => {
  const jobs = catalogue.parts.flatMap((part) => part.jobs);
  return { choice: jobs.filter((job) => job.allowedKinds.length > 1).length, all: jobs.length };
};
