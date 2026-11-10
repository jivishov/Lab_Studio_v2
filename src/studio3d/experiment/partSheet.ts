import type { TechniqueConfigurationValue } from "../../domain/types";
import type { ContentsMaterial, ContentsMaterialKind, PartChoices, ProductMaterial } from "./partChoices";

/**
 * What may vary in one generic part (stage S04 of the composable 3D plan, 2026-11-10;
 * `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md`). A part module under
 * `scripts/practice3d/parts/` writes it beside the part's default technique, and the build writes it to
 * `public/techniques-3d/sheets/<id>.json`, plain data, so the browser can specialise the part as the build does.
 */
export interface PartSheet {
  schemaVersion: 1;
  /** The part: "transfer". */
  id: string;
  /** The technique the sheet describes, with every default choice filled in: "transfer-practice". */
  techniqueId: string;
  /** One per bench item the teacher may choose, in bench order. */
  jobs: PartJob[];
  words: PartWord[];
  materials: PartMaterial[];
  /** Settings that must fit in an item's vessel, beyond what the item starts holding (that is always checked). */
  capacity: PartCapacity[];
  /**
   * Values for configuration slots that have no default in the technique file, so the part can be played on its
   * own. Kept here because adding a default to the technique file would change a shipped file.
   */
  values: Record<string, TechniqueConfigurationValue>;
  presets: PartPreset[];
  /**
   * Every string in the technique that holds a placeholder, by where it sits (`actions/#place-beaker/label`;
   * entries of a list with ids are addressed `#id`, others by position). The placeholders are `{{word.x}}` (a
   * wording input), `{{item.x}}` (the name of the bench item doing item x's job, as a sentence uses it),
   * `{{noun.x}}` (the plain noun for item x's kind: "beaker") and `{{material.x}}` (a material's name).
   */
  templates: Record<string, string>;
}

/** One job: the part's own bench item that does it, and what a teacher reads ("the beaker the sample is poured into"). */
export interface PartJob {
  itemId: string;
  label: string;
  /**
   * Kinds the registries would allow for the job but the part's steps cannot use, each with the reason a teacher
   * reads (S05, 2026-11-10): a dropping pipette cannot reach a 20 mL line in a 100 mL cylinder.
   */
  excludes?: PartExclusion[];
}

export interface PartExclusion {
  kind: string;
  reason: string;
}

export interface PartWord {
  id: string;
  /** What a teacher reads: "what is poured". */
  label: string;
  defaultValue: string;
}

/** A material input: what some items start with, or what some steps make. */
export type PartMaterial = PartContentsMaterial | PartProductMaterial;

export interface PartContentsMaterial {
  id: string;
  label: string;
  type: "contents";
  /** The content kinds the steps handle for it. */
  accepts: ContentsMaterialKind[];
  defaultValue: ContentsMaterial;
  /** The items that start holding it. */
  items: string[];
}

export interface PartProductMaterial {
  id: string;
  label: string;
  type: "product";
  defaultValue: ProductMaterial;
  /** The steps (action ids) that make it. Its name is written into them only when it is not the default. */
  actions: string[];
}

export interface PartCapacity {
  itemId: string;
  /** Number slots whose values, added together, the item's vessel must hold. */
  slots: string[];
}

/** A named set of choices: today's experiment-specific versions of the part. */
export interface PartPreset {
  /** The technique id the preset is published under: "transfer-3d". */
  id: string;
  /** Whether experiments compose it (a twin) or it plays alone. */
  composable: boolean;
  choices: PartChoices;
}
