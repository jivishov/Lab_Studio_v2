import type { ActionDefinition } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { formatEvidenceValue } from "../../player/evidenceFormatting";
import { actionInputField } from "../../runtime/actionInputs";
import type { ProvenanceSource } from "./provenance";

/**
 * How Lab Studio 3D shows a recorded value: as the 2D player's evidence and results do (`formatEvidenceValue`), but
 * never with fewer decimal places than the reading was taken to (the fidelity review of S00-S20, H5). The 2D
 * formatter shows grams to 0.001 g, so a 0.0001 g analytical-balance reading of 30.5651 g read "30.565 g" in the
 * notebook, and a student who worked from the notebook got the sulfate wrong. It shows millilitres to 0.1 mL, so a
 * burette reading of 10.12 mL read "10.1 mL" (the verification of 2026-11-30, F2). The 2D formatter is unchanged.
 */

/** The leading number of a formatted value, when it is plain decimal notation followed by its unit or nothing. */
const LEADING_NUMBER = /^-?\d+(?:\.(\d+))?(?=$|\s|x)/;

/** Decimal places of a resolution such as 0.0001 (4) or 1 (0); none for anything that is not a positive number. */
export const placesOfStep = (step: unknown): number | undefined => {
  if (typeof step !== "number" || !Number.isFinite(step) || step <= 0) return undefined;
  const text = String(step);
  if (text.includes("e-")) return Number(text.split("e-")[1]);
  return text.includes("e") ? 0 : (text.split(".")[1]?.length ?? 0);
};

/** `formatEvidenceValue`, with at least `places` decimal places when it is given. */
export const readingText = (value: number, unit: string, places?: number): string => {
  const text = formatEvidenceValue(value, unit);
  if (places === undefined || !Number.isFinite(value)) return text;
  const match = LEADING_NUMBER.exec(text);
  if (!match || (match[1]?.length ?? 0) >= places) return text;
  return `${value.toFixed(places)}${text.slice(match[0].length)}`;
};

const inputPlaces = (action: ActionDefinition | undefined, unit: string): number | undefined => {
  const field = action ? actionInputField(action) : undefined;
  return field && (field.unit ?? "") === unit ? placesOfStep(field.step) : undefined;
};

/**
 * The places of the catalogue precision of the instrument a step reads (its `sourceDefinitionId`), when that
 * precision is in the measurement's unit. As the Examine card shows it (decision U9), only a precision in the item's
 * own capacity unit counts: the catalogue keeps a container's precision in grams, which is not a reading's.
 */
const instrumentPlaces = (action: ActionDefinition | undefined, unit: string): number | undefined => {
  const definitionId = action?.parameters.sourceDefinitionId;
  const definition = typeof definitionId === "string" ? equipmentById.get(definitionId) : undefined;
  if (!definition) return undefined;
  const { capacity, precision } = definition;
  return precision.unit !== "none" && precision.unit === capacity.unit && precision.unit === unit
    ? placesOfStep(precision.amount)
    : undefined;
};

/**
 * The places a measurement was read to. First the input step of a step that took it, when that step's field has the
 * measurement's unit; else the catalogue precision of the instrument such a step reads, so a burette level read with
 * a Record button and no field keeps the burette's 0.05 mL (two places). The step is the one that last wrote it
 * (`MeasurementRecord.nodeId`), or else a step whose reading the measurement is (a weighing's
 * `mass.outputMeasurementId`, or a reading's `measurementId`), so a record step that copies the reading keeps its
 * places. None when neither sets a resolution.
 */
export const measurementPlaces = (configured: ProvenanceSource, measurement: { id: string; nodeId?: string; unit: string }): number | undefined => {
  const writerId = measurement.nodeId ? configured.process.nodes.find((node) => node.id === measurement.nodeId)?.actionId : undefined;
  const writer = writerId ? configured.actions.find((action) => action.id === writerId) : undefined;
  const readers = configured.actions.filter((action) => (action.mass && "outputMeasurementId" in action.mass && action.mass.outputMeasurementId === measurement.id)
    || action.volume?.outputMeasurementId === measurement.id
    || action.parameters.outputMeasurementId === measurement.id
    || action.parameters.measurementId === measurement.id);
  const steps = [writer, ...readers];
  for (const places of [inputPlaces, instrumentPlaces]) {
    for (const action of steps) {
      const found = places(action, measurement.unit);
      if (found !== undefined) return found;
    }
  }
  return undefined;
};

/**
 * The places a value in a student's results file was recorded to, from the number itself, for the Studio's results
 * reader, which has the value without the step that took it. Four places at most, the finest reading a 3D step takes
 * (the analytical balance's 0.0001 g), so floating-point noise such as 0.30000000000000004, or a simulated value
 * the runtime did not round, adds none beyond them; a whole number adds none.
 */
export const RECORDED_PLACES_LIMIT = 4;
export const recordedPlaces = (value: number): number | undefined => {
  if (!Number.isFinite(value)) return undefined;
  const text = String(Number(value.toFixed(RECORDED_PLACES_LIMIT)));
  return text.includes("e") ? undefined : (text.split(".")[1]?.length ?? 0);
};
