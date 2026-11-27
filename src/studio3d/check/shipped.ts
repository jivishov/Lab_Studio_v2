import type { LabCompositionSourceDefinition, TechniqueDefinition } from "../../domain/types";
import { buildExperiment, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue, type CataloguePart, type PublicReader } from "../experiment/catalogue";
import { checkedTechnique } from "../experiment/checkedTechnique";
import { specialisedTechniques } from "../experiment/compose";
import { needLandingProblems } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import type { PartNeed } from "../experiment/partSheet";
import { asComposable, capacityProblems } from "../experiment/specialise";
import type { Lab3DSummary } from "../labs3dSetup";
import { checkExperiment, formatVerdict, type ExperimentVerdict, type Finding } from "./checkExperiment";
import { checkPart, type PartVerdict } from "./checkPart";

/**
 * The shipped 3D experiments and parts, judged (stage S03, 2026-11-10): what `npm run c3d:check` prints and what
 * `acceptance.test.ts` asserts, from one place. Files come through `read`, so the command reads them from disk
 * and nothing here touches a browser or file API.
 */

/** Answers by experiment id, each by compiled action id. */
export type AnswersByExperiment = Record<string, Record<string, string | number>>;

export interface JudgedSubject {
  /** `Water Hardness (hard-water-demo)`. */
  name: string;
  /** A part's verdict also says how its two copies played. */
  verdict: PartVerdict;
}

interface Shipped {
  summaries: Lab3DSummary[];
  catalogue: Catalogue;
  /** The resolver for one experiment. */
  resolverFor: (labId: string) => (id: string) => Promise<TechniqueDefinition>;
  read: PublicReader;
}

/**
 * The experiment list, the parts library and a resolver per experiment: a technique the library names, made from
 * its part; else one the experiment's document specialises (`specialisedTechniques`, read only when needed); else
 * one from `techniques/`. That is how `loadLab3D` in `labs3d.ts` finds them, and each is checked as it checks them
 * (`checkedTechnique`: validation, the id, the bundled catalogue policy under the file it ships in); the bundled
 * build below applies the policy to the experiment.
 */
const shipped = async (read: PublicReader): Promise<Shipped> => {
  const summaries = (await read("labs-3d", "index.json")) as Lab3DSummary[];
  const catalogue = await loadCatalogue(read);
  const resolverFor = (labId: string) => {
    let specialised: Promise<Map<string, TechniqueDefinition>> | undefined;
    return async (id: string): Promise<TechniqueDefinition> => {
      const named = catalogueTechnique(catalogue, id);
      if (named) return checkedTechnique(await resolvePart(catalogue, id, {}), `public/techniques-3d/${named.file}`, id);
      specialised ??= read("labs-3d/documents", `${labId}.json`).then(async (document) => {
        const checked = new Map<string, TechniqueDefinition>();
        for (const [made, technique] of await specialisedTechniques(document as ExperimentDocument, catalogue)) {
          checked.set(made, await checkedTechnique(technique, `public/labs-3d/documents/${labId}.json`));
        }
        return checked;
      });
      const own = (await specialised).get(id);
      return own ?? checkedTechnique((await read("techniques", `${id}.json`)) as TechniqueDefinition, `public/techniques/${id}.json`, id);
    };
  };
  return { summaries, catalogue, resolverFor, read };
};

/** A shipped experiment with the values its setup page offers first, built the way `loadLab3D` builds it. */
const buildShipped = async (content: Shipped, summary: Lab3DSummary): Promise<BuildResult> =>
  buildExperiment({
    source: (await content.read("labs-3d", summary.file)) as LabCompositionSourceDefinition,
    summary,
    values: Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)])),
    resolveTechnique: content.resolverFor(summary.id),
    authority: "bundled",
    artifact: `public/labs-3d/${summary.file}`,
  });

/** One shipped experiment by id, built as `loadLab3D` builds it with its setup page's first values. */
export const buildShippedExperiment = async (read: PublicReader, id: string): Promise<BuildResult> => {
  const content = await shipped(read);
  const summary = content.summaries.find((entry) => entry.id === id);
  return summary ? buildShipped(content, summary) : { ok: false, diagnostics: [{ severity: "error", message: `There is no shipped experiment "${id}".` }] };
};

const notBuilt = (result: Extract<BuildResult, { ok: false }>): ExperimentVerdict => ({
  completes: false,
  steps: 0,
  findings: result.diagnostics
    .filter((diagnostic) => diagnostic.severity === "error")
    .map((diagnostic): Finding => ({
      severity: "error", kind: "no-build", message: diagnostic.message,
      ...(diagnostic.instanceId ? { instanceId: diagnostic.instanceId } : {}),
      ...(diagnostic.nodeId ? { nodeId: diagnostic.nodeId } : {}),
    })),
});

/**
 * The free-text answers each shipped experiment's document holds (`modelAnswers`, since S07), by experiment id: what
 * `c3d:check` gives the automatic player. An experiment that asks for no free text has none. The tests read the same
 * answers through `__tests__/support/modelAnswers.ts`, synchronously.
 */
export const shippedModelAnswers = async (read: PublicReader): Promise<AnswersByExperiment> => {
  const summaries = (await read("labs-3d", "index.json")) as Lab3DSummary[];
  const entries = await Promise.all(summaries.map(async ({ id }) =>
    [id, ((await read("labs-3d/documents", `${id}.json`)) as Pick<ExperimentDocument, "modelAnswers">).modelAnswers ?? {}] as const));
  return Object.fromEntries(entries);
};

/** Each shipped experiment, in the order the switcher lists them. */
export const judgeExperiments =async (read: PublicReader, answers: AnswersByExperiment = {}): Promise<JudgedSubject[]> => {
  const content = await shipped(read);
  const judged: JudgedSubject[] = [];
  for (const summary of content.summaries) {
    const result = await buildShipped(content, summary);
    judged.push({
      name: `${summary.title} (${summary.id})`,
      verdict: result.ok ? checkExperiment(result.built, { answers: answers[summary.id] }) : notBuilt(result),
    });
  }
  return judged;
};

/**
 * Answers by the part's own action ids: the first shipped experiment that composes one of `techniqueIds` gives
 * them, for the steps of that part. A preset keeps the part's action ids, so one set serves the part and its presets.
 */
const partAnswers = (content: Shipped, techniqueIds: string[], answers: AnswersByExperiment): Record<string, string | number> => {
  for (const summary of content.summaries) {
    const instanceId = summary.parts.find((entry) => techniqueIds.includes(entry.techniqueId ?? ""))?.instanceId;
    if (!instanceId) continue;
    return Object.fromEntries(Object.entries(answers[summary.id] ?? {})
      .filter(([actionId]) => actionId.startsWith(`${instanceId}--`))
      .map(([actionId, answer]) => [actionId.slice(instanceId.length + 2), answer]));
  }
  return {};
};

/** One job done by another kind than the part's own: `undefined` is the part as it is. */
interface KindChoice { itemId: string; kind: string }

/**
 * Each part in the parts library, in its order (stage S05, 2026-11-10).
 *
 * A generic part is judged from its own defaults (its settings and needs), once as it is and once for each other
 * kind each job allows, one job at a time. Its default is a practice version, which plays alone; it is judged in
 * the form experiments compose (`asComposable`: the same steps and bench, marked composable), stand-ins and all.
 * A need its stand-in step records alone gets a name of its own in each copy. A preset that experiments compose is not judged here: it starts from what the part before it hands on and
 * reads that part's results, so `judgeExperiments` judges it where it is composed. A part that is not generic yet
 * offers no choices; each preset of it that experiments compose is judged from that file's own defaults, as in S03.
 */
/** Each result a part reads that the compiler would rename, so that no connection can reach it (S08): a fault in the part. */
const unreadableNeeds = (technique: TechniqueDefinition, needs: readonly PartNeed[]): Finding[] =>
  needs.flatMap((need) => needLandingProblems(technique, need.slot, need.standIn)
    .map((message): Finding => ({ severity: "error", kind: "unreadable-need", message })));

export const judgeParts = async (read: PublicReader, answers: AnswersByExperiment = {}): Promise<JudgedSubject[]> => {
  const content = await shipped(read);
  const judged: JudgedSubject[] = [];
  for (const part of content.catalogue.parts) {
    if (!part.generic) {
      for (const preset of part.presets.filter((entry) => entry.composable)) {
        const technique = await resolvePart(content.catalogue, preset.id, {});
        const verdict = await checkPart(technique, { answers: partAnswers(content, [preset.id], answers) });
        verdict.findings.push(...unreadableNeeds(technique, part.needs.filter((need) => preset.needs.includes(need.slot))));
        judged.push({ name: `${technique.title} (${preset.id})`, verdict });
      }
      continue;
    }
    judged.push(...(await judgeGenericPart(content, part, answers)));
  }
  return judged;
};

const judgeGenericPart = async (content: Shipped, part: CataloguePart, answers: AnswersByExperiment): Promise<JudgedSubject[]> => {
  const values = Object.fromEntries([...part.settings, ...part.needs].map((input) => [input.slot, input.defaultValue]));
  const ownNames = part.needs.filter((need) => need.standIn).map((need) => need.slot);
  const partAnswersById = partAnswers(content, [part.techniqueId, ...part.presets.map((preset) => preset.id)], answers);
  const choices: Array<KindChoice | undefined> = [
    undefined,
    ...part.jobs.flatMap((job) => job.allowedKinds.filter((kind) => kind !== job.kind).map((kind) => ({ itemId: job.itemId, kind }))),
  ];
  const judged: JudgedSubject[] = [];
  for (const choice of choices) {
    const made = await resolvePart(content.catalogue, part.id, choice ? { items: { [choice.itemId]: choice.kind } } : {});
    const technique = made.composition?.catalogDisposition === "composable" ? made : asComposable(made);
    const verdict = await checkPart(technique, { values, ownNames, answers: partAnswersById });
    // What the editor (S10) refuses to offer: a vessel the part's own amounts do not fit.
    for (const problem of capacityProblems(technique, part, values)) {
      verdict.findings.push({ severity: "error", kind: "overfull", message: problem });
    }
    verdict.findings.push(...unreadableNeeds(technique, part.needs));
    judged.push({
      name: `${part.title} (${part.techniqueId}${choice ? `, ${choice.itemId} as ${choice.kind}` : ""})`,
      verdict,
    });
  }
  return judged;
};

/** What the command prints, and whether anything is an error (the command then exits 1). */
export const report = (subjects: JudgedSubject[]): { lines: string[]; failed: boolean } => ({
  lines: subjects.flatMap((subject) => formatVerdict(subject.name, subject.verdict)),
  failed: subjects.some((subject) => subject.verdict.findings.some((finding) => finding.severity === "error")),
});
