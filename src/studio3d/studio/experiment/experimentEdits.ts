import type { EquipmentInstance, TechniqueConfigurationValue, TechniqueDefinition } from "../../../domain/types";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import {
  EXPERIMENT_FORMAT,
  isSetupValue,
  type DocumentBenchItem,
  type DocumentChromatographyModel,
  type DocumentLabStep,
  type DocumentPart,
  type DocumentSetupField,
  type DocumentStepGroup,
  type DocumentValue,
  type ExperimentDocument,
  type SetupValue,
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
 * Bench items are not shared between parts here: adding a part gives each item of the part's own starting bench a
 * bench item of its own. Sharing by default, and choosing which item does a job, are stage S10's.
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

/** A new experiment with nothing in it; the same id and title a new flat experiment had (`useStudio3DDraft.ts`). */
export const blankExperiment = (): ExperimentDocument => ({
  format: EXPERIMENT_FORMAT,
  formatVersion: 1,
  id: "untitled-experiment",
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
 */
export const addPart = (document: ExperimentDocument, { entry, technique }: PartToAdd, index = document.parts.length): ExperimentDocument => {
  const contract = technique.composition;
  if (!contract || !entry.composable) refuse(`"${technique.title}" cannot be put into an experiment.`);
  const instanceId = newPartId(document, entry);
  const taken = new Set(document.bench.map((item) => item.id));
  const items: Record<string, string> = {};
  const bench: DocumentBenchItem[] = [];
  for (const item of technique.initialState.equipment) {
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
  const present = new Set((document.chromatographyModels ?? []).map((model) => model.id));
  for (const slot of contract!.modelSlots) {
    const model = slot.kind === "chromatography" ? technique.chromatographyModels?.find((candidate) => candidate.id === slot.sourceModelId) : undefined;
    if (!model) continue;
    models[slot.id] = model.id;
    if (present.has(model.id)) continue;
    present.add(model.id);
    // The experiment's copy: compose works each band's expected Rf out from the distances again.
    added.push({ id: model.id, solventFrontMm: model.solventFrontMm, bands: model.bands.map(({ expectedRf: _rf, ...band }) => ({ ...band })) });
  }
  const part: DocumentPart = { instanceId, part: entry.id, items, values, ...(Object.keys(models).length ? { models } : {}) };
  const parts = [...document.parts];
  parts.splice(Math.max(0, Math.min(index, parts.length)), 0, part);
  return {
    ...document,
    bench: [...document.bench, ...bench],
    parts,
    ...(added.length ? { chromatographyModels: [...(document.chromatographyModels ?? []), ...added] } : {}),
  };
};

/** The setup fields a value, a bench item's volume or a model's distance names. */
const setupNames = (value: unknown): string[] => (isSetupValue(value) ? [value.setup]
  : Array.isArray(value) ? value.flatMap(setupNames)
    : value && typeof value === "object" ? Object.values(value).flatMap(setupNames) : []);

/** Every setup field the document uses: in a part's values, a bench item's starting volume or a model's distances. */
const usedFields = (document: ExperimentDocument): Set<string> => new Set([
  ...document.parts.flatMap((part) => setupNames(part.values)),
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
 * (with their rules), the models no other part binds, its model answers and its place on the canvas. Lab steps that
 * ran after it now run after the part before it (or first). A lab step that names its results stays, and the check
 * says so.
 */
export const removePart = (document: ExperimentDocument, instanceId: string): ExperimentDocument => {
  const removed = partOf(document, instanceId);
  const index = document.parts.indexOf(removed);
  const parts = document.parts.filter((part) => part !== removed);
  const stillUsed = new Set(parts.flatMap((part) => Object.values(part.items)));
  const bench = document.bench.filter((item) => stillUsed.has(item.id) || !Object.values(removed.items).includes(item.id));
  const boundModels = new Set(parts.flatMap((part) => Object.values(part.models ?? {})));
  const models = (document.chromatographyModels ?? []).filter((model) => boundModels.has(model.id) || !Object.values(removed.models ?? {}).includes(model.id));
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
    ...setupNames(removed.values),
    ...document.bench.filter((item) => !bench.includes(item)).flatMap((item) => setupNames(item.contents.volumeMl)),
    ...(document.chromatographyModels ?? []).filter((model) => !models.includes(model)).flatMap((model) => setupNames(model)),
  ];
  const next: ExperimentDocument = {
    ...document,
    bench,
    parts,
    ...(steps ? { steps } : {}),
    ...(document.chromatographyModels ? { chromatographyModels: models } : {}),
    ...(answers ? { modelAnswers: answers } : {}),
    ...(document.layout ? { layout } : {}),
  };
  if (next.chromatographyModels?.length === 0) delete next.chromatographyModels;
  return dropUnusedFields(next, candidates);
};

/** Moves a part to `index` in the run order; the lab steps after it move with it. */
export const movePart = (document: ExperimentDocument, instanceId: string, index: number): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const parts = document.parts.filter((entry) => entry !== part);
  parts.splice(Math.max(0, Math.min(index, parts.length)), 0, part);
  return { ...document, parts };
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
 * Puts a slot's value on the "Before you start" page, so the teacher can change it before class: a new field
 * holding the value as its default, and the slot set from the field. A yes-or-no value cannot go there. A value
 * already there is left as it is.
 */
export const exposeValue = (document: ExperimentDocument, instanceId: string, slotId: string, text: SetupFieldText): ExperimentDocument => {
  const part = partOf(document, instanceId);
  const value = part.values[slotId];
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
  return withPart({ ...document, setup: [...document.setup, field] }, instanceId, (entry) => ({ ...entry, values: { ...entry.values, [slotId]: setup } }));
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
export const unexposeValue = (document: ExperimentDocument, instanceId: string, slotId: string): ExperimentDocument => {
  const value = partOf(document, instanceId).values[slotId];
  if (!isSetupValue(value)) return document;
  const plain = setupValueOf(document, value) ?? refuse(`The "Before you start" page has no field "${value.setup}".`);
  const next = withPart(document, instanceId, (part) => ({ ...part, values: { ...part.values, [slotId]: plain } }));
  return dropUnusedFields(next, [value.setup]);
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

/** Removes a bench item no part uses; one that does a job in a part stays until that part goes. */
export const removeBenchItem = (document: ExperimentDocument, id: string): ExperimentDocument => {
  const item = itemOf(document, id);
  const users = document.parts.filter((part) => Object.values(part.items).includes(id));
  const names = users.map(partName);
  if (users.length) refuse(`"${item.label}" does a job in ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}, so it stays on the bench while ${users.length === 1 ? "that part is" : "those parts are"} in the experiment.`);
  return dropUnusedFields({ ...document, bench: document.bench.filter((entry) => entry !== item) }, setupNames(item.contents.volumeMl));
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

/** Words as an id or a file name: "Check the reading" -> "check-the-reading"; `fallback` when no letter or digit is left. */
export const slugOf = (text: string, fallback: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || fallback;

/** A group's id from its title, free among the parts and groups: "Check the reading" -> "check-the-reading". */
export const newGroupId = (document: ExperimentDocument, title: string): string => freeId(slugOf(title, "lab-steps"), runIds(document));

/**
 * Adds a group of lab steps after the part `after` (before the first part when left out), after any groups already
 * there. Each step's id is made free among the experiment's lab steps.
 */
export const addStepGroup = (document: ExperimentDocument, group: { title: string; after?: string; steps: DocumentLabStep[] }): ExperimentDocument => {
  if (group.after !== undefined) partOf(document, group.after);
  const taken = new Set((document.steps ?? []).flatMap((entry) => entry.steps.map((step) => step.id)));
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

/** Where the canvas draws a part or a group; the build never reads it. */
export const placeOnCanvas = (document: ExperimentDocument, id: string, at: { x: number; y: number }): ExperimentDocument =>
  ({ ...document, layout: { ...document.layout, [id]: { x: Math.round(at.x), y: Math.round(at.y) } } });

/** Forgets every place on the canvas, so the cards line up in the order they run. */
export const clearLayout = (document: ExperimentDocument): ExperimentDocument => {
  if (!document.layout) return document;
  const { layout: _layout, ...rest } = document;
  return rest;
};
