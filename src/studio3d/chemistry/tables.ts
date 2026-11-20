import atomicMassesJson from "./atomicMasses.json";
import substancesJson from "./substances.json";

/**
 * The chemistry tables (composable 3D plan, stage S17, 2026-11-20): a small, sourced table of atomic masses and of
 * the substances the two precipitations need. Nothing in the runtime reads them; `src/runtime/calculations.ts`
 * keeps its own constants, and `chemistry.test.ts` checks the two agree.
 *
 * Every number carries its source beside it in the JSON. A molar mass is stored, not worked out on load, so the
 * stored figure is the one a reader sees and the test proves it follows from the element counts.
 */

export interface AtomicMassSource {
  title: string;
  citation: string;
  url: string;
  why: string;
}

export interface Element {
  symbol: string;
  name: string;
  /** g/mol. */
  atomicMass: number;
  /** The value exactly as the source prints it, with its uncertainty in brackets. */
  printed: string;
  /** A key of `ATOMIC_MASS_SOURCES`. */
  source: string;
}

export interface Substance {
  id: string;
  name: string;
  formula: string;
  /** For an ion; absent for a neutral compound. */
  charge?: number;
  /** Element symbol to the number of atoms in one formula unit. */
  elements: Record<string, number>;
  /** Given to four decimal places, as the runtime's own molar masses are. */
  molarMassGPerMol: number;
  source: string;
}

export const ATOMIC_MASS_SOURCES: Readonly<Record<string, AtomicMassSource>> = atomicMassesJson.sources;
export const ELEMENTS: readonly Element[] = atomicMassesJson.elements;
// TypeScript reads each JSON element count as its own object type, so the list is typed here, as the repository
// types its other JSON tables; chemistry.test.ts checks the shape.
export const SUBSTANCES = (substancesJson as unknown as { substances: Substance[] }).substances as readonly Substance[];

const elementsBySymbol = new Map(ELEMENTS.map((element) => [element.symbol, element]));
const substancesById = new Map(SUBSTANCES.map((substance) => [substance.id, substance]));

export const elementOf = (symbol: string): Element | undefined => elementsBySymbol.get(symbol);
export const substanceOf = (id: string): Substance | undefined => substancesById.get(id);

/** The molar mass that follows from a formula's element counts, unrounded. Refuses an element the table lacks. */
export const molarMassFromElements = (elements: Record<string, number>): number =>
  Object.entries(elements).reduce((sum, [symbol, count]) => {
    const element = elementOf(symbol);
    if (!element) throw new Error(`The atomic mass table has no ${symbol}.`);
    return sum + element.atomicMass * count;
  }, 0);
