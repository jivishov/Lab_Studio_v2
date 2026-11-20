import { describe, expect, it } from "vitest";
import { ATOMIC_MASS_SOURCES, ELEMENTS, SUBSTANCES, molarMassFromElements } from "../chemistry/tables";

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
