import liquidNamesJson from "./liquidNames.json";
import { substanceOf } from "./tables";

/**
 * What a liquid is (2026-12-25, Emil: "Make the bottle offer depend on the liquid"): a small table of the liquids a
 * bottle's printed contents name can be (`liquidNames.json`), each found by its names exactly, so that a bottle marked
 * "Distilled water" is offered for deionized water too, and never for a hard water sample or a liquid with no name the
 * table knows. Water is the chemistry table's substance `water`. The rule is in `liquidNames.json`; the bottles that
 * print a name are in `experiment/printedLabels.ts`.
 */

export interface LiquidEntry {
  id: string;
  /** A substance id of the chemistry table, when the liquid is that one substance and nothing else. */
  substance?: string;
  names: string[];
  why: string;
}

export const LIQUIDS = (liquidNamesJson as { liquids: LiquidEntry[] }).liquids as readonly LiquidEntry[];

/** What a vessel holds, as far as a liquid's identity goes: its name, and its kind and solutes when they are known. */
export interface LiquidLike {
  label: string;
  kind?: string;
  solutes?: readonly unknown[];
}

/** A name as the table compares it: letter case, spacing and Unicode forms ignored. */
export const liquidNameKey = (name: string): string => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

const byName = new Map<string, LiquidEntry>();
for (const entry of LIQUIDS) {
  if (entry.substance !== undefined && !substanceOf(entry.substance)) {
    throw new Error(`liquidNames.json: "${entry.id}" is the substance "${entry.substance}", which the chemistry table does not have.`);
  }
  for (const name of entry.names) {
    const key = liquidNameKey(name);
    const other = byName.get(key);
    if (other) throw new Error(`liquidNames.json: "${name}" names both "${other.id}" and "${entry.id}".`);
    byName.set(key, entry);
  }
}

/** The kinds of contents that can be a liquid of the table: a solid, a mixture or an empty vessel is none. */
const LIQUID_KINDS = new Set([undefined, "liquid", "solution"]);

/**
 * The id of the liquid a vessel holds (`water` for distilled or deionized water), or undefined when the table does not
 * know it: a name it does not list, contents that are not a liquid or a solution, or, for a substance, solutes in it.
 */
export const liquidIdentity = (liquid: LiquidLike | undefined): string | undefined => {
  if (!liquid || !LIQUID_KINDS.has(liquid.kind)) return undefined;
  const entry = byName.get(liquidNameKey(liquid.label));
  if (!entry) return undefined;
  if (entry.substance !== undefined && (liquid.solutes?.length ?? 0) > 0) return undefined;
  return entry.id;
};
