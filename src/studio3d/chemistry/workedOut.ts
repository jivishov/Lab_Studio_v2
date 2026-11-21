import { settle } from "./settle";
import { REACTIONS, gramsFromMoles, molesFromGrams, substanceOf, type Reaction } from "./tables";

/**
 * Working out the mass of solid from amounts (composable 3D plan, stage S17, step 6; Emil's yes of 2026-11-20 to
 * `planning/2026-09-23_lab-studio-3d/proposals/C3D_WORKED_OUT_MASS_DESIGN.md`). One function, used where an
 * experiment is composed (the Studio's default) and again where the build puts the teacher's "Before you start"
 * values in (`experiment/build.ts`), so the mass follows that page at class time.
 *
 * The amounts are how much of the tested substance the sample holds (mg/L, counted as the reaction says), the
 * reagent's strength (mol/L) and the sample's volume (mL); the part's own setting gives the reagent added (mL). The
 * sample's tested substance is taken one for one as the reactant the reaction's model note names (calcium as calcium
 * chloride, sulfate as sodium sulfate). The reaction runs to completion (`settle.ts` says why that is a
 * simplification), and the mass is rounded to the analytical balance's last digit, 0.0001 g.
 */

export const AMOUNT_IDS = ["sampleMgL", "reagentMolL", "sampleVolumeMl"] as const;
export type AmountId = (typeof AMOUNT_IDS)[number];
export type AmountValues = Partial<Record<AmountId, number>>;

export const isAmountId = (id: string): id is AmountId => (AMOUNT_IDS as readonly string[]).includes(id);

/** An amount as a teacher reads it. A default is given only where a source gives one. */
export interface AmountText {
  id: AmountId;
  label: string;
  unit: string;
  defaultValue?: number;
  help: string;
}

/** The limits the mass must land inside: the mass setting's own. */
export interface MassLimits {
  min?: number;
  max?: number;
}

export type WorkedOutMass = { ok: true; massG: number } | { ok: false; reason: string };

const nameOf = (id: string): string => substanceOf(id)?.name ?? id;

/** The reaction that forms this solid and that the table can work a mass out for; undefined for any other. */
export const reactionForming = (soluteId: string | undefined): Reaction | undefined =>
  soluteId === undefined ? undefined
    : REACTIONS.find((reaction) => reaction.analysis && reaction.products.some((term) => term.state === "solid" && term.substance === soluteId));

/** A reaction by its id, when the table can work a mass out through it. */
export const reactionWithAnalysis = (id: string): Reaction | undefined => REACTIONS.find((reaction) => reaction.id === id && reaction.analysis);

/** The three amounts, in the order the teacher's page lists them, with the reaction's labels and sourced defaults. */
export const amountTexts = (reaction: Reaction): AmountText[] => {
  const { sample, reagent } = reaction.analysis!;
  return [
    { id: "sampleMgL", label: sample.label, unit: "mg/L", defaultValue: sample.defaultMgL,
      help: `How much ${sample.tested} the sample holds, counted as ${nameOf(sample.countedAs)}.` },
    { id: "reagentMolL", label: reagent.label, unit: "mol/L", ...(reagent.defaultMolL !== undefined ? { defaultValue: reagent.defaultMolL } : {}),
      help: reagent.defaultMolL !== undefined ? `The strength of the ${nameOf(reagent.reactant)} solution.`
        : `No source gives the ${nameOf(reagent.reactant)} solution's strength: enter the one the class uses.` },
    { id: "sampleVolumeMl", label: "Sample volume", unit: "mL",
      help: "The sample that reaches the beaker. In an experiment, set it from the “Before you start” field the sample is measured to." },
  ];
};

/** To the balance's last digit, with the computer's leftover digits cleared first, so 0.00375 g gives 0.0038 g. */
export const toBalance = (grams: number): number => Math.round(Number((grams * 1e4).toPrecision(12))) / 1e4;

const rangeText = ({ min, max }: MassLimits): string => (min !== undefined && max !== undefined ? `from ${min} to ${max} g`
  : min !== undefined ? `at least ${min} g` : `at most ${max} g`);

/**
 * The mass of solid the amounts give, or a sentence saying why it cannot be used: an amount missing or not above
 * zero, the reagent running out before the tested substance (then the drop test would really show new cloudiness,
 * which the part's step says it does not), or a mass outside the setting's limits.
 */
export const workOutSolidMass = (reaction: Reaction, amounts: AmountValues, reagentVolumeMl: number, limits: MassLimits = {}): WorkedOutMass => {
  const analysis = reaction.analysis;
  if (!analysis) return { ok: false, reason: `The chemistry table cannot work out a mass for “${reaction.name}”.` };
  for (const text of amountTexts(reaction)) {
    const value = amounts[text.id];
    if (value === undefined) return { ok: false, reason: `${text.label} needs a value.` };
    if (!Number.isFinite(value) || value <= 0) return { ok: false, reason: `${text.label} must be more than zero.` };
  }
  if (!Number.isFinite(reagentVolumeMl) || reagentVolumeMl <= 0) return { ok: false, reason: "The reagent added must be more than zero." };

  const { sample, reagent } = analysis;
  const solid = reaction.products.find((term) => term.state === "solid")!.substance;
  // mg/L × mL ÷ 1,000,000 is grams of what the amount is counted as.
  const sampleMoles = molesFromGrams(sample.countedAs, (amounts.sampleMgL! * amounts.sampleVolumeMl!) / 1_000_000);
  const reagentMoles = (amounts.reagentMolL! * reagentVolumeMl) / 1000;
  const settled = settle({ [sample.reactant]: sampleMoles, [reagent.reactant]: reagentMoles }, [reaction]);
  if ((settled.after[sample.reactant] ?? 0) > 0) {
    return { ok: false, reason: `With these amounts the ${nameOf(reagent.reactant)} runs out before all the ${sample.tested} has formed a solid, `
      + `so the drop test would show new cloudiness. Add more ${nameOf(reagent.reactant)}, or use a stronger solution.` };
  }
  const massG = toBalance(gramsFromMoles(solid, settled.formed[solid] ?? 0));
  if ((limits.min !== undefined && massG < limits.min) || (limits.max !== undefined && massG > limits.max)) {
    return { ok: false, reason: `These amounts give ${massG} g of ${nameOf(solid)}, but the precipitate's mass must be ${rangeText(limits)}.` };
  }
  return { ok: true, massG };
};
