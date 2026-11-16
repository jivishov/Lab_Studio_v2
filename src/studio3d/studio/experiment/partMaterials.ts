import type { ContentState } from "../../../domain/types";
import { equipmentById } from "../../../equipment/catalog";
import { resolveLiquidStyle } from "../../../equipment/liquidRendering/styles";
import { resolveSolidStyle } from "../../../equipment/solidRendering";
import type { CatalogueTechnique } from "../../experiment/catalogue";
import { isSetupValue, type DocumentBenchItem, type ExperimentDocument } from "../../experiment/document";
import type { ContentsMaterial, ProductMaterial } from "../../experiment/partChoices";
import type { PartContentsMaterial, PartProductMaterial, PartWord } from "../../experiment/partSheet";
import { setupValueOf } from "./experimentEdits";

/**
 * What the experiment inspector shows about a part's materials and wording (stage S10 of the composable 3D plan,
 * 2026-11-11): what each of the part's vessels starts with, the look the colour resolvers give it, and the part's
 * wording inputs with their defaults. Pure, so the tests read it without React; the changes are `setContentsMaterial`,
 * `setProductMaterial` (S12) and `setWord` in `experimentEdits.ts`.
 */

/** A bench item one of the part's contents materials starts in, as it stands on the starting bench. */
export interface MaterialHolder {
  benchId: string;
  item: DocumentBenchItem;
  /** The part receives it from an earlier part, so it holds what that part left, not this material (by instance id). */
  from?: string;
  /** Empty on the starting bench: the teacher fills it there, and the material's name is not written onto it. */
  empty: boolean;
}

export interface ContentsMaterialRow {
  input: PartContentsMaterial;
  /** The material now: the teacher's choice, else the parts library's default. */
  value: ContentsMaterial;
  /** True when the teacher has chosen something other than the default. */
  changed: boolean;
  holders: MaterialHolder[];
}

export interface ProductMaterialRow {
  input: PartProductMaterial;
  value: ProductMaterial;
  /** True when the teacher has named it something other than the default. */
  changed: boolean;
}

/** A part's material inputs: what its vessels start with, and what its steps make. */
export const materialRows = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique): { contents: ContentsMaterialRow[]; products: ProductMaterialRow[] } => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return { contents: [], products: [] };
  const index = document.parts.indexOf(part);
  const chosen = (part.materials ?? {}) as Record<string, unknown>;
  const fromOf = (benchId: string) => document.parts.slice(0, index).reverse().find((other) => Object.values(other.items).includes(benchId))?.instanceId;
  const contents: ContentsMaterialRow[] = [];
  const products: ProductMaterialRow[] = [];
  for (const input of entry.part.materials) {
    if (input.type === "product") {
      const choice = chosen[input.id] as Partial<ProductMaterial> | undefined;
      products.push({ input, value: { ...input.defaultValue, ...choice }, changed: Boolean(choice) });
      continue;
    }
    const choice = chosen[input.id] as ContentsMaterial | undefined;
    const holders = input.items.flatMap((itemId): MaterialHolder[] => {
      const benchId = part.items[itemId];
      const item = benchId ? document.bench.find((candidate) => candidate.id === benchId) : undefined;
      if (!item) return [];
      const from = fromOf(benchId);
      return [{ benchId, item, ...(from ? { from } : {}), empty: item.contents.kind === "empty" }];
    });
    contents.push({ input, value: { ...input.defaultValue, ...choice }, changed: Boolean(choice), holders });
  }
  return { contents, products };
};

/** A look's id as a teacher reads it: "clear-solution" is "clear solution". */
export const lookName = (id: string): string => id.replace(/[-_]+/g, " ");

/** The fill colour of a material's look, from the liquid colour resolver. */
export const lookFill = (material: Pick<ContentsMaterial, "label" | "kind" | "visualState">): string =>
  resolveLiquidStyle({
    kind: material.kind ?? "liquid", label: material.label, ...(material.visualState ? { visualState: material.visualState } : {}), solutes: [], contamination: [], wetState: "wet",
  } as ContentState).fill;

/**
 * The fill colour of what a bench item holds, from the colour resolvers: the solid resolver for a solid or a
 * precipitate (a step past guardrail G-9, which names the liquid resolver; the evidence note says so), the liquid
 * resolver otherwise. Undefined for an empty item.
 */
export const contentsFill = (item: DocumentBenchItem): string | undefined => {
  const { contents } = item;
  if (contents.kind === "empty") return undefined;
  const state = { ...contents, volumeMl: undefined } as ContentState;
  return contents.kind === "solid" || contents.kind === "precipitate"
    ? resolveSolidStyle(state).fill
    : resolveLiquidStyle(state, equipmentById.get(item.definitionId)).fill;
};

/** How much a bench item holds, in a few words: "50 mL", "2.5 g", or "empty". */
export const amountText = (document: ExperimentDocument, item: DocumentBenchItem): string => {
  const { contents } = item;
  if (contents.kind === "empty") return "empty";
  const volume = isSetupValue(contents.volumeMl) ? setupValueOf(document, contents.volumeMl) : contents.volumeMl;
  if (typeof volume === "number") return `${volume} mL${isSetupValue(contents.volumeMl) ? " (set before class)" : ""}`;
  if (typeof contents.massG === "number") return `${contents.massG} g`;
  return "some";
};

export interface WordRow {
  word: PartWord;
  /** The wording the part's steps use now. */
  text: string;
  changed: boolean;
}

/** A part's wording inputs, each with the wording now and whether the teacher has changed it. */
export const wordRows = (document: ExperimentDocument, instanceId: string, entry: CatalogueTechnique): WordRow[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  return entry.part.words.map((word) => {
    const own = part.words?.[word.id];
    return { word, text: own ?? word.defaultValue, changed: own !== undefined && own !== word.defaultValue };
  });
};
