import type { BundledLabSourceDefinition } from "../domain/types";
import type { ExperimentLevel, ExperimentTopic } from "./experiment/document";
import { reactionWithAnalysis, workOutSolidMass, type AmountId, type AmountValues } from "./chemistry/workedOut";

/**
 * A 3D lab's teacher values (D8, decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0 design", §4).
 * `public/labs-3d/index.json` (written by `scripts/practice3d/build.mjs`) names each setup field and where
 * its value goes: a part's configuration slot, a bench item's starting volume, or a chromatography model's prepared
 * distance (Pack 3a). The source carries the defaults; the setup page's values replace them on a copy before
 * compiling. 3D only: the 2D lab setups
 * (`src/data/labSetup.ts`) are not used.
 */
export type Lab3DSetupTarget = ({ instanceId: string; slotId: string } | { itemId: string; contents: "volumeMl" }
  /** A chromatography model's prepared distance (Pack 3a): its front, or with `bandId` that band's centre. */
  | { modelId: string; bandId?: string }
  /** An amount a part's setting is worked out from (S17): it sets nothing itself, and `workedOut` reads it. */
  | { instanceId: string; amount: AmountId }) & {
  /** Added to a number field's value: Measure Liquid Volume's pour stops 1 mL under the sample's line. */
  offset?: number;
};

export interface Lab3DSetupField {
  id: string;
  label: string;
  unit?: string;
  kind: "number" | "text";
  defaultValue: number | string;
  min?: number;
  max?: number;
  help?: string;
  targets: Lab3DSetupTarget[];
}

/** The sum of `fields` plus `plus` may not exceed `atMost`: a number, or another field's value. */
export interface Lab3DRule {
  fields: string[];
  plus: number;
  atMost: number | string;
  message: string;
  /**
   * The bench item whose contents the sum is, in mL. With it, compose holds a number `atMost` to what the item holds,
   * and the experiment check plays the run and works out the least `plus` can be: what every part's steps put in the
   * item besides the fields (M7 of the fidelity review of S00-S20, 2026-11-27).
   */
  vessel?: string;
}

/**
 * A part of a 3D lab, in run order: a composed technique, or a group of lab steps between the parts (Pack 3,
 * 2026-10-10), which has its group id here, no technique, and its lab nodes' ids.
 */
export interface Lab3DPart {
  instanceId: string;
  techniqueId?: string;
  /** A group of lab steps: its nodes, which keep their ids in the compiled lab. */
  nodeIds?: string[];
  /** The part's short title (you, 2026-10-10: "Use short part title"), on the step card and the intro. */
  title: string;
  /** The composed technique's own title. */
  techniqueTitle?: string;
}

/**
 * A part's setting worked out from amounts (stage S17, 2026-11-20; `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`):
 * compose works it out from the experiment's values and writes it into the source, and `applyLab3DSetup` works it
 * out again from the teacher's, so the mass follows the "Before you start" page at class time.
 */
export interface Lab3DWorkedOut {
  instanceId: string;
  slotId: string;
  /** A reaction's id in `chemistry/reactions.json`. */
  reaction: string;
  /** The amounts as the experiment holds them; a setup field that sets one replaces it. */
  amounts: AmountValues;
  /** The part's setting that holds the reagent added, in mL. */
  reagentVolumeSlot: string;
  /** The setting's own limits. */
  min?: number;
  max?: number;
}

export interface Lab3DSummary {
  id: string;
  title: string;
  description: string;
  file: string;
  parts: Lab3DPart[];
  setup: Lab3DSetupField[];
  rules: Lab3DRule[];
  /** Left out when nothing is worked out, as in every shipped experiment, so their list entries are as before. */
  workedOut?: Lab3DWorkedOut[];
  /** The document's library fields (S22-library, 2026-12-14), each left out when the document has none. */
  topic?: ExperimentTopic;
  minutes?: number;
  level?: ExperimentLevel;
}

const formatNumber = (value: number, unit?: string): string => `${value}${unit ? ` ${unit}` : ""}`;

/** A number plus an offset, without float noise (20.3 - 1 is 19.299999999999997). Composing an experiment uses it too. */
export const withOffset = (value: number, offset: number): number => Math.round((value + offset) * 1e6) / 1e6;

/** A value as a target takes it: plus its offset. */
const targetValue = (value: number | string, target: Lab3DSetupTarget): number | string =>
  target.offset && typeof value === "number" ? withOffset(value, target.offset) : value;

/** The setup page's values before the teacher changes any: each field's default, as the page holds it (text). */
export const lab3DDefaults = (summary: Pick<Lab3DSummary, "setup">): Record<string, string> =>
  Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)]));

/** The page's values as the lab takes them; throws with a message for the teacher naming the field. */
export const parseLab3DValues = (summary: Lab3DSummary, values: Record<string, string>): Record<string, number | string> => {
  const parsed: Record<string, number | string> = {};
  for (const field of summary.setup) {
    const raw = (values[field.id] ?? "").trim();
    if (!raw) throw new Error(`Enter ${field.label.toLowerCase()}.`);
    if (field.kind === "text") { parsed[field.id] = raw; continue; }
    const value = Number(raw);
    if (!Number.isFinite(value)) throw new Error(`${field.label} must be a number.`);
    if (field.min !== undefined && value < field.min) throw new Error(`${field.label} must be at least ${formatNumber(field.min, field.unit)}.`);
    if (field.max !== undefined && value > field.max) throw new Error(`${field.label} must be at most ${formatNumber(field.max, field.unit)}.`);
    parsed[field.id] = value;
  }
  for (const rule of summary.rules) {
    const total = rule.fields.reduce((sum, id) => sum + Number(parsed[id]), rule.plus);
    const limit = typeof rule.atMost === "number" ? rule.atMost : Number(parsed[rule.atMost]);
    if (total > limit + 1e-9) throw new Error(rule.message);
  }
  return parsed;
};

/**
 * A copy of the source with the teacher's values in place of the defaults, and each worked-out setting worked out
 * from them; throws the reason, in the teacher's words, when the values cannot give one.
 */
export const applyLab3DSetup = <T extends BundledLabSourceDefinition>(source: T, summary: Lab3DSummary, values: Record<string, string>): T => {
  const parsed = parseLab3DValues(summary, values);
  const configured = structuredClone(source);
  for (const field of summary.setup) {
    for (const target of field.targets) {
      if ("amount" in target) {
        continue;
      } else if ("slotId" in target) {
        const instance = configured.techniqueInstances?.find((entry) => entry.instanceId === target.instanceId);
        if (!instance) throw new Error(`The lab has no part "${target.instanceId}".`);
        instance.bindings.configuration[target.slotId] = targetValue(parsed[field.id], target);
      } else if ("modelId" in target) {
        const model = configured.chromatographyModels?.find((entry) => entry.id === target.modelId);
        if (!model) throw new Error(`The lab has no chromatography model "${target.modelId}".`);
        const value = Number(targetValue(parsed[field.id], target));
        if (target.bandId === undefined) {
          model.solventFrontMm = value;
        } else {
          const band = model.bands.find((entry) => entry.id === target.bandId);
          if (!band) throw new Error(`Model "${target.modelId}" has no band "${target.bandId}".`);
          band.distanceMm = value;
        }
      } else {
        const item = configured.initialState?.equipment.find((entry) => entry.id === target.itemId);
        if (!item) throw new Error(`The lab has no item "${target.itemId}".`);
        item.contents = { ...item.contents, volumeMl: Number(targetValue(parsed[field.id], target)) };
      }
    }
  }
  for (const entry of summary.workedOut ?? []) {
    const instance = configured.techniqueInstances?.find((candidate) => candidate.instanceId === entry.instanceId);
    if (!instance) throw new Error(`The lab has no part "${entry.instanceId}".`);
    const reaction = reactionWithAnalysis(entry.reaction);
    if (!reaction) throw new Error(`The chemistry table cannot work out a mass through "${entry.reaction}".`);
    const amounts: AmountValues = { ...entry.amounts };
    for (const field of summary.setup) {
      for (const target of field.targets) {
        if ("amount" in target && target.instanceId === entry.instanceId) amounts[target.amount] = Number(targetValue(parsed[field.id], target));
      }
    }
    // The reagent volume as the loop above left it: the teacher's, when the page sets it.
    const worked = workOutSolidMass(reaction, amounts, Number(instance.bindings.configuration[entry.reagentVolumeSlot]), entry);
    if (!worked.ok) throw new Error(worked.reason);
    instance.bindings.configuration[entry.slotId] = worked.massG;
  }
  return configured;
};
