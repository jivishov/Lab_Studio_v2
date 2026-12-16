import atomicMassesJson from "./atomicMasses.json";
import reactionsJson from "./reactions.json";
import substancesJson from "./substances.json";

/**
 * The chemistry tables (composable 3D plan, stage S17, 2026-11-20): a small, sourced table of atomic masses, of
 * the substances the two precipitations need, and of the two reactions. Nothing in the runtime reads them; `src/runtime/calculations.ts`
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

/** "liquid" is a pure liquid that is not dissolved in anything: the water a neutralization makes (S24-build-2). */
export type SubstanceState = "dissolved" | "solid" | "gas" | "liquid";

export interface ReactionTerm {
  /** A substance id from `SUBSTANCES`. */
  substance: string;
  /** Whole-number coefficient in the balanced equation. */
  coefficient: number;
  state: SubstanceState;
}

export interface ReactionSource {
  citation: string;
  url: string;
  /** What the source says that the reaction rests on, in a sentence. */
  says: string;
}

/** What a water sample supplies to a reaction, for working out the mass of solid from amounts (S17, step 6). */
export interface ReactionSample {
  /** The reactant the sample's tested substance is taken to be (the reaction's `modelNote` says why). */
  reactant: string;
  /** What its amount in mg/L is counted as: hardness as calcium carbonate, sulfate as the sulfate ion. */
  countedAs: string;
  /** A key of `REACTION_SOURCES`. */
  countedAsSource: string;
  /** The tested substance in a word, as a sentence uses it: "calcium". */
  tested: string;
  /** The amount's label on the teacher's page. */
  label: string;
  defaultMgL: number;
  /** A key of `REACTION_SOURCES`. */
  defaultSource: string;
}

/** What the reagent solution supplies. A strength without a source is left out, and `noDefault` says why. */
export interface ReactionReagent {
  reactant: string;
  label: string;
  defaultMolL?: number;
  /** A key of `REACTION_SOURCES`, beside `defaultMolL`. */
  defaultSource?: string;
  noDefault?: string;
}

export interface ReactionAnalysis {
  sample: ReactionSample;
  reagent: ReactionReagent;
}

export interface Reaction {
  id: string;
  name: string;
  reactants: ReactionTerm[];
  products: ReactionTerm[];
  /** The ions that take no part and stay dissolved. */
  spectators: string;
  /** A condition the real procedure needs, in plain words; absent when there is none. */
  condition?: string;
  /** What the model takes for granted about the sample. */
  modelNote?: string;
  /** How a sample and a reagent meet the reaction, for working out the mass of solid (`workedOut.ts`). */
  analysis?: ReactionAnalysis;
  /** Keys of `REACTION_SOURCES`: where the equation comes from, and where the solid and dissolved states come from. */
  equationSource: string;
  statesSource: string;
}

export const ATOMIC_MASS_SOURCES: Readonly<Record<string, AtomicMassSource>> = atomicMassesJson.sources;
export const ELEMENTS: readonly Element[] = atomicMassesJson.elements;
// TypeScript reads each JSON element count as its own object type, so the list is typed here, as the repository
// types its other JSON tables; chemistry.test.ts checks the shape.
export const SUBSTANCES = (substancesJson as unknown as { substances: Substance[] }).substances as readonly Substance[];
export const REACTION_SOURCES: Readonly<Record<string, ReactionSource>> = reactionsJson.sources;
export const REACTIONS = (reactionsJson as unknown as { reactions: Reaction[] }).reactions as readonly Reaction[];

const elementsBySymbol = new Map(ELEMENTS.map((element) => [element.symbol, element]));
const substancesById = new Map(SUBSTANCES.map((substance) => [substance.id, substance]));

export const elementOf = (symbol: string): Element | undefined => elementsBySymbol.get(symbol);
export const substanceOf = (id: string): Substance | undefined => substancesById.get(id);

const molarMassOf = (id: string): number => {
  const substance = substanceOf(id);
  if (!substance) throw new Error(`The substance table has no ${id}.`);
  return substance.molarMassGPerMol;
};

/** Moles in a mass of a substance, by the table's molar mass. */
export const molesFromGrams = (id: string, grams: number): number => grams / molarMassOf(id);

/** The mass of an amount of a substance, by the table's molar mass. */
export const gramsFromMoles = (id: string, moles: number): number => moles * molarMassOf(id);

/** The molar mass that follows from a formula's element counts, unrounded. Refuses an element the table lacks. */
export const molarMassFromElements = (elements: Record<string, number>): number =>
  Object.entries(elements).reduce((sum, [symbol, count]) => {
    const element = elementOf(symbol);
    if (!element) throw new Error(`The atomic mass table has no ${symbol}.`);
    return sum + element.atomicMass * count;
  }, 0);
