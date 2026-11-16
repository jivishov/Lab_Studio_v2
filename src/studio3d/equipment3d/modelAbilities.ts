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
] as const;

export type DerivedModelAbility = (typeof DERIVED_MODEL_ABILITIES)[number];
export type ModelAbility = DerivedModelAbility | DeclaredModelAbility;

export const MODEL_ABILITIES: readonly ModelAbility[] = [...DERIVED_MODEL_ABILITIES, ...DECLARED_MODEL_ABILITIES];

type EntryLookup = (definitionId: string) => Equipment3DEntry | undefined;

const BALANCE_DISPLAY_POLICY = "balance-status-and-entry";

const derived = (entry: Equipment3DEntry, entryFor: EntryLookup): Record<DerivedModelAbility, boolean> => {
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
    "hang-strip": zones.some((zone) => zone?.accepts.some((kind) => Boolean(entryFor(kind)?.stripFace)) ?? false),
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
