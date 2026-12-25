import { atomFamilies } from "../../domain/atomRegistry";
import type { TechniqueConfigurationValue, TechniqueDefinition } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { stableValueFingerprint } from "../../experimentComposer/fingerprint";
import type { PartChoices } from "./partChoices";
import type { PartJob, PartNeed, PartPreset, PartSetting, PartSheet } from "./partSheet";
import type { LiquidLike } from "../chemistry/liquids";
import { jobLiquid, liquidOf, printedRefusal } from "./printedLabels";
import { jobKinds, jobLabelledKinds, presetOf, specialise } from "./specialise";

/**
 * The parts library (stage S05 of the composable 3D plan, 2026-11-10; `planning/2026-09-23_lab-studio-3d/proposals/
 * C3D_GENERIC_PARTS_DESIGN.md`). The build writes `public/techniques-3d/catalogue.json` from the part modules with
 * `cataloguePart` and `fixedCataloguePart`; nothing writes an entry by hand. Every part a shipped experiment uses is
 * in it: the generic ones with their sheet, what each job may be and every preset, and the parts not yet generic
 * with only their shipped files. `resolvePart` turns a part or preset and a teacher's choices into a technique.
 */

/** A JSON file under `public/`, as `read("techniques-3d", "catalogue.json")`: `fetch` in the app, the disk in a check. */
export type PublicReader = (folder: string, file: string) => Promise<unknown>;

export interface CatalogueJob extends PartJob {
  /** The kind the part's own item is: the default. */
  kind: string;
  /**
   * Every kind the job may be, the default among them, after the sheet's exclusions and, for a kind with a contents
   * name written on its model, only when the item's default liquid is that liquid (`printedLabels.ts`).
   */
  allowedKinds: string[];
  /**
   * The kinds with a contents name written on their model that the job may be when its item holds the liquid that name
   * is (2026-12-25): with `holds`, what `jobForLiquid` reads to offer them for another liquid. Absent when there are none.
   */
  labelledKinds?: string[];
  /** What the item starts holding in the part as written, by name, kind and solutes; only beside `labelledKinds`. */
  holds?: LiquidLike;
}

export interface CatalogueSetting extends PartSetting {
  valueType: "string" | "number" | "boolean";
  /** What the part plays with when nothing is chosen: the sheet's value, else the technique's. */
  defaultValue: TechniqueConfigurationValue;
}

export interface CatalogueNeed extends PartNeed {
  /** The name the part reads when played alone: its own stand-in's record. */
  defaultValue: string;
}

export interface CataloguePreset extends PartPreset {
  /** The shipped file, under `public/techniques-3d/`. A generic part's preset is made from the part, never read. */
  file: string;
  /** What of the part the preset keeps: setting and need slots, and result names. */
  settings: string[];
  needs: string[];
  results: string[];
}

/**
 * One part: the sheet a generic part is specialised with (so the browser specialises it as the build does), and
 * what the library shows. A part not yet generic has an empty sheet and only its shipped presets.
 */
export interface CataloguePart extends PartSheet {
  title: string;
  /** False for a part not converted yet (`not yet generic`): nothing in it can be chosen. */
  generic: boolean;
  /** Whether experiments compose the part's default itself (Measure Liquid Volume), not only a preset. */
  composable: boolean;
  /** The 2D technique it is based on, in `public/techniques/`. */
  basedOn: string;
  /** The default technique's file, under `public/techniques-3d/`. */
  file: string;
  jobs: CatalogueJob[];
  settings: CatalogueSetting[];
  needs: CatalogueNeed[];
  presets: CataloguePreset[];
}

export interface CatalogueFile {
  schemaVersion: 1;
  /** A fingerprint of the catalogue and every technique file it names; S13 keeps it in shared experiments. */
  version: string;
  parts: CataloguePart[];
}

/** A loaded catalogue: the file, and the reader its technique files come through. */
export interface Catalogue extends CatalogueFile {
  read: PublicReader;
}

/** One technique the catalogue names: a part's default or one of its presets. */
export interface CatalogueTechnique {
  id: string;
  file: string;
  part: CataloguePart;
  preset?: CataloguePreset;
  composable: boolean;
}

// ---------------------------------------------------------------------------------------------------------------
// Writing the catalogue (the build).

const isComposable = (technique: TechniqueDefinition): boolean => technique.composition?.catalogDisposition === "composable";

/** What a preset (or the default) keeps of the part's declarations. */
const keeps = (sheet: PartSheet, technique: TechniqueDefinition): Pick<CataloguePreset, "settings" | "needs" | "results"> => {
  const slots = new Set((technique.composition?.configurationSlots ?? []).map((slot) => slot.id));
  const steps = new Set(technique.actions.map((action) => action.id));
  return {
    settings: sheet.settings.filter((entry) => slots.has(entry.slot)).map((entry) => entry.slot),
    needs: sheet.needs.filter((entry) => slots.has(entry.slot)).map((entry) => entry.slot),
    results: sheet.results.filter((entry) => steps.has(entry.actionId)).map((entry) => entry.name),
  };
};

/**
 * The jobs as they are, or a throw when one offers a kind that holds less than its item starts with as a fixed
 * amount (the fidelity review of S00-S20, H3, 2026-11-27). Such a kind always fails the part's check, so the sheet
 * leaves it out (`tooSmall` in `scripts/practice3d/common.mjs`), with the reason the teacher reads. An amount a
 * setting gives is not checked here: the teacher can lower it, and the Studio warns of it (the sheet's `capacity`).
 */
const offersOnlyWhatFits = (part: TechniqueDefinition, sheetId: string, jobs: CatalogueJob[]): CatalogueJob[] => {
  for (const job of jobs) {
    const volume: unknown = part.initialState.equipment.find((item) => item.id === job.itemId)?.contents?.volumeMl;
    if (typeof volume !== "number") continue;
    for (const kind of job.allowedKinds) {
      const capacity = equipmentById.get(kind)?.capacity;
      if (capacity?.unit === "mL" && capacity.amount > 0 && volume > capacity.amount) {
        throw new Error(`${sheetId}: "${job.label}" offers ${kind}, which holds ${capacity.amount} mL, but ${job.itemId} starts with ${volume} mL; leave it out with tooSmall.`);
      }
    }
  }
  return jobs;
};

/** A generic part's entry: its sheet, with each job's kinds, each input's default and what each preset keeps. */
export const cataloguePart = (part: TechniqueDefinition, sheet: PartSheet, basedOn: string): CataloguePart => {
  const slots = new Map((part.composition?.configurationSlots ?? []).map((slot) => [slot.id, slot]));
  const kindOf = (itemId: string) => part.initialState.equipment.find((item) => item.id === itemId)!.definitionId;
  const startingValue = (slotId: string) => sheet.values[slotId] ?? slots.get(slotId)!.defaultValue!;
  return {
    schemaVersion: 1,
    id: sheet.id,
    generic: true,
    title: part.title,
    description: sheet.description,
    family: sheet.family,
    basedOn,
    techniqueId: sheet.techniqueId,
    file: `${part.id}.json`,
    composable: isComposable(part),
    jobs: offersOnlyWhatFits(part, sheet.id, sheet.jobs.map((job) => {
      const labelledKinds = jobLabelledKinds(part, sheet, job.itemId);
      const holds = liquidOf(jobLiquid(part, sheet, job.itemId));
      return { ...job, kind: kindOf(job.itemId), allowedKinds: jobKinds(part, sheet, job.itemId),
        ...(labelledKinds.length ? { labelledKinds, ...(holds ? { holds } : {}) } : {}) };
    })),
    words: sheet.words,
    materials: sheet.materials,
    settings: sheet.settings.map((setting) => ({ ...setting, valueType: slots.get(setting.slot)!.valueType, defaultValue: startingValue(setting.slot) })),
    needs: sheet.needs.map((need) => ({ ...need, defaultValue: String(startingValue(need.slot)) })),
    results: sheet.results,
    ...(sheet.formula ? { formula: sheet.formula } : {}),
    ...(sheet.workedOut ? { workedOut: sheet.workedOut } : {}),
    handsOn: sheet.handsOn,
    capacity: sheet.capacity,
    values: sheet.values,
    presets: sheet.presets.map((preset) => ({ ...preset, file: `${preset.id}.json`, ...keeps(sheet, presetOf(part, sheet, preset)) })),
    templates: sheet.templates,
  };
};

/** A part not yet generic: its practice version and the shipped twins written beside it, with nothing to choose. */
export const fixedCataloguePart = (
  part: TechniqueDefinition,
  entry: { id: string; description: string; family: string; basedOn: string },
  presets: TechniqueDefinition[],
): CataloguePart => {
  if (!atomFamilies.includes(entry.family)) throw new Error(`${entry.id}: "${entry.family}" is not one of the atom registry's families.`);
  return {
    schemaVersion: 1,
    id: entry.id,
    generic: false,
    title: part.title,
    description: entry.description,
    family: entry.family,
    basedOn: entry.basedOn,
    techniqueId: part.id,
    file: `${part.id}.json`,
    composable: isComposable(part),
    jobs: [],
    words: [],
    materials: [],
    settings: [],
    needs: [],
    results: [],
    handsOn: {},
    capacity: [],
    values: {},
    presets: presets.map((technique) => ({
      id: technique.id, composable: isComposable(technique), choices: {}, file: `${technique.id}.json`, settings: [], needs: [], results: [],
    })),
    templates: {},
  };
};

/**
 * The catalogue's version: a fingerprint of its parts and of the text of every technique file it names, so a
 * change to either gives a new version. `files` maps a file name under `public/techniques-3d/` to its text.
 */
export const catalogueVersion = (parts: CataloguePart[], files: Record<string, string>): string => {
  const named = [...new Set(parts.flatMap((part) => [part.file, ...part.presets.map((preset) => preset.file)]))].sort();
  const missing = named.filter((file) => typeof files[file] !== "string");
  if (missing.length) throw new Error(`The catalogue names technique files that are not there: ${missing.join(", ")}.`);
  return stableValueFingerprint("catalogue", { parts, files: named.map((file) => [file, files[file]]) });
};

// ---------------------------------------------------------------------------------------------------------------
// Reading it (the app and the checks).

/** Every technique the catalogue names, a part's default before its presets, in the catalogue's order. */
export const catalogueTechniques = (catalogue: CatalogueFile): CatalogueTechnique[] =>
  catalogue.parts.flatMap((part) => [
    { id: part.techniqueId, file: part.file, part, composable: part.composable },
    ...part.presets.map((preset) => ({ id: preset.id, file: preset.file, part, preset, composable: preset.composable })),
  ]);

/** The technique the catalogue names by this id, or undefined. A part's own id is not a technique id. */
export const catalogueTechnique = (catalogue: CatalogueFile, id: string): CatalogueTechnique | undefined =>
  catalogueTechniques(catalogue).find((entry) => entry.id === id);

/**
 * A job as it stands when its item holds `liquid` (2026-12-25): its kinds with each kind that has a contents name
 * written on its model offered only for the liquid that name is, and the reason beside each one refused, for the
 * Studio to show (`jobRefusal`). The job's own `holds` when no liquid is given. A job with no such kinds is itself.
 * The result is for showing and choosing; the sheet the library specialises with keeps the catalogue's job.
 */
export const jobForLiquid = (job: CatalogueJob, liquid: LiquidLike | undefined = job.holds): CatalogueJob => {
  const labelled = job.labelledKinds ?? [];
  if (!labelled.length) return job;
  const refusals = labelled.flatMap((kind) => {
    const reason = printedRefusal(kind, liquid);
    return reason ? [{ kind, reason }] : [];
  });
  const refused = new Set(refusals.map((entry) => entry.kind));
  const allowedKinds = [...new Set([...job.allowedKinds.filter((kind) => !labelled.includes(kind)), ...labelled.filter((kind) => !refused.has(kind))])].sort();
  return { ...job, allowedKinds, excludes: [...(job.excludes ?? []).filter((entry) => !labelled.includes(entry.kind)), ...refusals] };
};

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const LISTS = ["jobs", "words", "materials", "settings", "needs", "results", "capacity", "presets"] as const;
const TEXTS = ["id", "title", "description", "family", "basedOn", "techniqueId", "file"] as const;

/** What is wrong with a catalogue file's shape, in plain sentences; empty when it can be used. */
export const catalogueProblems = (raw: unknown): string[] => {
  if (!isObj(raw) || raw.schemaVersion !== 1 || typeof raw.version !== "string" || !raw.version || !Array.isArray(raw.parts)) {
    return ["It is not a catalogue: it needs schemaVersion 1, a version and a list of parts."];
  }
  const problems: string[] = [];
  const ids = new Set<string>();
  const claim = (id: string) => {
    if (ids.has(id)) problems.push(`The id "${id}" is used twice.`);
    ids.add(id);
  };
  raw.parts.forEach((part, index) => {
    const name = isObj(part) && typeof part.id === "string" ? `The part "${part.id}"` : `Part ${index + 1}`;
    if (!isObj(part)) return void problems.push(`${name} is not an object.`);
    const before = problems.length;
    for (const key of TEXTS) if (typeof part[key] !== "string" || !(part[key] as string)) problems.push(`${name} has no ${key}.`);
    for (const key of LISTS) if (!Array.isArray(part[key])) problems.push(`${name} has no list of ${key}.`);
    for (const key of ["handsOn", "values", "templates"] as const) if (!isObj(part[key])) problems.push(`${name} has no ${key}.`);
    if (typeof part.generic !== "boolean" || typeof part.composable !== "boolean") problems.push(`${name} does not say whether it is generic and composable.`);
    if (part.formula !== undefined && !(isObj(part.formula) && (["actionId", "label", "tolerance"] as const).every((key) => typeof (part.formula as Record<string, unknown>)[key] === "string"))) {
      problems.push(`${name} has a formula input without its step, label or tolerance.`);
    }
    if (part.workedOut !== undefined && !(isObj(part.workedOut) && (["slot", "label", "product", "reagentVolume"] as const).every((key) => typeof (part.workedOut as Record<string, unknown>)[key] === "string"))) {
      problems.push(`${name} has a worked-out setting without its setting, words, product or reagent volume.`);
    }
    if (problems.length > before) return;
    claim(part.id as string);
    if (part.techniqueId !== part.id) claim(part.techniqueId as string);
    for (const job of part.jobs as CatalogueJob[]) {
      if (!Array.isArray(job.allowedKinds) || !job.allowedKinds.includes(job.kind)) problems.push(`${name}'s job "${job.itemId}" does not allow its own kind.`);
    }
    for (const preset of part.presets as CataloguePreset[]) {
      if (typeof preset.id !== "string" || typeof preset.file !== "string" || !isObj(preset.choices)) problems.push(`${name} has a preset with no id, file or choices.`);
      else claim(preset.id);
    }
  });
  return problems;
};

/** Reads `techniques-3d/catalogue.json` through `read` and checks its shape; throws, naming the file, when it cannot be used. */
export const loadCatalogue = async (read: PublicReader): Promise<Catalogue> => {
  const raw = await read("techniques-3d", "catalogue.json");
  const problems = catalogueProblems(raw);
  if (problems.length) throw new Error(`public/techniques-3d/catalogue.json cannot be used. ${problems.join(" ")}`);
  return { ...(raw as CatalogueFile), read };
};

const files = new WeakMap<Catalogue, Map<string, Promise<TechniqueDefinition>>>();

/** A technique file the catalogue names, read once per catalogue; a failed read is forgotten so the next call asks again. */
const readTechnique = (catalogue: Catalogue, file: string): Promise<TechniqueDefinition> => {
  const cache = files.get(catalogue) ?? new Map<string, Promise<TechniqueDefinition>>();
  files.set(catalogue, cache);
  let load = cache.get(file);
  if (!load) {
    load = catalogue.read("techniques-3d", file) as Promise<TechniqueDefinition>;
    cache.set(file, load);
    load.catch(() => { if (cache.get(file) === load) cache.delete(file); });
  }
  return load;
};

const chooses = (choices: PartChoices): boolean =>
  Object.values(choices).some((value) => (Array.isArray(value) ? value.length > 0 : isObj(value) && Object.keys(value).length > 0));

/**
 * A part (by its id or its default technique's id) or a preset, specialised to the choices. With no choices a
 * part is its default and a preset is exactly its shipped file. A part not yet generic takes no choices: its
 * default and presets are its shipped files as they are. With the catalogue bound, this is `ResolvePart`
 * (`partChoices.ts`).
 */
export const resolvePart = async (catalogue: Catalogue, partOrPresetId: string, choices: PartChoices): Promise<TechniqueDefinition> => {
  const part = catalogue.parts.find((entry) => entry.id === partOrPresetId);
  const found = part ? { part, preset: undefined } : catalogueTechnique(catalogue, partOrPresetId);
  if (!found) throw new Error(`The parts library has no part or preset "${partOrPresetId}".`);
  if (!found.part.generic) {
    if (chooses(choices)) throw new Error(`"${found.part.title}" is not generic yet, so nothing in it can be chosen.`);
    return structuredClone(await readTechnique(catalogue, found.preset?.file ?? found.part.file));
  }
  const technique = await readTechnique(catalogue, found.part.file);
  return found.preset ? presetOf(technique, found.part, found.preset, choices) : specialise(technique, found.part, choices);
};
