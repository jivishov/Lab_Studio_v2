import type { FormulaConstant, FormulaNode, SoluteState, TechniqueDefinition } from "../../domain/types";

/**
 * What a teacher chooses for one generic part (stage S04 of the composable 3D plan, 2026-11-10;
 * `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md`). S05, S06, S07 and S10 use this shape too;
 * change it only together with them. `specialise` (`specialise.ts`) turns a part and these choices into a technique.
 */
export interface PartChoices {
  /** The part's own item id -> the kind of equipment (catalogue id) of the teacher's bench item doing that job. */
  items?: Record<string, string>;
  /** The part's own item id -> the label of the teacher's bench item, which the part's student text then uses. */
  labels?: Record<string, string>;
  /** Wording input id -> the teacher's text. */
  words?: Record<string, string>;
  /** Material input id -> what it is: a `ContentsMaterial` or a `ProductMaterial`, as the sheet's input says. */
  materials?: Record<string, MaterialChoice>;
  /** A formula for the part's calculate step, when the sheet has a formula input (S06). */
  formula?: FormulaChoice;
  /**
   * The item the part receives arrives stoppered, so the part begins by taking the stopper out (C20, decided
   * 2026-11-22): only for a part whose sheet has `handsOn.unstopper`, with the item of the kind that step names.
   */
  receivesStoppered?: boolean;
  /** Presets only: steps (action ids) that stand in for an earlier part. */
  dropSteps?: string[];
  /** Presets only: configuration slots that only fill the practice bench. */
  dropSlots?: string[];
}

/** The content kinds a contents material may be. Solids use another transfer path and are not offered yet. */
export type ContentsMaterialKind = "liquid" | "solution";

/**
 * What a vessel starts with, without its volume (a volume is a configuration slot). Fields left out keep the
 * sheet's default.
 */
export interface ContentsMaterial {
  label: string;
  kind?: ContentsMaterialKind;
  visualState?: string;
  solutes?: SoluteState[];
}

/** What some steps make: a precipitate's name and its substance id, as the precipitate handler takes them. */
export interface ProductMaterial {
  substance: string;
  soluteId: string;
}

export type MaterialChoice = ContentsMaterial | ProductMaterial;

/**
 * A teacher's formula (stage S06, 2026-11-10): the arithmetic as `parseFormula` reads it from what the teacher typed,
 * and where each name's value comes from. Each input reads one of the part's needs, so it is connected to an earlier
 * part's result exactly as the need is, and its kind and unit are the need's. The step's wording is the part's
 * wording inputs; its tolerance is the setting the sheet's formula input names.
 */
export interface FormulaChoice {
  tree: FormulaNode;
  /** A name in the tree -> the need (its configuration slot) that holds its value, and how a message names it. */
  inputs: Record<string, { need: string; label?: string }>;
  constants?: Record<string, FormulaConstant>;
  /** The places the expected answer is rounded to; left out, it is not rounded. */
  decimalPlaces?: number;
  /** The answer's unit, as the student reads it. */
  unit: string;
}

/** Fetches a part, or a preset of one, specialised to the choices; the experiment build's resolver uses it. */
export type ResolvePart = (partOrPresetId: string, choices: PartChoices) => Promise<TechniqueDefinition>;
