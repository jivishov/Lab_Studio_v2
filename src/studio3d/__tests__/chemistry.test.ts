import { describe, expect, it } from "vitest";
import {
  CALCIUM_CARBONATE_MOLAR_MASS_G_MOL,
  CALCIUM_CHLORIDE_MOLAR_MASS_G_MOL,
  SODIUM_BICARBONATE_MOLAR_MASS_G_MOL,
  SODIUM_CARBONATE_MOLAR_MASS_G_MOL,
  WATER_MOLAR_MASS_G_MOL,
  calculateCalciumCarbonateTheoreticalMassG,
} from "../../runtime/calculations";
import { settle, type Amounts } from "../chemistry/settle";
import {
  ATOMIC_MASS_SOURCES,
  ELEMENTS,
  REACTION_SOURCES,
  REACTIONS,
  SUBSTANCES,
  gramsFromMoles,
  molarMassFromElements,
  molesFromGrams,
  substanceOf,
  type ReactionTerm,
} from "../chemistry/tables";
import { amountTexts, reactionForming, toBalance, workOutSolidMass } from "../chemistry/workedOut";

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

/** Atoms of each element, and the total charge, in amounts of substances (one side of an equation, or a vessel). */
const atomsIn = (amounts: Amounts) => {
  const atoms: Record<string, number> = {};
  let charge = 0;
  for (const [id, amount] of Object.entries(amounts)) {
    const substance = substanceOf(id)!;
    for (const [symbol, count] of Object.entries(substance.elements)) {
      atoms[symbol] = (atoms[symbol] ?? 0) + count * amount;
    }
    charge += (substance.charge ?? 0) * amount;
  }
  return { atoms, charge };
};

/** The reactions that form a solid from no solid: the two precipitations. Heating a solid (S24-build-3) is not one. */
const PRECIPITATIONS = REACTIONS.filter((reaction) =>
  reaction.products.some((term) => term.state === "solid") && !reaction.reactants.some((term) => term.state === "solid"));

const sideCount = (terms: ReactionTerm[]) =>
  atomsIn(Object.fromEntries(terms.map((term) => [term.substance, term.coefficient])));

describe("reactions", () => {
  it("has the two precipitations, the KHP neutralization and magnesium in acid (S24-build-2), and two heatings (S24-build-3), each once", () => {
    const ids = REACTIONS.map((reaction) => reaction.id);
    expect(ids).toEqual(["calcium-carbonate-precipitation", "barium-sulfate-precipitation", "khp-neutralization", "magnesium-hydrochloric-acid",
      "copper-sulfate-pentahydrate-dehydration", "sodium-hydrogen-carbonate-decomposition"]);
    expect(PRECIPITATIONS.map((reaction) => reaction.id)).toEqual(ids.slice(0, 2));
  });

  it("names known substances with whole-number coefficients and a known state", () => {
    for (const reaction of REACTIONS) {
      for (const term of [...reaction.reactants, ...reaction.products]) {
        expect(substanceOf(term.substance), `${reaction.id}: ${term.substance}`).toBeDefined();
        expect(Number.isInteger(term.coefficient) && term.coefficient > 0, `${reaction.id}: ${term.substance}`).toBe(true);
        expect(["dissolved", "solid", "gas", "liquid"], `${reaction.id}: ${term.substance}`).toContain(term.state);
      }
    }
  });

  it("balances every element and the charge", () => {
    for (const reaction of REACTIONS) {
      expect(sideCount(reaction.products), reaction.id).toEqual(sideCount(reaction.reactants));
    }
  });

  it("forms one solid from dissolved reactants in a precipitation, the spectator ions staying dissolved", () => {
    for (const reaction of PRECIPITATIONS) {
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

/** Moles from a millionth to two, so every pair has each reactant limiting once and exact amounts on the diagonal. */
const SPREAD = [1e-6, 0.0003, 0.00075, 0.001, 0.0025, 0.1, 2];

const expectConserved = (before: Amounts, after: Amounts, label: string) => {
  const was = atomsIn(before);
  const is = atomsIn(after);
  expect(Object.keys(is.atoms).sort(), label).toEqual(Object.keys(was.atoms).sort());
  for (const [symbol, count] of Object.entries(was.atoms)) {
    expect(Math.abs(is.atoms[symbol] - count), `${label}: ${symbol}`).toBeLessThanOrEqual(1e-12 * Math.max(1, count));
  }
  expect(Math.abs(is.charge - was.charge), `${label}: charge`).toBeLessThanOrEqual(1e-12);
};

describe("settle", () => {
  for (const reaction of PRECIPITATIONS) {
    const [first, second] = reaction.reactants.map((term) => term.substance);
    const solid = reaction.products.find((term) => term.state === "solid")!.substance;

    it(`conserves every element in ${reaction.id}, whichever reactant runs out`, () => {
      for (const a of SPREAD) {
        for (const b of SPREAD) {
          // Sodium chloride already in the vessel stays and is added to.
          const before: Amounts = { [first]: a, [second]: b, "sodium-chloride": 0.02 };
          const result = settle(before, REACTIONS);
          const label = `${reaction.id}, ${first} ${a}, ${second} ${b}`;
          expectConserved(before, result.after, label);
          expect(result.reaction, label).toBe(reaction.id);
          expect(result.formed[solid], label).toBe(Math.min(a, b));
          expect(result.limiting, label).toBe(b < a ? second : first);
          expect(result.after[result.limiting!], label).toBe(0);
          expect(result.after[b < a ? first : second], label).toBeCloseTo(Math.abs(a - b), 15);
          expect(result.after["sodium-chloride"], label).toBeCloseTo(0.02 + 2 * Math.min(a, b), 15);
        }
      }
    });
  }

  it("uses up both reactants exactly when the amounts match, and names the first", () => {
    const result = settle({ "calcium-chloride": 0.00075, "sodium-carbonate": 0.00075 }, REACTIONS);
    expect(result.after).toEqual({ "calcium-chloride": 0, "sodium-carbonate": 0, "calcium-carbonate": 0.00075, "sodium-chloride": 0.0015 });
    expect(result.limiting).toBe("calcium-chloride");
  });

  it("leaves the mixture alone when a reactant is missing or used up", () => {
    const mixtures: Amounts[] = [{ "calcium-chloride": 0.001 }, { "calcium-chloride": 0.001, "sodium-carbonate": 0 }, {}];
    for (const before of mixtures) {
      expect(settle(before, REACTIONS)).toEqual({ after: before, formed: {} });
    }
  });

  it("runs one reaction per call, and the next on the next call", () => {
    const before: Amounts = { "calcium-chloride": 0.002, "sodium-carbonate": 0.001, "sodium-sulfate": 0.0005, "barium-chloride": 0.003 };
    const once = settle(before, REACTIONS);
    expect(once.reaction).toBe("calcium-carbonate-precipitation");
    expect(once.after["barium-sulfate"]).toBeUndefined();
    const twice = settle(once.after, REACTIONS);
    expect(twice.reaction).toBe("barium-sulfate-precipitation");
    expect(twice.formed["barium-sulfate"]).toBe(0.0005);
    expectConserved(before, twice.after, "both reactions");
    expect(settle(twice.after, REACTIONS).reaction).toBeUndefined();
  });

  it("does not change the amounts it is given", () => {
    const before: Amounts = { "calcium-chloride": 0.002, "sodium-carbonate": 0.001 };
    settle(before, REACTIONS);
    expect(before).toEqual({ "calcium-chloride": 0.002, "sodium-carbonate": 0.001 });
  });

  it("refuses a negative or missing amount in a sentence", () => {
    expect(() => settle({ "calcium-chloride": -0.001, "sodium-carbonate": 0.001 }, REACTIONS))
      .toThrow("The amount of calcium-chloride must be a finite number of moles, zero or more.");
    expect(() => settle({ "sodium-carbonate": Number.NaN }, REACTIONS)).toThrow("sodium-carbonate");
  });
});

/**
 * Agreement with the runtime, which marks students today (`src/runtime/calculations.ts`, never edited here). Both
 * tests are between functions; no shipped experiment is involved.
 */
describe("agreement with the runtime's calcium carbonate", () => {
  it("has the runtime's molar masses for sodium carbonate, calcium chloride and calcium carbonate", () => {
    expect(substanceOf("sodium-carbonate")!.molarMassGPerMol).toBe(SODIUM_CARBONATE_MOLAR_MASS_G_MOL);
    expect(substanceOf("calcium-chloride")!.molarMassGPerMol).toBe(CALCIUM_CHLORIDE_MOLAR_MASS_G_MOL);
    expect(substanceOf("calcium-carbonate")!.molarMassGPerMol).toBe(CALCIUM_CARBONATE_MOLAR_MASS_G_MOL);
  });

  it("works out the same mass of calcium carbonate from the same two reactant masses", () => {
    // Grams of each reactant; every pair has each one limiting once, and 0.1 g of each is near exact amounts.
    const masses = [0.0105, 0.05, 0.1, 0.1047, 0.25, 0.5, 0.98765, 1, 1.5, 2, 3.1416, 5];
    for (const sodiumCarbonateG of masses) {
      for (const calciumChlorideG of masses) {
        const settled = settle({
          "sodium-carbonate": molesFromGrams("sodium-carbonate", sodiumCarbonateG),
          "calcium-chloride": molesFromGrams("calcium-chloride", calciumChlorideG),
        }, REACTIONS);
        // The runtime rounds its mass to five decimal places; the same rounding here.
        const worked = Number(gramsFromMoles("calcium-carbonate", settled.formed["calcium-carbonate"]).toFixed(5));
        expect(worked, `${sodiumCarbonateG} g Na2CO3, ${calciumChlorideG} g CaCl2`)
          .toBe(calculateCalciumCarbonateTheoreticalMassG(sodiumCarbonateG, calciumChlorideG));
      }
    }
  });
});

/**
 * Working out the mass of solid from amounts (step 6, Emil's yes of 2026-11-20 to the design in
 * `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`). The figures are the design's, worked by hand there.
 */
describe("working out the mass of solid", () => {
  const hardWater = reactionForming("calcium-carbonate")!;
  const sulfate = reactionForming("barium-sulfate")!;
  /** The precipitation part's own mass limits. */
  const limits = { min: 0.0001, max: 5 };

  it("finds the reaction forming each solid, and nothing for a substance that is not a solid product", () => {
    expect(hardWater.id).toBe(REACTIONS[0].id);
    expect(sulfate.id).toBe(REACTIONS[1].id);
    expect(reactionForming("sodium-chloride")).toBeUndefined();
    expect(reactionForming(undefined)).toBeUndefined();
  });

  it("labels the amounts for a teacher, with a default only where a source gives one", () => {
    expect(amountTexts(hardWater).map((text) => [text.label, text.unit, text.defaultValue])).toEqual([
      ["Hardness of the sample, as calcium carbonate", "mg/L", 375],
      ["Sodium carbonate concentration", "mol/L", 0.5],
      ["Sample volume", "mL", undefined],
    ]);
    expect(amountTexts(sulfate).map((text) => [text.label, text.defaultValue])).toEqual([
      ["Sulfate in the sample", 250],
      // Sourced since the fidelity review of S00-S20 (M12, 2026-11-27): general-chemistry gravimetric sulfate procedures.
      ["Barium chloride concentration", 0.1],
      ["Sample volume", undefined],
    ]);
    // Every default names its source in the reaction table.
    for (const reaction of [hardWater, sulfate]) {
      expect(REACTION_SOURCES[reaction.analysis!.sample.defaultSource]).toBeDefined();
      expect(REACTION_SOURCES[reaction.analysis!.sample.countedAsSource]).toBeDefined();
      const reagent = reaction.analysis!.reagent;
      if (reagent.defaultMolL !== undefined) expect(REACTION_SOURCES[reagent.defaultSource!]).toBeDefined();
      else expect(reagent.noDefault).toBeTruthy();
    }
  });

  it("rounds to the balance's 0.0001 g, with 0.00375 g going up, as toFixed(4) does not", () => {
    expect((0.00375).toFixed(4)).toBe("0.0037");
    expect(toBalance(0.00375)).toBe(0.0038);
    expect(toBalance(0.0074999999)).toBe(0.0075);
    expect(toBalance(0.01214)).toBe(0.0121);
  });

  it("gives the shipped hard-water mass at its defaults, and follows the sample volume", () => {
    const at = (sampleVolumeMl: number) => workOutSolidMass(hardWater, { sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl }, 20, limits);
    expect(at(20)).toEqual({ ok: true, massG: 0.0075 });
    expect(at(10)).toEqual({ ok: true, massG: 0.0038 });
    expect(at(25)).toEqual({ ok: true, massG: 0.0094 });
    // The reagent never runs out at these values: 3 mL of 0.50 mol/L is far more than the calcium in 25 mL.
    expect(workOutSolidMass(hardWater, { sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl: 25 }, 3, limits)).toEqual({ ok: true, massG: 0.0094 });
  });

  it("gives milestone B's 0.0121 g of barium sulfate at 250 mg/L sulfate in 20 mL", () => {
    expect(workOutSolidMass(sulfate, { sampleMgL: 250, reagentMolL: 0.1, sampleVolumeMl: 20 }, 20, limits)).toEqual({ ok: true, massG: 0.0121 });
  });

  it("refuses in a sentence: an amount missing or not above zero, the reagent running out, a mass outside its limits", () => {
    const refusal = (result: ReturnType<typeof workOutSolidMass>) => (result.ok ? "worked out" : result.reason);
    expect(refusal(workOutSolidMass(sulfate, { sampleMgL: 250, sampleVolumeMl: 20 }, 20, limits))).toBe("Barium chloride concentration needs a value.");
    expect(refusal(workOutSolidMass(hardWater, { sampleMgL: 0, reagentMolL: 0.5, sampleVolumeMl: 20 }, 20, limits)))
      .toBe("Hardness of the sample, as calcium carbonate must be more than zero.");
    expect(refusal(workOutSolidMass(hardWater, { sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl: 20 }, 0, limits))).toBe("The reagent added must be more than zero.");
    // 10,000 mg/L as calcium carbonate in 20 mL is 0.0020 mol of calcium; 3 mL of 0.50 mol/L is 0.0015 mol.
    expect(refusal(workOutSolidMass(hardWater, { sampleMgL: 10000, reagentMolL: 0.5, sampleVolumeMl: 20 }, 3, limits)))
      .toMatch(/^With these amounts the sodium carbonate runs out before all the calcium has formed a solid, so the drop test would show new cloudiness\./);
    expect(refusal(workOutSolidMass(hardWater, { sampleMgL: 1, reagentMolL: 0.5, sampleVolumeMl: 5 }, 20, limits)))
      .toBe("These amounts give 0 g of calcium carbonate, but the precipitate's mass must be from 0.0001 to 5 g.");
  });
});

describe("the KHP neutralization and magnesium in acid (S24-build-2)", () => {
  it("uses each up one to one, or one magnesium to two hydrogen chloride, and conserves every element", () => {
    const khp = settle({ "potassium-hydrogen-phthalate": 0.0025002, "sodium-hydroxide": 0.0030 }, REACTIONS);
    expect(khp.reaction).toBe("khp-neutralization");
    expect(khp.limiting).toBe("potassium-hydrogen-phthalate");
    expect(khp.formed).toEqual({ "potassium-sodium-phthalate": 0.0025002, water: 0.0025002 });
    expectConserved({ "potassium-hydrogen-phthalate": 0.0025002, "sodium-hydroxide": 0.0030 }, khp.after, "khp");

    const magnesium = molesFromGrams("magnesium", 0.04);
    const before = { magnesium, "hydrogen-chloride": 0.05 };
    const gas = settle(before, REACTIONS);
    expect(gas.reaction).toBe("magnesium-hydrochloric-acid");
    expect(gas.limiting).toBe("magnesium");
    expect(gas.formed.hydrogen).toBe(magnesium);
    expect(gas.after["hydrogen-chloride"]).toBeCloseTo(0.05 - 2 * magnesium, 15);
    expectConserved(before, gas.after, "magnesium");
  });

  it("gives the molar masses the experiments' formulas use", () => {
    expect(substanceOf("potassium-hydrogen-phthalate")!.molarMassGPerMol.toFixed(2)).toBe("204.22");
    expect(substanceOf("magnesium")!.molarMassGPerMol).toBe(24.305);
    // Acetic Acid in Vinegar's 60.05 g/mol, which had no source in the repository before hydrogen was added.
    expect(substanceOf("acetic-acid")!.molarMassGPerMol.toFixed(2)).toBe("60.05");
  });
});

describe("heating a hydrate and sodium hydrogen carbonate (S24-build-3)", () => {
  it("leaves five waters per copper(II) sulfate, or one sodium carbonate per two sodium hydrogen carbonate, and conserves every element", () => {
    const hydrate = molesFromGrams("copper-sulfate-pentahydrate", 2);
    const dried = settle({ "copper-sulfate-pentahydrate": hydrate }, REACTIONS);
    expect(dried.reaction).toBe("copper-sulfate-pentahydrate-dehydration");
    expect(dried.formed["copper-sulfate"]).toBe(hydrate);
    expect(dried.formed.water).toBe(5 * hydrate);
    expectConserved({ "copper-sulfate-pentahydrate": hydrate }, dried.after, "hydrate");

    const soda = molesFromGrams("sodium-hydrogen-carbonate", 2);
    const heated = settle({ "sodium-hydrogen-carbonate": soda }, REACTIONS);
    expect(heated.reaction).toBe("sodium-hydrogen-carbonate-decomposition");
    expect(heated.formed["sodium-carbonate"]).toBe(soda / 2);
    expectConserved({ "sodium-hydrogen-carbonate": soda }, heated.after, "sodium hydrogen carbonate");
  });

  it("gives the masses left that the two experiments' setups use, and the runtime's molar masses", () => {
    expect(toBalance(gramsFromMoles("copper-sulfate", molesFromGrams("copper-sulfate-pentahydrate", 2)))).toBe(1.2785);
    expect(toBalance(gramsFromMoles("sodium-carbonate", molesFromGrams("sodium-hydrogen-carbonate", 2) / 2))).toBe(1.2617);
    expect(substanceOf("copper-sulfate")!.molarMassGPerMol.toFixed(2)).toBe("159.61");
    expect(substanceOf("sodium-hydrogen-carbonate")!.molarMassGPerMol).toBe(SODIUM_BICARBONATE_MOLAR_MASS_G_MOL);
    expect(substanceOf("water")!.molarMassGPerMol).toBe(WATER_MOLAR_MASS_G_MOL);
    // The step text's molar masses for the two wrong candidates' products.
    expect(substanceOf("sodium-hydroxide")!.molarMassGPerMol.toFixed(3)).toBe("39.997");
    expect(substanceOf("sodium-oxide")!.molarMassGPerMol.toFixed(3)).toBe("61.979");
  });
});
