import { configurationSlots } from "../../../data/techniqueConfiguration";
import type { TechniqueConfigurationValue, TechniqueDefinition } from "../../../domain/types";
import { amountTexts, workOutSolidMass, type AmountId, type AmountValues, type WorkedOutMass } from "../../chemistry/workedOut";
import type { Reaction } from "../../chemistry/tables";
import { slotLabel } from "../../copy/slotLabels";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import { declaredIn, workedOutReaction } from "../../experiment/connections";
import {
  isResultReference, isSetupValue, type DocumentPart, type DocumentSetupField, type DocumentValue, type ExperimentDocument, type ResultReference, type SetupValue,
} from "../../experiment/document";
import { setAmount, setSetupField, setValue, setupValueOf, type SetupFieldText } from "./experimentEdits";

/**
 * A part's values as the inspector shows them (stage S09 of the composable 3D plan, 2026-11-10): one row per slot of
 * the part's made technique, with the parts library's label, unit and limits, the value it plays with, and the
 * "Before you start" field that sets it when there is one. Pure, so it is tested without React.
 */

export interface PartValueRow {
  slot: string;
  /**
   * A setting the teacher sets; a record the part reads, from an earlier part's result (`from`) or named by hand;
   * or a record name the Studio gives, which nobody types.
   */
  role: "setting" | "need" | "name";
  text: SetupFieldText;
  valueType: "string" | "number" | "boolean";
  allowedValues?: readonly TechniqueConfigurationValue[];
  /** The value the part plays with now; undefined when it has none, or when it comes from another part (`from`). */
  value: number | string | boolean | undefined;
  /** The earlier part's result the value comes from (S08); the build writes the result's name. */
  from?: ResultReference["from"];
  /** The "Before you start" field that sets it, when it is on that page. */
  field?: DocumentSetupField;
  /** What is added to the field's value: the pour stops 1 mL under the sample's line. */
  offset?: number;
  /** How many other values the same field sets. */
  sharedUses: number;
  /** An amount a worked-out setting is worked out from (S17), held in the part's `amounts`; left out for a slot. */
  place?: "amounts";
}

/** How many values in the document a "Before you start" field sets. */
export const fieldUses = (document: ExperimentDocument, fieldId: string): number => {
  let uses = 0;
  const walk = (value: unknown): void => {
    if (isSetupValue(value)) { if (value.setup === fieldId) uses += 1; return; }
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk([document.parts.map((part) => [part.values, part.amounts ?? {}]), document.bench.map((item) => item.contents), document.chromatographyModels ?? []]);
  return uses;
};

/** How the tolerance a teacher's formula is marked with reads, whatever the part's own calculation worked out. */
export const FORMULA_TOLERANCE_LABEL = "How far the student's answer may be from the computed one";

/**
 * A setting's words as the inspector shows them: the parts library's. The one setting that follows the teacher's
 * formula is the tolerance it is marked with, which then reads in the formula's unit and names no quantity, since
 * the part's own label names what the part's own calculation works out (stage S12, gap 3 in
 * `evidence/C3D_S12_GAPS.md`).
 */
export const settingText = (part: Pick<DocumentPart, "formula">, entry: CatalogueTechnique, slot: string): SetupFieldText | undefined => {
  const setting = entry.part.settings.find((candidate) => candidate.slot === slot);
  if (!setting) return undefined;
  const followsFormula = part.formula !== undefined && entry.part.formula?.tolerance === slot;
  const unit = followsFormula ? part.formula!.unit : setting.unit;
  return { label: followsFormula ? FORMULA_TOLERANCE_LABEL : setting.label, ...(unit ? { unit } : {}), ...(setting.min !== undefined ? { min: setting.min } : {}),
    ...(setting.max !== undefined ? { max: setting.max } : {}), ...(setting.help ? { help: setting.help } : {}) };
};

/** A stored value as a row's value, its field and its offset: the field's default (plus the offset) when the page sets it. */
const storedRow = (document: ExperimentDocument, stored: DocumentValue | undefined): Pick<PartValueRow, "value" | "field" | "offset" | "sharedUses"> => {
  if (!isSetupValue(stored)) return { value: isResultReference(stored) ? undefined : stored, sharedUses: 0 };
  const field = document.setup.find((candidate) => candidate.id === stored.setup);
  return { value: setupValueOf(document, stored), ...(field ? { field } : {}), ...(stored.offset !== undefined ? { offset: stored.offset } : {}),
    sharedUses: Math.max(0, fieldUses(document, stored.setup) - 1) };
};

export const partValueRows = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique, technique: TechniqueDefinition): PartValueRow[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  const kinds = new Map(configurationSlots(technique).map((slot) => [slot.id, slot]));
  return (technique.composition?.configurationSlots ?? []).map((slot): PartValueRow => {
    const setting = settingText(part, entry, slot.id);
    const need = entry.part.needs.find((candidate) => candidate.slot === slot.id);
    const known = kinds.get(slot.id);
    const copy = slotLabel(slot.id);
    const role: PartValueRow["role"] = need ? "need" : setting ? "setting" : known?.kind === "internal-identifier" ? "name" : "setting";
    const text: SetupFieldText = setting
      ? setting
      : need ? { label: need.label, unit: need.unit }
        : { label: copy.label, ...((copy.unit ?? known?.unit) ? { unit: copy.unit ?? known?.unit } : {}), ...(copy.help ? { help: copy.help } : {}) };
    const stored = part.values[slot.id];
    const base = { slot: slot.id, role, text, valueType: slot.valueType, ...(slot.allowedValues?.length ? { allowedValues: slot.allowedValues } : {}) };
    return { ...base, ...storedRow(document, stored), ...(isResultReference(stored) ? { from: stored.from } : {}) };
  });
};

/**
 * A setting the experiment may work out from amounts, as the inspector shows it (stage S17, 2026-11-20; Emil's yes
 * to `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`): whether it is worked out now, the amounts as value rows, and what
 * they give, by the same function the build uses (`chemistry/workedOut.ts`).
 */
export interface WorkedOutView {
  /** The setting: "precipitateMassG". */
  slot: string;
  /** What the teacher reads beside a worked-out value: "worked out from the amounts above". */
  words: string;
  /** Worked out now: the part holds amounts and has no value typed for the setting. */
  on: boolean;
  reaction: Reaction;
  /** The amounts the part holds, or with none held, those it would start from. */
  amounts: PartValueRow[];
  /** Whether the part holds amounts at all; it keeps them, unused, while the setting is typed. */
  held: boolean;
  /** What the amounts give, or the sentence saying why they give nothing. */
  result: WorkedOutMass;
  /** The value typed for the setting, when one is. */
  typed?: number;
  /** The amounts a part with none starts from: the reaction's sourced defaults, and the sample volume suggested. */
  starting: Partial<Record<AmountId, number | SetupValue>>;
}

/**
 * The "Before you start" field the sample is measured to, as a suggestion for the sample volume: a millilitre field
 * a part before this one follows as it is (no offset), one that names the sample first. The measuring part of both
 * shipped experiments follows "Sample volume".
 */
export const suggestedSampleField = (document: ExperimentDocument, instanceId: string): DocumentSetupField | undefined => {
  const before = document.parts.slice(0, Math.max(0, document.parts.findIndex((part) => part.instanceId === instanceId)));
  const followed = new Set(before.flatMap((part) => Object.values(part.values)).filter(isSetupValue).filter((value) => value.offset === undefined).map((value) => value.setup));
  const fields = document.setup.filter((field) => field.kind === "number" && field.unit === "mL" && followed.has(field.id));
  return fields.find((field) => /sample/i.test(field.label)) ?? fields[0];
};

export const workedOutView = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique): WorkedOutView | undefined => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  const declared = part ? declaredIn({ parts: [entry.part] })(part.part)?.workedOut : undefined;
  const reaction = part && declared ? workedOutReaction(part, declared) : undefined;
  if (!part || !declared || !reaction) return undefined;
  const texts = amountTexts(reaction);
  const sampleField = suggestedSampleField(document, instanceId);
  const ownSample = part.values.sampleVolumeMl;
  const starting: WorkedOutView["starting"] = {};
  for (const text of texts) {
    if (text.id === "sampleVolumeMl") {
      if (sampleField) starting.sampleVolumeMl = { setup: sampleField.id };
      else if (typeof ownSample === "number") starting.sampleVolumeMl = ownSample;
    } else if (text.defaultValue !== undefined) starting[text.id] = text.defaultValue;
  }
  const held = part.amounts !== undefined;
  const holding: Record<string, DocumentValue | undefined> = { ...starting, ...part.amounts };
  const amounts = texts.map((text): PartValueRow => ({
    slot: text.id, role: "setting", text: { label: text.label, unit: text.unit, help: text.help }, valueType: "number", place: "amounts",
    ...storedRow(document, holding[text.id]),
  }));
  const values: AmountValues = {};
  for (const row of amounts) if (typeof row.value === "number") values[row.slot as AmountId] = row.value;
  const numberOf = (stored: DocumentValue | undefined): number | undefined => {
    const value = isSetupValue(stored) ? setupValueOf(document, stored) : stored;
    return typeof value === "number" ? value : undefined;
  };
  const typed = numberOf(part.values[declared.slot]);
  return {
    slot: declared.slot, words: declared.label, on: held && !(declared.slot in part.values), reaction, amounts, held,
    result: workOutSolidMass(reaction, values, numberOf(part.values[declared.reagentVolume]) ?? Number.NaN, declared),
    ...(typed !== undefined ? { typed } : {}), starting,
  };
};

/**
 * The fields already on the "Before you start" page that a value could follow as they are (S11 friction 12): text
 * fields for a text value, number fields in the value's own unit for a number. None for a value already on the page,
 * a record, a yes-or-no value or a value with none yet.
 */
export const followableFields = (document: ExperimentDocument, row: PartValueRow): DocumentSetupField[] => {
  if (row.field || row.role !== "setting" || row.valueType === "boolean" || row.value === undefined) return [];
  const unit = row.text.unit ?? "";
  return document.setup.filter((field) => (row.valueType === "number" ? field.kind === "number" && (field.unit ?? "") === unit : field.kind === "text"));
};

/** The limits in words: "From 5 to 25 mL." */
export const limitsText = (text: Pick<SetupFieldText, "unit" | "min" | "max">): string | undefined => {
  const unit = text.unit ? ` ${text.unit}` : "";
  if (text.min !== undefined && text.max !== undefined) return `From ${text.min} to ${text.max}${unit}.`;
  if (text.min !== undefined) return `At least ${text.min}${unit}.`;
  if (text.max !== undefined) return `At most ${text.max}${unit}.`;
  return undefined;
};

/**
 * What the teacher typed, as the value's type, inside the limits; or a sentence saying what is wanted. A field on
 * the "Before you start" page has its own limits, which win.
 */
export const parseValue = (
  input: string,
  kind: { valueType: PartValueRow["valueType"]; allowedValues?: readonly TechniqueConfigurationValue[]; text: SetupFieldText },
): { value: number | string | boolean } | { error: string } => {
  const typed = input.trim();
  if (kind.valueType === "boolean") return typed === "true" || typed === "false" ? { value: typed === "true" } : { error: "Choose yes or no." };
  if (kind.valueType === "string") {
    if (!typed) return { error: `${kind.text.label} needs a value.` };
    if (kind.allowedValues?.length && !kind.allowedValues.map(String).includes(typed)) return { error: `Choose one of: ${kind.allowedValues.join(", ")}.` };
    return { value: typed };
  }
  const value = Number(typed);
  if (!typed || !Number.isFinite(value)) return { error: `${kind.text.label} needs a number${kind.text.unit ? ` in ${kind.text.unit}` : ""}.` };
  if ((kind.text.min !== undefined && value < kind.text.min) || (kind.text.max !== undefined && value > kind.text.max)) {
    return { error: `${kind.text.label}: ${limitsText(kind.text)}` };
  }
  if (kind.allowedValues?.length && !kind.allowedValues.includes(value)) return { error: `Choose one of: ${kind.allowedValues.join(", ")}.` };
  return { value };
};

/**
 * The change a new value makes: the field on the "Before you start" page when the value is set there, otherwise
 * the part's own value. A value the field sets with an offset is changed through the field, not here.
 */
export const changeValue = (document: ExperimentDocument, instanceId: string, row: PartValueRow, value: number | string | boolean): ExperimentDocument => {
  if (row.field && row.offset !== undefined) return document;
  if (row.field) return setSetupField(document, row.field.id, { defaultValue: value as number | string });
  if (row.place === "amounts") return setAmount(document, instanceId, row.slot as AmountId, value as number);
  return setValue(document, instanceId, row.slot, value);
};

/** The "Before you start" field's own limits beside the part's: the field's win. */
export const rowText = (row: PartValueRow): SetupFieldText => (row.field
  ? { label: row.text.label, ...(row.field.unit ? { unit: row.field.unit } : {}), ...(row.field.min !== undefined ? { min: row.field.min } : {}),
    ...(row.field.max !== undefined ? { max: row.field.max } : {}), ...(row.text.help ? { help: row.text.help } : {}) }
  : row.text);
