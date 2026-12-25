import { findTitrationModel } from "../../domain/titrationModels";
import type { ActionDefinition, RuntimeState, TitrationTrialState } from "../../domain/types";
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
 *
 * A titration step (S19, the titration pack, 2026-11-23) is answered from the trial the runtime keeps for it and
 * the chemistry settings the step names (`titrationAnswer`); the choices it makes are the runtime's own words.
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

/** What an instrument's display shows now, as the 3D player draws it on the instrument's face. */
const shownText = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition) =>
  readingShownFor(definition, state, action, (id) => equipment3dEntry(id)?.displays[0]?.policy)?.text;

/** The number an instrument's display shows now. */
const displayed = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition) =>
  shownText(definition, state, action)?.match(/^[A-Za-z]*\s*(-?\d+(?:\.\d+)?)/)?.[1];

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

/**
 * A pH read off a dipped strip of pH paper (the pH paper atom, 2026-12-24): the whole pH whose colour the strip shows,
 * as the step card draws it beside the chart (`phPaperReading`). Nothing before the strip is dipped.
 */
const stripReading = (state: RuntimeState, action: ActionDefinition) => {
  const stripId = stringParameter(action, "phPaperInstanceId");
  const reading = stripId ? state.apparatusStates?.[stripId]?.phPaperReading : undefined;
  return typeof reading === "number" ? String(reading) : undefined;
};

/**
 * A reading taken from a recorded series (S24-parts-1, 2026-12-14): a step that names the series it is read from
 * (`sourceDataSeriesId`, Collect a Gas and Read its Volume's final gas volume) is answered with the series' last value,
 * as the student reads it off the recorded table.
 */
const seriesReading = (state: RuntimeState, action: ActionDefinition, field: ActionInputField) => {
  const seriesId = stringParameter(action, "sourceDataSeriesId");
  const last = seriesId ? state.dataSeries.find((series) => series.id === seriesId)?.points.at(-1) : undefined;
  return last === undefined ? undefined : written(last.y, field.step);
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

/** The runtime's own words for a titration decision (src/runtime/titrationProcedure.ts). */
const CONTINUE = "Continue delivery";
const ACCEPT = "Accept endpoint";
const FINISH = ["Finish curve", "Finish after stability review"];
/** How far short of the equivalence volume the player slows to small portions: the last millilitre. */
const SLOW_DOWN_ML = 1;

/** The titration operation a step performs, a practice run's included; undefined for any other step. */
const titrationOperation = (action: ActionDefinition) => stringParameter(action, "titrationOperation")?.replace(/^practice-/, "");

const trialOf = (state: RuntimeState, action: ActionDefinition): TitrationTrialState | undefined =>
  state.titrationTrials?.[stringParameter(action, "trialReferenceId") ?? ""];

/**
 * The step's titration chemistry: the model the runtime reads for it (a formal pH-volume trial's context model
 * first), as `executeTitrationStep` finds it.
 */
const titrationModelFor = (definition: RuntimeDefinition, action: ActionDefinition) => {
  const formal = stringParameter(action, "endpointEvidenceMode") === "recorded-ph-curve-stability";
  const modelId = (formal ? stringParameter(action, "formalContextModelId") : undefined) ?? stringParameter(action, "titrationModelId");
  return modelId ? findTitrationModel(definition, modelId) : undefined;
};

/** The trial's equivalence volume, worked out as the runtime works it out from the model and the aliquot. */
const equivalenceMl = (definition: RuntimeDefinition, action: ActionDefinition, trial: TitrationTrialState) => {
  const model = titrationModelFor(definition, action);
  const ratio = model?.stoichiometricRatio;
  return model && ratio ? model.analyteMolarityM * trial.aliquot * ratio.titrant / (model.titrantMolarityM * ratio.analyte) : undefined;
};

/**
 * How much titrant to add, as a student who has made a rough trial adds it: large portions (the step's largest)
 * until the last millilitre, then the endpoint's small portions (the step's endpoint window, or its smallest
 * allowed addition), and once a millilitre past the equivalence volume, as a pH curve goes on, a millilitre at a
 * time. Small portions near the equivalence volume land a faint pink without overshooting it.
 */
const titrantAddition = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition, field: ActionInputField) => {
  const trial = trialOf(state, action);
  const equivalence = trial ? equivalenceMl(definition, action, trial) : undefined;
  if (!trial || equivalence === undefined) return undefined;
  const smallest = numberParameter(action, "minimumIncrementMl") ?? field.step ?? 0.01;
  const small = Math.max(numberParameter(action, "endpointWindowMl") ?? smallest, smallest);
  const largest = numberParameter(action, "maximumIncrementMl") ?? field.max ?? small;
  const short = equivalence - trial.delivered;
  const ml = short > SLOW_DOWN_ML + small ? Math.min(largest, short - SLOW_DOWN_ML)
    : short < -SLOW_DOWN_ML ? Math.min(largest, SLOW_DOWN_ML)
    : small;
  return written(Math.max(ml, smallest), field.step);
};

/**
 * What to decide after an addition: finish a curve when the runtime would take it (tried on a copy of the state),
 * accept a faint pink not yet accepted, and otherwise go on. An overshot trial goes on too, which the runtime
 * refuses in its own words, so a run that overshoots stops and says why instead of starting again for ever.
 *
 * A formal pH-volume curve is finished only once it is a millilitre past its equivalence volume (`throughEquivalence`),
 * as a student finishes one. The runtime's stability review takes the recorded change with the largest pH change per
 * millilitre as the steep part (C27), yet a weak acid's or weak base's curve can still pass it before equivalence, as
 * the start of its curve rises faster than its buffer region (S19, 2026-11-24; C28). A trial that sets the runtime's
 * `minimumEquivalenceMultiple`, as Record an Indicator-Free pH Curve does (1.2), is refused until it is that far past
 * equivalence anyway (H6, 2026-11-27); the player then simply goes on until the runtime takes it.
 */
const titrationDecision = (state: RuntimeState, action: ActionDefinition, options: string[], trial: Trial, throughEquivalence = true) => {
  const finish = throughEquivalence ? options.find((option) => FINISH.includes(option) && trial(option) !== undefined) : undefined;
  if (finish) return finish;
  const run = trialOf(state, action);
  if (run?.color === "faint-pink" && !run.accepted && options.includes(ACCEPT)) return ACCEPT;
  return options.includes(CONTINUE) ? CONTINUE : undefined;
};

/**
 * A titration step's entry, or undefined for any other step and for one the trial cannot answer yet:
 * - add titrant: `titrantAddition`;
 * - decide: `titrationDecision`;
 * - pick the equivalence point on a pH curve: the endpoint volume the trial accepted, to the field's step;
 * - the concentration from that pick: the titrant's molarity times the picked volume over the aliquot, by the
 *   model's ratio, to four significant figures (the runtime's tolerance is 1 per cent).
 * Every other titration step (a reading, a record, an approval) is answered as any other step is.
 */
const titrationAnswer = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition, field: ActionInputField, trial: Trial) => {
  const operation = titrationOperation(action);
  if (operation === "deliver" && field.mode === "numeric") return titrantAddition(definition, state, action, field);
  const run = trialOf(state, action);
  if ((operation === "decide" || operation === "decide-curve") && field.mode === "choice") {
    const formal = stringParameter(action, "endpointEvidenceMode") === "recorded-ph-curve-stability";
    const equivalence = formal && run ? equivalenceMl(definition, action, run) : undefined;
    const through = !formal || (run !== undefined && equivalence !== undefined && run.delivered >= equivalence + SLOW_DOWN_ML);
    return titrationDecision(state, action, field.options, trial, through);
  }
  if (operation === "select-equivalence" && run?.endpointVolumeMl !== undefined) return written(run.endpointVolumeMl, field.step);
  if (operation === "calculate-curve" && run?.equivalenceVolumeMl !== undefined) {
    const model = titrationModelFor(definition, action);
    const ratio = model?.stoichiometricRatio;
    if (!model || !ratio) return undefined;
    return String(Number((model.titrantMolarityM * run.equivalenceVolumeMl * ratio.analyte / (run.aliquot * ratio.titrant)).toPrecision(4)));
  }
  return undefined;
};

/**
 * How long a student waits before sending this entry, in milliseconds: the endpoint's persistence time before
 * accepting it, since the runtime accepts a faint pink only once it has lasted that long, by the computer's clock
 * (src/runtime/titrationProcedure.ts). Nothing else waits.
 */
export const waitBeforeMs = (action: ActionDefinition, text: string): number => {
  const operation = titrationOperation(action);
  const waits = (operation === "decide" || operation === "decide-curve") && text === ACCEPT;
  return waits ? (numberParameter(action, "persistenceSeconds") ?? 0) * 1000 : 0;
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
  const titration = titrationAnswer(definition, state, action, field, trial);
  if (titration !== undefined) return workedOut(titration);
  // A choice an instrument shows (the teacher's prepared reading, S19 qualitative pack) is the one read off it.
  const shown = field.mode === "choice" ? shownText(definition, state, action) : undefined;
  if (shown !== undefined && field.options.includes(shown)) return workedOut(shown);
  if (field.mode === "choice") return field.options[0] === undefined ? BLANK : workedOut(field.options[0]);
  if (field.mode !== "numeric") return BLANK;
  const text = field.role === "studentResponse" && action.verb === "calculate"
    ? calculationAnswer(action, field, trial, nodeId)
    : stripReading(state, action) ?? displayed(definition, state, action) ?? rulerReading(state, action) ?? vesselReading(state, action, field)
      ?? seriesReading(state, action, field) ?? settingInRange(action);
  return text === undefined ? BLANK : workedOut(text);
};
