import { describe, expect, it } from "vitest";
import {
  ATOMIC_MASS_SOURCES,
  ELEMENTS,
  REACTION_SOURCES,
  REACTIONS,
  SUBSTANCES,
  molarMassFromElements,
  substanceOf,
  type ReactionTerm,
} from "../chemistry/tables";

/**
 * The chemistry tables (composable 3D plan, stage S17, 2026-11-20). Every number in them carries its source, and
 * every molar mass must follow from its formula and the atomic masses.
 */

/** Half a unit in the fourth decimal place: the most a molar mass given to four places may differ from its sum. */
const FOUR_PLACES = 0.00005;

describe("atomic masses", () => {
  it("gives each element once, with a known source", () => {
    const symbols = ELEMENTS.map((element) => element.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
    for (const element of ELEMENTS) {
      expect(ATOMIC_MASS_SOURCES[element.source], element.symbol).toBeDefined();
    }
    for (const source of Object.values(ATOMIC_MASS_SOURCES)) {
      expect(source.citation).not.toBe("");
      expect(source.url).toMatch(/^https:\/\//);
    }
  });

  it("matches each value to the figure its source prints", () => {
    for (const element of ELEMENTS) {
      const printed = /^(\d+\.\d+)\(\d+\)$/.exec(element.printed);
      expect(printed, element.symbol).not.toBeNull();
      expect(element.atomicMass, element.symbol).toBe(Number(printed![1]));
    }
  });
});

describe("substances", () => {
  it("gives each substance once, with a source", () => {
    const ids = SUBSTANCES.map((substance) => substance.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const substance of SUBSTANCES) {
      expect(substance.source, substance.id).not.toBe("");
    }
  });

  it("counts whole atoms of elements the atomic mass table has", () => {
    for (const substance of SUBSTANCES) {
      for (const [symbol, count] of Object.entries(substance.elements)) {
        expect(ELEMENTS.some((element) => element.symbol === symbol), `${substance.id}: ${symbol}`).toBe(true);
        expect(Number.isInteger(count) && count > 0, `${substance.id}: ${symbol} × ${count}`).toBe(true);
      }
    }
  });

  it("works every molar mass out again from the element counts", () => {
    for (const substance of SUBSTANCES) {
      const worked = molarMassFromElements(substance.elements);
      expect(Math.abs(worked - substance.molarMassGPerMol), `${substance.id}: ${worked}`).toBeLessThanOrEqual(FOUR_PLACES);
      expect(substance.molarMassGPerMol, substance.id).toBe(Number(worked.toFixed(4)));
    }
  });

  it("refuses an element the table lacks", () => {
    expect(() => molarMassFromElements({ Xx: 1 })).toThrow("The atomic mass table has no Xx.");
  });
});

/** Atoms of each element, and the total charge, on one side of an equation. */
const sideCount = (terms: ReactionTerm[]) => {
  const atoms: Record<string, number> = {};
  let charge = 0;
  for (const term of terms) {
    const substance = substanceOf(term.substance)!;
    for (const [symbol, count] of Object.entries(substance.elements)) {
      atoms[symbol] = (atoms[symbol] ?? 0) + count * term.coefficient;
    }
    charge += (substance.charge ?? 0) * term.coefficient;
  }
  return { atoms, charge };
};

describe("reactions", () => {
  it("has the two precipitations, each once", () => {
    const ids = REACTIONS.map((reaction) => reaction.id);
    expect(ids).toEqual(["calcium-carbonate-precipitation", "barium-sulfate-precipitation"]);
  });

  it("names known substances with whole-number coefficients and a known state", () => {
    for (const reaction of REACTIONS) {
      for (const term of [...reaction.reactants, ...reaction.products]) {
        expect(substanceOf(term.substance), `${reaction.id}: ${term.substance}`).toBeDefined();
        expect(Number.isInteger(term.coefficient) && term.coefficient > 0, `${reaction.id}: ${term.substance}`).toBe(true);
        expect(["dissolved", "solid", "gas"], `${reaction.id}: ${term.substance}`).toContain(term.state);
      }
    }
  });

  it("balances every element and the charge", () => {
    for (const reaction of REACTIONS) {
      expect(sideCount(reaction.products), reaction.id).toEqual(sideCount(reaction.reactants));
    }
  });

  it("forms one solid from dissolved reactants, the spectator ions staying dissolved", () => {
    for (const reaction of REACTIONS) {
      expect(reaction.reactants.every((term) => term.state === "dissolved"), reaction.id).toBe(true);
      expect(reaction.products.filter((term) => term.state === "solid"), reaction.id).toHaveLength(1);
      expect(reaction.products.filter((term) => term.state === "dissolved").length, reaction.id).toBeGreaterThan(0);
      expect(reaction.spectators, reaction.id).not.toBe("");
    }
  });

  it("gives every reaction a source for its equation and for its states", () => {
    for (const reaction of REACTIONS) {
      for (const key of [reaction.equationSource, reaction.statesSource]) {
        expect(REACTION_SOURCES[key], `${reaction.id}: ${key}`).toBeDefined();
        expect(REACTION_SOURCES[key].says, `${reaction.id}: ${key}`).not.toBe("");
      }
    }
  });
});
