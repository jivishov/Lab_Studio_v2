import type {
  ActionParameterValue, ChromatographyBandModel, ContentState, EquipmentInstance, KineticsModelDefinition, TechniqueInstanceIdBindings,
  TitrationModelDefinition,
} from "../../domain/types";
import type { ActionInputMode } from "../../runtime/actionInputs";
import { AMOUNT_IDS, isAmountId } from "../chemistry/workedOut";
import type { Lab3DRule, Lab3DSetupField } from "../labs3dSetup";
import type { FormulaChoice } from "./partChoices";

/**
 * An experiment as one document (stage S07 of the composable 3D plan, 2026-11-10): the bench, the parts, which bench
 * item does which job in each part, the values, the lab steps between the parts, and the fields a teacher can change
 * before class. It is what the 3D lab modules held (`scripts/practice3d/labs/*.mjs`, which it replaced and which are
 * gone), as plain data, in their own field names wherever they had one. `compose.ts` checks it and turns it into the compiler's input; the shipped
 * experiments are documents under `scripts/practice3d/experiments/`, copied to `public/labs-3d/documents/`.
 *
 * Nothing the build works out is written here: a band's expected Rf, the setup fields' targets and the parts'
 * equipment bindings are made by compose. `layout` is the one field the build never reads.
 */

export const EXPERIMENT_FORMAT = "lab-studio-experiment";

/** A value the setup page sets: the field's value, plus `offset` for a number field. */
export interface SetupValue {
  setup: string;
  offset?: number;
}

/**
 * A value that comes from another part's result (stage S08, 2026-11-11): `part` is a part's instance id in this
 * document, `output` the name of one of its results in the parts library (`results[].name` in the catalogue). Compose
 * writes the result's compiled name in its place (`connections.ts`), so nobody types `filtration--filter-paper-mass`.
 */
export interface ResultReference {
  from: { part: string; output: string };
  /**
   * Set when the Studio made the connection itself and another result would have fitted as well (S10): the teacher
   * has not confirmed it yet. The build reads the connection the same either way.
   */
  guess?: true;
}

/** A part's value for one of its configuration slots. */
export type DocumentValue = string | number | boolean | SetupValue | ResultReference;

/** A lab step's parameter: as the runtime reads it, except that a name it reads may be a reference to a part's result. */
export type DocumentStepParameter = ActionParameterValue | ResultReference | Array<string | ResultReference>;

/** A starting item on the bench, as the compiler takes it, except that its starting volume may be a setup value. */
export interface DocumentBenchItem extends Omit<EquipmentInstance, "contents"> {
  contents: Omit<ContentState, "volumeMl"> & { volumeMl?: number | SetupValue };
}

export interface DocumentPart {
  /** The part's id in this experiment; its compiled steps are named `<instanceId>--<step>`. */
  instanceId: string;
  /** A short title for the step card and the intro; the technique's own title when left out. */
  title?: string;
  /** A part or preset the parts library knows (`public/techniques-3d/catalogue.json`). */
  part: string;
  /** The part's own item id -> the bench item that does its job. Every bench item is used by some part. */
  items: Record<string, string>;
  /** A value for each of the part's configuration slots, and nothing else. */
  values: Record<string, DocumentValue>;
  /** The teacher's wording, by the part's wording inputs. */
  words?: Record<string, string>;
  /** The teacher's materials, by the part's material inputs (`MaterialChoice` in `partChoices.ts`). */
  materials?: Record<string, unknown>;
  /** The teacher's formula for the part's calculate step, when the part takes one (S06; `FormulaChoice`). */
  formula?: FormulaChoice;
  /**
   * The amounts a worked-out setting is worked out from (S17, 2026-11-20; `AMOUNT_IDS` in `chemistry/workedOut.ts`),
   * each a number or a setup value. With them, a part that declares a worked-out setting may leave that setting out
   * of `values`, and compose works it out; a value typed for it there wins, and the amounts are then kept but unused.
   */
  amounts?: Record<string, number | SetupValue>;
  /** The part's model slot -> one of the experiment's models. */
  models?: Record<string, string>;
  /** Ids the part keeps as its technique wrote them, as the compiler defines it. */
  preserveIds?: TechniqueInstanceIdBindings;
  /**
   * The item the part receives arrives stoppered from an earlier part, so the part begins by taking the stopper out
   * (C20, decided 2026-11-22; `stoppers.ts`). `items` then also names the stopper's bench item, for the job the
   * parts library's `handsOn.unstopper` gives it. The Studio sets it from the run order.
   */
  receivesStoppered?: boolean;
}

/** A note to read and confirm, or with `input`, a question the student answers in words or by a choice. */
export interface DocumentRecordStep {
  kind: "record";
  id: string;
  title: string;
  description: string;
  /** What the notebook entry says; the description when left out. */
  note?: string;
  /** The notebook tag its node waits for; `<id>-recorded` when left out. */
  tag?: string;
  input?: { inputMode: ActionInputMode; inputLabel: string; inputOptions?: string[] };
}

/**
 * A calculation on the parts' evidence, with the template's parameters as the runtime reads them; a name it reads
 * may be a reference to a part's result instead (`P` is the parameter type: compose resolves the references).
 */
export interface DocumentCalculationStep<P = DocumentStepParameter> {
  kind: "calculation";
  id: string;
  title: string;
  description: string;
  parameters: Record<string, P> & { calculationId: string };
}

/** A teacher's check: the teacher confirms before the class goes on. */
export interface DocumentApprovalStep {
  kind: "approval";
  id: string;
  title: string;
  description: string;
  /** The one choice the teacher confirms; "Approved by the teacher" when left out. */
  option?: string;
  /** `<id>-approved` when left out. */
  tag?: string;
}

export type DocumentLabStep<P = DocumentStepParameter> = DocumentRecordStep | DocumentCalculationStep<P> | DocumentApprovalStep;

/**
 * Lab steps that run together: before the first part, or after the part named by `after`. Groups with the same
 * place run in the order written. Lab steps keep their ids; one that reads a part's result names it by a
 * reference (`{ from: { part, output } }`), or, as older documents do, by the part's compiled name
 * (`<instanceId>--<id>`).
 */
export interface DocumentStepGroup {
  id: string;
  title: string;
  after?: string;
  steps: DocumentLabStep[];
}

/** A field on the setup page; compose works out where its value goes. */
export type DocumentSetupField = Omit<Lab3DSetupField, "targets">;

/** A capacity limit across setup fields: the fields' sum plus `plus` may not exceed `atMost`. */
export type DocumentRule = Lab3DRule;

/** A paper chromatography model of the experiment's; compose works each band's expected Rf out from the distances. */
export interface DocumentChromatographyModel {
  id: string;
  solventFrontMm: number | SetupValue;
  bands: Array<Omit<ChromatographyBandModel, "distanceMm" | "expectedRf"> & { distanceMm: number | SetupValue }>;
}

/**
 * The topics the 3D library groups experiments under (S22-library, 2026-12-14; `plan/GROWTH_PLAN.md`, section 6, and
 * Emil's yes to its question 6), in the order the library shows them.
 */
export const EXPERIMENT_TOPICS = [
  "Measurement", "Stoichiometry and gravimetry", "Solutions and colour", "Acids and bases", "Redox", "Thermochemistry",
  "Kinetics", "Equilibrium", "Separation", "Analysis and identification",
] as const;
export type ExperimentTopic = (typeof EXPERIMENT_TOPICS)[number];

/** How demanding an experiment is, from the first a class meets to the longest investigations. */
export const EXPERIMENT_LEVELS = ["Introductory", "Standard", "Advanced"] as const;
export type ExperimentLevel = (typeof EXPERIMENT_LEVELS)[number];

/** The most minutes an experiment may say it takes: a whole school day. */
export const MAX_MINUTES = 480;

export const isExperimentTopic = (value: unknown): value is ExperimentTopic => (EXPERIMENT_TOPICS as readonly unknown[]).includes(value);
export const isExperimentLevel = (value: unknown): value is ExperimentLevel => (EXPERIMENT_LEVELS as readonly unknown[]).includes(value);

export interface ExperimentDocument {
  format: typeof EXPERIMENT_FORMAT;
  formatVersion: 1;
  id: string;
  title: string;
  description: string;
  audience: string;
  /**
   * Where the library lists it, about how long it takes and how demanding it is (S22-library, 2026-12-14). Each is
   * optional and only describes the experiment: the build copies them into its list entry and never into the
   * compiled lab, and a share's fingerprint leaves them out, as it does the layout.
   */
  topic?: ExperimentTopic;
  /** About how long a student takes, in whole minutes. */
  minutes?: number;
  level?: ExperimentLevel;
  learningGoals: string[];
  safetyNotes: string[];
  bench: DocumentBenchItem[];
  /** In the order they run. */
  parts: DocumentPart[];
  steps?: DocumentStepGroup[];
  setup: DocumentSetupField[];
  rules: DocumentRule[];
  chromatographyModels?: DocumentChromatographyModel[];
  /**
   * The experiment's titration chemistry (S19, the titration pack, 2026-11-24), each as a lab's `titrationModels`
   * hold it: a titration part binds its model slot to one through `models`, so two copies of one part can titrate two
   * samples. Fixed numbers: no setup field reaches them yet.
   */
  titrationModels?: TitrationModelDefinition[];
  /**
   * The experiment's reaction-rate models (S19, the temperature-and-time pack, 2026-11-26), each as a lab's
   * `kineticsModels` hold it: a part that records a timed series binds its model slot to one through `models`, so
   * one part can run each condition of an experiment. Fixed numbers, as the titration models' are.
   */
  kineticsModels?: KineticsModelDefinition[];
  /** What a student writes in the free-text steps, by compiled action id: the automatic player's answers. */
  modelAnswers?: Record<string, string>;
  /** Where the Studio draws each part; the build never reads it. */
  layout?: Record<string, { x: number; y: number }>;
}

export const isSetupValue = (value: unknown): value is SetupValue =>
  typeof value === "object" && value !== null && typeof (value as Record<string, unknown>).setup === "string";

export const isResultReference = (value: unknown): value is ResultReference => {
  const from = typeof value === "object" && value !== null ? (value as Record<string, unknown>).from : undefined;
  return typeof from === "object" && from !== null
    && typeof (from as Record<string, unknown>).part === "string" && typeof (from as Record<string, unknown>).output === "string";
};

const isObj = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isTextList = (value: unknown): value is string[] => Array.isArray(value) && value.every((entry) => typeof entry === "string");
const isTextRecord = (value: unknown): boolean => isObj(value) && Object.values(value).every((entry) => typeof entry === "string");

/**
 * The most parts, groups of lab steps and lab steps an experiment may have (M10 of the S00–S20 fidelity review,
 * 2026-11-27), so a damaged or hostile file cannot make the build resolve and play without end. The largest
 * experiment so far has 24 parts, 7 groups and 32 lab steps. The Studio refuses an edit that would go past them
 * (`experimentEdits.ts`), so a draft never becomes one that cannot be read back.
 */
export const MAX_PARTS = 100;
export const MAX_STEP_GROUPS = 100;
export const MAX_LAB_STEPS = 400;

/** How a list entry is named in a message: by its id when it has one, else by its place. */
const named = (noun: string, entry: unknown, index: number, key = "id"): string =>
  isObj(entry) && isText(entry[key]) ? `The ${noun} "${entry[key]}"` : `${noun[0].toUpperCase()}${noun.slice(1)} ${index + 1}`;

/**
 * What stops a value from being read as an experiment document at all, in plain sentences: the format, the fields
 * every check after this one relies on, and ids used twice. Empty when the checks against the parts can run. It
 * asks only whether the document can be read, not whether it is finished (a title, at least one part, a label for
 * each setup field: `compose.ts` checks those), so an unfinished draft still reads back (`draftStore.ts`).
 */
export const documentShapeProblems = (raw: unknown): string[] => {
  if (!isObj(raw) || raw.format !== EXPERIMENT_FORMAT || raw.formatVersion !== 1) {
    return [`This is not an experiment document: it needs the format "${EXPERIMENT_FORMAT}", version 1.`];
  }
  const problems: string[] = [];
  for (const key of ["id", "title", "description", "audience"] as const) if (typeof raw[key] !== "string") problems.push(`The experiment's ${key} must be text.`);
  for (const key of ["learningGoals", "safetyNotes"] as const) if (!isTextList(raw[key])) problems.push(`The experiment's ${key} must be a list of sentences.`);
  for (const key of ["bench", "parts", "setup", "rules"] as const) if (!Array.isArray(raw[key])) problems.push(`The experiment has no list of ${key}.`);
  for (const key of ["steps", "chromatographyModels", "titrationModels", "kineticsModels"] as const) if (raw[key] !== undefined && !Array.isArray(raw[key])) problems.push(`The experiment's ${key} must be a list.`);
  if (raw.modelAnswers !== undefined && !isTextRecord(raw.modelAnswers)) problems.push("The experiment's model answers must each be text.");
  if (raw.topic !== undefined && !isExperimentTopic(raw.topic)) problems.push(`The experiment's topic must be one of ${EXPERIMENT_TOPICS.join(", ")}.`);
  if (raw.minutes !== undefined && !(Number.isInteger(raw.minutes) && (raw.minutes as number) > 0 && (raw.minutes as number) <= MAX_MINUTES)) {
    problems.push(`The experiment's minutes must be a whole number from 1 to ${MAX_MINUTES}.`);
  }
  if (raw.level !== undefined && !isExperimentLevel(raw.level)) problems.push(`The experiment's level must be one of ${EXPERIMENT_LEVELS.join(", ")}.`);
  if (problems.length) return problems;
  // Size limits come first, so a huge file is refused before its entries are looked at.
  const groups = (raw.steps as unknown[] | undefined) ?? [];
  const labSteps = groups.reduce<number>((count, group) => count + (isObj(group) && Array.isArray(group.steps) ? group.steps.length : 0), 0);
  if ((raw.parts as unknown[]).length > MAX_PARTS) problems.push(`The experiment has ${(raw.parts as unknown[]).length} parts; an experiment may have at most ${MAX_PARTS}.`);
  if (groups.length > MAX_STEP_GROUPS) problems.push(`The experiment has ${groups.length} groups of lab steps; an experiment may have at most ${MAX_STEP_GROUPS}.`);
  if (labSteps > MAX_LAB_STEPS) problems.push(`The experiment has ${labSteps} lab steps; an experiment may have at most ${MAX_LAB_STEPS}.`);
  if (problems.length) return problems;

  const twice = (noun: string, ids: unknown[]) => {
    const seen = new Set<unknown>();
    for (const id of ids) {
      if (seen.has(id) && isText(id)) problems.push(`Two ${noun} have the id "${id}".`);
      seen.add(id);
    }
  };
  (raw.bench as unknown[]).forEach((entry, index) => {
    const name = named("bench item", entry, index);
    if (!isObj(entry) || !isText(entry.id) || !isText(entry.definitionId) || typeof entry.label !== "string") {
      problems.push(`${name} needs an id, a kind of equipment and a label.`);
    } else if (!isObj(entry.contents)) {
      problems.push(`${name} has no contents.`);
    }
  });
  twice("bench items", (raw.bench as unknown[]).map((entry) => (isObj(entry) ? entry.id : undefined)));
  const parts = raw.parts as unknown[];
  parts.forEach((entry, index) => {
    const name = named("part", entry, index, "instanceId");
    if (!isObj(entry) || !isText(entry.instanceId) || !isText(entry.part)) return void problems.push(`${name} needs an id and a part from the library.`);
    if (entry.title !== undefined && !isText(entry.title)) problems.push(`${name}'s title must be text.`);
    if (!isTextRecord(entry.items)) problems.push(`${name} needs its items, each the id of a bench item.`);
    if (!isObj(entry.values)) problems.push(`${name} needs its values.`);
    for (const key of ["words", "models"] as const) if (entry[key] !== undefined && !isTextRecord(entry[key])) problems.push(`${name}'s ${key} must each be text.`);
    for (const key of ["materials", "preserveIds"] as const) if (entry[key] !== undefined && !isObj(entry[key])) problems.push(`${name}'s ${key} must be a set of named values.`);
    if (entry.receivesStoppered !== undefined && typeof entry.receivesStoppered !== "boolean") problems.push(`${name}'s receivesStoppered must be true or false.`);
    if (entry.formula !== undefined && !(isObj(entry.formula) && isObj(entry.formula.tree) && isObj(entry.formula.inputs) && isText(entry.formula.unit))) {
      problems.push(`${name}'s formula needs its arithmetic, its inputs and its unit.`);
    }
    if (entry.amounts !== undefined && !(isObj(entry.amounts)
      && Object.entries(entry.amounts).every(([id, value]) => isAmountId(id) && (typeof value === "number" || isSetupValue(value))))) {
      problems.push(`${name}'s amounts must each be one of ${AMOUNT_IDS.join(", ")}, holding a number or a setup value.`);
    }
  });
  twice("parts", parts.map((entry) => (isObj(entry) ? entry.instanceId : undefined)));
  (raw.setup as unknown[]).forEach((entry, index) => {
    const name = named("setup field", entry, index);
    if (!isObj(entry) || !isText(entry.id) || typeof entry.label !== "string" || (entry.kind !== "number" && entry.kind !== "text")) {
      problems.push(`${name} needs an id, a label, and a kind that is "number" or "text".`);
    }
  });
  twice("setup fields", (raw.setup as unknown[]).map((entry) => (isObj(entry) ? entry.id : undefined)));
  (raw.rules as unknown[]).forEach((entry, index) => {
    if (!isObj(entry) || !isTextList(entry.fields) || entry.fields.length === 0 || typeof entry.plus !== "number"
      || (typeof entry.atMost !== "number" && typeof entry.atMost !== "string") || !isText(entry.message)) {
      problems.push(`Rule ${index + 1} needs its fields, an amount added, a limit and a message.`);
    } else if (entry.vessel !== undefined && !isText(entry.vessel)) {
      problems.push(`Rule ${index + 1} names its vessel by something other than a bench item's id.`);
    }
  });
  (raw.steps as unknown[] | undefined)?.forEach((entry, index) => {
    if (!isObj(entry) || !isText(entry.id) || !Array.isArray(entry.steps)) problems.push(`${named("group of lab steps", entry, index)} needs an id and a list of steps.`);
  });
  (raw.chromatographyModels as unknown[] | undefined)?.forEach((entry, index) => {
    if (!isObj(entry) || !isText(entry.id) || !Array.isArray(entry.bands) || !entry.bands.every((band) => isObj(band) && isText(band.id))) {
      problems.push(`${named("chromatography model", entry, index)} needs an id and a list of bands, each with an id.`);
    }
  });
  twice("chromatography models", ((raw.chromatographyModels as unknown[] | undefined) ?? []).map((entry) => (isObj(entry) ? entry.id : undefined)));
  (raw.titrationModels as unknown[] | undefined)?.forEach((entry, index) => {
    if (!isObj(entry) || !isText(entry.id) || (entry.type !== "redox" && entry.type !== "acidBase")) {
      problems.push(`${named("titration model", entry, index)} needs an id and a type, "redox" or "acidBase".`);
    }
  });
  twice("titration models", ((raw.titrationModels as unknown[] | undefined) ?? []).map((entry) => (isObj(entry) ? entry.id : undefined)));
  (raw.kineticsModels as unknown[] | undefined)?.forEach((entry, index) => {
    if (!isObj(entry) || !isText(entry.id) || entry.type !== "gasSyringe" || !Array.isArray(entry.conditions)) {
      problems.push(`${named("kinetics model", entry, index)} needs an id, the type "gasSyringe" and a list of conditions.`);
    }
  });
  twice("kinetics models", ((raw.kineticsModels as unknown[] | undefined) ?? []).map((entry) => (isObj(entry) ? entry.id : undefined)));
  return problems;
};

/** Words as an id or a file name: "Check the reading" -> "check-the-reading"; `fallback` when no letter or digit is left. */
export const slugOf = (text: string, fallback: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || fallback;
