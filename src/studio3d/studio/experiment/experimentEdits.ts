import type { EquipmentInstance, KineticsModelDefinition, TechniqueConfigurationValue, TechniqueDefinition, TitrationModelDefinition } from "../../../domain/types";
import { equipmentById } from "../../../equipment/catalog";
import { liquidStyleKeys } from "../../../equipment/liquidRendering/styles";
import type { AmountId } from "../../chemistry/workedOut";
import { catalogueTechnique, type CatalogueFile, type CatalogueJob, type CatalogueTechnique } from "../../experiment/catalogue";
import { connectionProblem, declaredIn, suggestConnections } from "../../experiment/connections";
import { kindName, kindText } from "../../experiment/words";
import { liquidIdentity } from "../../chemistry/liquids";
import { printedName, printedRefusal } from "../../experiment/printedLabels";
import type { ContentsMaterial, FormulaChoice } from "../../experiment/partChoices";
import type { PartContentsMaterial, PartProductMaterial, PartWord } from "../../experiment/partSheet";
import { stoppersHandedOn } from "../../experiment/stoppers";
import {
  EXPERIMENT_FORMAT,
  isResultReference,
  isSetupValue,
  MAX_LAB_STEPS,
  MAX_PARTS,
  MAX_STEP_GROUPS,
  type DocumentBenchItem,
  type DocumentChromatographyModel,
  type DocumentLabStep,
  type DocumentPart,
  type DocumentRule,
  type DocumentSetupField,
  type DocumentStepGroup,
  type DocumentValue,
  type ExperimentDocument,
  type ResultReference,
  type SetupValue,
  slugOf,
} from "../../experiment/document";
import { withOffset } from "../../labs3dSetup";

/**
 * The changes a teacher makes to an experiment in the Studio's experiment mode (stage S09 of the composable 3D plan,
 * 2026-11-10): each a pure function from a document to the next one, so the draft hook (`useExperimentDraft.ts`)
 * keeps every version for undo and the tests need no React. None changes the document it is given.
 *
 * A change that cannot be made throws an `EditRefused` whose message is the sentence the teacher reads; the draft
 * stays as it was. A change that leaves the experiment unfinished (a part with no value for a slot, a lab step
 * naming a part that has gone) is made, and the checks (`compose.ts`, `checkExperiment.ts`) say what it still needs.
 *
 * Adding a part gives each item of the part's own starting bench a bench item of its own, except (S10, 2026-11-11,
 * with the parts library given) the vessel it receives the work in, which is the one the part before hands on.
 * Stage S10 also added choosing which bench item does a job, materials, wording and result connections.
 */
export class EditRefused extends Error {}

const refuse = (message: string): never => {
  throw new EditRefused(message);
};

/** `wanted`, or the next free `<stem>-<n>` from 2 on (`graduated-cylinder-1` -> `graduated-cylinder-2`). */
export const freeId = (wanted: string, taken: ReadonlySet<string>): string => {
  if (!taken.has(wanted)) return wanted;
  const stem = wanted.replace(/-\d+$/, "");
  for (let n = 2; ; n += 1) if (!taken.has(`${stem}-${n}`)) return `${stem}-${n}`;
};

/**
 * A new experiment's id, its own: `untitled-experiment-` and eight random hex digits. Every new experiment had the id
 * "untitled-experiment", so the results reader, which tells experiments apart by id, took one experiment's results
 * for a changed version of another (the fidelity review of S00-S20, M1). `getRandomValues` works in every context the
 * Studio runs in, a page served over plain HTTP included.
 */
export const newExperimentId = (): string => {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(4));
  return `untitled-experiment-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

/** A new experiment with nothing in it, the title a new flat experiment has (`useStudio3DDraft.ts`) and an id of its own. */
export const blankExperiment = (): ExperimentDocument => ({
  format: EXPERIMENT_FORMAT,
  formatVersion: 1,
  id: newExperimentId(),
  title: "Untitled experiment",
  description: "",
  audience: "",
  learningGoals: [],
  safetyNotes: [],
  bench: [],
  parts: [],
  setup: [],
  rules: [],
});

const partOf = (document: ExperimentDocument, instanceId: string): DocumentPart =>
  document.parts.find((part) => part.instanceId === instanceId) ?? refuse(`The experiment has no part "${instanceId}".`);

const withPart = (document: ExperimentDocument, instanceId: string, change: (part: DocumentPart) => DocumentPart): ExperimentDocument => {
  partOf(document, instanceId);
  return { ...document, parts: document.parts.map((part) => (part.instanceId === instanceId ? change(part) : part)) };
};

const partName = (part: DocumentPart) => `"${part.title ?? part.instanceId}"`;

/** Part and group ids share one run, so neither may take the other's. */
const runIds = (document: ExperimentDocument) => new Set([...document.parts.map((part) => part.instanceId), ...(document.steps ?? []).map((group) => group.id)]);

// ---------------------------------------------------------------------------------------------------------------
// Parts.

/** A part from the parts library, as the library names it, and the technique it resolves to with nothing chosen. */
export interface PartToAdd {
  entry: CatalogueTechnique;
  technique: TechniqueDefinition;
}

/**
 * The id the next copy of this entry gets: its technique id without the `-3d` a composed twin carries (the id the
 * shipped experiments use: `transfer-3d` -> `transfer`), then `-2`, `-3` for further copies.
 */
export const newPartId = (document: ExperimentDocument, entry: Pick<CatalogueTechnique, "id">): string =>
  freeId(entry.id.replace(/-3d$/, ""), runIds(document));

/**
 * A slot's value when the part is added: the technique's own default, else the parts library's (a setting's value is
 * the sheet's, a need's is the name its stand-in records). Undefined when neither has one: the check then says the
 * part has no value for it, and the Studio asks for one.
 */
export const startingValue = (entry: CatalogueTechnique, slot: { id: string; defaultValue?: TechniqueConfigurationValue }): DocumentValue | undefined =>
  slot.defaultValue
  ?? entry.part.settings.find((setting) => setting.slot === slot.id)?.defaultValue
  ?? entry.part.needs.find((need) => need.slot === slot.id)?.defaultValue;

/**
 * Adds a part at `index` (the end when left out; between two parts at the second one's index). Each item of the
 * part's own starting bench becomes a bench item of the experiment's, its id made free (`beaker-250ml-2`) and its
 * label kept, and does that job in the part. Each slot gets its starting value (`startingValue`). A model slot gets
 * the technique's own model, added to the experiment's models unless one with its id is already there.
 *
 * With the parts library (`library`, S10): the part shares the vessel the part before it hands on (`handedOn`), and
 * each result it reads is connected to the nearest earlier part's result that fits (`suggestConnections`), marked as
 * a guess when another would have fitted as well. A part that takes the vessel still stoppered begins by taking the
 * stopper out (`settleStoppers`, C20).
 */
export const addPart = (document: ExperimentDocument, { entry, technique }: PartToAdd, index = document.parts.length, library?: CatalogueFile): ExperimentDocument => {
  const contract = technique.composition;
  if (!contract || !entry.composable) refuse(`"${technique.title}" cannot be put into an experiment.`);
  if (document.parts.length >= MAX_PARTS) refuse(`An experiment may have at most ${MAX_PARTS} parts.`);
  const instanceId = newPartId(document, entry);
  const at = Math.max(0, Math.min(index, document.parts.length));
  const shared = library ? handedOn(document, at, entry, technique, library) : undefined;
  const taken = new Set(document.bench.map((item) => item.id));
  const items: Record<string, string> = {};
  const bench: DocumentBenchItem[] = [];
  for (const item of technique.initialState.equipment) {
    if (shared?.itemId === item.id) {
      items[item.id] = shared.benchId;
      continue;
    }
    const id = freeId(item.id, taken);
    taken.add(id);
    items[item.id] = id;
    bench.push({ ...structuredClone(item), id } as DocumentBenchItem);
  }
  const values: Record<string, DocumentValue> = {};
  for (const slot of contract!.configurationSlots) {
    const value = startingValue(entry, slot);
    if (value !== undefined) values[slot.id] = value;
  }
  const models: Record<string, string> = {};
  const added: DocumentChromatographyModel[] = [];
  const addedTitration: TitrationModelDefinition[] = [];
  const addedKinetics: KineticsModelDefinition[] = [];
  const present = new Set([...document.chromatographyModels ?? [], ...document.titrationModels ?? [], ...document.kineticsModels ?? []].map((model) => model.id));
  for (const slot of contract!.modelSlots) {
    const model = slot.kind === "chromatography" ? technique.chromatographyModels?.find((candidate) => candidate.id === slot.sourceModelId) : undefined;
    // A titration part's chemistry and a timed-series part's reaction-rate model (S19) are copied as they are.
    const titration = slot.kind === "titration" ? technique.titrationModels?.find((candidate) => candidate.id === slot.sourceModelId) : undefined;
    const kinetics = slot.kind === "kinetics" ? technique.kineticsModels?.find((candidate) => candidate.id === slot.sourceModelId) : undefined;
    const source = model ?? titration ?? kinetics;
    if (!source) continue;
    models[slot.id] = source.id;
    if (present.has(source.id)) continue;
    present.add(source.id);
    // The experiment's copy: compose works each band's expected Rf out from the distances again.
    if (model) added.push({ id: model.id, solventFrontMm: model.solventFrontMm, bands: model.bands.map(({ expectedRf: _rf, ...band }) => ({ ...band })) });
    else if (titration) addedTitration.push(structuredClone(titration));
    else if (kinetics) addedKinetics.push(structuredClone(kinetics));
  }
  const part: DocumentPart = { instanceId, part: entry.id, items, values, ...(Object.keys(models).length ? { models } : {}) };
  const parts = [...document.parts];
  parts.splice(at, 0, part);
  const next: ExperimentDocument = {
    ...document,
    bench: [...document.bench, ...bench],
    parts,
    ...(added.length ? { chromatographyModels: [...(document.chromatographyModels ?? []), ...added] } : {}),
    ...(addedTitration.length ? { titrationModels: [...(document.titrationModels ?? []), ...addedTitration] } : {}),
    ...(addedKinetics.length ? { kineticsModels: [...(document.kineticsModels ?? []), ...addedKinetics] } : {}),
  };
  return library ? connectSuggested(settleStoppers(next, library), instanceId, library) : next;
};

/**
 * Gives each part the stopper step the run order calls for (C20, decided 2026-11-22; `stoppers.ts`): a part that
 * receives an item an earlier part leaves stoppered, and can take the stopper out, takes it out first
 * (`receivesStoppered`, with the stopper's bench item for the step's job); any other part does not. Run after every
 * change to the run order, so a part moved, removed or put between them leaves no step that cannot be done. A
 * stopper a part stops using leaves the bench when no part uses it any more.
 */
export const settleStoppers = (document: ExperimentDocument, library: CatalogueFile): ExperimentDocument => {
  const handsOnOf = (id: string) => catalogueTechnique(library, id)?.part.handsOn;
  const handed = new Map(stoppersHandedOn(document, handsOnOf).map((entry) => [entry.part.instanceId, entry.stopperId]));
  const dropped: string[] = [];
  let changed = false;
  const parts = document.parts.map((part) => {
    const unstopper = handsOnOf(part.part)?.unstopper;
    if (!unstopper) return part;
    const stopperId = handed.get(part.instanceId);
    const jobId = unstopper.stopper.id;
    if (stopperId ? part.receivesStoppered === true && part.items[jobId] === stopperId : !part.receivesStoppered && !(jobId in part.items)) return part;
    changed = true;
    const { receivesStoppered: _was, ...rest } = part;
    const { [jobId]: before, ...items } = part.items;
    if (before !== undefined && before !== stopperId) dropped.push(before);
    return stopperId ? { ...rest, items: { ...items, [jobId]: stopperId }, receivesStoppered: true } : { ...rest, items };
  });
  return changed ? dropUnusedItems({ ...document, parts }, dropped) : document;
};

/**
 * The bench item a part added at `index` takes its work over in: the vessel the part before it hands on (the parts
 * library's `handsOn.passes`), for the job the new part receives in (`handsOn.receives`), when that job allows the
 * vessel's kind. Undefined when there is no part before, either part says nothing, or the kind does not fit; the
 * part then gets an item of its own.
 */
export const handedOn = (
  document: ExperimentDocument,
  index: number,
  entry: CatalogueTechnique,
  technique: TechniqueDefinition,
  library: CatalogueFile,
): { itemId: string; benchId: string } | undefined => {
  const before = document.parts[index - 1];
  const receives = entry.part.handsOn.receives;
  if (!before || !receives || !technique.initialState.equipment.some((item) => item.id === receives)) return undefined;
  const passes = catalogueTechnique(library, before.part)?.part.handsOn.passes;
  const benchId = passes ? before.items[passes] : undefined;
  const item = benchId ? document.bench.find((candidate) => candidate.id === benchId) : undefined;
  const job = entry.part.jobs.find((candidate) => candidate.itemId === receives);
  return item && job?.allowedKinds.includes(item.definitionId) ? { itemId: receives, benchId: item.id } : undefined;
};

/** Connects each result a part reads, and that is not connected yet, as `suggestConnections` suggests. */
const connectSuggested = (document: ExperimentDocument, instanceId: string, library: CatalogueFile): ExperimentDocument => {
  const mine = suggestConnections(document, library).filter((suggestion) => suggestion.part === instanceId);
  if (!mine.length) return document;
  const connections = Object.fromEntries(mine.map((suggestion): [string, ResultReference] => [suggestion.slot, { from: suggestion.from, ...(suggestion.guess ? { guess: true as const } : {}) }]));
  return withPart(document, instanceId, (part) => ({ ...part, values: { ...part.values, ...connections } }));
};

/** The setup fields a value, a bench item's volume or a model's distance names. */
const setupNames = (value: unknown): string[] => (isSetupValue(value) ? [value.setup]
  : Array.isArray(value) ? value.flatMap(setupNames)
    : value && typeof value === "object" ? Object.values(value).flatMap(setupNames) : []);

/**
 * Every setup field the document uses: in a part's values or amounts (S17), a bench item's starting volume or a
 * model's distances.
 */
const usedFields = (document: ExperimentDocument): Set<string> => new Set([
  ...document.parts.flatMap((part) => setupNames([part.values, part.amounts ?? {}])),
  ...document.bench.flatMap((item) => setupNames(item.contents.volumeMl)),
  ...(document.chromatographyModels ?? []).flatMap((model) => setupNames(model)),
]);

/**
 * Drops the `candidates` that nothing uses any more, with the rules that name them: a rule about a field that has
 * gone cannot hold. Fields that were already unused before the change stay, for the check to report.
 */
const dropUnusedFields = (document: ExperimentDocument, candidates: Iterable<string>): ExperimentDocument => {
  const used = usedFields(document);
  const gone = new Set([...candidates].filter((id) => !used.has(id)));
  if (!gone.size) return document;
  return {
    ...document,
    setup: document.setup.filter((field) => !gone.has(field.id)),
    rules: document.rules.filter((rule) => ![...rule.fields, ...(typeof rule.atMost === "string" ? [rule.atMost] : [])].some((id) => gone.has(id))),
  };
};

/**
 * Removes a part, and what only it used: the bench items no other part uses, the setup fields nothing else reads
 * (with their rules), the rules about a vessel that leaves the bench with it, the models no other part binds, its
 * model answers and its place on the canvas. Lab steps that ran after it now run after the part before it (or
 * first). A lab step that names its results stays, and the check says so. With the parts library, the stopper steps
 * follow the new run order (`settleStoppers`).
 *
 * A rule names the vessel it guards (M7 of the fidelity review of S00-S20): its sum is the fields plus what the parts'
 * steps put in that vessel besides them. A vessel leaves the bench here only when no other part uses it, so no step
 * left puts anything in it, and the rule's sum and words are about contents that no longer exist. Such a rule goes
 * with the vessel (test triage, 2026-11-28, group 4). A job moved to another item, or a bench item no part uses taken
 * off the bench, still keeps its rule's sum and clears only the vessel (`withoutVessels`, M7): a moved job's work goes
 * on in its new item.
 */
export const removePart = (document: ExperimentDocument, instanceId: string, library?: CatalogueFile): ExperimentDocument => {
  const removed = partOf(document, instanceId);
  const index = document.parts.indexOf(removed);
  const parts = document.parts.filter((part) => part !== removed);
  const stillUsed = new Set(parts.flatMap((part) => Object.values(part.items)));
  const bench = document.bench.filter((item) => stillUsed.has(item.id) || !Object.values(removed.items).includes(item.id));
  const goneItems = document.bench.filter((item) => !bench.includes(item));
  const goneIds = new Set(goneItems.map((item) => item.id));
  const rules = document.rules.filter((rule) => rule.vessel === undefined || !goneIds.has(rule.vessel));
  const boundModels = new Set(parts.flatMap((part) => Object.values(part.models ?? {})));
  const keeps = (model: { id: string }) => boundModels.has(model.id) || !Object.values(removed.models ?? {}).includes(model.id);
  const models = (document.chromatographyModels ?? []).filter(keeps);
  const titrationModels = (document.titrationModels ?? []).filter(keeps);
  const kineticsModels = (document.kineticsModels ?? []).filter(keeps);
  const before = index > 0 ? document.parts[index - 1].instanceId : undefined;
  const steps = document.steps?.map((group): DocumentStepGroup => {
    if (group.after !== instanceId) return group;
    const { after: _after, ...rest } = group;
    return before ? { ...rest, after: before } : rest;
  });
  const prefix = `${instanceId}--`;
  const answers = document.modelAnswers && Object.fromEntries(Object.entries(document.modelAnswers).filter(([id]) => !id.startsWith(prefix)));
  const { [instanceId]: _place, ...layout } = document.layout ?? {};
  const candidates = [
    ...setupNames([removed.values, removed.amounts ?? {}]),
    ...goneItems.flatMap((item) => setupNames(item.contents.volumeMl)),
    ...(document.chromatographyModels ?? []).filter((model) => !models.includes(model)).flatMap((model) => setupNames(model)),
  ];
  const next: ExperimentDocument = {
    ...document,
    bench,
    parts,
    rules,
    ...(steps ? { steps } : {}),
    ...(document.chromatographyModels ? { chromatographyModels: models } : {}),
    ...(document.titrationModels ? { titrationModels } : {}),
    ...(document.kineticsModels ? { kineticsModels } : {}),
    ...(answers ? { modelAnswers: answers } : {}),
    ...(document.layout ? { layout } : {}),
  };
  if (next.chromatographyModels?.length === 0) delete next.chromatographyModels;
  if (next.titrationModels?.length === 0) delete next.titrationModels;
  if (next.kineticsModels?.length === 0) delete next.kineticsModels;
  const settled = dropUnusedFields(next, candidates);
  return library ? settleStoppers(settled, library) : settled;
};

/** Moves a part to `index` in the run order; the lab steps after it move with it. With the library, so do the stopper steps (`settleStoppers`). */
export const movePart = (document: ExperimentDocument, instanceId: string, index: number, library?: CatalogueFile): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const parts = document.parts.filter((entry) => entry !== part);
  parts.splice(Math.max(0, Math.min(index, parts.length)), 0, part);
  return library ? settleStoppers({ ...document, parts }, library) : { ...document, parts };
};

/** The part's short title on its step cards; an empty one goes back to the technique's own title. */
export const renamePart = (document: ExperimentDocument, instanceId: string, title: string): ExperimentDocument =>
  withPart(document, instanceId, (part) => {
    const { title: _old, ...rest } = part;
    return title.trim() ? { ...rest, title: title.trim() } : rest;
  });

// ---------------------------------------------------------------------------------------------------------------
// Values and the "Before you start" page.

/** Sets a slot's value. A value on the "Before you start" page is changed there (`setSetupField`), never here. */
export const setValue = (document: ExperimentDocument, instanceId: string, slotId: string, value: string | number | boolean): ExperimentDocument =>
  withPart(document, instanceId, (part) => {
    if (isSetupValue(part.values[slotId])) refuse(`${partName(part)}'s "${slotId}" is set on the "Before you start" page; change it there, or take it off that page.`);
    return { ...part, values: { ...part.values, [slotId]: value } };
  });

/** What the teacher reads beside a value on the "Before you start" page: the parts library's label, unit and limits. */
export interface SetupFieldText {
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  help?: string;
}

/**
 * Where a part holds a value: its slot values, or the amounts a worked-out setting is worked out from (S17). The
 * edits below that put a value on the "Before you start" page, take it off or set it from a field work on either.
 */
export type ValuePlace = "values" | "amounts";

const heldIn = (part: DocumentPart, place: ValuePlace): Record<string, DocumentValue | undefined> => (place === "values" ? part.values : part.amounts ?? {});

const holdIn = (part: DocumentPart, place: ValuePlace, key: string, value: number | string | boolean | SetupValue): DocumentPart => {
  if (place === "values") return { ...part, values: { ...part.values, [key]: value } };
  if (typeof value !== "number" && !isSetupValue(value)) return refuse("An amount must be a number.");
  return { ...part, amounts: { ...part.amounts, [key]: value } };
};

/**
 * Puts a slot's value (or, with `place`, an amount) on the "Before you start" page, so the teacher can change it
 * before class: a new field holding the value as its default, and the slot set from the field. A yes-or-no value
 * cannot go there. A value already there is left as it is.
 */
export const exposeValue = (document: ExperimentDocument, instanceId: string, slotId: string, text: SetupFieldText, place: ValuePlace = "values"): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const value = heldIn(part, place)[slotId];
  if (isSetupValue(value)) return document;
  if (typeof value !== "number" && typeof value !== "string") {
    return refuse(value === undefined ? `${partName(part)} has no value for "${slotId}" yet.` : "A yes-or-no value cannot go on the \"Before you start\" page.");
  }
  const id = freeId(slotId, new Set(document.setup.map((field) => field.id)));
  const field: DocumentSetupField = {
    id, label: text.label, kind: typeof value === "number" ? "number" : "text", defaultValue: value,
    ...(text.unit ? { unit: text.unit } : {}),
    ...(text.min !== undefined ? { min: text.min } : {}),
    ...(text.max !== undefined ? { max: text.max } : {}),
    ...(text.help ? { help: text.help } : {}),
  };
  const setup: SetupValue = { setup: id };
  return withPart({ ...document, setup: [...document.setup, field] }, instanceId, (entry) => holdIn(entry, place, slotId, setup));
};

/** A setup value as a plain value: the field's default, plus the offset. */
export const setupValueOf = (document: ExperimentDocument, value: SetupValue): number | string | undefined => {
  const field = document.setup.find((entry) => entry.id === value.setup);
  if (!field) return undefined;
  return value.offset && typeof field.defaultValue === "number" ? withOffset(field.defaultValue, value.offset) : field.defaultValue;
};

/**
 * Takes a slot's value off the "Before you start" page: the slot keeps the value the field gives it now, and the
 * field goes when nothing else uses it.
 */
export const unexposeValue = (document: ExperimentDocument, instanceId: string, slotId: string, place: ValuePlace = "values"): ExperimentDocument => {
  const value = heldIn(partOf(document, instanceId), place)[slotId];
  if (!isSetupValue(value)) return document;
  const plain = setupValueOf(document, value) ?? refuse(`The "Before you start" page has no field "${value.setup}".`);
  const next = withPart(document, instanceId, (part) => holdIn(part, place, slotId, plain));
  return dropUnusedFields(next, [value.setup]);
};

/** A field's words and limits as the teacher types them: an absent or empty one is taken off. */
export interface FieldWords {
  label: string;
  unit?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  help?: string | undefined;
}

/**
 * Rewrites what the teacher reads beside a field on the "Before you start" page: its name, unit, lowest and highest
 * value, and help. Words left empty are taken off; the name cannot be. Only a number field has a unit and limits, and
 * new limits must hold the value the field starts at, so a teacher changes that first. Limits left as they were are
 * not checked again: a field a file brought in with its start outside its limits can still be renamed (S11's
 * fidelity review).
 */
export const setFieldWords = (document: ExperimentDocument, fieldId: string, words: FieldWords): ExperimentDocument => {
  const field = document.setup.find((entry) => entry.id === fieldId) ?? refuse(`The "Before you start" page has no field "${fieldId}".`);
  const label = words.label.trim();
  if (!label) refuse("A field needs a name on the page.");
  const unit = words.unit?.trim();
  const help = words.help?.trim();
  const { min, max } = words;
  if (field.kind !== "number" && (unit || min !== undefined || max !== undefined)) refuse(`"${field.label}" holds text, so it has no unit or limits.`);
  for (const limit of [min, max]) if (limit !== undefined && !Number.isFinite(limit)) refuse("A limit must be a number.");
  if (min !== undefined && max !== undefined && min > max) refuse(`The lowest value, ${min}, is above the highest, ${max}.`);
  const start = field.defaultValue;
  const limitsChanged = min !== field.min || max !== field.max;
  if (limitsChanged && typeof start === "number" && ((min !== undefined && start < min) || (max !== undefined && start > max))) {
    refuse(`"${label}" starts at ${start}, outside the new limits. Change the value it starts at first.`);
  }
  const { unit: _unit, min: _min, max: _max, help: _help, ...rest } = field;
  const next: DocumentSetupField = {
    ...rest, label,
    ...(unit ? { unit } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    ...(help ? { help } : {}),
  };
  return { ...document, setup: document.setup.map((entry) => (entry === field ? next : entry)) };
};

/**
 * Moves a field to `index` on the "Before you start" page, so the page can follow the worksheet's order whatever order
 * the values were ticked in (S11 friction 9). The fields keep their words, limits and values, and the rules are left
 * as they are: a rule names its fields by id.
 */
export const moveSetupField = (document: ExperimentDocument, fieldId: string, index: number): ExperimentDocument => {
  const field = document.setup.find((entry) => entry.id === fieldId) ?? refuse(`The "Before you start" page has no field "${fieldId}".`);
  const setup = document.setup.filter((entry) => entry !== field);
  const at = Math.max(0, Math.min(index, setup.length));
  if (document.setup.indexOf(field) === at) return document;
  setup.splice(at, 0, field);
  return { ...document, setup };
};

/** Changes a field on the "Before you start" page: its label, unit, limits, help or starting value. */
export const setSetupField = (document: ExperimentDocument, fieldId: string, patch: Partial<Omit<DocumentSetupField, "id" | "kind">>): ExperimentDocument => {
  const field = document.setup.find((entry) => entry.id === fieldId) ?? refuse(`The "Before you start" page has no field "${fieldId}".`);
  if (patch.defaultValue !== undefined && typeof patch.defaultValue !== (field.kind === "number" ? "number" : "string")) {
    refuse(`"${field.label}" takes ${field.kind === "number" ? "a number" : "text"}.`);
  }
  return { ...document, setup: document.setup.map((entry) => (entry === field ? { ...entry, ...patch } : entry)) };
};

// ---------------------------------------------------------------------------------------------------------------
// The bench.

const itemOf = (document: ExperimentDocument, id: string): DocumentBenchItem =>
  document.bench.find((item) => item.id === id) ?? refuse(`The bench has no item "${id}".`);

/** Adds a bench item, its id made free. No part uses it until one is given that job (S10). */
export const addBenchItem = (document: ExperimentDocument, item: DocumentBenchItem): ExperimentDocument =>
  ({ ...document, bench: [...document.bench, { ...structuredClone(item), id: freeId(item.id, new Set(document.bench.map((entry) => entry.id))) }] });

/** The document with no rule about a bench item in `gone` (M7): such a rule keeps its sum and loses only its vessel. */
const withoutVessels = (document: ExperimentDocument, gone: ReadonlySet<string>): ExperimentDocument =>
  document.rules.some((rule) => rule.vessel !== undefined && gone.has(rule.vessel))
    ? { ...document, rules: document.rules.map(({ vessel, ...rule }) => (vessel !== undefined && !gone.has(vessel) ? { ...rule, vessel } : rule)) }
    : document;

/** Removes a bench item no part uses; one that does a job in a part stays until that part goes. */
export const removeBenchItem = (document: ExperimentDocument, id: string): ExperimentDocument => {
  const item = itemOf(document, id);
  const users = document.parts.filter((part) => Object.values(part.items).includes(id));
  const names = users.map(partName);
  if (users.length) refuse(`"${item.label}" does a job in ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}, so it stays on the bench while ${users.length === 1 ? "that part is" : "those parts are"} in the experiment.`);
  return dropUnusedFields(withoutVessels({ ...document, bench: document.bench.filter((entry) => entry !== item) }, new Set([id])), setupNames(item.contents.volumeMl));
};

/**
 * Writes a bench item as the starting bench draws it: its place, label and contents. A starting volume set on the
 * "Before you start" page stays set from there while the volume written is the one the page gives; a different
 * volume replaces it. The id and the kind of equipment do not change.
 */
export const writeBenchItem = (document: ExperimentDocument, instance: EquipmentInstance): ExperimentDocument => {
  const stored = itemOf(document, instance.id);
  if (instance.definitionId !== stored.definitionId) refuse(`"${stored.label}" cannot become another kind of equipment here.`);
  const before = stored.contents.volumeMl;
  const keeps = isSetupValue(before) && setupValueOf(document, before) === instance.contents.volumeMl;
  const written: DocumentBenchItem = { ...structuredClone(instance), contents: { ...structuredClone(instance.contents), ...(keeps ? { volumeMl: before } : {}) } };
  const next = { ...document, bench: document.bench.map((item) => (item === stored ? written : item)) };
  return keeps || !isSetupValue(before) ? next : dropUnusedFields(next, [before.setup]);
};

// ---------------------------------------------------------------------------------------------------------------
// Lab steps.

/** Words as an id or a file name (`experiment/document.ts`, where the player's results file also takes it). */
export { slugOf };

/** A group's id from its title, free among the parts and groups: "Check the reading" -> "check-the-reading". */
export const newGroupId = (document: ExperimentDocument, title: string): string => freeId(slugOf(title, "lab-steps"), runIds(document));

/**
 * Adds a group of lab steps after the part `after` (before the first part when left out), after any groups already
 * there. Each step's id is made free among the experiment's lab steps.
 */
export const addStepGroup = (document: ExperimentDocument, group: { title: string; after?: string; steps: DocumentLabStep[] }): ExperimentDocument => {
  if (group.after !== undefined) partOf(document, group.after);
  if ((document.steps ?? []).length >= MAX_STEP_GROUPS) refuse(`An experiment may have at most ${MAX_STEP_GROUPS} groups of lab steps.`);
  const taken = new Set((document.steps ?? []).flatMap((entry) => entry.steps.map((step) => step.id)));
  const stepCount = (document.steps ?? []).reduce((count, entry) => count + entry.steps.length, 0);
  if (stepCount + group.steps.length > MAX_LAB_STEPS) refuse(`An experiment may have at most ${MAX_LAB_STEPS} lab steps.`);
  const steps = group.steps.map((step) => {
    const id = freeId(step.id, taken);
    taken.add(id);
    return { ...structuredClone(step), id };
  });
  const added: DocumentStepGroup = { id: newGroupId(document, group.title), title: group.title, ...(group.after !== undefined ? { after: group.after } : {}), steps };
  return { ...document, steps: [...(document.steps ?? []), added] };
};

const groupOf = (document: ExperimentDocument, groupId: string): DocumentStepGroup =>
  document.steps?.find((group) => group.id === groupId) ?? refuse(`The experiment has no group of lab steps "${groupId}".`);

/** Removes a group of lab steps, with its place on the canvas and the model answers to its steps. */
export const removeStepGroup = (document: ExperimentDocument, groupId: string): ExperimentDocument => {
  const removed = groupOf(document, groupId);
  const steps = document.steps!.filter((group) => group !== removed);
  const { steps: _steps, ...rest } = document;
  const next: ExperimentDocument = steps.length ? { ...document, steps } : rest;
  const stepIds = new Set(removed.steps.map((step) => step.id));
  if (document.modelAnswers) next.modelAnswers = Object.fromEntries(Object.entries(document.modelAnswers).filter(([id]) => !stepIds.has(id)));
  if (document.layout) {
    const { [groupId]: _place, ...layout } = document.layout;
    next.layout = layout;
  }
  return next;
};

/** Changes a group's title, or one of its steps' title and description. */
export const setStepGroup = (document: ExperimentDocument, groupId: string, title: string): ExperimentDocument => {
  const group = groupOf(document, groupId);
  if (!title.trim()) refuse("A group of lab steps needs a title.");
  return { ...document, steps: document.steps!.map((entry) => (entry === group ? { ...entry, title: title.trim() } : entry)) };
};

export const setLabStep = (document: ExperimentDocument, groupId: string, stepId: string, patch: { title?: string; description?: string }): ExperimentDocument => {
  const group = groupOf(document, groupId);
  if (!group.steps.some((step) => step.id === stepId)) refuse(`The group "${group.title}" has no step "${stepId}".`);
  if (Object.values(patch).some((text) => text !== undefined && !text.trim())) refuse("A lab step needs a title and a description.");
  const steps = group.steps.map((step) => (step.id === stepId ? { ...step, ...patch } as DocumentLabStep : step));
  return { ...document, steps: document.steps!.map((entry) => (entry === group ? { ...entry, steps } : entry)) };
};

// ---------------------------------------------------------------------------------------------------------------
// The experiment.

export type ExperimentInfo = Pick<ExperimentDocument, "title" | "description" | "audience" | "learningGoals" | "safetyNotes">;

/** Changes the experiment's title, description, audience, learning goals or safety notes. */
export const setExperimentInfo = (document: ExperimentDocument, patch: Partial<ExperimentInfo>): ExperimentDocument => {
  if (patch.title !== undefined && !patch.title.trim()) refuse("The experiment needs a title.");
  return { ...document, ...patch };
};

/**
 * The experiment's id (S12 friction 10, decided 2026-12-14): the name the build ships it under, `<id>.json`, which
 * the build refuses unless the document's id is its file's name. A new experiment has an id of its own (M1), not one
 * to ship under, so S12 set the shipped id by hand. Lower-case letters and digits in words joined by single hyphens,
 * as the Studio makes a name from a title (`slugOf`). Students never see it.
 */
export const setExperimentId = (document: ExperimentDocument, id: string): ExperimentDocument => {
  const next = id.trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next)) {
    refuse(`An experiment's id is lower-case letters and digits, in words joined by single hyphens, such as “determine-sulfate-in-water”.`);
  }
  return next === document.id ? document : { ...document, id: next };
};

/** Where the canvas draws a part or a group; the build never reads it. */
export const placeOnCanvas = (document: ExperimentDocument, id: string, at: { x: number; y: number }): ExperimentDocument =>
  ({ ...document, layout: { ...document.layout, [id]: { x: Math.round(at.x), y: Math.round(at.y) } } });

/** Forgets every place on the canvas, so the cards line up in the order they run. */
export const clearLayout = (document: ExperimentDocument): ExperimentDocument => {
  if (!document.layout) return document;
  const { layout: _layout, ...rest } = document;
  return rest;
};

// ---------------------------------------------------------------------------------------------------------------
// Equipment: which bench item does each job (stage S10, 2026-11-11).

/** A kind of equipment in a teacher's words (one helper since S18, `experiment/words.ts`), for the editor's own modules. */
export { kindName, kindText };

/** "a, b or c". */
export const orList = (items: string[]): string => (items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items.at(-1)}` : items[0] ?? "");

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A job of a part as the parts library declares it: the part's own item, what it is for, and the kinds that can do it. */
export type JobOf = Pick<CatalogueJob, "itemId" | "label" | "allowedKinds" | "excludes">;

/** Why a kind cannot do a job, with the parts library's reason when it gives one; undefined when it can. */
export const jobRefusal = (part: DocumentPart, job: JobOf, kind: string): string | undefined => {
  if (job.allowedKinds.includes(kind)) return undefined;
  const excluded = job.excludes?.find((entry) => entry.kind === kind);
  const can = job.allowedKinds.length === 1 ? `only ${kindText(job.allowedKinds[0])}` : orList(job.allowedKinds.map(kindText));
  return `${capital(kindText(kind))} cannot be "${job.label}" in ${partName(part)}${excluded ? ` (${excluded.reason})` : ""}; it can be ${can}.`;
};

/** Drops the bench items among `candidates` that no part uses any more, with the setup fields only they used. */
const dropUnusedItems = (document: ExperimentDocument, candidates: string[]): ExperimentDocument => {
  const used = new Set(document.parts.flatMap((part) => Object.values(part.items)));
  const gone = document.bench.filter((item) => candidates.includes(item.id) && !used.has(item.id));
  if (!gone.length) return document;
  return dropUnusedFields(withoutVessels({ ...document, bench: document.bench.filter((item) => !gone.includes(item)) }, new Set(gone.map((item) => item.id))),
    gone.flatMap((item) => setupNames(item.contents.volumeMl)));
};

const jobOf = (part: DocumentPart, job: JobOf): string =>
  part.items[job.itemId] ?? refuse(`${partName(part)} has no job "${job.label}".`);

/**
 * Gives a job to a bench item already on the bench, whose kind the job allows; one item does one job in a part. The
 * item that did the job leaves the bench when no part uses it any more (with a starting volume set only for it on
 * the "Before you start" page). The part is then made for the item's kind (`documentChoices` in `compose.ts`).
 */
export const assignJob = (document: ExperimentDocument, instanceId: string, job: JobOf, benchId: string): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const before = jobOf(part, job);
  const item = itemOf(document, benchId);
  if (before === benchId) return document;
  const refusal = jobRefusal(part, job, item.definitionId);
  if (refusal) refuse(refusal);
  const other = Object.entries(part.items).find(([itemId, id]) => id === benchId && itemId !== job.itemId);
  if (other) refuse(`"${item.label}" already does another job in ${partName(part)}; one bench item does one job in a part.`);
  return dropUnusedItems(withPart(document, instanceId, (entry) => ({ ...entry, items: { ...entry.items, [job.itemId]: benchId } })), [before]);
};

/**
 * Gives a job a new bench item of `kind`, one the job allows: the item that did the job, as it starts (its place and
 * contents), made that kind and named by the catalogue, just after it on the bench. The old item leaves the bench
 * when no part uses it any more.
 */
export const newItemForJob = (document: ExperimentDocument, instanceId: string, job: JobOf, kind: string): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const refusal = jobRefusal(part, job, kind);
  if (refusal) refuse(refusal);
  const before = itemOf(document, jobOf(part, job));
  const id = freeId(`${kind}-1`, new Set(document.bench.map((item) => item.id)));
  const { snapZoneId: _zone, ...rest } = structuredClone(before);
  const item: DocumentBenchItem = { ...rest, ...(before.definitionId === kind && before.snapZoneId ? { snapZoneId: before.snapZoneId } : {}),
    id, definitionId: kind, label: equipmentById.get(kind)?.label ?? kind };
  const bench = [...document.bench];
  bench.splice(bench.indexOf(before) + 1, 0, item);
  return dropUnusedItems(withPart({ ...document, bench }, instanceId, (entry) => ({ ...entry, items: { ...entry.items, [job.itemId]: id } })), [before.id]);
};

/** The bench items no part uses: the check refuses them, and the Studio offers to remove each. */
export const unusedBenchItems = (document: ExperimentDocument): DocumentBenchItem[] => {
  const used = new Set(document.parts.flatMap((part) => Object.values(part.items)));
  return document.bench.filter((item) => !used.has(item.id));
};

// ---------------------------------------------------------------------------------------------------------------
// Results one part reads from another (S10, on S08's connections).

/**
 * Connects a result a part reads (one of its needs, by slot) to a result of a part before it. A connection the
 * check would refuse is not made: the refusal is the check's own sentence (`connectionProblem`).
 */
export const connectResult = (document: ExperimentDocument, instanceId: string, slot: string, from: ResultReference["from"], library: CatalogueFile): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const declared = declaredIn(library);
  const need = declared(part.part)?.needs.find((entry) => entry.slot === slot) ?? refuse(`${partName(part)} reads no result through "${slot}".`);
  const reference: ResultReference = { from: { part: from.part, output: from.output } };
  const problem = connectionProblem({ document, declared }, reference, { name: `The part ${partName(part)}`, place: { part: instanceId }, label: need.label, kind: need.kind, unit: need.unit });
  if (problem) refuse(problem);
  const current = part.values[slot];
  if (isResultReference(current) && current.from.part === from.part && current.from.output === from.output && !current.guess) return document;
  return withPart(document, instanceId, (entry) => ({ ...entry, values: { ...entry.values, [slot]: reference } }));
};

/** Takes a connection (or a name typed by hand) off a result a part reads; the check then says nothing is connected. */
export const disconnectResult = (document: ExperimentDocument, instanceId: string, slot: string): ExperimentDocument => {
  const part = partOf(document, instanceId);
  if (!(slot in part.values)) return document;
  return withPart(document, instanceId, (entry) => {
    const { [slot]: _gone, ...values } = entry.values;
    return { ...entry, values };
  });
};

/** Takes the "guess" mark off a connection the Studio made: the teacher has looked at it and keeps it. */
export const confirmConnection = (document: ExperimentDocument, instanceId: string, slot: string): ExperimentDocument => {
  const value = partOf(document, instanceId).values[slot];
  if (!isResultReference(value) || !value.guess) return document;
  return withPart(document, instanceId, (entry) => ({ ...entry, values: { ...entry.values, [slot]: { from: value.from } } }));
};

// ---------------------------------------------------------------------------------------------------------------
// Materials and wording (S10).

/** The looks a liquid can have: those the liquid colour resolver (`resolveLiquidStyle`) draws, by id. */
export const liquidLooks = (): string[] => [...liquidStyleKeys()];

const sameMaterial = (a: ContentsMaterial, b: ContentsMaterial) =>
  a.label === b.label && a.kind === b.kind && a.visualState === b.visualState && JSON.stringify(a.solutes ?? []) === JSON.stringify(b.solutes ?? []);

/** A part's contents material now: the teacher's choice over the parts library's default. */
const materialNow = (part: DocumentPart, input: PartContentsMaterial): ContentsMaterial =>
  ({ ...input.defaultValue, ...((part.materials ?? {}) as Record<string, Partial<ContentsMaterial> | undefined>)[input.id] });

/**
 * The later parts' contents materials that are the same liquid as this one (S12 friction 3, decided 2026-12-14): the
 * sample was named three times, in the measuring, the transfer and the precipitation. One is the same liquid when
 * the part receives it in a bench item this part uses, or one a part already found uses, and it is exactly what this
 * material is now (name, kind, look and solutes). So a material the teacher has named otherwise is never one.
 */
export const sameLiquidLater = (document: ExperimentDocument, instanceId: string, input: PartContentsMaterial, library: CatalogueFile): Array<{ part: DocumentPart; input: PartContentsMaterial }> => {
  const part = partOf(document, instanceId);
  const now = materialNow(part, input);
  const carrying = new Set(Object.values(part.items));
  const found: Array<{ part: DocumentPart; input: PartContentsMaterial }> = [];
  for (const later of document.parts.slice(document.parts.indexOf(part) + 1)) {
    const inputs = (catalogueTechnique(library, later.part)?.part.materials ?? [])
      .filter((material): material is PartContentsMaterial => material.type === "contents")
      .filter((material) => sameMaterial(materialNow(later, material), now) && material.items.some((itemId) => carrying.has(later.items[itemId])));
    if (!inputs.length) continue;
    inputs.forEach((material) => found.push({ part: later, input: material }));
    Object.values(later.items).forEach((benchId) => carrying.add(benchId));
  }
  return found;
};

/**
 * What a part's vessel starts holding (a contents material input): its name, kind and look. The part's text then
 * names it, and every bench item the part starts it in that holds something is written with it (not an empty one,
 * and not one it receives from a part before); one of those named after the material takes the new name, empty or
 * not. Only a kind the input accepts and a look
 * the liquid colour resolver draws can be chosen; a new look is content, not a choice here. The default again takes
 * the choice away.
 *
 * With the parts library, the later parts' materials that are the same liquid (`sameLiquidLater`) take the change
 * too, each where its input accepts the kind (S12 friction 3).
 */
export const setContentsMaterial = (document: ExperimentDocument, instanceId: string, input: PartContentsMaterial, value: ContentsMaterial, library?: CatalogueFile): ExperimentDocument => {
  if (library) {
    const along = sameLiquidLater(document, instanceId, input, library);
    const changed = setContentsMaterial(document, instanceId, input, value);
    const merged = materialNow(partOf(changed, instanceId), input);
    return along.reduce((current, later) => (merged.kind && !later.input.accepts.includes(merged.kind) ? current
      : setContentsMaterial(current, later.part.instanceId, later.input, merged)), changed);
  }
  const part = partOf(document, instanceId);
  const label = value.label.trim();
  if (!label) refuse(`${capital(input.label)} needs a name.`);
  const merged: ContentsMaterial = { ...input.defaultValue, ...value, label };
  if (merged.kind && !input.accepts.includes(merged.kind)) refuse(`${capital(input.label)} can be ${orList(input.accepts.map((kind) => `a ${kind}`))}, not a ${merged.kind}.`);
  if (merged.visualState && !liquidStyleKeys().includes(merged.visualState)) {
    refuse(`The Studio cannot draw a liquid that looks "${merged.visualState}"; choose one of the looks it offers.`);
  }
  // A bottle with a contents name written on it holds only the liquid that name is (2026-12-25): the bench item doing
  // a job this material fills does not stay silently false; the teacher gives the job another bottle first.
  for (const itemId of input.items) {
    const item = document.bench.find((candidate) => candidate.id === part.items[itemId]);
    if (!item || !printedRefusal(item.definitionId, merged)) continue;
    const known = liquidIdentity(merged) !== undefined;
    refuse(`“${item.label}” is ${kindText(item.definitionId)} with “${printedName(item.definitionId)}” written on it, and ${merged.label} is ${known ? "not that" : "not known to be that"}, so it cannot hold it. Choose another bottle for ${input.label} first, then change the liquid.`);
  }
  const { [input.id]: old, ...others } = (part.materials ?? {}) as Record<string, unknown>;
  const before = { ...input.defaultValue, ...(old as Partial<ContentsMaterial> | undefined) };
  const materials = sameMaterial(merged, input.defaultValue) ? others : { ...others, [input.id]: merged };
  // A vessel the part receives from a part before it holds what that part left, so only the part's own are written.
  const earlier = new Set(document.parts.slice(0, document.parts.indexOf(part)).flatMap((entry) => Object.values(entry.items)));
  const own = new Set(input.items.map((itemId) => part.items[itemId]).filter((id) => id && !earlier.has(id)));
  // An empty vessel (one filled on the bench later) keeps its contents: a name with no liquid would be a false label.
  const holders = new Set([...own].filter((id) => document.bench.find((item) => item.id === id)?.contents.kind !== "empty"));
  const bench = document.bench.map((item) => {
    if (!own.has(item.id)) return item;
    // A vessel named after the material it is for, as the part names it, takes the new name too, empty or not: the
    // sulfate experiment's reagent beaker kept "Sodium carbonate solution" (stage S12, gap 4 in `evidence/C3D_S12_GAPS.md`).
    const label = item.label === before.label ? merged.label : item.label;
    const contents = holders.has(item.id)
      ? { ...item.contents, label: merged.label, ...(merged.kind ? { kind: merged.kind } : {}), ...(merged.visualState ? { visualState: merged.visualState } : {}),
        ...(merged.solutes ? { solutes: structuredClone(merged.solutes) } : {}) }
      : item.contents;
    return label === item.label && contents === item.contents ? item : { ...item, label, contents };
  });
  return withPart({ ...document, bench }, instanceId, (entry) => {
    const { materials: _materials, ...rest } = entry;
    return Object.keys(materials).length ? { ...rest, materials } : rest;
  });
};

/** A substance's id from its name, the way the shipped one is written: "Barium sulfate" is "barium-sulfate". */
export const substanceId = (name: string): string =>
  name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/**
 * What a part's steps make (a product material input), by name. The steps write the name on the mixture they make
 * and the solid the student later collects, and file the substance under the id `substanceId` gives it. Its look is
 * the one the steps give a precipitate, whatever it is called; a look is content, not a choice here (stage S12, gap
 * 1 in `evidence/C3D_S12_GAPS.md`). The default name again takes the choice away.
 */
export const setProductMaterial = (document: ExperimentDocument, instanceId: string, input: PartProductMaterial, name: string): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const substance = name.trim();
  if (!substance) refuse(`${capital(input.label)} needs a name.`);
  const soluteId = substanceId(substance);
  if (!soluteId) refuse(`${capital(input.label)} needs a name with a letter or a digit in it.`);
  const { [input.id]: _old, ...others } = (part.materials ?? {}) as Record<string, unknown>;
  const materials = substance === input.defaultValue.substance ? others : { ...others, [input.id]: { substance, soluteId } };
  return withPart(document, instanceId, (entry) => {
    const { materials: _materials, ...rest } = entry;
    return Object.keys(materials).length ? { ...rest, materials } : rest;
  });
};

/** A wording input's text in a part; empty, or the default, gives the part its own wording back. */
export const setWord = (document: ExperimentDocument, instanceId: string, word: PartWord, text: string): ExperimentDocument =>
  withPart(document, instanceId, (part) => {
    const { [word.id]: _old, ...others } = part.words ?? {};
    const trimmed = text.trim();
    const words = trimmed && trimmed !== word.defaultValue ? { ...others, [word.id]: trimmed } : others;
    const { words: _words, ...rest } = part;
    return Object.keys(words).length ? { ...rest, words } : rest;
  });

/**
 * The teacher's formula for the part's calculate step (stage S06 step 6), or with none the part's own calculation
 * back. Only a part the parts library gives a formula input takes one, each name reads one of the part's needs, and
 * every need is read, as `specialise` asks; the draft's other rules are `readFormula`'s (`partFormula.ts`).
 */
export const setFormula = (document: ExperimentDocument, instanceId: string, formula: FormulaChoice | undefined, catalogue: CatalogueFile): ExperimentDocument => {
  const part = partOf(document, instanceId);
  if (formula) {
    if (!catalogueTechnique(catalogue, part.part)?.part.formula) refuse(`${partName(part)} takes no formula.`);
    const needs = declaredIn(catalogue)(part.part)?.needs ?? [];
    for (const [name, input] of Object.entries(formula.inputs)) {
      if (!needs.some((need) => need.slot === input.need)) refuse(`The formula's “${name}” reads “${input.need}”, which ${partName(part)} does not read.`);
    }
    const unread = needs.filter((need) => !need.optional && !Object.values(formula.inputs).some((input) => input.need === need.slot));
    if (unread.length) refuse(`The formula does not read ${unread.map((need) => need.label).join(" or ")}, which the part's own calculation reads.`);
  }
  return withPart(document, instanceId, (entry) => {
    const { formula: _old, ...rest } = entry;
    return formula ? { ...rest, formula: structuredClone(formula) } : rest;
  });
};

/**
 * Works a number value out from a number field on the "Before you start" page, plus `offset` (the intro's pour, 1 mL
 * under the sample's line: offset -1), so it follows whatever the teacher sets there before class.
 */
export const workOutFrom = (document: ExperimentDocument, instanceId: string, slotId: string, fieldId: string, offset: number, place: ValuePlace = "values"): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const field = document.setup.find((entry) => entry.id === fieldId) ?? refuse(`The "Before you start" page has no field "${fieldId}".`);
  if (field.kind !== "number") refuse(`"${field.label}" is text, so no number can be worked out from it.`);
  if (!Number.isFinite(offset)) refuse("The amount to add needs to be a number.");
  const before = heldIn(part, place)[slotId];
  // An amount is always a number, and may have none yet (a reagent's strength no source gives).
  const numeric = (place === "amounts" && before === undefined) || typeof before === "number"
    || (isSetupValue(before) && document.setup.find((entry) => entry.id === before.setup)?.kind === "number");
  if (!numeric) refuse(`${partName(part)}'s "${slotId}" is not a number.`);
  const next = withPart(document, instanceId, (entry) => holdIn(entry, place, slotId, offset ? { setup: fieldId, offset } : { setup: fieldId }));
  return isSetupValue(before) && before.setup !== fieldId ? dropUnusedFields(next, [before.setup]) : next;
};

/**
 * Sets a value from a field already on the "Before you start" page, as the field holds it, so two parts' values follow
 * one field (S11 friction 12: the filtration and drying parts both read the dry filter paper's mass). Ticking "The
 * teacher can change this before class" in the second part made a second field, so the S11 rebuild had used "Work it
 * out from" with an amount of 0. A number value follows a number field (`workOutFrom` with no offset), a text value a
 * text field. A value with none yet has nothing to compare, so it is given one first. A field the value followed
 * before goes when nothing else uses it.
 */
export const followField = (document: ExperimentDocument, instanceId: string, slotId: string, fieldId: string, place: ValuePlace = "values"): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const field = document.setup.find((entry) => entry.id === fieldId) ?? refuse(`The "Before you start" page has no field "${fieldId}".`);
  if (field.kind === "number") return workOutFrom(document, instanceId, slotId, fieldId, 0, place);
  const before = heldIn(part, place)[slotId];
  if (before === undefined) refuse(`${partName(part)} has no value for "${slotId}" yet.`);
  const text = typeof before === "string" || (isSetupValue(before) && document.setup.find((entry) => entry.id === before.setup)?.kind === "text");
  if (!text) refuse(`${partName(part)}'s "${slotId}" is not text, so it cannot follow "${field.label}".`);
  if (isSetupValue(before) && before.setup === fieldId && before.offset === undefined) return document;
  const next = withPart(document, instanceId, (entry) => holdIn(entry, place, slotId, { setup: fieldId }));
  return isSetupValue(before) && before.setup !== fieldId ? dropUnusedFields(next, [before.setup]) : next;
};

// ---------------------------------------------------------------------------------------------------------------
// What rebuilding the shipped hard-water experiment from nothing needed (stage S11, 2026-11-11): a bench item's
// starting volume on the "Before you start" page, and the rules that page checks. A document could hold both, but no
// change made them, so only a file written by hand had them.

/**
 * Puts a bench item's starting volume on the "Before you start" page, as `exposeValue` does a part's value: a new
 * number field holding the volume as its default (in mL unless `text` says otherwise), and the item's volume set
 * from the field. A volume already there is left as it is; writing the item with another volume
 * (`writeBenchItem`) takes it off again. An item that starts with no volume has none to put there.
 */
export const exposeBenchVolume = (document: ExperimentDocument, itemId: string, text: SetupFieldText): ExperimentDocument => {
  const item = itemOf(document, itemId);
  const volume = item.contents.volumeMl;
  if (isSetupValue(volume)) return document;
  if (typeof volume !== "number") return refuse(`"${item.label}" starts with no volume to put on the "Before you start" page.`);
  const id = freeId(`${itemId}-volume`, new Set(document.setup.map((field) => field.id)));
  const field: DocumentSetupField = {
    id, label: text.label, kind: "number", defaultValue: volume, unit: text.unit ?? "mL",
    ...(text.min !== undefined ? { min: text.min } : {}),
    ...(text.max !== undefined ? { max: text.max } : {}),
    ...(text.help ? { help: text.help } : {}),
  };
  const setup: SetupValue = { setup: id };
  return {
    ...document,
    setup: [...document.setup, field],
    bench: document.bench.map((entry) => (entry === item ? { ...entry, contents: { ...entry.contents, volumeMl: setup } } : entry)),
  };
};

/**
 * Takes a bench item's starting volume off the "Before you start" page: the item keeps the volume the page gives it
 * now, and the field goes when nothing else uses it, with the rules that name it.
 */
export const unexposeBenchVolume = (document: ExperimentDocument, itemId: string): ExperimentDocument => {
  const item = itemOf(document, itemId);
  const volume = item.contents.volumeMl;
  if (!isSetupValue(volume)) return document;
  const plain = setupValueOf(document, volume) ?? refuse(`The "Before you start" page has no field "${volume.setup}".`);
  const next = { ...document, bench: document.bench.map((entry) => (entry === item ? { ...entry, contents: { ...entry.contents, volumeMl: Number(plain) } } : entry)) };
  return dropUnusedFields(next, [volume.setup]);
};

/**
 * Adds a rule the "Before you start" page checks before class: the number fields `fields` added up, plus `plus`,
 * may not be more than `atMost`, a number or another number field. `message` is what the teacher reads when the
 * values they set break it. Whether the starting values keep it is the check's to say, as for any other value. A
 * rule may name the bench item whose contents the sum is (`vessel`, M7); the check then says the least `plus` can be.
 */
export const addRule = (document: ExperimentDocument, rule: DocumentRule): ExperimentDocument => {
  const message = rule.message.trim();
  if (!message) refuse("A rule needs the sentence the teacher reads when the values break it.");
  if (!rule.fields.length) refuse("A rule needs at least one field to add up.");
  if (!Number.isFinite(rule.plus)) refuse("The amount added needs to be a number.");
  if (typeof rule.atMost === "number" && !Number.isFinite(rule.atMost)) refuse("The limit needs to be a number.");
  for (const id of [...rule.fields, ...(typeof rule.atMost === "string" ? [rule.atMost] : [])]) {
    const field = document.setup.find((entry) => entry.id === id) ?? refuse(`The "Before you start" page has no field "${id}".`);
    if (field.kind !== "number") refuse(`"${field.label}" is text, so a rule cannot add it up.`);
  }
  if (rule.vessel !== undefined) itemOf(document, rule.vessel);
  return { ...document, rules: [...document.rules, { fields: [...rule.fields], plus: rule.plus, atMost: rule.atMost, message, ...(rule.vessel !== undefined ? { vessel: rule.vessel } : {}) }] };
};

/** Removes the rule at `index`, as the "Before you start" page lists them. */
export const removeRule = (document: ExperimentDocument, index: number): ExperimentDocument => {
  if (!document.rules[index]) refuse(`The experiment has no rule ${index + 1}.`);
  return { ...document, rules: document.rules.filter((_, at) => at !== index) };
};

// ---------------------------------------------------------------------------------------------------------------
// A setting worked out from amounts (stage S17, 2026-11-20; Emil's yes to `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`).
// The build works it out (`experiment/compose.ts`, `chemistry/workedOut.ts`); these are the teacher's own steps.

/**
 * Turns working the setting out on. The typed value goes, with its "Before you start" field when nothing else uses
 * it: that is the teacher's own step, and the undo list names the value, so one undo brings it back. The amounts
 * the part already holds stay; any it lacks start from `starting` (the reaction's sourced defaults and the sample
 * volume the Studio suggests).
 */
export const startWorkingOut = (document: ExperimentDocument, instanceId: string, slotId: string, starting: Partial<Record<AmountId, number | SetupValue>>): ExperimentDocument => {
  const before = partOf(document, instanceId).values[slotId];
  const next = withPart(document, instanceId, (part) => {
    const { [slotId]: _typed, ...values } = part.values;
    return { ...part, values, amounts: { ...starting, ...part.amounts } };
  });
  return isSetupValue(before) ? dropUnusedFields(next, [before.setup]) : next;
};

/**
 * Turns working out off: the setting is typed as `value`, the last worked-out one, so nothing jumps. The amounts
 * stay in the experiment, unused, so turning it back on is one click.
 */
export const stopWorkingOut = (document: ExperimentDocument, instanceId: string, slotId: string, value: number): ExperimentDocument => {
  if (!Number.isFinite(value)) refuse("The mass to type needs to be a number.");
  return withPart(document, instanceId, (part) => ({ ...part, values: { ...part.values, [slotId]: value } }));
};

/** Sets an amount. One on the "Before you start" page is changed there (`setSetupField`), never here. */
export const setAmount = (document: ExperimentDocument, instanceId: string, amount: AmountId, value: number): ExperimentDocument =>
  withPart(document, instanceId, (part) => {
    if (isSetupValue(part.amounts?.[amount])) refuse(`${partName(part)}'s amount "${amount}" is set on the "Before you start" page; change it there, or take it off that page.`);
    return holdIn(part, "amounts", amount, value);
  });
