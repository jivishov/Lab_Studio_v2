import { PER_COPY_PARAMETER_NAMES } from "../../domain/compositionValidation";
import { reactionForming } from "../chemistry/workedOut";
import type { Reaction } from "../chemistry/tables";
import type { TechniqueDefinition, TechniqueInstanceIdBindings } from "../../domain/types";
import type { CatalogueFile } from "./catalogue";
import type { FormulaChoice } from "./partChoices";
import { isResultReference, type DocumentPart, type ExperimentDocument, type ResultReference } from "./document";
import type { PartHandsOn, PartNeed, PartRecordKind, PartResult, PartSetting, PartWorkedOut } from "./partSheet";

/**
 * Result connections (stage S08 of the composable 3D plan, 2026-11-11): one part's value pointing at another part's
 * result, `{ from: { part, output } }` in a document, instead of a typed name such as `filtration--filter-paper-mass`.
 *
 * - How a part's result is named once compiled (`compiledReferenceName`, `compiledResultName`). Nothing else in the
 *   product builds such a name.
 * - Which of a part's inputs can carry another part's name through the compiler (`slotLandings`, `needLandingProblems`).
 * - What a part records and reads, as the parts library declares it (`declaredIn`), whether a result fits a need
 *   (`fits`), which parts have run before a place in the run (`partsRunBefore`), and resolving one reference with
 *   every reason it cannot work (`resolveReference`). `compose.ts` runs these over a document.
 * - The connection the Studio makes by default for each input nobody has connected (`suggestConnections`).
 *
 * The compiler's own rules are in `src/data/compileLabComposition.ts`, which this stage does not change. Its naming
 * helpers are not exported, so the two rules below are written again here, each with the compiler lines it follows,
 * and proved against it: `connections.test.ts` compiles every shipped experiment and checks every result of every
 * part they hold.
 */

const PLACEHOLDER = /^\{\{config\.([a-zA-Z0-9_-]+)\}\}$/;

// ---------------------------------------------------------------------------------------------------------------
// The name a part's result gets.

/** A part that records a result, as the compiler sees its copy. */
export interface Producer {
  /** The part's instance id: the prefix of its compiled names. Documents have no repeated parts. */
  instanceId: string;
  /** The technique the part resolved to. */
  technique: TechniqueDefinition;
  /** The part's values as compiled (a setup value at its field's default); a slot left out has its default. */
  values: Readonly<Record<string, unknown>>;
  preserveIds?: TechniqueInstanceIdBindings;
}

/**
 * The compiled name of a name the producer's technique records under: an evidence output's `referenceId`, which is a
 * result's `name` in the parts library. The compiler's `scopedReference` (compileLabComposition.ts, near line 78),
 * with the configuration it gives a copy (`configurationForWitness`, near line 426):
 * - a whole `{{config.x}}` for a slot of the part's takes the slot's value, which must be text;
 * - otherwise the part's `preserveIds.references` entry for the name when it has one;
 * - otherwise the name with the part's prefix, `<instanceId>--<name>`, unless it already starts with that prefix.
 */
export const compiledReferenceName = (producer: Producer, referenceId: string): string => {
  const slotId = PLACEHOLDER.exec(referenceId)?.[1];
  const slot = slotId === undefined ? undefined : producer.technique.composition?.configurationSlots.find((entry) => entry.id === slotId);
  const configured = slot ? producer.values[slot.id] ?? slot.defaultValue : undefined;
  if (configured !== undefined) {
    if (typeof configured === "string") return configured;
    throw new Error(`"${producer.technique.title}" names a result by its value for "${slotId}", which is not text.`);
  }
  const preserved = producer.preserveIds?.references?.[referenceId];
  if (preserved !== undefined) return preserved;
  return referenceId.startsWith(`${producer.instanceId}--`) ? referenceId : `${producer.instanceId}--${referenceId}`;
};

/** The compiled name of one of the producer's evidence outputs, by the output's id; undefined when it names no record. */
export const compiledResultName = (producer: Producer, outputId: string): string | undefined => {
  const output = producer.technique.composition?.evidenceOutputs.find((entry) => entry.id === outputId);
  if (!output) throw new Error(`"${producer.technique.title}" has no evidence output "${outputId}".`);
  return output.referenceId === undefined ? undefined : compiledReferenceName(producer, output.referenceId);
};

// ---------------------------------------------------------------------------------------------------------------
// Which inputs can carry another part's name.

/**
 * Parameter names under which the compiler keeps a configured name as written (`rewriteBoundValue`, near lines 202
 * to 206; the test is case-sensitive), so it can name another part's record.
 */
const KEPT_KEY = /(?:Definition|Instance|Model|Action|Node|Measurement|Calculation|Evidence|DataSeries|Reference|Output|Progress)Ids?$/;
const KEPT_NAMES: ReadonlySet<string> = new Set([
  "tag", "sourceMeasurements", "timeMeasurements", "measuredComponentMassIds", "tareMassIds",
  "repeatGroupId", "nextScopeId", "pairId", "systemId", ...PER_COPY_PARAMETER_NAMES,
]);
/**
 * Names the compiler gives the reading copy's own prefix (near lines 236 to 244; the test ignores letter case), or
 * must find among the copy's own steps and items (near lines 214 to 235), when the name above did not keep it.
 */
const RENAMED_KEY = /(?:MeasurementIds?|CalculationIds?|ReferenceIds?|OutputIds?|ProgressIds?|EvidenceId|EvidenceScopeId|DataSeriesIds?)$/i;
const OWN_KEYS: ReadonlySet<string> = new Set(["actionId", "nodeId", "timerId"]);

/** Whether a configured name that lands in a step under `key` reaches the compiled lab as written. */
export const keepsConfiguredName = (key: string): boolean =>
  KEPT_KEY.test(key) || /NotebookTag$/i.test(key) || KEPT_NAMES.has(key) || !(RENAMED_KEY.test(key) || OWN_KEYS.has(key));

/** The keys of a validation rule the compiler names through `scopedReference` (`rewriteRule`, near line 111). */
const RULE_KEYS: ReadonlySet<string> = new Set(["measurementId", "notebookTag", "calculationId", "dataSeriesId"]);

/** One place a configuration slot's value lands as a whole value. */
export interface SlotLanding {
  /** Where: `actions/<id>/parameters/<key>`, `nodes/<id>/validation/0/measurementId` and the like. */
  path: string;
  /** The innermost key, by which the compiler judges the value. */
  key: string;
  /** The step's title, for a message. */
  step?: string;
  /** Whether the value reaches the compiled lab as written, so it can name another part's record. */
  kept: boolean;
}

/**
 * Every place a slot's value lands as a whole value (`{{config.<slot>}}`) in the technique, and whether the compiler
 * keeps it there. In a step or node the compiler judges each value by its own innermost key (`rewriteBoundValue`);
 * a validation rule, an edge's condition and an evidence output are rewritten from the original by key
 * (`rewriteRule`, `rewriteInternalEdge`, the manifest), and any other value there is left as `{{config.x}}`. A
 * placeholder inside longer text is wording, not a name, and is not listed.
 */
export const slotLandings = (technique: TechniqueDefinition, slotId: string): SlotLanding[] => {
  const placeholder = `{{config.${slotId}}}`;
  const landings: SlotLanding[] = [];
  const walk = (value: unknown, key: string, path: string, kept: (key: string) => boolean, step?: string): void => {
    if (Array.isArray(value)) value.forEach((item, index) => walk(item, key, `${path}/${index}`, kept, step));
    else if (value && typeof value === "object") {
      for (const [childKey, child] of Object.entries(value)) walk(child, childKey, `${path}/${childKey}`, kept, step);
    } else if (value === placeholder) landings.push({ path, key, kept: kept(key), ...(step ? { step } : {}) });
  };
  const inRule = (key: string) => RULE_KEYS.has(key);
  for (const step of technique.actions) {
    // The compiler drops a step's own `effect` claim; it derives the effect again.
    const { prerequisites, effect: _effect, ...rest } = step;
    walk(rest, "", `actions/${step.id}`, keepsConfiguredName, step.label);
    walk(prerequisites, "", `actions/${step.id}/prerequisites`, inRule, step.label);
  }
  for (const node of technique.process.nodes) {
    const { validation, ...rest } = node;
    walk(rest, "", `nodes/${node.id}`, keepsConfiguredName, node.title);
    walk(validation, "", `nodes/${node.id}/validation`, inRule, node.title);
  }
  technique.process.edges.forEach((edge, index) => walk(edge.condition, "", `edges/${index}/condition`, (key) => key === "calculationId"));
  walk(technique.successCriteria, "", "successCriteria", inRule);
  walk(technique.composition?.evidenceOutputs ?? [], "", "evidenceOutputs", (key) => key === "referenceId");
  return landings;
};

/**
 * Why a part cannot read another part's result through one of its inputs: each place the input's value lands where
 * the compiler would rename it or leave it unread. A fault in the part, not in a teacher's experiment. The step that
 * records the value when the part is played alone (the need's stand-in, `standIn`) writes the part's own copy of it,
 * not a read, and is passed over.
 */
export const needLandingProblems = (technique: TechniqueDefinition, slotId: string, standIn?: string): string[] =>
  slotLandings(technique, slotId).filter((landing) => !landing.kept && !(standIn && landing.path.startsWith(`actions/${standIn}/`))).map((landing) =>
    `The part "${technique.title}" cannot read another part's result through "${slotId}": ${landing.step ? `its step "${landing.step}"` : "it"} puts the name in "${landing.key}" (${landing.path}), where the compiler does not keep it as written. This is a fault in the part, not in the experiment.`);

// ---------------------------------------------------------------------------------------------------------------
// What parts record and read.

/** What a part records for later parts and reads from earlier ones, as the parts library declares it. */
export interface PartConnections {
  results: PartResult[];
  needs: PartNeed[];
  /** The calculate step a teacher's formula may replace, when the part takes one. */
  formulaActionId?: string;
  /** The setting an experiment may work out from amounts (S17), when the part, or the preset, keeps it. */
  workedOut?: DeclaredWorkedOut;
  /** Which jobs carry the work along, and the stopper a part hands on or takes out (C20); a preset keeps its part's. */
  handsOn?: PartHandsOn;
  /**
   * The settings with their limits, as the parts library gives them; a preset has only those it keeps. Compose holds
   * a document's values, and the setup fields that set them, to these limits (M7 of the fidelity review of S00-S20,
   * 2026-11-27).
   */
  settings?: PartSetting[];
}

/** A worked-out setting as compose reads it: the sheet's declaration, the setting's limits and the product's substance. */
export interface DeclaredWorkedOut extends PartWorkedOut {
  /** The product material's substance with nothing chosen; a document's material choice may name another. */
  soluteId?: string;
  min?: number;
  max?: number;
}

/**
 * The reaction a part's worked-out setting goes through: the one forming its product's substance, as the experiment
 * chose it (`materials`) or as the part has it. Undefined when the chemistry table forms no such solid.
 */
export const workedOutReaction = (part: Pick<DocumentPart, "materials">, worked: DeclaredWorkedOut): Reaction | undefined => {
  const chosen = (part.materials?.[worked.product] as { soluteId?: unknown } | undefined)?.soluteId;
  return reactionForming(typeof chosen === "string" ? chosen : worked.soluteId);
};

/** A part's declarations, by the id a document's part names: a part, its default technique, or a preset. */
export type DeclaredFor = (partOrPresetId: string) => PartConnections | undefined;

/** The parts library's declarations: a part's in full, a preset's only those it keeps. */
export const declaredIn = (catalogue: Pick<CatalogueFile, "parts">): DeclaredFor => (id) => {
  for (const part of catalogue.parts) {
    const formula = part.formula ? { formulaActionId: part.formula.actionId } : {};
    /** The worked-out setting, when the technique keeps both settings it names (`keeps`: what a preset keeps). */
    const workedOut = (keeps?: string[]): { workedOut?: DeclaredWorkedOut } => {
      const declared = part.workedOut;
      if (!declared || (keeps && !(keeps.includes(declared.slot) && keeps.includes(declared.reagentVolume)))) return {};
      const setting = part.settings.find((entry) => entry.slot === declared.slot);
      const product = part.materials.find((entry) => entry.id === declared.product);
      const soluteId = product?.type === "product" ? product.defaultValue.soluteId : undefined;
      return { workedOut: { ...declared, ...(soluteId ? { soluteId } : {}),
        ...(setting?.min !== undefined ? { min: setting.min } : {}), ...(setting?.max !== undefined ? { max: setting.max } : {}) } };
    };
    if (part.id === id || part.techniqueId === id) {
      return { results: part.results, needs: part.needs, ...formula, ...workedOut(), handsOn: part.handsOn, settings: part.settings };
    }
    const preset = part.presets.find((entry) => entry.id === id);
    if (preset) {
      return { results: part.results.filter((result) => preset.results.includes(result.name)), needs: part.needs.filter((need) => preset.needs.includes(need.slot)),
        ...formula, ...workedOut(preset.settings), handsOn: part.handsOn, settings: part.settings.filter((setting) => preset.settings.includes(setting.slot)) };
    }
  }
  return undefined;
};

/** What the answer to a teacher's formula is called among a part's results, whatever the part's own step worked out. */
export const FORMULA_RESULT_LABEL = "the answer to the formula";

/**
 * A part's results in an experiment: as the parts library declares them, except the result of the calculate step a
 * teacher's formula replaces, which is in the formula's unit and names no quantity (stage S12, gap 5 in
 * `evidence/C3D_S12_GAPS.md`). The check, the suggestions and the inspector all read results through this.
 */
export const resultsOf = (declared: DeclaredFor | undefined, part: Pick<DocumentPart, "part" | "formula">): PartResult[] | undefined => {
  const own = declared?.(part.part);
  if (!own) return undefined;
  const { formula } = part;
  if (!formula || !own.formulaActionId) return own.results;
  return own.results.map((result) => (result.actionId === own.formulaActionId ? { ...result, label: FORMULA_RESULT_LABEL, unit: formula.unit } : result));
};

/**
 * The needs a part reads in an experiment: as the parts library declares them, except an optional need the teacher's
 * formula leaves unread (S24-parts-1, 2026-12-14), whose slot `specialise` drops. Without a formula every need is read.
 */
export const needsRead = <N extends Pick<PartNeed, "slot" | "optional">>(needs: readonly N[], formula: Pick<FormulaChoice, "inputs"> | undefined): N[] =>
  needs.filter((need) => !need.optional || !formula || Object.values(formula.inputs).some((input) => input.need === need.slot));

/** A record as a teacher reads its kind and unit: "a measurement in g", "a notebook entry". */
export const recordText = (record: { kind: PartRecordKind; unit?: string }): string =>
  `${{ measurement: "a measurement", calculation: "a calculation", notebook: "a notebook entry" }[record.kind]}${record.unit ? ` in ${record.unit}` : ""}`;

/**
 * Whether a result can fill a need: the same kind of record, and the same unit exactly. A result with no unit fits
 * only a need with none. Units are never converted. `unit: undefined` on the need checks the kind alone (a lab
 * step, whose reading parameters say the kind but not the unit).
 */
export const fits = (need: { kind: PartRecordKind; unit?: string | null }, result: { kind: PartRecordKind; unit?: string }): boolean =>
  need.kind === result.kind && (need.unit === undefined || (need.unit || "") === (result.unit || ""));

/**
 * The parts that must have run before a place in the run: a part, by its instance id, or a group of lab steps, by
 * the part it comes after (none: before the first part). Parts run in the order written, so these are the parts
 * written before it; when connections and branches decide the order, this is the one place that changes.
 */
export const partsRunBefore = (document: Pick<ExperimentDocument, "parts">, place: { part: string } | { after: string | undefined }): string[] => {
  const ids = document.parts.map((part) => part.instanceId);
  if ("part" in place) {
    const at = ids.indexOf(place.part);
    return at < 0 ? [] : ids.slice(0, at);
  }
  if (place.after === undefined) return [];
  const at = ids.indexOf(place.after);
  return at < 0 ? [] : ids.slice(0, at + 1);
};

// ---------------------------------------------------------------------------------------------------------------
// Resolving a reference.

/** What reads a result: its name in a message, where it runs, and the kind (and, for a part's need, unit) it wants. */
export interface ResultReader {
  /** `The part "Calculate the hardness"`, `The lab step "Count the readings"`. */
  name: string;
  place: { part: string } | { after: string | undefined };
  /** What it reads, as a teacher reads it: the need's label; the result's name when none is known. */
  label?: string;
  kind?: PartRecordKind;
  /** The need's unit; undefined to check the kind alone. */
  unit?: string | null;
}

export interface ConnectionContext {
  document: Pick<ExperimentDocument, "parts">;
  /** Each part composed so far, by instance id. A part the library refused is not in it. */
  producers: ReadonlyMap<string, Producer>;
  /** The parts library's declarations; without them a result is looked for among the technique's evidence outputs and kinds go unchecked. */
  declared?: DeclaredFor;
}

/** A result of a part, as declared, or as its technique records it when no declarations are given. */
const resultOf = (context: ConnectionContext, partId: string, output: string): { result?: PartResult; known: boolean } => {
  const part = context.document.parts.find((entry) => entry.instanceId === partId)!;
  const results = resultsOf(context.declared, part);
  if (results) return { result: results.find((entry) => entry.name === output), known: true };
  const technique = context.producers.get(partId)?.technique;
  const recorded = technique?.composition?.evidenceOutputs.some((entry) => entry.referenceId === output);
  return { known: recorded === true };
};

const partTitle = (document: Pick<ExperimentDocument, "parts">, partId: string): string => {
  const part = document.parts.find((entry) => entry.instanceId === partId);
  return `"${part?.title ?? partId}"`;
};

/**
 * Why a connection cannot work, in one sentence naming both ends, or undefined when it can: the producing part is in
 * the experiment, runs before the reader, could be made, and records that result, of the kind and unit the reader
 * wants. Without `producers` (the Studio, before it makes a connection) whether the part could be made is not asked;
 * with the parts library's declarations nothing else needs a made part. `resolveReference` asks the same, in order.
 */
export const connectionProblem = (
  context: Omit<ConnectionContext, "producers"> & { producers?: ConnectionContext["producers"] },
  reference: ResultReference,
  reader: ResultReader,
): string | undefined => {
  const { part: partId, output } = reference.from;
  const what = `"${reader.label ?? output}"`;
  if (!context.document.parts.some((entry) => entry.instanceId === partId)) {
    return `${reader.name} reads ${what} from "${partId}", which is not a part of this experiment.`;
  }
  const producerName = `the part ${partTitle(context.document, partId)}`;
  if ("part" in reader.place && reader.place.part === partId) return `${reader.name} reads ${what} from itself; it can read only a part that runs before it.`;
  if (!partsRunBefore(context.document, reader.place).includes(partId)) {
    return `${reader.name} reads ${what} from ${producerName}, which runs after it. Move that part earlier, or connect a result of a part before it.`;
  }
  if (context.producers && !context.producers.get(partId)) return `${reader.name} reads ${what} from ${producerName}, which could not be made.`;
  const { result, known } = resultOf({ ...context, producers: context.producers ?? new Map() }, partId, output);
  if (!known || (context.declared && !result)) return `${reader.name} reads ${what} from ${producerName}, which records no result "${output}".`;
  if (result && reader.kind && !fits({ kind: reader.kind, unit: reader.unit }, result)) {
    const wanted = recordText({ kind: reader.kind, ...(reader.unit ? { unit: reader.unit } : {}) });
    return `${reader.name} reads ${what} (${wanted}), but ${producerName} gives "${result.label}" (${recordText(result)}).`;
  }
  return undefined;
};

/**
 * The compiled name a reference stands for, or the one sentence that says why it cannot work, naming both ends: the
 * producing part is in the experiment, has run before the reader, could be made, and records that result, of the
 * kind and unit the reader wants.
 */
export const resolveReference = (context: ConnectionContext, reference: ResultReference, reader: ResultReader): { name: string } | { problem: string } => {
  const problem = connectionProblem(context, reference, reader);
  if (problem) return { problem };
  const { part: partId, output } = reference.from;
  const producer = context.producers.get(partId)!;
  const producerName = `the part ${partTitle(context.document, partId)}`;
  const what = `"${reader.label ?? output}"`;
  try {
    return { name: compiledReferenceName(producer, output) };
  } catch (error) {
    return { problem: `${reader.name} reads ${what} from ${producerName}, which cannot name it: ${error instanceof Error ? error.message : String(error)}` };
  }
};

/** Every name the parts before a place record, compiled: what a name typed by hand may match. */
export const namesRecordedBefore = (context: ConnectionContext, place: ResultReader["place"]): Set<string> => {
  const names = new Set<string>();
  for (const partId of partsRunBefore(context.document, place)) {
    const producer = context.producers.get(partId);
    if (!producer) continue;
    const part = context.document.parts.find((entry) => entry.instanceId === partId)!;
    const raw = [...(context.declared?.(part.part)?.results ?? []).map((result) => result.name),
      ...(producer.technique.composition?.evidenceOutputs ?? []).flatMap((entry) => (entry.referenceId === undefined ? [] : [entry.referenceId]))];
    for (const name of raw) {
      try {
        names.add(compiledReferenceName(producer, name));
      } catch {
        // A name the part cannot make is reported where it is read.
      }
    }
  }
  return names;
};

// ---------------------------------------------------------------------------------------------------------------
// The connections the Studio makes by default.

export interface ConnectionSuggestion {
  /** The reading part's instance id, and the need's slot. */
  part: string;
  slot: string;
  from: ResultReference["from"];
  /** True when another result would have fitted as well: the teacher should confirm it. */
  guess: boolean;
}

/**
 * For each need of each part that is not connected to a result, the nearest earlier part's result of the same kind
 * and unit. When more than one result fits, the nearest is suggested and marked as a guess. A need with nothing
 * that fits gets no suggestion.
 */
export const suggestConnections = (document: Pick<ExperimentDocument, "parts">, catalogue: Pick<CatalogueFile, "parts">): ConnectionSuggestion[] => {
  const declared = declaredIn(catalogue);
  const suggestions: ConnectionSuggestion[] = [];
  document.parts.forEach((part, index) => {
    for (const need of needsRead(declared(part.part)?.needs ?? [], part.formula)) {
      if (isResultReference(part.values[need.slot])) continue;
      const candidates = document.parts.slice(0, index).reverse().flatMap((earlier) =>
        (resultsOf(declared, earlier) ?? []).filter((result) => fits(need, result)).map((result) => ({ part: earlier.instanceId, output: result.name })));
      if (candidates.length) suggestions.push({ part: part.instanceId, slot: need.slot, from: candidates[0], guess: candidates.length > 1 });
    }
  });
  return suggestions;
};
