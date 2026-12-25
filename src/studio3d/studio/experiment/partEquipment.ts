import { definiteEquipmentLabel } from "../../../domain/equipmentLabels";
import { equipmentById } from "../../../equipment/catalog";
import { jobForLiquid, type CatalogueFile, type CatalogueJob, type CatalogueTechnique } from "../../experiment/catalogue";
import type { ContentsMaterial } from "../../experiment/partChoices";
import type { PartContentsMaterial } from "../../experiment/partSheet";
import { isSetupValue, type DocumentBenchItem, type DocumentPart, type ExperimentDocument } from "../../experiment/document";
import { listText } from "../../experiment/words";
import { assignJob, capital, kindName, newItemForJob, setupValueOf } from "./experimentEdits";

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
  /**
   * What could do the job instead; left out when nothing could: no other bench item of a kind the job allows is free,
   * the job allows no other kind, and the item doing it is not shared.
   */
  choices?: JobChoice[];
}

/** The parts that use a bench item, in the order they run. */
export const usersOf = (document: ExperimentDocument, benchId: string): DocumentPart[] =>
  document.parts.filter((part) => Object.values(part.items).includes(benchId));

/**
 * A part's job as it stands in the document (2026-12-25): with the liquid its item holds there, the teacher's material
 * over the preset's and the part's own (else what the item holds in the part as written), so a bottle with a contents
 * name written on it is offered only for the liquid it names, and refused for any other with the reason
 * (`jobForLiquid`). A job with no such bottle among its kinds is the catalogue's.
 */
export const jobInDocument = (part: DocumentPart, entry: CatalogueTechnique, job: CatalogueJob): CatalogueJob => {
  if (!job.labelledKinds?.length) return job;
  const input = entry.part.materials.find((material): material is PartContentsMaterial => material.type === "contents" && material.items.includes(job.itemId));
  if (!input) return jobForLiquid(job);
  const chosen = (from: Record<string, unknown> | undefined) => from?.[input.id] as Partial<ContentsMaterial> | undefined;
  return jobForLiquid(job, { ...input.defaultValue, ...chosen(entry.preset?.choices.materials), ...chosen(part.materials) });
};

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
 * Each job of a part, in the parts library's order, with a list of what could do it instead: first the bench items
 * of a kind it allows (not one that does another job in this part), so a part can share an item an earlier part
 * uses, then a new item of each kind it allows; a new item of the kind it has now is offered only to stop sharing it
 * with another part. A job with nothing else to offer has no list. (Until S11 a job that allows one kind had no list
 * at all, so a teacher could not share, say, the balance between two parts; the rebuild of hard water needed six.)
 * The stopper a part takes out of what it receives (C20) is named by the parts library and has no list: it is the
 * one an earlier part left in, which the run order decides (`settleStoppers`).
 */
export const jobRows = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique, titleOf: (instanceId: string) => string): JobRow[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  const declared = entry.part.jobs.filter((job) => job.itemId in part.items).map((job) => jobInDocument(part, entry, job));
  const rest = Object.keys(part.items).filter((itemId) => !declared.some((job) => job.itemId === itemId));
  return [...declared.map((job) => job.itemId), ...rest].map((itemId) => {
    const benchId = part.items[itemId];
    const item = document.bench.find((candidate) => candidate.id === benchId);
    const unstopper = entry.part.handsOn.unstopper;
    const stopper = part.receivesStoppered && unstopper?.stopper.id === itemId ? unstopper : undefined;
    const job = declared.find((candidate) => candidate.itemId === itemId)
      ?? (stopper ? { itemId, label: stopper.label, kind: stopper.stopper.definitionId, allowedKinds: [stopper.stopper.definitionId] } as CatalogueJob : undefined)
      ?? undeclaredJob(itemId, item);
    const sharedWith = usersOf(document, benchId).filter((other) => other !== part).map((other) => other.instanceId);
    const row: JobRow = { job, benchId, ...(item ? { item } : {}), sharedWith };
    if (stopper) return row;
    const busy = new Set(Object.entries(part.items).filter(([other]) => other !== itemId).map(([, id]) => id));
    const onBench = document.bench.filter((candidate) => job.allowedKinds.includes(candidate.definitionId) && !busy.has(candidate.id));
    const kinds = job.allowedKinds.filter((kind) => !(item && kind === item.definitionId && !sharedWith.length));
    const choices = [
      ...onBench.map((candidate) => ({ value: `item:${candidate.id}`, label: itemChoiceLabel(document, part, candidate, titleOf) })),
      ...kinds.map((kind) => ({ value: `new:${kind}`, label: `Add a new ${kindName(kind)}` })),
    ];
    return choices.some((choice) => choice.value !== `item:${benchId}`) ? { ...row, choices } : row;
  });
};

/** A bench item a part takes over from an earlier part: the item, and the nearest part before it that used it. */
export interface TakenOver {
  benchId: string;
  item?: DocumentBenchItem;
  /** The earlier part, by instance id. */
  from: string;
}

/** The bench items a part takes over from the parts before it, in the order of the part's own items. */
export const takenOver = (document: ExperimentDocument, instanceId: string): TakenOver[] => {
  const index = document.parts.findIndex((candidate) => candidate.instanceId === instanceId);
  if (index < 0) return [];
  const earlier = document.parts.slice(0, index).reverse();
  return [...new Set(Object.values(document.parts[index].items))].flatMap((benchId) => {
    const from = earlier.find((other) => Object.values(other.items).includes(benchId));
    if (!from) return [];
    const item = document.bench.find((candidate) => candidate.id === benchId);
    return [{ benchId, ...(item ? { item } : {}), from: from.instanceId }];
  });
};

/** "a", "a and b", "a, b and c" (one helper since S18, `experiment/words.ts`). */
export { listText };

/**
 * One sentence for a part's card: what it takes over and from which part, such as "Takes over the 250 mL beaker
 * from “Transfer the sample”." Undefined when the part takes nothing over.
 */
export const takesOverText = (document: ExperimentDocument, instanceId: string, titleOf: (instanceId: string) => string): string | undefined => {
  const byPart = new Map<string, string[]>();
  for (const entry of takenOver(document, instanceId)) {
    byPart.set(entry.from, [...(byPart.get(entry.from) ?? []), definiteEquipmentLabel(entry.item?.label ?? entry.benchId)]);
  }
  if (!byPart.size) return undefined;
  return `Takes over ${listText([...byPart].map(([from, labels]) => `${listText(labels)} from “${titleOf(from)}”`))}.`;
};

/** A bench item more than one part uses, with those parts in the order they run (by instance id). */
export interface SharedItem {
  item: DocumentBenchItem;
  parts: string[];
}

/** Every bench item more than one part uses, in the bench's order: how material moves through the experiment. */
export const sharedItems = (document: ExperimentDocument): SharedItem[] =>
  document.bench.map((item) => ({ item, parts: usersOf(document, item.id).map((part) => part.instanceId) })).filter((entry) => entry.parts.length > 1);

/**
 * Where a part puts more into a vessel than the vessel holds, one sentence each with both numbers. The figures are
 * the parts library's capacity declarations (the slots whose values go into an item, added together) and the
 * capacity of the bench item's kind in the equipment catalogue, which is the 3D model's fill capacity too. A
 * declaration with a slot that has no number here (a connected result, a value not given yet) is not checked.
 */
export const capacityWarnings = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique): string[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  const numberOf = (slot: string): number | undefined => {
    const stored = part.values[slot];
    const value = isSetupValue(stored) ? setupValueOf(document, stored) : stored;
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  };
  const labelOf = (slot: string) => entry.part.settings.find((setting) => setting.slot === slot)?.label ?? slot;
  return entry.part.capacity.flatMap(({ itemId, slots }) => {
    const item = document.bench.find((candidate) => candidate.id === part.items[itemId]);
    const capacity = item ? equipmentById.get(item.definitionId)?.capacity : undefined;
    if (!item || !capacity || capacity.unit !== "mL" || !(capacity.amount > 0) || !slots.length) return [];
    const amounts = slots.map((slot) => ({ slot, amount: numberOf(slot) }));
    if (amounts.some(({ amount }) => amount === undefined)) return [];
    const total = Math.round(amounts.reduce((sum, { amount }) => sum + amount!, 0) * 1e6) / 1e6;
    if (total <= capacity.amount) return [];
    const what = amounts.map(({ slot, amount }) => `“${labelOf(slot)}”: ${amount} mL`).join(", ");
    return [`${capital(definiteEquipmentLabel(item.label))} holds ${capacity.amount} mL, but this part puts ${total} mL in it (${what}).`];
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
