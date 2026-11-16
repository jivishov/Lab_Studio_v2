import { configurationSlots } from "../../../data/techniqueConfiguration";
import type { TechniqueConfigurationValue, TechniqueDefinition } from "../../../domain/types";
import { slotLabel } from "../../copy/slotLabels";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import { isResultReference, isSetupValue, type DocumentPart, type DocumentSetupField, type ExperimentDocument, type ResultReference } from "../../experiment/document";
import { setSetupField, setValue, setupValueOf, type SetupFieldText } from "./experimentEdits";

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
}

/** How many values in the document a "Before you start" field sets. */
export const fieldUses = (document: ExperimentDocument, fieldId: string): number => {
  let uses = 0;
  const walk = (value: unknown): void => {
    if (isSetupValue(value)) { if (value.setup === fieldId) uses += 1; return; }
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk([document.parts.map((part) => part.values), document.bench.map((item) => item.contents), document.chromatographyModels ?? []]);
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
    if (isSetupValue(stored)) {
      const field = document.setup.find((candidate) => candidate.id === stored.setup);
      return { ...base, value: setupValueOf(document, stored), ...(field ? { field } : {}), ...(stored.offset !== undefined ? { offset: stored.offset } : {}),
        sharedUses: Math.max(0, fieldUses(document, stored.setup) - 1) };
    }
    if (isResultReference(stored)) return { ...base, value: undefined, from: stored.from, sharedUses: 0 };
    return { ...base, value: stored, sharedUses: 0 };
  });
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
  return setValue(document, instanceId, row.slot, value);
};

/** The "Before you start" field's own limits beside the part's: the field's win. */
export const rowText = (row: PartValueRow): SetupFieldText => (row.field
  ? { label: row.text.label, ...(row.field.unit ? { unit: row.field.unit } : {}), ...(row.field.min !== undefined ? { min: row.field.min } : {}),
    ...(row.field.max !== undefined ? { max: row.field.max } : {}), ...(row.text.help ? { help: row.text.help } : {}) }
  : row.text);
