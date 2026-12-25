import { loadBundledTechnique, loadBundledTechniqueSummaries } from "../data/loadBundledTechniques";
import { assessBundledTechniqueCatalogPolicy } from "../data/bundledCatalogPolicyBoundary";
import type { TechniqueDefinition } from "../domain/types";
import { validateTechniqueDefinition } from "../domain/validation";
import { packNumber } from "./packs";
import { HELD_FROM_3D, PLAYED_AS_EXPERIMENT_3D, STANDS_IN_3D } from "./standIns";

/**
 * The 3D practice versions (Pack 2 decision 1A, 2026-10-05; `proposals/PACK2_ATOMIZATION.md`).
 *
 * Pack 2's techniques are composed into 2D labs and do not play alone, so each gets a 3D practice
 * version with its own id, steps, starting bench and teacher settings. They are listed in
 * `public/techniques-3d/index.json` (written by `scripts/practice3d/build.mjs`), never in
 * `public/techniques/index.json`: the 2D catalogue, its order (which counts Pack 1) and the three 2D
 * labs stay as they are. They are checked exactly as a bundled technique is: validation, then the
 * bundled catalogue policy.
 */
export interface PracticeSummary {
  id: string;
  title: string;
  description: string;
  file: string;
  pack: number;
  /** The lab-bound original this practices. Its 2D route names the labs that compose it. */
  basedOn: string;
}

export interface Simulation3D {
  id: string;
  title: string;
  description: string;
  pack: number;
}

const publicPath = (file: string): string => {
  const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}techniques-3d/${file}`;
};

const fetchJson = async (file: string): Promise<unknown> => {
  const response = await fetch(publicPath(file));
  if (!response.ok) throw new Error(`Unable to load ${publicPath(file)}: ${response.status}`);
  return response.json();
};

const isSummary = (entry: unknown): entry is PracticeSummary => {
  const e = entry as Partial<PracticeSummary> | null;
  return Boolean(e && typeof e.id === "string" && typeof e.title === "string" && typeof e.file === "string"
    && typeof e.pack === "number" && typeof e.basedOn === "string");
};

let summaries: Promise<PracticeSummary[]> | undefined;
const practiceCache = new Map<string, Promise<TechniqueDefinition>>();

/**
 * The practice list, in the order it is shown. A list that cannot be read rejects, and is not kept, so
 * the next call (a reload of the route, the switcher opened again) asks for it again.
 */
export const loadPracticeSummaries = (): Promise<PracticeSummary[]> => {
  summaries ??= fetchJson("index.json").then(
    (entries) => (Array.isArray(entries) ? entries.filter(isSummary).map((e) => ({ ...e, description: e.description ?? "" })) : []),
    (error: unknown) => {
      summaries = undefined;
      throw error;
    },
  );
  return summaries;
};

const loadPracticeTechnique = (summary: PracticeSummary): Promise<TechniqueDefinition> => {
  const cached = practiceCache.get(summary.id);
  if (cached) return cached;
  const load = (async () => {
    const raw = await fetchJson(summary.file);
    const validation = validateTechniqueDefinition(raw);
    if (!validation.ok || !validation.value) throw new Error(validation.errors.join("\n"));
    if (validation.value.id !== summary.id) throw new Error(`Practice technique id "${validation.value.id}" does not match its list id "${summary.id}".`);
    await assessBundledTechniqueCatalogPolicy("public-bundle", `public/techniques-3d/${summary.file}`, validation.value);
    return validation.value;
  })();
  practiceCache.set(summary.id, load);
  // A load that failed is not kept: the next try fetches it again.
  load.catch(() => { if (practiceCache.get(summary.id) === load) practiceCache.delete(summary.id); });
  return load;
};

/** The practice version that plays in place of a 2D technique (`standIns.ts`), else the id itself. */
const playedAs = (id: string): string => STANDS_IN_3D[id] ?? id;

/** Whether an id is in the 2D catalogue (`public/techniques/index.json`); false when it cannot be read. */
const inCatalogue = async (id: string): Promise<boolean> =>
  (await loadBundledTechniqueSummaries().catch(() => [])).some((summary) => summary.id === id);

/**
 * A technique for the 3D routes: a practice version by its id, else the bundled technique. Without the
 * practice list only a catalogue technique can be told apart, so anything else is reported unavailable.
 * A 2D technique with a 3D version standing in for it opens that version, and one held from 3D gives its
 * reason; neither reads the 2D file (`standIns.ts`, Emil's answers of 2026-12-15, item 3). One whose 3D experiment
 * plays in its place is no technique on the 3D side: its route opens the experiment (`routes3d.ts`), and here it is
 * refused with where to find it, without reading the 2D file (2026-12-25).
 */
export const load3DTechnique = async (id: string): Promise<TechniqueDefinition> => {
  const held = HELD_FROM_3D[id];
  if (held) throw new Error(held);
  const experiment = PLAYED_AS_EXPERIMENT_3D[id];
  if (experiment) throw new Error(`This technique plays in 3D as an experiment of its own: open #/3d/play/${experiment}.`);
  const list = await loadPracticeSummaries().catch(() => undefined);
  const practice = list?.find((entry) => entry.id === playedAs(id));
  if (practice) return loadPracticeTechnique(practice);
  if (playedAs(id) !== id || (!list && !(await inCatalogue(id)))) throw new Error("The list of 3D practice techniques could not be loaded. Reload the page to try again.");
  return loadBundledTechnique(id);
};

/**
 * The practice summary for an id, if it is one, or for the 3D version standing in for a 2D technique;
 * rejects when the practice list cannot be read.
 */
export const practiceSummary = async (id: string): Promise<PracticeSummary | undefined> =>
  (await loadPracticeSummaries()).find((entry) => entry.id === playedAs(id));

/**
 * The 2D technique that plays the same steps, or undefined when there is none to offer. A practice version
 * is never sent to the 2D player, which does not list it: its fallback is the lab-bound original it is
 * based on (whose 2D page names the labs that play it). While that cannot be known (the practice list
 * failed), only a catalogue technique has one.
 */
export const fallback2DTechniqueId = async (id: string): Promise<string | undefined> => {
  const list = await loadPracticeSummaries().catch(() => undefined);
  const practice = list?.find((entry) => entry.id === playedAs(id));
  if (practice) return practice.basedOn;
  return (await inCatalogue(id)) ? id : undefined;
};

/**
 * The 3D simulations a learner can move between, in packs: Pack 1 is the 2D catalogue's first five
 * (catalogue order, Q4); later packs are the practice versions, in their list's order.
 */
export const loadSimulations3D = async (): Promise<Simulation3D[]> => {
  // Without the practice list, Pack 1 is still listed.
  const [catalogue, practice] = await Promise.all([loadBundledTechniqueSummaries(), loadPracticeSummaries().catch(() => [])]);
  const ids = catalogue.map((summary) => summary.id);
  return [
    ...catalogue.filter((summary) => packNumber(ids, summary.id) === 1)
      .map((summary) => ({ id: summary.id, title: summary.title, description: summary.description ?? "", pack: 1 })),
    ...practice.map((entry) => ({ id: entry.id, title: entry.title, description: entry.description, pack: entry.pack })),
  ];
};

/** The pack a 3D simulation belongs to: a practice version's own, else the catalogue's (Pack 1). */
export const pack3D = async (id: string): Promise<number | undefined> => {
  const practice = await practiceSummary(id).catch(() => undefined);
  if (practice) return practice.pack;
  const catalogue = await loadBundledTechniqueSummaries();
  return packNumber(catalogue.map((summary) => summary.id), id);
};
