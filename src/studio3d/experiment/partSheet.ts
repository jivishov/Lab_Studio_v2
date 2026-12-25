import type { ActionDefinition, EquipmentInstance, ProcessNode, TechniqueConfigurationValue } from "../../domain/types";
import type { ContentsMaterial, ContentsMaterialKind, PartChoices, ProductMaterial } from "./partChoices";

/**
 * What may vary in one generic part (stage S04 of the composable 3D plan, 2026-11-10;
 * `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md`). A part module under
 * `scripts/practice3d/parts/` writes it beside the part's default technique, and the build puts it, plain data, in
 * the part's entry in `public/techniques-3d/catalogue.json` (S05), so the browser specialises the part as the build does.
 */
export interface PartSheet {
  schemaVersion: 1;
  /** The part: "transfer". */
  id: string;
  /** The technique the sheet describes, with every default choice filled in: "transfer-practice". */
  techniqueId: string;
  /** One line for teachers: what the student does (S05). */
  description: string;
  /** The family the library lists the part under, one of the atom registry's families ("gravimetry"; S05). */
  family: string;
  /** One per bench item, in bench order: experiments bind every item. */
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
  /** One per configuration slot that is not a need: what a teacher reads beside it (S05). */
  settings: PartSetting[];
  /** Values the part reads from a part played before it (S05). */
  needs: PartNeed[];
  /** What the part records that a later part may read (S05). */
  results: PartResult[];
  /** Which items carry the work from the part before and on to the next (S05). */
  handsOn: PartHandsOn;
  /** Where a teacher's formula may replace the part's calculation (S06); a part without one takes no formula. */
  formula?: PartFormula;
  /** A setting an experiment may work out from amounts instead of the teacher typing it (S17); most parts have none. */
  workedOut?: PartWorkedOut;
  presets: PartPreset[];
  /**
   * Every string in the technique that holds a placeholder, by where it sits (`actions/#place-beaker/label`;
   * entries of a list with ids are addressed `#id`, others by position). The placeholders are `{{word.x}}` (a
   * wording input), `{{item.x}}` (the name of the bench item doing item x's job, as a sentence uses it),
   * `{{label.x}}` (that item's label as written, for a step that quotes it),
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
   * reads (S05, 2026-11-10): a dropping pipette cannot reach a 20 mL line in a 100 mL cylinder. A kind whose model
   * has a contents name written on it ("Distilled water") is not excluded here: whether it may do the job depends on
   * the liquid the item holds, which a teacher can change, so `jobKinds` decides it from the models' printed names and
   * that liquid (`printedLabels.ts`, 2026-12-25).
   */
  excludes?: PartExclusion[];
  /**
   * Other ways to do the job, each under a role the item does not play by default, so the step that uses the item
   * changes with it (S12, 2026-11-15): a waste container instead of the sink the filtrate goes down. The kinds the
   * other role allows are offered beside the job's own; choosing one of them applies the alternative.
   */
  alternatives?: PartJobAlternative[];
}

/**
 * One other way to do a job. Paths are addressed as `templates` are (`actions/#filtrate-to-sink/label`). The item's
 * role `replaces` becomes `role`, in the part's roles and in every step that binds it; `drop` removes values; `set`
 * writes values, and a string in it may hold the placeholders a template holds.
 */
export interface PartJobAlternative {
  /** The role the item plays instead: "waste-receiver". */
  role: string;
  /** The role it plays by default and gives up: "waste-drain". */
  replaces: string;
  drop: string[];
  set: Record<string, unknown>;
}

/**
 * A kind a job leaves out whatever the item holds, with the reason. For a kind with a contents name on its model the
 * printed-name rule decides instead (`printedRefusal` in `printedLabels.ts`): the Studio shows its refusals beside
 * these, as excludes of the job for the liquid it holds (`jobForLiquid` in `catalogue.ts`).
 */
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

/** A setting: a configuration slot a teacher fills, with its label, unit and limits. Its default is the sheet's value or the slot's. */
export interface PartSetting {
  slot: string;
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  help?: string;
}

/** The records a part writes or reads: a measurement or a calculation by name, or a notebook entry by its tag. */
export type PartRecordKind = "measurement" | "calculation" | "notebook";

/**
 * A result: what a step records under a name other parts can read. In an experiment the name gets the part's
 * instance prefix (`filtration--filter-paper-mass`). A stand-in's record is not a result: it fills a need.
 */
export interface PartResult {
  /** The technique's `referenceId` for the result: the name the step records it under, not the evidence output's id. */
  name: string;
  /** The record the step really writes, which is not always the evidence output's kind. */
  kind: PartRecordKind;
  /** The quantity's unit; a notebook entry has none. */
  unit?: string;
  label: string;
  /** The step that records it. A preset that drops the step has no such result. */
  actionId: string;
}

/**
 * A need: a configuration slot that holds the name of a result an earlier part recorded (in an experiment, with
 * that part's instance prefix). Played alone, the part's own stand-in step records it instead.
 */
export interface PartNeed {
  slot: string;
  kind: Exclude<PartRecordKind, "notebook">;
  /**
   * The unit the result must be in. Left out, a result in any unit fits (S24-parts-1, 2026-12-14): the inputs of
   * Calculate from Earlier Results, whose formula says what each one is.
   */
  unit?: string;
  label: string;
  /** The step that records the value when the part is played alone. A preset composed after the real part drops it. */
  standIn?: string;
  /**
   * A teacher's formula may leave it unread (S24-parts-1, 2026-12-14). Its slot and its stand-in then go, and nothing
   * connects to it. Without a formula the part's own calculation reads it. Only a part with a formula input has one.
   */
  optional?: true;
}

/**
 * A formula input (S06): the calculate step a formula replaces, which is the part's last step, and the setting that
 * holds how far the student's answer may be from the formula's. Without a formula the step keeps its template.
 */
export interface PartFormula {
  /** The step: "calculate-hardness". */
  actionId: string;
  /** What a teacher reads beside it: "the calculation the student answers". */
  label: string;
  /** The setting's configuration slot: "calculationTolerance". */
  tolerance: string;
}

/**
 * A worked-out setting (stage S17, 2026-11-20; `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`): the mass of solid an
 * experiment may work out from amounts it holds for the part (`DocumentPart.amounts`; `chemistry/workedOut.ts`),
 * through the reaction that forms the product material's substance. A value the teacher typed always wins. The part
 * played on its own keeps the sheet's typed value.
 */
export interface PartWorkedOut {
  /** The setting: "precipitateMassG". */
  slot: string;
  /** What a teacher reads beside a worked-out value: "worked out from the amounts above". */
  label: string;
  /** The product material whose substance names the reaction: "product". */
  product: string;
  /** The setting that holds the volume of reagent added, in mL: "reagentVolumeMl". */
  reagentVolume: string;
}

/** Which jobs carry the work along: the item that takes the part before's product, and the one that holds this part's. */
export interface PartHandsOn {
  receives?: string;
  passes?: string;
  /**
   * The job whose stopper is still seated in the item the part passes on when the part ends: Make a Solution's
   * stopper, since its flask ends stoppered and inverted (C20, decided 2026-11-22). A later part that receives the item
   * takes the stopper out first, when it has an `unstopper`.
   */
  passesStoppered?: string;
  /**
   * The step that takes a stopper out of the item the part receives (C20). The part begins with it only when an
   * experiment hands that item on stoppered (`receivesStoppered` in `PartChoices`), and only when the item is the
   * kind the step names as `attachmentParentDefinitionId`.
   */
  unstopper?: PartUnstopper;
}

/**
 * The first step of a part whose received item arrives stoppered (C20): the stopper as the part starts with it,
 * seated in that item; the step that takes it out (the registry's `atom.place.remove-stopper`); and the step's
 * process node. Its strings may hold placeholders, as the technique's do. The part's default technique has none of
 * it, so a part with nothing chosen is made exactly as before.
 */
export interface PartUnstopper {
  /** What the Studio calls the stopper's job: "the stopper in the stock's flask". */
  label: string;
  stopper: EquipmentInstance;
  action: ActionDefinition;
  node: ProcessNode;
}

/** A named set of choices: today's experiment-specific versions of the part. */
export interface PartPreset {
  /** The technique id the preset is published under: "transfer-3d". */
  id: string;
  /** Whether experiments compose it (a twin) or it plays alone. */
  composable: boolean;
  choices: PartChoices;
}
