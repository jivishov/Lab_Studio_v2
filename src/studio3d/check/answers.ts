import type { ActionDefinition, RuntimeState } from "../../domain/types";
import type { RuntimeDefinition } from "../../runtime/createRuntime";
import { quantiseRulerReadingMm } from "../../runtime/calculations";
import { actionInputField, resolveActionInput, type ActionInputField } from "../../runtime/actionInputs";
import { readingShownFor } from "../adapters/instrumentDisplay";
import { equipment3dEntry } from "../equipment3d/readiness";
import { readingVesselId } from "../player/stepRules";

/**
 * What the automatic player types at a step (S02). It reads only the step's own parameters and the state, the
 * way the 3D player shows them, and never a step, experiment or equipment name.
 *
 * - `given`: the caller's answer, which always wins.
 * - `worked-out`: a reading the player took from the state, a setting from the step's declared range, the first
 *   allowed choice, or a calculation's expected answer.
 * - `blank`: nothing to type, or nothing the player can work out. At a record or a calculation a required entry
 *   left empty is not sent, as the step card does not send it, and the player stops (`needs-answer`); at any
 *   other step it is sent empty and the runtime decides: a teacher's setting needs no entry, a required one is
 *   refused.
 */
export interface Answer {
  text: string;
  source: "given" | "worked-out" | "blank";
}

/** Performs the step on a copy of the state with a typed value; the state that comes back, or nothing if refused. */
export type Trial = (text: string) => RuntimeState | undefined;

const BLANK: Answer = { text: "", source: "blank" };
const workedOut = (text: string): Answer => ({ text, source: "worked-out" });

const decimalsOf = (step: number) => {
  const [, fraction = ""] = String(step).split(".");
  return fraction.length;
};

/** A value rounded to the field's step, written to the step's decimals; float noise trimmed when there is no step. */
const written = (value: number, step: number | undefined) =>
  step && step > 0 ? (Math.round(value / step) * step).toFixed(decimalsOf(step)) : String(Number(value.toPrecision(12)));

const parameter = (action: ActionDefinition, key: string) => action.parameters[key];
const stringParameter = (action: ActionDefinition, key: string) => {
  const value = parameter(action, key);
  return typeof value === "string" && value.length > 0 ? value : undefined;
};
const numberParameter = (action: ActionDefinition, key: string) => {
  const value = parameter(action, key);
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

/** The number an instrument's display shows now, as the 3D player draws it on the instrument's face. */
const displayed = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition) => {
  const shown = readingShownFor(definition, state, action, (id) => equipment3dEntry(id)?.displays[0]?.policy);
  return shown?.text.match(/^[A-Za-z]*\s*(-?\d+(?:\.\d+)?)/)?.[1];
};

/**
 * A distance read with a ruler off a developed strip: what the runtime itself compares the entry with, the strip's
 * front or band, quantised to the ruler's division. The 3D scene draws the strip from the same numbers.
 */
const rulerReading = (state: RuntimeState, action: ActionDefinition) => {
  const type = stringParameter(action, "chromatographyMeasurementType");
  const paperId = stringParameter(action, "sourceInstanceId");
  if (!type || !paperId) return undefined;
  const chromatogram = state.equipmentInstances.find((instance) => instance.id === paperId)?.contents.chromatogram;
  if (!chromatogram) return undefined;
  const bandId = stringParameter(action, "chromatographyBandId");
  const mm = type === "solventFront" ? chromatogram.solventFrontMm : chromatogram.bands.find((band) => band.id === bandId)?.distanceMm;
  if (mm === undefined) return undefined;
  return String(quantiseRulerReadingMm(mm, numberParameter(action, "rulerPrecisionMm") ?? 1));
};

/** A volume read off the vessel a level step brought to its line: the liquid it holds, to the field's step. */
const vesselReading = (state: RuntimeState, action: ActionDefinition, field: ActionInputField) => {
  const vesselId = readingVesselId(action, state.measurements);
  const volumeMl = vesselId ? state.equipmentInstances.find((instance) => instance.id === vesselId)?.contents.volumeMl : undefined;
  return volumeMl === undefined ? undefined : written(volumeMl, field.step);
};

/** A setting the student chooses within the range the step declares (an oven's): the middle of the range. */
const settingInRange = (action: ActionDefinition) => {
  const low = numberParameter(action, "temperatureMinC");
  const high = numberParameter(action, "temperatureMaxC");
  return low === undefined || high === undefined ? undefined : String((low + high) / 2);
};

/**
 * A calculation's answer. Every branch of the runtime's calculate handler writes the expected value into the
 * record it makes, so the player submits any acceptable number on a copy of the state, reads `expected`, and
 * throws the copy away. Rounded to the field's step when that stays within the record's tolerance.
 */
const calculationAnswer = (action: ActionDefinition, field: ActionInputField, trial: Trial, nodeId: string) => {
  const step = field.step;
  const candidates = ["1", String((field.min ?? 0) + (step ?? 1)), field.max === undefined ? "" : String(field.max)];
  const probe = candidates.find((text) => text && resolveActionInput(action, text).valid);
  const tried = probe === undefined ? undefined : trial(probe);
  const calculationId = stringParameter(action, "calculationId");
  const record = tried?.calculations.find((entry) => (calculationId ? entry.id === calculationId : entry.nodeId === nodeId));
  if (!record || typeof record.expected !== "number" || !Number.isFinite(record.expected)) return undefined;
  const plain = written(record.expected, undefined);
  if (!step) return plain;
  const rounded = written(record.expected, step);
  return Math.abs(Number(rounded) - record.expected) <= (record.tolerance ?? 0) ? rounded : plain;
};

export const answerFor = (
  definition: RuntimeDefinition,
  state: RuntimeState,
  action: ActionDefinition,
  nodeId: string,
  given: string | number | undefined,
  trial: Trial,
): Answer => {
  if (given !== undefined) return { text: String(given), source: "given" };
  const field = actionInputField(action);
  if (!field) return BLANK;
  if (field.mode === "choice") return field.options[0] === undefined ? BLANK : workedOut(field.options[0]);
  if (field.mode !== "numeric") return BLANK;
  const text = field.role === "studentResponse" && action.verb === "calculate"
    ? calculationAnswer(action, field, trial, nodeId)
    : displayed(definition, state, action) ?? rulerReading(state, action) ?? vesselReading(state, action, field) ?? settingInRange(action);
  return text === undefined ? BLANK : workedOut(text);
};
