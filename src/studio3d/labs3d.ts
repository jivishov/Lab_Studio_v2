import { loadBundledTechnique } from "../data/loadBundledTechniques";
import { isCompositionSource } from "../domain/compositionValidation";
import type { LabCompositionSourceDefinition, LabDefinition, TechniqueDefinition } from "../domain/types";
import { validateBundledLabSource } from "../domain/validation";
import { buildExperiment } from "./experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart } from "./experiment/catalogue";
import { checkedTechnique } from "./experiment/checkedTechnique";
import { specialisedTechniques } from "./experiment/compose";
import { documentShapeProblems, type ExperimentDocument } from "./experiment/document";
import type { Lab3DPartLabel } from "./experiment/types";
import type { Lab3DSummary } from "./labs3dSetup";

export type { Lab3DSummary } from "./labs3dSetup";
export type { Lab3DPartLabel } from "./experiment/types";
export { authoredLabView, fillStepText, inRunOrder, labPartLabels } from "./experiment/repairs";

/**
 * The 3D experiments (D8, decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0 design" §3), as
 * `practice.ts` is for the practice versions.
 *
 * A 3D lab in `public/labs-3d/` composes twins (the practice versions' composable copies, and twins with no
 * practice version) and Pack 1 originals from `public/techniques/`. It compiles through the bundled loader's own
 * seam, `compileBundledLabCompositionWithPolicy`, with a resolver that makes a technique the parts library names
 * (`public/techniques-3d/catalogue.json`, stage S05) from its part, a part the experiment's document specialises
 * with the teacher's choices from that document (stage S12), and takes anything else from the bundled catalogue.
 * The 2D labs are not read.
 */

export interface Loaded3DLab {
  summary: Lab3DSummary;
  /** The compiled lab Player3D plays. */
  lab: LabDefinition;
  /**
   * The compiled lab with each action's parameters as its technique authored them, before configuration:
   * a compiled lab keeps no `{{config.*}}`, so this is what tells the provenance chips a teacher's value (§6).
   */
  authored: LabDefinition;
  /** Each compiled node's part. */
  parts: Map<string, Lab3DPartLabel>;
}

const publicPath = (folder: string, file: string): string => {
  const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}${folder}/${file}`;
};

const fetchJson = async (folder: string, file: string): Promise<unknown> => {
  const response = await fetch(publicPath(folder, file));
  if (!response.ok) throw new Error(`Unable to load ${publicPath(folder, file)}: ${response.status}`);
  return response.json();
};

/** A list that cannot be read rejects and is not kept, so the next call asks for it again. */
const cachedList = <T>(load: () => Promise<T>): (() => Promise<T>) => {
  let cached: Promise<T> | undefined;
  return () => {
    cached ??= load().catch((error: unknown) => {
      cached = undefined;
      throw error;
    });
    return cached;
  };
};

const isSummary = (entry: unknown): entry is Lab3DSummary => {
  const e = entry as Partial<Lab3DSummary> | null;
  return Boolean(e && typeof e.id === "string" && typeof e.title === "string" && typeof e.file === "string"
    && Array.isArray(e.parts) && Array.isArray(e.setup) && Array.isArray(e.rules));
};

/** The 3D labs, in the order the switcher's Experiments group shows them. */
export const loadLab3DSummaries = cachedList(async () => {
  const entries = await fetchJson("labs-3d", "index.json");
  return Array.isArray(entries) ? entries.filter(isSummary).map((e) => ({ ...e, description: e.description ?? "" })) : [];
});

/**
 * The 2D labs' ids, read once from the 2D lab list (`public/labs/index.json`). Only the list is read, never the 2D
 * player (plan D3).
 */
const load2DLabIds = cachedList(async () => {
  const entries = await fetchJson("labs", "index.json");
  return new Set(Array.isArray(entries)
    ? entries.map((entry) => (entry as { id?: unknown } | null)?.id).filter((id): id is string => typeof id === "string")
    : []);
});

/**
 * Whether the 2D player has a lab with this id, so that "Open the 2D version" leads somewhere. Most experiments
 * shipped since S12 have no 2D lab of their own id (growth plan, S21, 2026-12-14). A list that cannot be read
 * counts as no.
 */
export const has2DLab = async (id: string): Promise<boolean> =>
  (await load2DLabIds().catch(() => new Set<string>())).has(id);

/** The parts library, read once; a library that cannot be read is not kept, so the next call asks again. */
export const load3DCatalogue = cachedList(() => loadCatalogue(fetchJson));

/**
 * A 3D lab's experiment document (`public/labs-3d/documents/<id>.json`, written by the practice3d script), which the
 * Studio opens as an example to build on (S09), and from which the player makes the parts it specialises (S12). A
 * file that cannot be read as a document throws its problems.
 */
export const load3DExampleDocument = async (id: string): Promise<ExperimentDocument> => {
  const raw = await fetchJson("labs-3d/documents", `${id}.json`);
  const problems = documentShapeProblems(raw);
  if (problems.length) throw new Error(problems.join(" "));
  return raw as ExperimentDocument;
};

/** The load kept under its key; one that fails is forgotten, so the next call asks again. */
const remembered = <T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> => {
  const kept = cache.get(key);
  if (kept) return kept;
  const loading = load();
  cache.set(key, loading);
  loading.catch(() => { if (cache.get(key) === loading) cache.delete(key); });
  return loading;
};

const resolvedCache = new Map<string, Promise<TechniqueDefinition>>();

/**
 * A technique the library names, made from its part and checked under the file it ships as (`resolvePart` gives
 * exactly that file's content).
 */
const resolveFromCatalogue = (id: string, file: string): Promise<TechniqueDefinition> => remembered(resolvedCache, id, async () =>
  checkedTechnique(await resolvePart(await load3DCatalogue(), id, {}), `public/techniques-3d/${file}`, id));

const specialisedCache = new Map<string, Promise<Map<string, TechniqueDefinition>>>();

/**
 * The parts a shipped experiment's document specialises with the teacher's choices (`specialisedTechniques`), each
 * checked under the document's file. "Determine Sulfate in Water" (stage S12) is the first shipped experiment with
 * any; before it, the student route could not open one.
 */
const specialisedParts = (labId: string): Promise<Map<string, TechniqueDefinition>> => remembered(specialisedCache, labId, async () => {
  const made = await specialisedTechniques(await load3DExampleDocument(labId), await load3DCatalogue());
  const checked = new Map<string, TechniqueDefinition>();
  for (const [id, technique] of made) checked.set(id, await checkedTechnique(technique, `public/labs-3d/documents/${labId}.json`));
  return checked;
});

/**
 * The 3D resolver: a technique the parts library names (a part's default or a preset, by technique id) made from
 * its part, anything else from `techniques/`. A part's own id ("transfer") is not a technique id, so a Pack 1
 * original of the same name still comes from `techniques/`.
 */
export const resolve3DTechnique = async (id: string): Promise<TechniqueDefinition> => {
  const named = catalogueTechnique(await load3DCatalogue(), id);
  return named ? resolveFromCatalogue(id, named.file) : loadBundledTechnique(id);
};

/**
 * A shipped experiment's resolver: a technique the parts library names, else one its document specialises, else
 * one from `techniques/`. The document is read only when the library does not name a technique.
 */
export const lab3DResolver = (labId: string) => async (id: string): Promise<TechniqueDefinition> => {
  if (catalogueTechnique(await load3DCatalogue(), id)) return resolve3DTechnique(id);
  return (await specialisedParts(labId)).get(id) ?? loadBundledTechnique(id);
};

export const lab3DSummary = async (id: string): Promise<Lab3DSummary | undefined> =>
  (await loadLab3DSummaries()).find((entry) => entry.id === id);

/** The source as written, with the defaults the setup page offers. */
export const loadLab3DSource = async (summary: Lab3DSummary): Promise<LabCompositionSourceDefinition> => {
  const raw = await fetchJson("labs-3d", summary.file);
  const validation = validateBundledLabSource(raw);
  if (!validation.ok || !validation.value) throw new Error(validation.errors.join("\n"));
  if (validation.value.id !== summary.id) throw new Error(`3D lab id "${validation.value.id}" does not match its list id "${summary.id}".`);
  if (!isCompositionSource(validation.value)) throw new Error(`3D lab "${summary.id}" composes no techniques.`);
  return validation.value;
};

/**
 * A 3D lab with the teacher's values (the setup page's strings, checked by `parseLab3DValues`): the values go
 * into a copy of the source, which compiles with the policy checked on the source as written. The building is
 * `buildExperiment`'s bundled way in (`experiment/build.ts`); this fetches the source and throws the build's
 * first error in the words it was raised with.
 */
export const loadLab3D = async (summary: Lab3DSummary, values: Record<string, string>): Promise<Loaded3DLab> => {
  const source = await loadLab3DSource(summary);
  const result = await buildExperiment({
    source,
    summary,
    values,
    resolveTechnique: lab3DResolver(summary.id),
    authority: "bundled",
    artifact: `public/labs-3d/${summary.file}`,
  });
  if (!result.ok) {
    throw new Error(result.diagnostics.find((diagnostic) => diagnostic.severity === "error")?.message ?? `3D lab "${summary.id}" did not build.`);
  }
  const { lab, authored, parts } = result.built;
  return { summary, lab, authored, parts };
};
