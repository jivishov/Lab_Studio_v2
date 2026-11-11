import { useEffect, useMemo, useState } from "react";
import type { TechniqueDefinition } from "../../../domain/types";
import { catalogueTechniques, type Catalogue } from "../../experiment/catalogue";
import type { ResolvePart } from "../../experiment/partChoices";

/**
 * The library's parts in experiment mode (stage S09 of the composable 3D plan, 2026-11-10; handoff §4.3 with parts
 * instead of techniques): every part and preset the catalogue lets an experiment use, under its family, with the
 * catalogue's description. A part with nothing an experiment can use is listed too, unavailable, with the reason.
 */

export interface PartCard {
  /** What the library adds: a part's default technique id, or a preset's. */
  id: string;
  title: string;
  description: string;
  /** How many steps it has, once its technique has been made. */
  steps?: number;
  /** The kinds of equipment it brings, for the card's picture. */
  equipment: string[];
  /** Why it cannot be added, when it cannot. */
  unavailable?: string;
}

export interface PartFamily {
  id: string;
  label: string;
  cards: PartCard[];
}

/** A part as the library made it with nothing chosen, or why it could not be made. */
export type MadePart = { title: string; steps: number; equipment: string[] } | { error: string };

const familyLabel = (family: string): string => {
  const words = family.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** The parts by family, in the catalogue's order; `made` fills in each card's title, steps and equipment. */
export const partFamilies = (catalogue: Catalogue, made: ReadonlyMap<string, MadePart>): PartFamily[] => {
  const families = new Map<string, PartFamily>();
  const entries = catalogueTechniques(catalogue);
  for (const part of catalogue.parts) {
    const family = families.get(part.family) ?? { id: part.family, label: familyLabel(part.family), cards: [] };
    families.set(part.family, family);
    const usable = entries.filter((entry) => entry.part === part && entry.composable);
    if (!usable.length) {
      family.cards.push({ id: part.techniqueId, title: part.title, description: part.description, equipment: [],
        unavailable: "It cannot go into an experiment yet; it plays only on its own." });
      continue;
    }
    for (const entry of usable) {
      const technique = made.get(entry.id);
      if (technique && "error" in technique) {
        family.cards.push({ id: entry.id, title: part.title, description: part.description, equipment: [], unavailable: technique.error });
      } else {
        family.cards.push({
          id: entry.id,
          title: technique?.title ?? part.title,
          description: part.description,
          ...(technique ? { steps: technique.steps } : {}),
          equipment: technique?.equipment ?? [],
        });
      }
    }
  }
  return [...families.values()];
};

/** What the library shows of a made technique. */
export const madePart = (technique: TechniqueDefinition): MadePart => ({
  title: technique.title,
  steps: technique.process.nodes.length,
  equipment: [...new Set(technique.initialState.equipment.map((item) => item.definitionId))],
});

/**
 * The parts library for the panel: makes every usable entry once, with nothing chosen, so each card can say what it
 * is called and how many steps it has. Undefined until the catalogue has loaded.
 */
export const usePartFamilies = (
  catalogue: Catalogue | undefined,
  resolve: ResolvePart | undefined,
): PartFamily[] | undefined => {
  const [made, setMade] = useState<ReadonlyMap<string, MadePart>>(new Map());
  useEffect(() => {
    if (!catalogue || !resolve) return undefined;
    let live = true;
    for (const entry of catalogueTechniques(catalogue).filter((candidate) => candidate.composable)) {
      resolve(entry.id, {}).then(
        (technique) => madePart(technique),
        (error: unknown) => ({ error: `It could not be made: ${error instanceof Error ? error.message : String(error)}` }),
      ).then((result) => { if (live) setMade((current) => new Map(current).set(entry.id, result)); });
    }
    return () => { live = false; };
  }, [catalogue, resolve]);
  return useMemo(() => (catalogue ? partFamilies(catalogue, made) : undefined), [catalogue, made]);
};
