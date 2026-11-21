import type { Reaction } from "./tables";

/**
 * Settling a mixture (composable 3D plan, stage S17, 2026-11-20): given what is dissolved in a vessel, work out
 * what forms.
 *
 * Completion is a stated simplification: the reaction runs until its limiting reactant is used up, with no
 * equilibrium and no solubility limit. Every bit of the solid that could form, forms, and none of it stays dissolved.
 *
 * One reaction per call: the first in the list whose reactants are all present runs, and the rest are left alone.
 * Calling again on `after` runs the next one that still can.
 */

/** Amounts of substances, in moles, by substance id. */
export interface Amounts {
  [substanceId: string]: number;
}

export interface Settled {
  /** Everything in the vessel afterwards: what was left over, what formed, and anything the reaction did not touch. */
  after: Amounts;
  /** What the reaction made, every product with its amount; empty when nothing ran. */
  formed: Amounts;
  /** The reactant used up first. With exact amounts every reactant is used up; this names the first in the equation. */
  limiting?: string;
  /** The id of the reaction that ran; absent when none could. */
  reaction?: string;
}

export const settle = (before: Amounts, reactions: readonly Reaction[]): Settled => {
  for (const [substance, amount] of Object.entries(before)) {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`The amount of ${substance} must be a finite number of moles, zero or more.`);
    }
  }
  const after: Amounts = { ...before };
  const reaction = reactions.find((candidate) => candidate.reactants.every((term) => (before[term.substance] ?? 0) > 0));
  if (!reaction) return { after, formed: {} };

  // How many times the equation can run: the smallest amount over coefficient among the reactants.
  let extent = Infinity;
  let limiting = reaction.reactants[0].substance;
  for (const term of reaction.reactants) {
    const runs = before[term.substance] / term.coefficient;
    if (runs < extent) {
      extent = runs;
      limiting = term.substance;
    }
  }

  for (const term of reaction.reactants) {
    const runs = before[term.substance] / term.coefficient;
    // A reactant at the limit is used up exactly, with no rounding crumb left behind.
    after[term.substance] = runs === extent ? 0 : before[term.substance] - term.coefficient * extent;
  }
  const formed: Amounts = {};
  for (const term of reaction.products) {
    formed[term.substance] = term.coefficient * extent;
    after[term.substance] = (after[term.substance] ?? 0) + formed[term.substance];
  }
  return { after, formed, limiting, reaction: reaction.id };
};
