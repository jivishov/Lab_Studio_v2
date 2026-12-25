import type { TechniqueDefinition } from "../../domain/types";
import { liquidIdentity, type LiquidLike } from "../chemistry/liquids";
import { equipment3dEntry } from "../equipment3d/readiness";
import type { ContentsMaterial, PartChoices } from "./partChoices";
import type { PartSheet } from "./partSheet";

/**
 * Bottles with a contents name written on them (2026-12-25, Emil: "Make the bottle offer depend on the liquid"). Some
 * 3D models print what their definition always holds, as a teacher labels a stock bottle: the distilled water bottles
 * "Distilled water", the propanol bottle "2-Propanol". Such a kind may do a job only when the liquid the job's item
 * holds is the liquid its name is (`chemistry/liquids.ts`): the 500 mL distilled water bottle is offered for deionized
 * water, and refused for bromothymol blue, for a liquid the table does not know, and for an item that starts empty.
 *
 * This replaces the sheets' fixed exclusions of those kinds (`printedLabel` in `scripts/practice3d/common.mjs`, and
 * review finding R1), which could not tell a job whose liquid is sometimes water: the rainbow's thiocyanate solution
 * pours water from the distilled water bottle as its second liquid. Which models print a name comes from the models
 * themselves: the pack step reads each generator's `write_name` into the registry's `printedName`.
 */

/** The contents name written on a kind's 3D model ("Distilled water"), or undefined when it prints none. */
export const printedName = (kind: string): string | undefined => equipment3dEntry(kind)?.printedName;

/**
 * Why a kind cannot hold `liquid`, in the words a teacher reads after "cannot do this job"; undefined when it can: a
 * kind whose model prints no contents name, or prints the name of the liquid itself.
 */
export const printedRefusal = (kind: string, liquid: LiquidLike | undefined): string | undefined => {
  const name = printedName(kind);
  if (name === undefined) return undefined;
  const printed = liquidIdentity({ label: name, kind: "liquid", solutes: [] });
  const holds = liquidIdentity(liquid);
  if (printed !== undefined && holds === printed) return undefined;
  if (!liquid || liquid.kind === "empty" || !liquid.label.trim()) {
    return `its model has “${name}” written on it, and nothing says what it holds here`;
  }
  return holds === undefined
    ? `its model has “${name}” written on it, and what it holds here, “${liquid.label}”, is not known to be that`
    : `its model has “${name}” written on it, and what it holds here, “${liquid.label}”, is not that`;
};

/**
 * What a part's job item starts holding, as the rule reads it: the part's contents material for the item (the
 * teacher's choice over the sheet's default) when the sheet has one, else what the item starts with in the part as
 * written; undefined when it starts empty.
 */
export const jobLiquid = (
  part: TechniqueDefinition,
  sheet: Pick<PartSheet, "materials"> | undefined,
  itemId: string,
  materials?: PartChoices["materials"],
): LiquidLike | undefined => {
  const input = sheet?.materials.find((entry) => entry.type === "contents" && entry.items.includes(itemId));
  if (input?.type === "contents") return { ...input.defaultValue, ...(materials?.[input.id] as Partial<ContentsMaterial> | undefined) };
  const contents = part.initialState.equipment.find((item) => item.id === itemId)?.contents;
  return contents && contents.kind !== "empty" ? contents : undefined;
};

/** A liquid as the catalogue keeps it for a job (`CatalogueJob.holds`): its name, kind and solutes, nothing else. */
export const liquidOf = (liquid: LiquidLike | undefined): LiquidLike | undefined =>
  liquid ? { label: liquid.label, ...(liquid.kind !== undefined ? { kind: liquid.kind } : {}), ...(liquid.solutes ? { solutes: structuredClone(liquid.solutes) } : {}) } : undefined;
