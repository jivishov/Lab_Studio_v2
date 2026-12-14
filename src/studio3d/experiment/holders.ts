import { getInteractionZone } from "../../domain/interactionZones";
import type { EquipmentInstance } from "../../domain/types";
import { deriveLegacyAttachments } from "../../runtime/attachments";

/**
 * Each seated item on the holder its own part seats it on (S11 friction 15, decided 2026-12-14). A bench item that
 * starts seated (`location: "snapZone"`) names its zone but not its holder, and when a run starts the runtime puts it
 * on the first item of the zone's kind with room, in bench order (`deriveLegacyAttachments`). With two of that kind
 * on the bench, one per part, that can be the other part's: the S11 first pass's calculation part kept its own filter
 * paper, and the run put it on the drying part's watch glass, which the balance then could not weigh.
 *
 * The runtime's starting state carries no holder by name, and the runtime is shared with 2D, so the composition
 * orders the bench instead: it moves the holders of one kind among the places those holders already have, so the
 * runtime's own rule finds each item's own part's holder first. Nothing else moves, and a bench the rule already
 * seats right is returned as it is, so every experiment that runs today is made exactly as before. When no order can
 * do it, the bench is kept and the item is named, so the check can say so. Pure.
 */

/** A part's own seating, as its own bench has it, put into the experiment's bench through the part's item map. */
export interface PartSeating {
  /** The part's instance id and name, for the check's sentence. */
  instanceId: string;
  name: string;
  /** The part's item -> the bench item doing that job. */
  items: Record<string, string>;
  /** The part's own bench, whose seated items the runtime seats by the same rule. */
  equipment: EquipmentInstance[];
}

/** A seated bench item and the holder its part seats it on. */
export interface OwnHolder {
  childId: string;
  holderId: string;
  zoneId: string;
  /** The part that seats it there: its instance id and name. */
  instanceId: string;
  part: string;
}

/** Where the runtime seats each seated item of a bench: the item -> its holder. */
const guessedHolders = (bench: EquipmentInstance[]): Map<string, string> =>
  new Map(deriveLegacyAttachments(bench).map((attachment) => [attachment.childInstanceId, attachment.parentInstanceId]));

/**
 * The holder each seated bench item should have: the one its part's own bench seats it on, through the part's item
 * map. Only an item still seated in that zone on the experiment's bench, on a holder that is on the bench. An item two
 * parts would seat on different holders is left to the runtime.
 */
export const ownHolders = (parts: PartSeating[], bench: EquipmentInstance[]): Map<string, OwnHolder> => {
  const byId = new Map(bench.map((item) => [item.id, item]));
  const own = new Map<string, OwnHolder>();
  const disputed = new Set<string>();
  for (const part of parts) {
    for (const attachment of deriveLegacyAttachments(part.equipment)) {
      const childId = part.items[attachment.childInstanceId];
      const holderId = part.items[attachment.parentInstanceId];
      const child = childId === undefined ? undefined : byId.get(childId);
      if (!child || holderId === undefined || !byId.has(holderId) || disputed.has(child.id)) continue;
      if (child.location !== "snapZone" || child.snapZoneId !== attachment.zoneId) continue;
      const earlier = own.get(child.id);
      if (earlier && earlier.holderId !== holderId) {
        own.delete(child.id);
        disputed.add(child.id);
        continue;
      }
      if (!earlier) own.set(child.id, { childId: child.id, holderId, zoneId: attachment.zoneId, instanceId: part.instanceId, part: part.name });
    }
  }
  return own;
};

/** A seated item the runtime would seat on another holder than its own, and the holder it would seat it on, if any. */
export interface Misseated extends OwnHolder {
  startsOn?: string;
}

/** The items the runtime would seat on another holder than their own. */
const misseated = (bench: EquipmentInstance[], own: Map<string, OwnHolder>): Misseated[] => {
  const guessed = guessedHolders(bench);
  return [...own.values()].flatMap((entry) => {
    const startsOn = guessed.get(entry.childId);
    return startsOn === entry.holderId ? [] : [{ ...entry, ...(startsOn !== undefined ? { startsOn } : {}) }];
  });
};

/**
 * The bench with the holders of one kind moved among their own places, so the runtime's rule, which takes each seated
 * item in bench order and seats it on the first holder of the kind with room in its zone, takes each item's own holder.
 */
const arrangeKind = (bench: EquipmentInstance[], kind: string, own: Map<string, OwnHolder>): EquipmentInstance[] => {
  const byId = new Map(bench.map((item) => [item.id, item]));
  const places = bench.flatMap((item, index) => (item.definitionId === kind ? [index] : []));
  const holders = places.map((index) => bench[index]);
  const wanted = new Set([...own.values()].map((entry) => entry.holderId));
  const order: EquipmentInstance[] = [];
  const load = new Map<string, number>();
  for (const seat of deriveLegacyAttachments(bench)) {
    if (byId.get(seat.parentInstanceId)?.definitionId !== kind) continue;
    const room = getInteractionZone(seat.zoneId)?.maxOccupancy ?? 1;
    const free = (holder: EquipmentInstance) =>
      holder.id !== seat.childInstanceId && (load.get(`${holder.id}:${seat.zoneId}`) ?? 0) < room;
    const ownHolder = own.get(seat.childInstanceId)?.holderId;
    let holder = order.find(free);
    if (!holder) {
      const unplaced = holders.filter((entry) => !order.includes(entry) && free(entry));
      holder = (ownHolder !== undefined ? unplaced.find((entry) => entry.id === ownHolder)
        : unplaced.find((entry) => !wanted.has(entry.id))) ?? unplaced[0];
      if (holder) order.push(holder);
    }
    if (holder) load.set(`${holder.id}:${seat.zoneId}`, (load.get(`${holder.id}:${seat.zoneId}`) ?? 0) + 1);
  }
  const arranged = [...order, ...holders.filter((entry) => !order.includes(entry))];
  return bench.map((item, index) => (item.definitionId === kind ? arranged[places.indexOf(index)] : item));
};

/**
 * The bench to start the run from, and the seated items that still start on another part's holder. The bench is the
 * same array when the runtime already seats every item on its own holder; otherwise the holders are arranged kind by
 * kind, and the arrangement is kept only when it leaves fewer items on the wrong holder.
 */
export const seatOnOwnHolders = (
  bench: EquipmentInstance[],
  own: Map<string, OwnHolder>,
): { bench: EquipmentInstance[]; misseated: Misseated[] } => {
  const before = misseated(bench, own);
  if (!before.length) return { bench, misseated: [] };
  const kindOf = new Map(bench.map((item) => [item.id, item.definitionId]));
  const kinds = [...new Set(before.map((entry) => kindOf.get(entry.holderId)!))];
  const arranged = kinds.reduce((current, kind) => arrangeKind(current, kind, own), bench);
  const after = misseated(arranged, own);
  return after.length < before.length ? { bench: arranged, misseated: after } : { bench, misseated: before };
};
