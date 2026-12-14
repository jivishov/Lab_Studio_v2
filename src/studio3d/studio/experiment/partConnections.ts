import type { CatalogueFile, CatalogueNeed } from "../../experiment/catalogue";
import { declaredIn, fits, needsRead, recordText, resultsOf } from "../../experiment/connections";
import { isResultReference, type ExperimentDocument, type ResultReference } from "../../experiment/document";
import type { PartNeed, PartRecordKind, PartResult } from "../../experiment/partSheet";
import type { ProvenanceKind } from "../../ui/ProvenanceChip";
import { capital } from "./experimentEdits";

/**
 * A part's result points and need points (stage S10 of the composable 3D plan, 2026-11-11): the results a part
 * records that a later part can read, the values it reads from a part before it, and what each is connected to.
 * The canvas draws them as points to drag between; the inspector lists them as plain rows. Pure, so the tests read
 * them without React Flow; the changes are `connectResult`, `disconnectResult` and `confirmConnection`.
 */

/** A value a part reads from a result of a part before it. */
export interface NeedPoint {
  need: PartNeed;
  /** The result it is connected to; undefined when it is not connected. */
  from?: ResultReference["from"];
  /** The Studio connected it, and another result would have fitted as well: the teacher should confirm it. */
  guess: boolean;
  /** A name typed by hand instead of a connection (an older document, or the part's own stand-in name). */
  typed?: string;
  /** The typed name is the parts library's stand-in, so nobody chose it. */
  standIn: boolean;
}

/** A result a part records that a later part's need can read, with the needs that read it. */
export interface ResultPoint {
  result: PartResult;
  readBy: Array<{ part: string; slot: string }>;
}

/** The handle ids the canvas uses: `need:<slot>` on the reading card, `result:<name>` on the recording one. */
export const needHandle = (slot: string) => `need:${slot}`;
export const resultHandle = (name: string) => `result:${name}`;

/** Whether a record can be read by a part's need: a notebook entry is never one (needs are measurements or calculations). */
const readable = (kind: PartRecordKind) => kind !== "notebook";

/** Each value the part reads, in the parts library's order, with what it is connected to. */
export const needPoints = (document: ExperimentDocument, instanceId: string, catalogue: Pick<CatalogueFile, "parts">): NeedPoint[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  return needsRead(declaredIn(catalogue)(part.part)?.needs ?? [], part.formula).map((need) => {
    const value = part.values[need.slot];
    if (isResultReference(value)) return { need, from: value.from, guess: value.guess === true, standIn: false };
    const typed = typeof value === "string" && value.trim() ? value : undefined;
    return { need, guess: false, ...(typed ? { typed } : {}), standIn: typed !== undefined && typed === (need as Partial<CatalogueNeed>).defaultValue };
  });
};

/** Each result the part records that a need can read, with the parts after it that read it. */
export const resultPoints = (document: ExperimentDocument, instanceId: string, catalogue: Pick<CatalogueFile, "parts">): ResultPoint[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  return (resultsOf(declaredIn(catalogue), part) ?? []).filter((result) => readable(result.kind)).map((result) => ({
    result,
    readBy: document.parts.flatMap((reader) => Object.entries(reader.values).flatMap(([slot, value]) =>
      (isResultReference(value) && value.from.part === instanceId && value.from.output === result.name ? [{ part: reader.instanceId, slot }] : []))),
  }));
};

/** Every connection in the experiment: which part's need reads which result. */
export interface Connection {
  reader: string;
  slot: string;
  from: ResultReference["from"];
  guess: boolean;
}

export const connectionsOf = (document: ExperimentDocument): Connection[] =>
  document.parts.flatMap((part) => Object.entries(part.values).flatMap(([slot, value]) =>
    (isResultReference(value) ? [{ reader: part.instanceId, slot, from: value.from, guess: value.guess === true }] : [])));

/** A result a need could be connected to: of a part before the reader, of the kind and unit the need wants. */
export interface ResultChoice {
  from: ResultReference["from"];
  result: PartResult;
}

/** The results a need could be connected to, nearest part first, as `suggestConnections` looks for them. */
export const choicesFor = (document: ExperimentDocument, instanceId: string, need: PartNeed, catalogue: Pick<CatalogueFile, "parts">): ResultChoice[] => {
  const index = document.parts.findIndex((candidate) => candidate.instanceId === instanceId);
  const declared = declaredIn(catalogue);
  return document.parts.slice(0, Math.max(index, 0)).reverse().flatMap((earlier) =>
    (resultsOf(declared, earlier) ?? []).filter((result) => fits(need, result)).map((result) => ({ from: { part: earlier.instanceId, output: result.name }, result })));
};

/** The provenance chip a connected value takes: its result's. A measurement is read on the bench; a notebook entry is the student's. */
export const resultProvenance = (kind: PartRecordKind): ProvenanceKind =>
  kind === "measurement" ? "bench" : kind === "calculation" ? "calculated" : "entry";

/** A connection as one plain row: "The dry filter paper's mass, weighed before filtering: from Filter the precipitate". */
export const connectionRowText = (point: NeedPoint, titleOf: (instanceId: string) => string): string =>
  `${capital(point.need.label)}: ${point.from ? `from ${titleOf(point.from.part)}`
    : point.typed ? `named by hand (${point.typed})` : "not connected"}`;

/** What a need wants, as a teacher reads it: "a measurement in g". */
export const needText = (need: PartNeed): string => recordText(need);

/** The result a connection reads, as the parts library declares it; undefined when the part records no such result. */
export const resultFor = (document: ExperimentDocument, from: ResultReference["from"], catalogue: Pick<CatalogueFile, "parts">): PartResult | undefined => {
  const part = document.parts.find((candidate) => candidate.instanceId === from.part);
  return part ? resultsOf(declaredIn(catalogue), part)?.find((result) => result.name === from.output) : undefined;
};
