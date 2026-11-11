import type { ReactNode } from "react";
import { configurationSlots, type ConfigurationSlot } from "../../data/techniqueConfiguration";
import type { TechniqueConfigurationValue, TechniqueDefinition } from "../../domain/types";
import { slotLabel } from "../copy/slotLabels";
import { Icon } from "../ui/Icon";
import { ProvenanceChip } from "../ui/ProvenanceChip";

/**
 * Teacher setup for one technique (plan §5.1 "setup forms", handoff §4.8), following the 2D
 * `TeacherSetupLayout` pattern: numbered sections, each field marked Required or Optional with the
 * same hint wording as `TechniqueSetupForm`, and an instructor-approval statement. The slots,
 * blockers and approval rule are the core's (`configurationSlots`); nothing is defaulted beyond a
 * slot's own published default. Friendlier labels come from the U10 map, and the core slot id
 * stays visible to the author in mono.
 *
 * `SlotField` and `SlotControl` are the form's field pieces; the experiment inspector (stage S09)
 * builds a part's values from the same two, so there is one way to show a value.
 */
export const setupSlots = (technique: TechniqueDefinition) => configurationSlots(technique);

export const initialSetupValues = (technique: TechniqueDefinition): Record<string, string> =>
  Object.fromEntries(setupSlots(technique)
    .filter((slot) => slot.kind === "classroom-quantity" && slot.defaultValue !== undefined)
    .map((slot) => [slot.id, String(slot.defaultValue)]));

/** Required as `TechniqueSetupForm` decides it: required and without a published default. */
const isRequired = (slot: ConfigurationSlot) => slot.required && slot.defaultValue === undefined;

/** Whether every required classroom value is present (the core still validates on apply). */
export const setupComplete = (technique: TechniqueDefinition, values: Record<string, string>): boolean =>
  setupSlots(technique).filter((slot) => slot.kind === "classroom-quantity" && isRequired(slot)).every((slot) => (values[slot.id] ?? "").trim().length > 0);

/** `TechniqueSetupForm.fieldHint`, word for word. */
export const fieldHint = (slot: ConfigurationSlot): string => {
  if (slot.allowedValues?.length) return `Supported choices: ${slot.allowedValues.map(String).join(", ")}.`;
  if (slot.defaultValue !== undefined) return `Published default: ${String(slot.defaultValue)}${slot.unit ? ` ${slot.unit}` : ""}.`;
  if (slot.unit) return `Enter the instructor-approved value in ${slot.unit}.`;
  return "Enter the value declared by the published technique contract.";
};

/** One value's field: its label with the core slot id, a note beside the label, the control, and a hint under it. */
export const SlotField = ({ fieldId, label, slotId, aside, hint, children }: {
  fieldId: string;
  label: string;
  slotId: string;
  aside?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) => (
  <div className="s3d-field">
    <label htmlFor={fieldId}>
      <span>{label} <span className="s3d-mono s3d-muted" title="Core slot id">{slotId}</span></span>
      {aside ? <small>{aside}</small> : null}
    </label>
    {children}
    {hint ? <span className="s3d-small">{hint}</span> : null}
  </div>
);

/**
 * A value's control: a list for a value with set choices or a yes-or-no value, else a text box with its unit.
 * `placeholder` is the list's empty choice, left out when a value is always set. With `onBlur`, Enter leaves
 * the text box, so the caller can take the value once.
 */
export const SlotControl = ({ id, mode, allowedValues, required, value, unit, placeholder, disabled, onChange, onBlur }: {
  id: string;
  mode: ConfigurationSlot["mode"];
  allowedValues?: readonly TechniqueConfigurationValue[];
  required?: boolean;
  value: string;
  unit?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) => {
  if (allowedValues?.length || mode === "boolean") {
    const options = allowedValues?.length ? allowedValues.map(String) : ["true", "false"];
    return (
      <select id={id} required={required} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((v) => <option key={v} value={v}>{mode === "boolean" && !allowedValues?.length ? (v === "true" ? "True" : "False") : v}</option>)}
      </select>
    );
  }
  return (
    <div className="s3d-input">
      <input id={id} required={required} disabled={disabled} inputMode={mode === "numeric" ? "decimal" : "text"} value={value} onChange={(e) => onChange(e.target.value)}
        {...(onBlur ? { onBlur, onKeyDown: (e: { key: string; currentTarget: HTMLInputElement }) => { if (e.key === "Enter") e.currentTarget.blur(); } } : {})} />
      {unit ? <span className="s3d-input__unit s3d-mono">{unit}</span> : null}
    </div>
  );
};

export const SetupSlotsForm = ({ technique, values, approved, onChange, onApprove, idPrefix }: {
  technique: TechniqueDefinition;
  values: Record<string, string>;
  approved: boolean;
  onChange: (id: string, value: string) => void;
  onApprove: (approved: boolean) => void;
  idPrefix: string;
}) => {
  const slots = setupSlots(technique);
  const quantities = slots.filter((slot) => slot.kind === "classroom-quantity");
  const identifiers = slots.filter((slot) => slot.kind === "internal-identifier");
  const hostOnly = slots.filter((slot) => slot.kind === "host-composition-only");
  const control = (slot: ConfigurationSlot, fieldId: string, unit?: string) => {
    const required = isRequired(slot);
    return (
      <SlotControl id={fieldId} mode={slot.mode} {...(slot.allowedValues ? { allowedValues: slot.allowedValues } : {})} required={required} value={values[slot.id] ?? ""}
        {...(unit ? { unit } : {})} onChange={(value) => onChange(slot.id, value)}
        placeholder={required ? (slot.mode === "boolean" && !slot.allowedValues?.length ? "Select true or false" : "Select an approved value") : "No value selected"} />
    );
  };
  return (
    <div className="s3d-setup-form">
      {quantities.length ? (
        <fieldset className="s3d-setup-section">
          <legend><span className="s3d-setup-section__number">1</span><span><b>Classroom values</b><small>{quantities.some((slot) => slot.defaultValue !== undefined)
            ? "Enter the approved classroom values. Published defaults are filled in; change any you need."
            : "Enter the approved classroom values. Nothing is defaulted."}</small></span></legend>
          <div className="s3d-setup-form__lead"><ProvenanceChip kind="teacher" studio /></div>
          <div className="s3d-setup-form__grid">
            {quantities.map((slot) => {
              const copy = slotLabel(slot.id);
              const fieldId = `${idPrefix}-${slot.id}`;
              return (
                <SlotField key={slot.id} fieldId={fieldId} label={copy.label} slotId={slot.id} aside={isRequired(slot) ? "Required" : "Optional"}
                  hint={`${copy.help ? `${copy.help} ` : ""}${fieldHint(slot)}`}>
                  {control(slot, fieldId, slot.unit ?? copy.unit)}
                </SlotField>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      {quantities.length ? (
        <fieldset className="s3d-setup-section">
          <legend><span className="s3d-setup-section__number">2</span><span><b>Instructor approval</b></span></legend>
          <label className="s3d-setup-approval">
            <input type="checkbox" checked={approved} onChange={(e) => onApprove(e.target.checked)} />
            <Icon name="check" />
            <span>I approve these values for my classroom.</span>
          </label>
        </fieldset>
      ) : null}
      {identifiers.length ? (
        <div className="s3d-note">
          <b>Named automatically.</b> {identifiers.map((slot) => slotLabel(slot.id).label).join(", ")}: {identifiers.length === 1 ? "this record name is" : "these record names are"} derived, never asked for.
        </div>
      ) : null}
      {hostOnly.length ? (
        <div className="s3d-note"><b>Set by a host experiment.</b> {hostOnly.map((slot) => slot.id).join(", ")}.</div>
      ) : null}
    </div>
  );
};
