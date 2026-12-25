import type {
  ActionParameterValue,
  ChromatographyModelDefinition,
  ContentState,
  CompositionEndpoint,
  EquipmentInstance,
  LabCompositionSourceDefinition,
  TechniqueCompositionConnection,
  TechniqueConfigurationValue,
  TechniqueDefinition,
  TechniqueInstanceRef,
} from "../../domain/types";
import { amountTexts, workOutSolidMass, type AmountId, type AmountValues } from "../chemistry/workedOut";
import { withOffset, type Lab3DPart, type Lab3DSetupField, type Lab3DSetupTarget, type Lab3DSummary, type Lab3DWorkedOut } from "../labs3dSetup";
import { equipmentById } from "../../equipment/catalog";
import type { BuildDiagnostic } from "./build";
import { catalogueTechnique, resolvePart as libraryPart, type Catalogue } from "./catalogue";
import { kindName, kindText } from "./words";
import { printedName, printedRefusal } from "./printedLabels";
import {
  namesRecordedBefore,
  needLandingProblems,
  needsRead,
  recordText,
  resolveReference,
  workedOutReaction,
  type ConnectionContext,
  type DeclaredFor,
  type Producer,
  type ResultReader,
} from "./connections";
import {
  documentShapeProblems,
  isResultReference,
  isSetupValue,
  type DocumentCalculationStep,
  type DocumentLabStep,
  type DocumentPart,
  type DocumentStepGroup,
  type ExperimentDocument,
  type ResultReference,
} from "./document";
import { expandLabStep, readsRecord, type ExpandedLabStep } from "./labSteps";
import { ownHolders, seatOnOwnHolders, type PartSeating } from "./holders";
import type { PartChoices, ResolvePart } from "./partChoices";
import type { PartSetting } from "./partSheet";
import { stoppersHandedOn } from "./stoppers";

/**
 * Checking and composing an experiment document (stage S07 of the composable 3D plan, 2026-11-10): the compose
 * step that `scripts/practice3d/composeLab.mjs` was (D8, decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`,
 * "E0 design"), moved into the product so the browser runs it too, and reading a document (`document.ts`).
 *
 * - Every role of every part is bound from the part's item map (the part's item -> a bench item).
 * - Every slot a part's technique declares gets a value, and nothing else does.
 * - A setup value (`{ setup, offset? }`) is written as the field's default (plus the offset), and the summary names
 *   where each field goes, so the 3D loader puts the teacher's value there (`labs3dSetup.ts`).
 * - A part's short `title` is for the step card and the intro; the summary keeps the technique's own as
 *   `techniqueTitle`.
 * - The parts run in the order written, exit port to entry port. Groups of lab steps run before the first part or
 *   after the part they name; a lab step to a lab step is a process edge, into or out of a part a composition
 *   connection. The summary lists each group among the parts, in run order, with its node ids.
 * - Chromatography models are the experiment's own, and a part binds its model slots to them through `models`. Each
 *   band's `expectedRf` is written as its distance over the front, and the 3D loader works it out again from the
 *   teacher's values (`prepared3d.ts`). Titration models (S19) are the experiment's own too, bound the same way and
 *   written as they are.
 * - A value that comes from an earlier part's result (`{ from: { part, output } }`, stage S08, 2026-11-11), in a
 *   part's values or a calculation lab step's parameters, is written as the result's compiled name
 *   (`connections.ts`), after checking that the connection can work. With the parts library's declarations
 *   (`declared`), each result a part reads must be connected; one named by hand still works, with a warning.
 * - A part may hold amounts (`amounts`, stage S17, 2026-11-20) for the setting the parts library says it can work out
 *   (a precipitate's mass). With no value typed for that setting, it is worked out from them (`chemistry/workedOut.ts`),
 *   and the summary names it, so the 3D loader works it out again from the teacher's values (`labs3dSetup.ts`). A
 *   value typed for it wins; a setup field that then feeds only the unused amounts gets a warning.
 *
 * The checks and the composing are one pass (`checkAndCompose`), so a check is written once: it records every
 * problem as a plain sentence naming the part, bench item, field or step, and carries on with what it can, past a
 * part the parts library refused. `validateExperimentDocument` returns those problems; `composeExperiment` throws
 * them when any is an error. A warning alone does not stop the composing.
 */

/** The technique a part of the document resolved to, by the part's instance id. */
export type TechniqueFor = (instanceId: string) => TechniqueDefinition | undefined;

/** Why the parts library could not make a part, in its own words, by the part's instance id. */
export type Refusals = ReadonlyMap<string, string>;

export interface ComposedExperiment {
  source: LabCompositionSourceDefinition;
  summary: Lab3DSummary;
}

const round4 = (value: number) => Math.round(value * 1e4) / 1e4;

const partName = (part: DocumentPart) => (part.title ? `The part "${part.title}"` : `The part "${part.instanceId}"`);
const fieldName = (field: { id: string; label: string }) => `The setup field "${field.label || field.id}"`;

/**
 * Where a part's value, or the setup field that sets it, can go outside the setting's limits as the parts library
 * gives them (M7 of the fidelity review of S00-S20, 2026-11-27). A setup field may be narrower than the setting,
 * never wider: the "Before you start" page holds the teacher to the field's own limits only.
 */
const limitProblems = (name: string, setting: PartSetting, written: unknown, value: unknown, fields: Map<string, Lab3DSetupField>): string[] => {
  const { min, max } = setting;
  if (typeof value !== "number" || !Number.isFinite(value)) return [];
  const unit = setting.unit ? ` ${setting.unit}` : "";
  const range = min === undefined ? `at most ${max}${unit}` : max === undefined ? `at least ${min}${unit}` : `${min} to ${max}${unit}`;
  const problems: string[] = [];
  if ((min !== undefined && value < min) || (max !== undefined && value > max)) {
    problems.push(`${name}'s "${setting.label}" is ${value}${unit}, outside the part's limits (${range}).`);
  }
  const field = isSetupValue(written) ? fields.get(written.setup) : undefined;
  if (field?.kind === "number") {
    const offset = isSetupValue(written) && typeof written.offset === "number" ? written.offset : 0;
    const lowest = field.min === undefined ? undefined : withOffset(field.min, offset);
    const highest = field.max === undefined ? undefined : withOffset(field.max, offset);
    if ((min !== undefined && (lowest === undefined || lowest < min)) || (max !== undefined && (highest === undefined || highest > max))) {
      const whose = name.replace(/^The /, "the ");
      problems.push(`${fieldName(field)} lets the teacher set ${whose}'s "${setting.label}" outside the part's limits (${range}). Keep the field's lowest and highest values inside them.`);
    }
  }
  return problems;
};

/** Every string under a value, at any depth. */
const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings)
  : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);

const INPUT_MODES = ["numeric", "text", "choice"];

/** What is wrong with one lab step's description, before it is expanded. */
const stepProblems = (step: DocumentLabStep, group: string): string[] => {
  const raw = step as unknown as Record<string, unknown>;
  const name = typeof raw.id === "string" && raw.id ? `The lab step "${raw.id}"` : `A lab step in "${group}"`;
  if (!["record", "calculation", "approval"].includes(raw.kind as string)) return [`${name} is not a record, a calculation or a teacher's check.`];
  if ([raw.id, raw.title, raw.description].some((text) => typeof text !== "string" || !text)) return [`${name} needs an id, a title and a description.`];
  const problems: string[] = [];
  for (const key of ["note", "tag", "option"]) {
    if (raw[key] !== undefined && (typeof raw[key] !== "string" || !raw[key])) problems.push(`${name}'s ${key} must be text.`);
  }
  if (step.kind === "record" && step.input !== undefined) {
    const { input } = step;
    if (typeof input !== "object" || input === null || !INPUT_MODES.includes(input.inputMode) || typeof input.inputLabel !== "string" || !input.inputLabel
      || (input.inputMode === "choice" && !(Array.isArray(input.inputOptions) && input.inputOptions.length > 0))) {
      problems.push(`${name} asks a question without a kind of answer (numeric, text or choice), a label, and for a choice its options.`);
    }
  }
  if (step.kind === "calculation") {
    const { parameters } = step;
    if (typeof parameters === "object" && parameters !== null && isResultReference(parameters.calculationId)) {
      problems.push(`${name} records its result under another part's result; its calculationId must be a name of its own.`);
    } else if (typeof parameters !== "object" || parameters === null || typeof parameters.calculationId !== "string" || !parameters.calculationId) {
      problems.push(`${name} names no result: it needs parameters with a calculationId.`);
    }
  }
  return problems;
};

interface Checked {
  problems: BuildDiagnostic[];
  composed?: ComposedExperiment;
}

type At = Omit<BuildDiagnostic, "severity" | "message">;

/**
 * The one pass: every check, and when nothing is wrong, the composition source and its summary. Expects a value
 * `documentShapeProblems` accepts.
 */
const checkAndCompose = (document: ExperimentDocument, techniqueFor: TechniqueFor, refusals: Refusals, declared?: DeclaredFor): Checked => {
  const problems: BuildDiagnostic[] = [];
  const problem = (message: string, at: At = {}) => problems.push({ severity: "error", message, ...at });
  const warning = (message: string, at: At = {}) => problems.push({ severity: "warning", message, ...at });
  // What a draft may still lack (`documentShapeProblems` lets it read back without them). The compiler refuses a
  // teacher's experiment without a description or an audience, in its own words; this says it in the teacher's.
  for (const key of ["id", "title", "description", "audience"] as const) if (!document[key]) problem(`The experiment has no ${key}.`);
  if (document.parts.length === 0) problem("The experiment has no parts.");

  const fields = new Map(document.setup.map((field) => [field.id, { ...field, targets: [] as Lab3DSetupTarget[] } as Lab3DSetupField]));
  for (const field of fields.values()) {
    if (!field.label) problem(`The setup field "${field.id}" has no label.`);
    if (typeof field.defaultValue !== (field.kind === "number" ? "number" : "string")) problem(`${fieldName(field)} has no starting value.`);
  }
  /** A value with a setup value's default in place, its target noted. */
  const fill = (value: unknown, target: Lab3DSetupTarget, where: string, at: Omit<BuildDiagnostic, "severity" | "message"> = {}): unknown => {
    if (!isSetupValue(value)) return value;
    const field = fields.get(value.setup);
    if (!field) {
      problem(`${where} uses the setup field "${value.setup}", which the experiment does not have.`, at);
      return 0;
    }
    if (!value.offset) {
      field.targets.push(target);
      return field.defaultValue;
    }
    if (field.kind !== "number" || typeof value.offset !== "number" || !Number.isFinite(value.offset)) {
      problem(`${where} adds an amount to the setup field "${field.label || field.id}": that needs a number field and a number to add.`, at);
      return 0;
    }
    field.targets.push({ ...target, offset: value.offset });
    return typeof field.defaultValue === "number" ? withOffset(field.defaultValue, value.offset) : 0;
  };

  const chromatographyModels: ChromatographyModelDefinition[] = (document.chromatographyModels ?? []).map((model) => {
    const solventFrontMm = Number(fill(model.solventFrontMm, { modelId: model.id }, `The model "${model.id}"'s solvent front`));
    if (!(solventFrontMm > 0)) problem(`The model "${model.id}"'s solvent front must be a distance above zero.`);
    return {
      ...model,
      solventFrontMm,
      bands: model.bands.map((band) => {
        const distanceMm = Number(fill(band.distanceMm, { modelId: model.id, bandId: band.id }, `The model "${model.id}"'s band "${band.id}"`));
        if (!Number.isFinite(distanceMm)) problem(`The model "${model.id}"'s band "${band.id}" needs a distance.`);
        return { ...band, distanceMm, expectedRf: round4(distanceMm / solventFrontMm) };
      }),
    };
  });
  const titrationModels = document.titrationModels ?? [];
  const kineticsModels = document.kineticsModels ?? [];
  const modelIds = new Set([...chromatographyModels, ...titrationModels, ...kineticsModels].map((model) => model.id));

  const benchById = new Map(document.bench.map((entry) => [entry.id, entry]));
  const bench = document.bench.map((entry): EquipmentInstance => ({
    ...entry,
    contents: { ...entry.contents, ...(entry.contents.volumeMl !== undefined
      ? { volumeMl: Number(fill(entry.contents.volumeMl, { itemId: entry.id, contents: "volumeMl" }, `The bench item "${entry.label}"'s starting volume`)) } : {}) } as ContentState,
  }));

  // A bottle with a contents name written on its model holds that liquid or nothing (2026-12-25, `printedLabels.ts`).
  for (const entry of document.bench) {
    if (entry.contents.kind === "empty" || !printedRefusal(entry.definitionId, entry.contents)) continue;
    problem(`The bench item “${entry.label}” is ${kindText(entry.definitionId)} with “${printedName(entry.definitionId)}” written on it, but it holds ${entry.contents.label}.`);
  }

  /** Each part composed so far, as its results are named once compiled. */
  const producers = new Map<string, Producer>();
  const context: ConnectionContext = { document, producers, ...(declared ? { declared } : {}) };
  /** The compiled name a reference stands for; when the connection cannot work, its sentence and an empty name. */
  const connected = (reference: ResultReference, reader: ResultReader, at: At): string => {
    const resolved = resolveReference(context, reference, reader);
    if ("problem" in resolved) {
      problem(resolved.problem, at);
      return "";
    }
    return resolved.name;
  };

  if (declared) stopperProblems(document, declared, problem, warning);

  const parts: Lab3DPart[] = [];
  const techniqueInstances: TechniqueInstanceRef[] = [];
  /** The settings worked out from amounts (S17), and the parts whose amounts are kept but unused (the mass is typed). */
  const workedOut: Lab3DWorkedOut[] = [];
  const inertAmounts = new Set<string>();
  /** Each part's own seating, so each seated item starts on its own part's holder (S11 friction 15, `holders.ts`). */
  const seatings: PartSeating[] = [];
  for (const part of document.parts) {
    const name = partName(part);
    const at = { instanceId: part.instanceId };
    const technique = techniqueFor(part.instanceId);
    const contract = technique?.composition;
    if (!technique || !contract) {
      const refusal = refusals.get(part.instanceId);
      problem(refusal !== undefined ? `${name} could not be made from "${part.part}": ${refusal}`
        : !technique ? `${name} uses "${part.part}", which could not be found in the parts library.`
          : `${name} uses "${technique.title}", which cannot be put into an experiment.`, at);
      // Its setup values are still checked and still count as used, so a field only this part reads is not reported unused.
      for (const [slotId, value] of Object.entries(part.values)) {
        fill(value, { instanceId: part.instanceId, slotId }, `${name}'s value for "${slotId}"`, { ...at, slotId });
      }
      for (const [amount, value] of Object.entries(part.amounts ?? {})) {
        fill(value, { instanceId: part.instanceId, amount: amount as AmountId }, `${name}'s amount "${amount}"`, at);
      }
      continue;
    }
    const itemsById = new Map(technique.initialState.equipment.map((entry) => [entry.id, entry]));
    seatings.push({ instanceId: part.instanceId, name, items: part.items, equipment: technique.initialState.equipment });
    for (const [from, to] of Object.entries(part.items)) {
      const source = itemsById.get(from);
      const target = benchById.get(to);
      if (!source) problem(`${name} puts a bench item in for "${from}", which the part does not have.`, at);
      else if (!target) problem(`${name} puts "${to}" in for its "${from}", but the bench has no item "${to}".`, at);
      else if (source.definitionId !== target.definitionId) {
        problem(`${name} needs ${kindText(source.definitionId)} for its "${from}", but the bench item "${target.label}" is ${kindText(target.definitionId)}.`, at);
      }
    }
    const equipment: TechniqueInstanceRef["bindings"]["equipment"] = {};
    for (const role of contract.equipmentRoles) {
      equipment[role.roleId] = {
        sourceInstances: (role.sourceInstanceIds ?? []).flatMap((sourceInstanceId) => {
          const instanceId = part.items[sourceInstanceId];
          const definitionId = itemsById.get(sourceInstanceId)?.definitionId ?? "";
          if (!instanceId) {
            problem(`${name} needs ${definitionId ? kindText(definitionId) : "a bench item"} for its "${sourceInstanceId}", and no bench item is chosen.`, at);
            return [];
          }
          return [{ sourceInstanceId, definitionId, instanceId }];
        }),
      };
    }
    const slots = contract.configurationSlots;
    /** The results the part reads, as the parts library declares them; a need's own sentence says when one is missing. */
    const needs = new Map(needsRead(declared?.(part.part)?.needs ?? [], part.formula).map((need) => [need.slot, need]));
    /** The setting the part may work out from amounts (S17); it is worked out when the part holds amounts and no value typed for it. */
    const worked = declared?.(part.part)?.workedOut;
    /** The part's settings that have limits (M7): a value outside them, or a setup field that lets one go outside, is refused. */
    const limits = new Map((declared?.(part.part)?.settings ?? [])
      .filter((setting) => setting.min !== undefined || setting.max !== undefined).map((setting) => [setting.slot, setting]));
    const workingOut = worked !== undefined && part.amounts !== undefined && !(worked.slot in part.values);
    for (const slot of slots) {
      if (!(slot.id in part.values) && !needs.has(slot.id) && !(workingOut && slot.id === worked.slot)) problem(`${name} has no value for "${slot.id}".`, { ...at, slotId: slot.id });
    }
    for (const slotId of Object.keys(part.values)) {
      if (!slots.some((slot) => slot.id === slotId)) problem(`${name} has a value for "${slotId}", which the part does not have.`, { ...at, slotId });
    }
    const place = { part: part.instanceId };
    /** The slots that read another part's result: each must carry the name through the compiler as written. */
    const reading = new Set(needs.keys());
    const configuration: Record<string, TechniqueConfigurationValue> = {};
    for (const [slotId, value] of Object.entries(part.values)) {
      const slotAt = { ...at, slotId };
      if (!isResultReference(value)) {
        configuration[slotId] = fill(value, { instanceId: part.instanceId, slotId }, `${name}'s value for "${slotId}"`, slotAt) as TechniqueConfigurationValue;
        const setting = limits.get(slotId);
        if (setting) for (const message of limitProblems(name, setting, value, configuration[slotId], fields)) problem(message, slotAt);
        continue;
      }
      const slot = slots.find((entry) => entry.id === slotId);
      const need = needs.get(slotId);
      if (!slot) continue;
      if (declared && !need) problem(`${name} connects a result to "${slotId}", which is one of its settings, not a result it reads.`, slotAt);
      else {
        if (slot.valueType !== "string") problem(`${name} connects a result to "${slotId}", which holds a ${slot.valueType}, not a result's name.`, slotAt);
        reading.add(slotId);
      }
      configuration[slotId] = connected(value, { name, place, ...(need ? { label: need.label, kind: need.kind, unit: need.unit } : {}) }, slotAt);
    }
    for (const slotId of reading) {
      for (const message of needLandingProblems(technique, slotId, needs.get(slotId)?.standIn)) problem(message, { ...at, slotId });
    }
    for (const need of needs.values()) {
      if (isResultReference(part.values[need.slot])) continue;
      const typed = configuration[need.slot];
      const slotAt = { ...at, slotId: need.slot };
      if (typeof typed !== "string" || !typed) {
        problem(`${name} reads "${need.label}" (${recordText(need)}), and no result is connected to it. Connect it to a result of a part before it.`, slotAt);
      } else {
        warning(`${name} names a result by hand: it reads "${need.label}" as "${typed}". ${namesRecordedBefore(context, place).has(typed)
          ? "Connect it to that part's result instead."
          : "No part before it records a result by that name, so the experiment may not be finishable. Connect it to a part's result instead."}`, slotAt);
      }
    }
    if (part.amounts !== undefined) {
      // The product's substance names the reaction: the document's material choice, or the part's own.
      const reaction = worked ? workedOutReaction(part, worked) : undefined;
      const texts = new Map((reaction ? amountTexts(reaction) : []).map((text) => [text.id, text.label]));
      const amounts: AmountValues = {};
      for (const [key, value] of Object.entries(part.amounts)) {
        const amount = key as AmountId; // `documentShapeProblems` accepts only amount ids
        amounts[amount] = Number(fill(value, { instanceId: part.instanceId, amount }, `${name}'s amount "${texts.get(amount) ?? amount}"`, { ...at, ...(worked ? { slotId: worked.slot } : {}) }));
      }
      if (!worked) {
        if (declared) problem(`${name} holds amounts to work a mass out from, but "${technique.title}" has no setting that can be worked out.`, at);
      } else if (!workingOut) {
        inertAmounts.add(part.instanceId);
      } else if (!reaction) {
        problem(`${name}'s product is not in the chemistry table, so its mass cannot be worked out from amounts. Type the mass instead.`, { ...at, slotId: worked.slot });
      } else {
        const result = workOutSolidMass(reaction, amounts, Number(configuration[worked.reagentVolume]), worked);
        if (!result.ok) problem(result.reason, { ...at, slotId: worked.slot });
        else {
          configuration[worked.slot] = result.massG;
          workedOut.push({ instanceId: part.instanceId, slotId: worked.slot, reaction: reaction.id, amounts, reagentVolumeSlot: worked.reagentVolume,
            ...(worked.min !== undefined ? { min: worked.min } : {}), ...(worked.max !== undefined ? { max: worked.max } : {}) });
        }
      }
    }
    producers.set(part.instanceId, { instanceId: part.instanceId, technique, values: configuration, ...(part.preserveIds ? { preserveIds: part.preserveIds } : {}) });
    const models = part.models ?? {};
    const modelSlots = contract.modelSlots.map((slot) => slot.id);
    for (const slot of modelSlots) if (!(slot in models)) problem(`${name} has no model for "${slot}".`, at);
    for (const [slot, modelId] of Object.entries(models)) {
      if (!modelSlots.includes(slot)) problem(`${name} binds a model to "${slot}", which the part does not have.`, at);
      else if (!modelIds.has(modelId)) problem(`${name} uses the model "${modelId}", which the experiment does not have.`, at);
    }
    parts.push({ instanceId: part.instanceId, techniqueId: technique.id, title: part.title ?? technique.title, techniqueTitle: technique.title });
    techniqueInstances.push({ instanceId: part.instanceId, techniqueId: technique.id, version: technique.metadata.version,
      bindings: { equipment, models, configuration }, ...(part.preserveIds ? { preserveIds: part.preserveIds } : {}) });
  }

  const mapped = new Set(document.parts.flatMap((part) => Object.values(part.items)));
  for (const entry of document.bench) {
    if (!mapped.has(entry.id)) problem(`No part uses the bench item "${entry.label}" (${entry.id}).`);
  }
  for (const field of fields.values()) {
    if (field.targets.length === 0) problem(`${fieldName(field)} is not used anywhere.`);
    else if (field.targets.every((target) => "amount" in target && inertAmounts.has(target.instanceId))) {
      warning(`${fieldName(field)} is on the "Before you start" page but sets nothing: the precipitate mass is typed.`);
    }
  }
  for (const rule of document.rules) {
    for (const id of [...rule.fields, ...(typeof rule.atMost === "string" ? [rule.atMost] : [])]) {
      if (!fields.has(id)) problem(`A rule ("${rule.message}") names "${id}", which is not a setup field.`);
    }
    // A rule that names its vessel (M7): the experiment check works out what the parts put in it besides the fields,
    // and here the limit may not pass what the vessel holds.
    if (rule.vessel === undefined) continue;
    const vessel = benchById.get(rule.vessel);
    const capacity = vessel ? equipmentById.get(vessel.definitionId)?.capacity : undefined;
    if (!vessel) problem(`A rule ("${rule.message}") is about "${rule.vessel}", which is not on the bench.`);
    else if (!capacity || capacity.unit !== "mL" || !(capacity.amount > 0)) problem(`A rule ("${rule.message}") is about the "${vessel.label}", which has no capacity in mL.`);
    else if (typeof rule.atMost === "number" && rule.atMost > capacity.amount) {
      problem(`A rule ("${rule.message}") lets the sum reach ${rule.atMost} mL, but the "${vessel.label}" holds ${capacity.amount} mL.`);
    }
  }

  const groups = document.steps ?? [];
  const partIds = new Set(document.parts.map((part) => part.instanceId));
  const runIds = new Set(partIds);
  const stepIds = new Set<string>();
  const namesNoPart = (value: string) => value.includes("--") && !partIds.has(value.split("--")[0]);
  /**
   * A calculation lab step with each result it reads by reference written as the result's compiled name. Lab steps
   * are the experiment's own, which the compiler does not rename, so the name is used exactly as written.
   */
  const resolveLabStep = (step: DocumentLabStep, after: string | undefined): DocumentLabStep<ActionParameterValue> => {
    if (step.kind !== "calculation") return step;
    const at = { nodeId: `${step.id}-node` };
    const place = { after };
    const read = (key: string, value: string | ResultReference): string => {
      const kind = readsRecord(key);
      if (isResultReference(value)) return connected(value, { name: `The lab step "${step.title}"`, place, ...(kind ? { kind } : {}) }, at);
      if (kind && namesRecordedBefore(context, place).has(value)) {
        warning(`The lab step "${step.title}" names a result by hand ("${value}"). Connect it to that part's result instead.`, at);
      }
      return value;
    };
    const parameters = Object.fromEntries(Object.entries(step.parameters).map(([key, value]) => [key,
      key === "calculationId" ? value
        : typeof value === "string" || isResultReference(value) ? read(key, value)
          : Array.isArray(value) ? (value as Array<unknown>).map((entry) => (typeof entry === "string" || isResultReference(entry) ? read(key, entry) : entry))
            : value]));
    return { ...step, parameters: parameters as DocumentCalculationStep<ActionParameterValue>["parameters"] };
  };
  const expanded = new Map<DocumentStepGroup, ExpandedLabStep[]>();
  for (const group of groups) {
    const title = typeof group.title === "string" && group.title ? group.title : group.id;
    const groupName = `The group of lab steps "${title}"`;
    if (runIds.has(group.id)) problem(`${groupName} has the id "${group.id}", which a part or another group already has.`);
    runIds.add(group.id);
    if (group.after !== undefined && !partIds.has(group.after)) problem(`${groupName} comes after "${group.after}", which is not a part.`);
    if (!group.title || !group.steps.length) problem(`${groupName} needs a title and at least one step.`);
    const steps: ExpandedLabStep[] = [];
    for (const step of group.steps) {
      const formed = stepProblems(step, title);
      if (formed.length) {
        formed.forEach((message) => problem(message, typeof step.id === "string" ? { nodeId: `${step.id}-node` } : {}));
        continue;
      }
      const { action, node } = expandLabStep(resolveLabStep(step, group.after));
      for (const id of [action.id, node.id]) {
        if (stepIds.has(id)) problem(`The lab step id "${id}" is used twice.`, { nodeId: node.id });
        stepIds.add(id);
      }
      const stray = [...new Set(strings([action.parameters, action.effect.targets, node.validation]).filter(namesNoPart))];
      if (stray.length) problem(`The lab step "${step.title}" names ${stray.join(", ")}, which no part in the experiment makes.`, { nodeId: node.id });
      steps.push({ action, node });
    }
    expanded.set(group, steps);
  }
  if (problems.some((entry) => entry.severity === "error")) return { problems };

  /** The run: groups before the first part, then each part followed by its groups. */
  type RunEntry = { part: DocumentPart } | { group: DocumentStepGroup };
  type Stop = { instanceId: string } | { nodeId: string };
  const placed = (after?: string): RunEntry[] => groups.filter((group) => group.after === after).map((group) => ({ group }));
  const run: RunEntry[] = [...placed(undefined), ...document.parts.flatMap((part): RunEntry[] => [{ part }, ...placed(part.instanceId)])];
  const stops: Stop[] = run.flatMap((entry): Stop[] => ("part" in entry ? [{ instanceId: entry.part.instanceId }]
    : expanded.get(entry.group)!.map(({ node }) => ({ nodeId: node.id }))));
  const endpoint = (stop: Stop, portId: string): CompositionEndpoint =>
    ("nodeId" in stop ? { kind: "lab-node", nodeId: stop.nodeId } : { kind: "technique-port", instanceId: stop.instanceId, portId });
  const next = { label: "Next", condition: { type: "validationPassed" as const } };
  const pairs = stops.slice(1).map((stop, i): [Stop, Stop] => [stops[i], stop]);
  const isNode = (stop: Stop): stop is { nodeId: string } => "nodeId" in stop;
  const labPairs = pairs.filter(([from, to]) => isNode(from) && isNode(to)) as Array<[{ nodeId: string }, { nodeId: string }]>;
  const crossPairs = pairs.filter(([from, to]) => !(isNode(from) && isNode(to)));
  const stopId = (stop: Stop) => (isNode(stop) ? stop.nodeId : stop.instanceId);
  const steps = groups.flatMap((group) => expanded.get(group)!);
  /** The bench the run starts from: the holders ordered so each seated item starts on its own part's holder. */
  const seated = seatOnOwnHolders(bench, ownHolders(seatings, bench));
  const labelOf = (id: string) => benchById.get(id)?.label ?? id;
  for (const item of seated.misseated) {
    const kind = kindName(benchById.get(item.holderId)!.definitionId);
    const startsOn = item.startsOn !== undefined ? labelOf(item.startsOn) : "nothing";
    warning(`${labelOf(item.childId)} starts on ${startsOn}, not on ${labelOf(item.holderId)}, where ${item.part} seats it: a run seats it on the first ${kind} with room, and no order of the bench changes that. Share it with the part that uses ${startsOn}, or keep one ${kind} on the bench.`, { instanceId: item.instanceId });
  }
  const source = {
    id: document.id,
    title: document.title,
    description: document.description,
    audience: document.audience,
    learningGoals: document.learningGoals,
    safetyNotes: document.safetyNotes,
    equipment: [...new Set(bench.map((entry) => entry.definitionId))],
    techniques: [],
    initialState: { equipment: seated.bench },
    ...(chromatographyModels.length ? { chromatographyModels } : {}),
    ...(titrationModels.length ? { titrationModels } : {}),
    ...(kineticsModels.length ? { kineticsModels } : {}),
    actions: steps.map(({ action }) => action),
    process: {
      startNodeId: isNode(stops[0]) ? stops[0].nodeId : `${document.parts[0].instanceId}--start`,
      nodes: steps.map(({ node }) => node),
      edges: labPairs.map(([from, to]) => ({ from: from.nodeId, to: to.nodeId, ...next })),
    },
    assessments: [],
    metadata: { version: "1.0.0", author: "Lab Studio", updatedAt: "2026-10-10T00:00:00.000Z", tags: ["lab", "lab-3d"] },
    techniqueInstances,
    compositionStart: endpoint(stops[0], "entry"),
    compositionConnections: crossPairs.map(([from, to]): TechniqueCompositionConnection => ({
      id: `${stopId(from)}-to-${stopId(to)}`, from: endpoint(from, "exit"), to: endpoint(to, "entry"), ...next,
    })),
    reachabilityWitnesses: [{ id: "default", configuration: {}, approvalGates: {} }],
  } satisfies LabCompositionSourceDefinition;
  const summary: Lab3DSummary = {
    id: document.id,
    title: document.title,
    description: document.description,
    file: `${document.id}.json`,
    parts: run.map((entry) => ("part" in entry ? parts.find((part) => part.instanceId === entry.part.instanceId)!
      : { instanceId: entry.group.id, title: entry.group.title, nodeIds: expanded.get(entry.group)!.map(({ node }) => node.id) })),
    setup: [...fields.values()],
    rules: document.rules,
    ...(workedOut.length ? { workedOut } : {}),
    // The library's fields (S22-library), only where the document has them; they never reach the compiled lab.
    ...(document.topic !== undefined ? { topic: document.topic } : {}),
    ...(document.minutes !== undefined ? { minutes: document.minutes } : {}),
    ...(document.level !== undefined ? { level: document.level } : {}),
  };
  return { problems, composed: { source, summary } };
};

/**
 * Everything wrong with a document, each a plain sentence naming what it is about: first its shape, then, if the
 * shape holds, each part against its technique (`techniqueFor`, by the part's instance id, or why the library
 * refused it, `refusals`), the connections between parts (with the parts library's declarations, `declared`, also
 * that each result a part reads is connected), the bench, the setup fields, the rules and the lab steps. When no
 * problem is an error, also what it composes to. (Not the player's acceptance check, `check/checkExperiment.ts`,
 * which judges a built lab.)
 */
export const checkDocument = (
  document: unknown,
  techniqueFor: TechniqueFor,
  refusals: Refusals = new Map(),
  declared?: DeclaredFor,
): { diagnostics: BuildDiagnostic[]; composed?: ComposedExperiment } => {
  const shape = documentShapeProblems(document);
  if (shape.length) return { diagnostics: shape.map((message) => ({ severity: "error", message })) };
  const { problems, composed } = checkAndCompose(document as ExperimentDocument, techniqueFor, refusals, declared);
  return { diagnostics: problems, ...(composed ? { composed } : {}) };
};

/** Everything wrong with a document (`checkDocument`), warnings among them; empty when it composes cleanly. */
export const validateExperimentDocument = (document: unknown, techniqueFor: TechniqueFor, refusals?: Refusals, declared?: DeclaredFor): BuildDiagnostic[] =>
  checkDocument(document, techniqueFor, refusals, declared).diagnostics;

/** The composition source and its summary; throws, with every problem's sentence, when any problem is an error. */
export const composeExperiment = (document: ExperimentDocument, techniqueFor: TechniqueFor, refusals?: Refusals, declared?: DeclaredFor): ComposedExperiment => {
  const { diagnostics, composed } = checkDocument(document, techniqueFor, refusals, declared);
  if (!composed) throw new Error(`Experiment "${String((document as Partial<ExperimentDocument>)?.id)}" cannot be composed. ${diagnostics.map((entry) => entry.message).join(" ")}`);
  return composed;
};

/**
 * What a part of the document chooses in its library part: the kind of each bench item that does one of the part's
 * jobs, and the part's own words and materials. `own` is the part's item kinds with nothing chosen; a bench item of
 * the part's own kind is no choice (specialising drops it anyway), and a part not yet generic takes no choice at all,
 * not even one that changes nothing. A bench item the document does not have is left to the validator.
 *
 * A bench item of another kind also lends the part its label (S10, 2026-11-11), so the step text names the item on
 * the bench ("the 150 mL beaker"), not the part's own. An item of the part's own kind does not, so a part sharing a
 * vessel of its own kind, and every shipped experiment, is made exactly as before.
 *
 * A part that receives its item stoppered (C20, 2026-11-22) chooses that too. The stopper it then takes out is not
 * one of its own items, nor is any other item the part does not have, so neither is a choice of kind: the check
 * reports one the made part still lacks.
 */
export const documentChoices = (document: ExperimentDocument, part: DocumentPart, own: Map<string, string>): PartChoices => {
  const byId = new Map(document.bench.map((entry) => [entry.id, entry]));
  const changed = Object.entries(part.items)
    .map(([itemId, benchId]) => [itemId, byId.get(benchId)] as const)
    .filter((entry): entry is readonly [string, NonNullable<typeof entry[1]>] =>
      entry[1] !== undefined && own.has(entry[0]) && entry[1].definitionId !== own.get(entry[0]));
  const items = Object.fromEntries(changed.map(([itemId, item]) => [itemId, item.definitionId]));
  const labels = Object.fromEntries(changed.filter(([, item]) => item.label.trim()).map(([itemId, item]) => [itemId, item.label]));
  return {
    ...(Object.keys(items).length ? { items, ...(Object.keys(labels).length ? { labels } : {}) } : {}),
    ...(part.words && Object.keys(part.words).length ? { words: part.words } : {}),
    ...(part.materials && Object.keys(part.materials).length ? { materials: part.materials as PartChoices["materials"] } : {}),
    ...(part.formula ? { formula: part.formula } : {}),
    ...(part.receivesStoppered ? { receivesStoppered: true } : {}),
  };
};

/**
 * Where a document's stopper steps disagree with its run order (C20, 2026-11-22; `stoppers.ts`): a part that takes a
 * stopper out of an item no earlier part leaves stoppered, or takes out another stopper than the one in it, is an
 * error, since the step cannot be done; a part that pours from an item still stoppered, when it could take the
 * stopper out, is a warning, since the runtime lets it pour.
 */
const stopperProblems = (
  document: ExperimentDocument,
  declared: DeclaredFor,
  problem: (message: string, at?: At) => void,
  warning: (message: string, at?: At) => void,
): void => {
  const byId = new Map(document.bench.map((entry) => [entry.id, entry]));
  const label = (benchId: string | undefined) => `“${(benchId && byId.get(benchId)?.label) || benchId || "its item"}”`;
  const expected = new Map(stoppersHandedOn(document, (id) => declared(id)?.handsOn).map((entry) => [entry.part.instanceId, entry]));
  const titleOf = (instanceId: string) => {
    const part = document.parts.find((entry) => entry.instanceId === instanceId);
    return part ? partName(part).replace(/^The /, "the ") : instanceId;
  };
  for (const part of document.parts) {
    const at = { instanceId: part.instanceId };
    const handsOn = declared(part.part)?.handsOn;
    const handed = expected.get(part.instanceId);
    const item = handsOn?.receives ? part.items[handsOn.receives] : undefined;
    if (part.receivesStoppered) {
      const stopperId = handsOn?.unstopper ? part.items[handsOn.unstopper.stopper.id] : undefined;
      if (!handed) {
        problem(`${partName(part)} begins by taking the stopper out of ${label(item)}, but no part before it leaves a stopper in it.`, at);
      } else if (stopperId !== handed.stopperId) {
        problem(`${partName(part)} takes ${label(stopperId)} out of ${label(item)}, but the stopper in it is ${label(handed.stopperId)}, from ${titleOf(handed.from)}.`, at);
      }
    } else if (handed) {
      warning(`${partName(part)} starts with ${label(handed.benchId)} still stoppered (${titleOf(handed.from)} leaves it so) and does not take the stopper out first.`, at);
    }
  }
};

/**
 * Each part of the document as a technique, through the parts library: first with nothing chosen, then, if the
 * document chooses anything, with its choices. A part the library cannot make is in `refusals` with the library's
 * words, for the check to report beside every other problem.
 */
export const resolveDocumentParts = async (
  document: ExperimentDocument,
  resolvePart: ResolvePart,
): Promise<{ techniques: Map<string, TechniqueDefinition>; refusals: Map<string, string> }> => {
  const techniques = new Map<string, TechniqueDefinition>();
  const refusals = new Map<string, string>();
  for (const part of document.parts) {
    try {
      const plain = await resolvePart(part.part, {});
      const own = new Map(plain.initialState.equipment.map((item) => [item.id, item.definitionId]));
      const choices = documentChoices(document, part, own);
      techniques.set(part.instanceId, Object.keys(choices).length ? await resolvePart(part.part, choices) : plain);
    } catch (error) {
      refusals.set(part.instanceId, error instanceof Error ? error.message : String(error));
    }
  }
  return { techniques, refusals };
};

/**
 * The parts a shipped document specialises with its choices, by technique id: the techniques `resolveDocumentParts`
 * makes that the parts library does not name (a part with nothing chosen is the library's own technique). The
 * experiment's composed source names them by these ids and no file holds them, so whatever builds a shipped
 * experiment from its source makes them here, from its document (stage S12: "Determine Sulfate in Water" is the
 * first shipped experiment with any). A part the library cannot make throws its words: the build refuses to ship one.
 */
export const specialisedTechniques = async (document: ExperimentDocument, catalogue: Catalogue): Promise<Map<string, TechniqueDefinition>> => {
  const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => libraryPart(catalogue, part, choices));
  if (refusals.size) throw new Error([...refusals.values()].join(" "));
  return new Map([...techniques.values()]
    .filter((technique) => !catalogueTechnique(catalogue, technique.id))
    .map((technique) => [technique.id, technique]));
};
