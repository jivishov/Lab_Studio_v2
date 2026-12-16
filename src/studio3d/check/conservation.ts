import type { ActionDefinition, ContentState, RuntimeState } from "../../domain/types";

/**
 * The material ledger behind S03's "nothing appears or vanishes" check: how much liquid, each dissolved
 * substance, each precipitate and other solid there is on the bench, and which bench item holds it. Comparing
 * the ledger before and after a step shows material that came from nowhere or went nowhere.
 *
 * What it counts follows how the runtime itself accounts for material (`src/runtime/contentTransfer.ts` and the
 * reducer's precipitation, rinse, drain and waste branches, read 2026-11-10):
 * - Liquid is one line, the total `volumeMl` of every item. It does not follow each liquid separately.
 * - A dissolved substance is one line per id and unit. In a solid's contents, a substance not counted in grams
 *   is a name tag the runtime copies to both halves when it splits a solid, not an amount, so it is skipped.
 * - A precipitate is listed by the runtime twice, as the precipitate and as a dissolved substance in grams under
 *   the precipitate's own name; only the precipitate is counted.
 * - A solid's `massG` is counted for contents with no precipitate (where there is one, it is the precipitate's).
 * - A waste container keeps each thing poured in as a separate packet (`wasteContents`), and its own totals are
 *   their sum, so the packets are counted instead. Material held back from an allocation (`unallocatedInventory`)
 *   is counted as one more packet; a note of where a solid came from (`qualitativeSolidProvenance`) is not.
 */
export type LedgerUnit = "mL" | "g" | "mg" | "mol";

export interface LedgerLine {
  /** `liquid`, `solid`, `dissolved:<id>:<unit>` or `precipitate:<substance>`. */
  key: string;
  /** What a teacher reads: "liquid", "Calcium carbonate (dissolved)". */
  label: string;
  unit: LedgerUnit;
  total: number;
  /** The amount each bench item holds, by instance id. */
  held: Map<string, number>;
}

export type Ledger = Map<string, LedgerLine>;

/** A change to one line between two ledgers. */
export interface LedgerChange {
  key: string;
  label: string;
  unit: LedgerUnit;
  /** After minus before. */
  amount: number;
  /** Bench items that hold less afterwards, and more, by instance id. */
  lostBy: string[];
  gainedBy: string[];
}

/** The smallest change reported, in the line's own unit. The runtime rounds liquids at 10 decimals, solids at 6. */
export const LEDGER_TOLERANCE = 1e-5;

const add = (ledger: Ledger, instanceId: string, key: string, label: string, unit: LedgerUnit, amount: number): void => {
  if (!Number.isFinite(amount) || amount === 0) return;
  const line = ledger.get(key) ?? { key, label, unit, total: 0, held: new Map<string, number>() };
  line.total += amount;
  line.held.set(instanceId, (line.held.get(instanceId) ?? 0) + amount);
  ledger.set(key, line);
};

type Packet = Pick<ContentState, "solutes" | "massG" | "precipitate"> & { kind?: ContentState["kind"]; volumeMl?: number };

const countPacket = (ledger: Ledger, instanceId: string, packet: Packet): void => {
  add(ledger, instanceId, "liquid", "liquid", "mL", packet.volumeMl ?? 0);
  const precipitate = packet.precipitate;
  for (const solute of packet.solutes ?? []) {
    if (packet.kind === "solid" && solute.unit !== "g") continue;
    if (precipitate && solute.unit === "g" && solute.label === precipitate.substance) continue;
    add(ledger, instanceId, `dissolved:${solute.id}:${solute.unit}`, `${solute.label} (dissolved)`, solute.unit, solute.amount);
  }
  if (precipitate) {
    add(ledger, instanceId, `precipitate:${precipitate.substance}`, `${precipitate.substance} (solid)`, "g", precipitate.massG);
  } else {
    add(ledger, instanceId, "solid", "solid", "g", packet.massG ?? 0);
  }
};

const countContents = (ledger: Ledger, instanceId: string, contents: ContentState): void => {
  if (contents.wasteContents?.length) {
    for (const packet of contents.wasteContents) countContents(ledger, instanceId, packet);
  } else {
    countPacket(ledger, instanceId, contents);
  }
  if (contents.unallocatedInventory) countPacket(ledger, instanceId, contents.unallocatedInventory);
};

/** The ledger of everything on the bench, the shelf and in storage. */
export const ledgerOf = (state: RuntimeState): Ledger => {
  const ledger: Ledger = new Map();
  for (const instance of state.equipmentInstances) countContents(ledger, instance.id, instance.contents);
  return ledger;
};

/** Every line whose total changed by more than the tolerance, with the items that lost and gained. */
export const ledgerChanges = (before: Ledger, after: Ledger, tolerance = LEDGER_TOLERANCE): LedgerChange[] => {
  const changes: LedgerChange[] = [];
  for (const key of new Set([...before.keys(), ...after.keys()])) {
    const was = before.get(key);
    const now = after.get(key);
    const line = (now ?? was)!;
    const amount = (now?.total ?? 0) - (was?.total ?? 0);
    if (Math.abs(amount) <= tolerance) continue;
    const holders = new Set([...(was?.held.keys() ?? []), ...(now?.held.keys() ?? [])]);
    const delta = (id: string) => (now?.held.get(id) ?? 0) - (was?.held.get(id) ?? 0);
    changes.push({
      key, label: line.label, unit: line.unit, amount,
      lostBy: [...holders].filter((id) => delta(id) < -tolerance),
      gainedBy: [...holders].filter((id) => delta(id) > tolerance),
    });
  }
  return changes;
};

/**
 * Whether a step itself declares a change, as the brief lists them: a precipitation turns dissolved material
 * into a solid (a precipitate may grow, a dissolved substance may shrink; the precipitate's mass is the
 * teacher's set value, not the reagent's), pouring down the drain takes material off the bench, and drying
 * removes liquid. Dissolving turns a solid into a solution: the solid goes, and its substance, counted in grams in
 * the solid already, stays dissolved (S19, Make a Solution's swirl). A transfer loses nothing, and waste is waste:
 * what goes into a waste container stays counted.
 */
export const isDeclaredChange = (action: ActionDefinition | undefined, change: LedgerChange): boolean => {
  if (!action) return false;
  if (action.verb === "precipitate") {
    return (change.key.startsWith("precipitate:") && change.amount > 0) || (change.key.startsWith("dissolved:") && change.amount < 0);
  }
  if (action.verb === "transfer" && action.parameters.toDrain === true) return change.amount < 0;
  // A layer drained with the components it holds (`layerSoluteIds`, S19 pack 7, 2026-11-26): solid that stayed
  // suspended in the organic solution dissolves into the wash as the funnel is shaken, so its solid line goes.
  if (action.verb === "transfer" && action.parameters.layerSoluteIds !== undefined) return change.key === "solid" && change.amount < 0;
  // A solvent evaporated to a residue (`residueFromSolutes`, S19 pack 7, 2026-11-26) leaves the dissolved solids as the
  // residue's mass, so its solid line grows as a solid's does when it is made from a solution.
  if (action.verb === "dry") {
    return (change.key === "liquid" && change.amount < 0) || (action.parameters.residueFromSolutes === true && change.key === "solid" && change.amount > 0);
  }
  if (action.verb === "dissolve") return change.key === "solid" && change.amount < 0;
  // Heating a carbonate mixture to its set residue (the "heat-crucible" bench operation with `residueMassG`) turns its
  // sodium hydrogen carbonate into sodium carbonate, giving off carbon dioxide and water as gas (2 NaHCO3 -> Na2CO3 +
  // CO2 + H2O): the crucible's solid shrinks, any "sodium-bicarbonate" it lists goes, and the residue is named as
  // sodium carbonate in grams (the reducer's heat-crucible branch). The gas leaves the bench, so the loss is real (the
  // fidelity review of S00-S20, M14, 2026-11-27; before, Heat and Reweigh warned of it at "Heat the mixture").
  // A step that names the substance the residue is (`residueSoluteId`, the runtime's heated-residue settings, approved
  // on 2026-12-15) leaves the crucible holding that substance alone: whatever it listed goes, and the named substance
  // appears in grams, as a hydrate's water leaves its anhydrous salt (CuSO4·5H2O -> CuSO4 + 5 H2O).
  if (action.parameters.benchOperation === "heat-crucible" && action.parameters.residueMassG !== undefined) {
    const residueSoluteId = action.parameters.residueSoluteId;
    if (typeof residueSoluteId === "string" && residueSoluteId.trim()) {
      return (change.key === "solid" && change.amount < 0)
        || (change.key.startsWith("dissolved:") && change.amount < 0)
        || (change.key === `dissolved:${residueSoluteId}:g` && change.amount > 0);
    }
    return (change.key === "solid" && change.amount < 0)
      || (change.key === "dissolved:sodium-bicarbonate:g" && change.amount < 0)
      || (change.key === "dissolved:sodium-carbonate:g" && change.amount > 0);
  }
  return false;
};

/**
 * The known gaps in the runtime's own accounting (M14 of the fidelity review of S00-S20, 2026-11-27). Each is a fault
 * in the shared runtime, not in the step or the experiment, and its fix belongs there (`src/runtime`, which a 3D
 * change may not edit without your word). Until then each is named here, matched as narrowly as the ledger allows,
 * and reported as a warning that says why. Any other change the ledger finds and no step declares is an error, which
 * blocks the experiment (decided 2026-11-27: conservation blocks 3D once its leaks are owned).
 */
export type KnownGapId = "copied-whole" | "spot-unrecorded" | "waste-drops-solid";

export interface KnownGap {
  id: KnownGapId;
  /** One sentence a teacher can read: what the runtime does and where its fix belongs. */
  explanation: string;
}

export const KNOWN_GAPS: Record<KnownGapId, KnownGap> = {
  // Where a transfer cannot share its source out by volume (the reducer's `canConserveOrdinaryContent`: a source
  // that is a mixture or carries a temperature, or a step whose id, label or atom reads as special movement, such as
  // one naming a precipitation), the reducer gives the receiver a copy of the source's contents at the poured volume
  // (the transfer's `cloneContent` fallback) and takes only the volume from the source, so the source keeps what the
  // receiver gets. Paper Chromatography's "Fill the capillary" meets it (the dye vial's 1 mg, written as a mixture), the
  // equilibrium trial's "Take a portion" (the cobalt stock's undissolved 2 g) and the precipitation part's "Fill a
  // dropping pipette" (the carbonate reagent's dissolved salt).
  "copied-whole": {
    id: "copied-whole",
    explanation: "The runtime's transfer copied what the source holds into the receiver instead of sharing it out by volume, a known gap in the shared runtime's accounting (M14), not a fault of this step.",
  },
  // The reducer's spot takes its volume from the capillary and records no amount on the paper. Paper
  // Chromatography's "Spot 1 to 3" meet it (0.005 mL each).
  "spot-unrecorded": {
    id: "spot-unrecorded",
    explanation: "The runtime's spot takes its volume from the capillary and records none on the paper, a known gap in the shared runtime's accounting (M14), not a fault of this step.",
  },
  // A pour into a receiver that already holds something keeps the receiver's own solid mass and drops the pour's
  // (the reducer's `mergeContents`). The qualitative tests' "Empty the test tube into the waste" meet it from a waste
  // beaker's second pour on (each sample's 0.1 g).
  "waste-drops-solid": {
    id: "waste-drops-solid",
    explanation: "The runtime's pour into a container that already holds something keeps that container's solid and drops the pour's, a known gap in the shared runtime's accounting (M14), not a fault of this step.",
  },
};

const instanceParameter = (action: ActionDefinition, name: "sourceInstanceId" | "targetInstanceId"): string | undefined => {
  const value = action.parameters[name];
  return typeof value === "string" && value.length > 0 ? value : undefined;
};

const heldBefore = (before: Ledger, key: string, instanceId: string): number => before.get(key)?.held.get(instanceId) ?? 0;

/**
 * The known gap a change that no step declares comes from, if any. `before` is the ledger the change was measured
 * from. Each gap is matched by the action, the line, the direction and the items that lost and gained, so a new
 * leak of another shape is never taken for a known one.
 */
export const knownGap = (action: ActionDefinition | undefined, change: LedgerChange, before: Ledger): KnownGap | undefined => {
  if (!action) return undefined;
  const source = instanceParameter(action, "sourceInstanceId");
  const target = instanceParameter(action, "targetInstanceId");
  if (!source) return undefined;
  const only = (ids: string[], id: string | undefined) => ids.length === 1 && ids[0] === id;
  // Material appeared in the transfer's receiver, no more than its source held, and the source lost none of it.
  if (
    action.verb === "transfer" && action.parameters.toDrain !== true && target && change.amount > 0
    && only(change.gainedBy, target) && change.lostBy.length === 0
    && change.amount <= heldBefore(before, change.key, source) + LEDGER_TOLERANCE
  ) {
    return KNOWN_GAPS["copied-whole"];
  }
  // Liquid left the capillary at a spot and reached nothing.
  if (action.verb === "spotSample" && change.key === "liquid" && change.amount < 0 && only(change.lostBy, source) && change.gainedBy.length === 0) {
    return KNOWN_GAPS["spot-unrecorded"];
  }
  // Solid left the pour's source, no more than it held, and reached nothing, its receiver already holding something.
  if (
    action.verb === "transfer" && action.parameters.toDrain !== true && target && change.key === "solid" && change.amount < 0
    && only(change.lostBy, source) && change.gainedBy.length === 0
    && -change.amount <= heldBefore(before, "solid", source) + LEDGER_TOLERANCE
    && [...before.values()].some((line) => (line.held.get(target) ?? 0) > LEDGER_TOLERANCE)
  ) {
    return KNOWN_GAPS["waste-drops-solid"];
  }
  return undefined;
};

/** An amount as a teacher reads it: 5 mL, 0.005 mL, 1 mg. */
export const formatAmount = (amount: number, unit: LedgerUnit): string => `${Number(Math.abs(amount).toPrecision(4))} ${unit}`;
