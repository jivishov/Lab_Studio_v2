/**
 * What each 3D model can do (S14). Code that shows a step asks a model for an ability, never for its
 * equipment name, so a new model that carries the right fields works with no code change.
 *
 * Most abilities follow from what the registry already draws: a pour lip means the item can pour, a
 * fill profile means it holds liquid, a display means it shows a reading. The few that nothing drawn
 * implies (a glass rod stirs; a burner stands at the side of the bench) are declared by the model's
 * Blender module in the registry's `abilities` list (`DECLARED_MODEL_ABILITIES` in types.ts).
 */
import { getInteractionZone } from "../../domain/interactionZones";
import { resolveActionInteraction } from "../../domain/interactions";
import type { ActionDefinition } from "../../domain/types";
import { equipment3dEntry } from "./readiness";
import { DECLARED_MODEL_ABILITIES, type DeclaredModelAbility, type Equipment3DEntry } from "./types";

/** Abilities read from the fields a model already has, in the order the evidence table lists them. */
export const DERIVED_MODEL_ABILITIES = [
  /** Picked up and moved on the bench: every model that is not room scenery. */
  "carry",
  /** Tips liquid out of a lip or jet (`pour`, either style). */
  "pour-from",
  /** A wash bottle's squeeze jet (`pour.style` "squeeze-jet"). */
  "rinse-with",
  /** Holds a liquid the viewer draws inside it (`fill`). */
  "hold-liquid",
  /** Takes liquid or solid in, poured, drawn up or tipped (`fill`, or a place a solid rests). */
  "receive",
  /** A solid heap rests in or on it (`solidRest`, or a form's solid rest). */
  "hold-solid",
  /** Has a printed scale to read (`graduations`, or a ruler's `scaleMm`). */
  "read-scale",
  /** Measures a volume of liquid (`graduations`, or a calibration ring). */
  "measure-volume",
  /** Has a display the viewer draws a reading on (`displays`). */
  "show-display",
  /** A balance: its display shows the balance's status and entry. */
  "weigh-on",
  /** Draws a flame (`flicker`): it heats what stands over it. */
  "heat-on",
  /** An oven: a temperature setting and a door (`controls` "set-temperature" and `doors`). */
  "heat-in",
  /** A dropper: carried by its tip and holds liquid (`carriedByTip` and `fill`). */
  "dispense-drops",
  /** A tool aimed by its working end (`tipMm`: tongs' jaws, a scoop's end, a pencil's point). */
  "work-by-tip",
  /** Stands upright only in its support (`requiresSupport`, a test tube in its rack). */
  "rest-on-support",
  /** Takes another item in a seat (`anchors`). */
  "hold-in-seat",
  /** A paper strip that shows baseline, spots and bands (`stripFace`). */
  "show-spots",
  /** Has a seat that takes a paper strip (an anchor whose zone accepts a model with `stripFace`). */
  "hang-strip",
  /** A strip of pH paper whose dipped end takes the indicator's colour (`indicatorPad`). */
  "show-indicator",
] as const;

export type DerivedModelAbility = (typeof DERIVED_MODEL_ABILITIES)[number];
export type ModelAbility = DerivedModelAbility | DeclaredModelAbility;

export const MODEL_ABILITIES: readonly ModelAbility[] = [...DERIVED_MODEL_ABILITIES, ...DECLARED_MODEL_ABILITIES];

type EntryLookup = (definitionId: string) => Equipment3DEntry | undefined;

const BALANCE_DISPLAY_POLICY = "balance-status-and-entry";

/**
 * The seat where a model hangs a paper strip: the first anchor whose zone accepts a model with a strip face.
 * Undefined for a model with no such seat.
 */
export const stripSeatOf = (entry: Equipment3DEntry, entryFor: EntryLookup = equipment3dEntry): string | undefined =>
  Object.keys(entry.anchors ?? {})
    .find((zoneId) => getInteractionZone(zoneId)?.accepts.some((kind) => Boolean(entryFor(kind)?.stripFace)) ?? false);

const derived =(entry: Equipment3DEntry, entryFor: EntryLookup): Record<DerivedModelAbility, boolean> => {
  const holdsSolid = Boolean(entry.solidRest) || Object.keys(entry.formSolidRest ?? {}).length > 0;
  const operations = new Set((entry.controls ?? []).map((control) => control.operation));
  const zones = Object.keys(entry.anchors ?? {}).map((zoneId) => getInteractionZone(zoneId));
  return {
    "carry": !entry.scenery,
    "pour-from": Boolean(entry.pour),
    "rinse-with": entry.pour?.style === "squeeze-jet",
    "hold-liquid": Boolean(entry.fill),
    "receive": Boolean(entry.fill) || holdsSolid,
    "hold-solid": holdsSolid,
    "read-scale": Boolean(entry.graduations) || Boolean(entry.scaleMm),
    "measure-volume": Boolean(entry.graduations) || Boolean(entry.calibration),
    "show-display": entry.displays.length > 0,
    "weigh-on": entry.displays.some((display) => display.policy === BALANCE_DISPLAY_POLICY),
    "heat-on": (entry.flicker ?? []).length > 0,
    "heat-in": operations.has("set-temperature") && (entry.doors ?? []).length > 0,
    "dispense-drops": Boolean(entry.carriedByTip) && Boolean(entry.fill),
    "work-by-tip": Boolean(entry.tipMm),
    "rest-on-support": Boolean(entry.requiresSupport),
    "hold-in-seat": zones.length > 0,
    "show-spots": Boolean(entry.stripFace),
    "show-indicator": Boolean(entry.indicatorPad),
    "hang-strip": stripSeatOf(entry, entryFor) !== undefined,
  };
};

/** Every ability of one registry entry, in `MODEL_ABILITIES` order. */
export const abilitiesOf = (entry: Equipment3DEntry, entryFor: EntryLookup = equipment3dEntry): ModelAbility[] => {
  const found = derived(entry, entryFor);
  const declared = new Set<string>(entry.abilities ?? []);
  return MODEL_ABILITIES.filter((ability) =>
    (DERIVED_MODEL_ABILITIES as readonly string[]).includes(ability)
      ? found[ability as DerivedModelAbility]
      : declared.has(ability));
};

const cache = new Map<string, ReadonlySet<ModelAbility>>();

/** The abilities of a catalogue definition's model; empty when it has no model yet. */
export const modelAbilities = (definitionId: string): ReadonlySet<ModelAbility> => {
  let abilities = cache.get(definitionId);
  if (!abilities) {
    const entry = equipment3dEntry(definitionId);
    abilities = new Set(entry ? abilitiesOf(entry) : []);
    cache.set(definitionId, abilities);
  }
  return abilities;
};

export const hasAbility = (definitionId: string | undefined, ability: ModelAbility): boolean =>
  definitionId !== undefined && modelAbilities(definitionId).has(ability);

/** One thing a step needs of one model: any one of these abilities will do. */
export type AbilityNeed = ModelAbility | readonly ModelAbility[];

const anyOf = (need: AbilityNeed): readonly ModelAbility[] => (typeof need === "string" ? [need] : need);

/** The needs a definition's model does not meet. A definition with no model meets none. */
export const unmetNeeds = (definitionId: string, needs: readonly AbilityNeed[]): AbilityNeed[] =>
  needs.filter((need) => !anyOf(need).some((ability) => hasAbility(definitionId, ability)));

/** Whether a definition's model can show a step that needs all of `needs`. */
export const canShow = (definitionId: string, needs: readonly AbilityNeed[]): boolean =>
  unmetNeeds(definitionId, needs).length === 0;

/**
 * What a step needs of one item. The item is named by the step's own parameter (`instanceId`) or, where
 * the step names none, by the interaction's definition (`definitionId`); `part` says which item it is.
 */
export interface StepNeed {
  part: string;
  instanceId?: string;
  definitionId?: string;
  needs: AbilityNeed[];
}

type NeedTable = Readonly<Record<string, ReadonlyArray<readonly [parameter: string, part: string, need: AbilityNeed]>>>;

/** What each step type needs of the item it moves (`source`) and the item it acts on (`target`). */
const INTERACTION_NEEDS: Readonly<Record<string, { source?: AbilityNeed; target?: AbilityNeed }>> = {
  dragToZone: { source: "carry" },
  snapIntoTarget: { source: "carry", target: "hold-in-seat" },
  pourInto: { source: ["pour-from", "dispense-drops"], target: "receive" },
  dispenseDrops: { source: "dispense-drops", target: "receive" },
  spotOnto: { source: "dispense-drops", target: "show-spots" },
  // A rinse is driven by the step, whatever the bottle: the bench squirts a squeeze jet and tilts any other lip to
  // pour (`planPour`), so a lip to pour from will do, as the catalogue's specialisation holds.
  rinseTarget: { source: "pour-from" },
  placeInInstrument: { source: "carry" },
  readInstrument: { target: ["show-display", "read-scale"] },
};

/** Other items a step names by parameter, whatever its type: where poured liquid or washings run. */
const NAMED_ITEM_NEEDS: NeedTable[string] = [
  ["receiverInstanceId", "receiver", "receive"],
  ["washingsReceiverInstanceId", "washings receiver", "receive"],
];

/** What a bench operation (src/domain/benchOperations.ts) needs of the items its parameters name. */
const BENCH_OPERATION_NEEDS: NeedTable = {
  "stir": [["attachmentChildInstanceId", "stirring rod", "stir-with"], ["vesselInstanceId", "vessel", "hold-liquid"]],
  "settle-precipitate": [["vesselInstanceId", "vessel", "hold-liquid"]],
  "precipitation-drop-test": [["sourceInstanceId", "dropper", "dispense-drops"], ["vesselInstanceId", "vessel", "receive"]],
  "set-oven-temperature": [["ovenInstanceId", "oven", "heat-in"]],
  "open-oven-door": [["ovenInstanceId", "oven", "heat-in"]],
  "close-oven-door": [["ovenInstanceId", "oven", "heat-in"]],
  "dry-in-oven": [["ovenInstanceId", "oven", "heat-in"]],
  "break-up-precipitate": [["sourceInstanceId", "tool", "work-by-tip"]],
  "cool-on-pad": [["padInstanceId", "pad", "hold-in-seat"]],
  "light-burner": [["burnerInstanceId", "burner", "heat-on"]],
  "set-flame": [["burnerInstanceId", "burner", "heat-on"]],
  "heat-crucible": [["burnerInstanceId", "burner", "heat-on"]],
  "turn-off-burner": [["burnerInstanceId", "burner", "heat-on"]],
  "dip-ph-paper": [["sourceInstanceId", "strip", "show-indicator"], ["vesselInstanceId", "vessel", "hold-liquid"]],
};

/**
 * What a titration operation (src/domain/titrationOperations.ts) needs of the burette and the pH meter it names. The
 * receiver is the named-item row's. Records, decisions and calculations are shown on the step card and need nothing.
 * The drop-count practice's "burette" is a dropping bottle, so a practice drop needs a lip or a dropper.
 */
const TITRATION_NEEDS: NeedTable = {
  "deliver": [["buretteInstanceId", "burette", "pour-from"]],
  "practice-deliver": [["buretteInstanceId", "burette", ["pour-from", "dispense-drops"]]],
  "read-initial": [["buretteInstanceId", "burette", "read-scale"]],
  "read-final": [["buretteInstanceId", "burette", "read-scale"]],
  "read-ph": [["meterInstanceId", "pH meter", "show-display"]],
};

/** What mixing a solution needs: a vessel that holds it, a seat for an inverted vessel's stopper, a rod that stirs. */
const MIX_NEEDS: NeedTable = {
  "invert": [["vesselInstanceId", "vessel", "hold-liquid"], ["attachmentParentInstanceId", "stoppered vessel", "hold-in-seat"]],
  "stir": [["attachmentChildInstanceId", "stirring rod", "stir-with"], ["targetInstanceId", "vessel", "hold-liquid"]],
  "swirl": [["targetInstanceId", "vessel", "hold-liquid"]],
};

/** What zeroing or reading a photometer needs of the instrument and its cuvette. */
const PHOTOMETER_NEEDS: NeedTable = {
  "zero": [["photometerInstanceId", "photometer", "show-display"], ["cuvetteInstanceId", "cuvette", "hold-liquid"]],
  "read": [["photometerInstanceId", "photometer", "show-display"], ["cuvetteInstanceId", "cuvette", "hold-liquid"]],
};

/** What immersing a pH probe needs: a meter that shows the reading and a vessel holding the solution. */
const PH_PROBE_NEEDS: NeedTable = {
  "immerse": [["sourceInstanceId", "pH meter", "show-display"], ["targetInstanceId", "vessel", "hold-liquid"]],
};

/**
 * The operation tables, by the parameter that names the operation: S14's one table of what each step needs, extended
 * to the S19 operation kinds (M3 of the fidelity review of S00–S20, 2026-11-27).
 */
const OPERATION_NEEDS: Readonly<Record<string, NeedTable>> = {
  titrationOperation: TITRATION_NEEDS,
  mixOperation: MIX_NEEDS,
  photometerOperation: PHOTOMETER_NEEDS,
  phProbeOperation: PH_PROBE_NEEDS,
};

/** What a chromatography operation, or developing the strip, needs of the strip and its chamber. */
const CHROMATOGRAPHY_NEEDS: NeedTable = {
  markBaseline: [["sourceInstanceId", "strip", "show-spots"]],
  markSolventFront: [["sourceInstanceId", "strip", "show-spots"]],
  drySpot: [["sourceInstanceId", "strip", "show-spots"]],
  dryDevelopedPaper: [["sourceInstanceId", "strip", "show-spots"]],
  develop: [["sourceInstanceId", "strip", "show-spots"], ["targetInstanceId", "chamber", "hang-strip"]],
};

/**
 * What a step needs each of its items' models to do before the 3D bench can show it. Steps the bench
 * shows only on the step card (a notebook entry, a calculation) need nothing.
 */
export const stepNeeds = (action: ActionDefinition): StepNeed[] => {
  const parameter = (key: string) => (typeof action.parameters[key] === "string" ? (action.parameters[key] as string) : undefined);
  const found: StepNeed[] = [];
  const add = (part: string, need: AbilityNeed | undefined, instanceId: string | undefined, definitionId?: string) => {
    if (need === undefined || (!instanceId && !definitionId)) return;
    found.push({ part, ...(instanceId ? { instanceId } : definitionId ? { definitionId } : {}), needs: [need] });
  };
  const named = (rows: NeedTable[string] | undefined) => {
    for (const [key, part, need] of rows ?? []) add(part, need, parameter(key));
  };
  const spec = resolveActionInteraction(action);
  const byType = spec ? INTERACTION_NEEDS[spec.type] : undefined;
  if (spec && byType) {
    add("source", byType.source, parameter("sourceInstanceId") ?? parameter("equipmentInstanceId"), spec.sourceDefinitionId);
    add("target", byType.target, parameter("targetInstanceId"), spec.targetDefinitionId);
  }
  named(NAMED_ITEM_NEEDS);
  const benchOperation = parameter("benchOperation");
  if (benchOperation && Object.prototype.hasOwnProperty.call(BENCH_OPERATION_NEEDS, benchOperation)) {
    const rows = BENCH_OPERATION_NEEDS[benchOperation];
    // The crucible is the vessel of the burner's operations (sceneToIntent's benchOpStepFor).
    named(rows.map(([key, part, need]) => [key === "vesselInstanceId" && !parameter(key) ? "crucibleInstanceId" : key, part, need] as const));
  }
  const chromatography = action.verb === "developChromatogram" ? "develop" : parameter("chromatographyOperation");
  if (chromatography && Object.prototype.hasOwnProperty.call(CHROMATOGRAPHY_NEEDS, chromatography)) named(CHROMATOGRAPHY_NEEDS[chromatography]);
  for (const [key, table] of Object.entries(OPERATION_NEEDS)) {
    const operation = parameter(key);
    if (operation && Object.prototype.hasOwnProperty.call(table, operation)) named(table[operation]);
  }
  return found;
};

/** Plain words for each ability, for a finding that says why a model cannot show a step. */
export const ABILITY_WORDS: Readonly<Record<ModelAbility, string>> = {
  "carry": "be carried",
  "pour-from": "pour",
  "rinse-with": "rinse with a squeeze jet",
  "hold-liquid": "hold a liquid",
  "receive": "take liquid or solid in",
  "hold-solid": "hold a solid",
  "read-scale": "show a scale to read",
  "measure-volume": "measure a volume",
  "show-display": "show a reading",
  "weigh-on": "weigh",
  "heat-on": "heat with a flame",
  "heat-in": "heat with a door and a temperature setting",
  "dispense-drops": "draw up and deliver drops",
  "work-by-tip": "work with its tip",
  "rest-on-support": "stand in its support",
  "hold-in-seat": "take an item in a seat",
  "show-spots": "show spots and bands on a strip",
  "show-indicator": "take the indicator's colour on a dipped strip",
  "hang-strip": "hang a paper strip",
  "stir-with": "stir",
  "side-station": "stand at the side of the bench",
  "back-of-bench": "stand at the back of the bench",
};

/** "pour" or "pour or draw up and deliver drops": what an unmet need asks for, in words. */
export const needWords = (need: AbilityNeed): string => anyOf(need).map((ability) => ABILITY_WORDS[ability]).join(" or ");
