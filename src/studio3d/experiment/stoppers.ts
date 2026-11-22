import type { DocumentPart, ExperimentDocument } from "./document";
import type { PartHandsOn, PartUnstopper } from "./partSheet";

/**
 * A stopper one part leaves in what it hands on, and the part after that takes it out (C20, decided 2026-11-22: Make
 * a Solution ends with its flask stoppered, and Dilute, taking its stock from that flask, begins by taking the
 * stopper out). The Studio sets a part's `receivesStoppered` from this (`settleStoppers` in `experimentEdits.ts`), and
 * the check says when a document disagrees with it (`compose.ts`). Pure: it reads the run order and the parts
 * library's hand-on marks, nothing else.
 */

/** The parts library's hand-on marks for a part or preset id; undefined for one it does not know. */
export type HandsOnFor = (partOrPresetId: string) => PartHandsOn | undefined;

/** The kind of equipment a part's unstopper step takes a stopper out of: its `attachmentParentDefinitionId`. */
export const unstopperKind = (unstopper: PartUnstopper): unknown =>
  (unstopper.action.parameters as Record<string, unknown> | undefined)?.attachmentParentDefinitionId;

/** A part that should take a stopper out of what it receives: the part, its unstopper step, and the stopper's bench item. */
export interface StopperHandedOn {
  part: DocumentPart;
  unstopper: PartUnstopper;
  /** The bench item doing the job the part receives in, which is stoppered when the part starts. */
  benchId: string;
  /** The stopper's bench item, as the part that seated it uses it. */
  stopperId: string;
  /** The part that left it stoppered, by instance id. */
  from: string;
}

/**
 * The parts, in run order, that start with a stopper in the item they receive and can take it out: an earlier part
 * hands that bench item on stoppered (`handsOn.passes` and `handsOn.passesStoppered`), no part between uses the item
 * or its stopper, the part receives it (`handsOn.receives`), has an unstopper step, and the item and stopper are the
 * kinds that step names. A part that uses a stoppered item any other way ends the trail: what it does to the stopper
 * is not known here.
 */
export const stoppersHandedOn = (document: ExperimentDocument, handsOnOf: HandsOnFor): StopperHandedOn[] => {
  const kindOf = new Map(document.bench.map((item) => [item.id, item.definitionId]));
  /** Each stoppered bench item -> its stopper's bench item and the part that left it so. */
  const stoppered = new Map<string, { stopperId: string; from: string }>();
  const found: StopperHandedOn[] = [];
  for (const part of document.parts) {
    const handsOn = handsOnOf(part.part) ?? {};
    const { receives, unstopper } = handsOn;
    const benchId = receives ? part.items[receives] : undefined;
    const held = benchId ? stoppered.get(benchId) : undefined;
    if (benchId && held && unstopper && kindOf.get(benchId) === unstopperKind(unstopper)
      && kindOf.get(held.stopperId) === unstopper.stopper.definitionId) {
      found.push({ part, unstopper, benchId, stopperId: held.stopperId, from: held.from });
      stoppered.delete(benchId);
    }
    const used = new Set(Object.values(part.items));
    for (const [item, { stopperId }] of [...stoppered]) if (used.has(item) || used.has(stopperId)) stoppered.delete(item);
    const passed = handsOn.passes ? part.items[handsOn.passes] : undefined;
    const stopper = handsOn.passesStoppered ? part.items[handsOn.passesStoppered] : undefined;
    if (passed && stopper) stoppered.set(passed, { stopperId: stopper, from: part.instanceId });
  }
  return found;
};
