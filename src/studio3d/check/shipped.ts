import type { LabCompositionSourceDefinition, TechniqueDefinition } from "../../domain/types";
import { buildExperiment, type BuildResult } from "../experiment/build";
import { catalogueTechnique, catalogueTechniques, loadCatalogue, resolvePart, type Catalogue, type PublicReader } from "../experiment/catalogue";
import type { Lab3DSummary } from "../labs3dSetup";
import { checkExperiment, formatVerdict, type ExperimentVerdict, type Finding } from "./checkExperiment";
import { checkPart, type PartHost, type PartVerdict } from "./checkPart";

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
  resolveTechnique: (id: string) => Promise<TechniqueDefinition>;
  read: PublicReader;
}

/**
 * The experiment list, the parts library and a resolver: a technique the library names, made from its part,
 * anything else from `techniques/`, as `resolve3DTechnique` in `labs3d.ts` finds them (that one fetches, and checks
 * each part against the bundled catalogue policy; the bundled build below applies the policy to the experiment).
 */
const shipped = async (read: PublicReader): Promise<Shipped> => {
  const summaries = (await read("labs-3d", "index.json")) as Lab3DSummary[];
  const catalogue = await loadCatalogue(read);
  const resolveTechnique = async (id: string) =>
    (catalogueTechnique(catalogue, id) ? resolvePart(catalogue, id, {}) : read("techniques", `${id}.json`)) as Promise<TechniqueDefinition>;
  return { summaries, catalogue, resolveTechnique, read };
};

/** A shipped experiment with the values its setup page offers first, built the way `loadLab3D` builds it. */
const buildShipped = async (content: Shipped, summary: Lab3DSummary): Promise<BuildResult> =>
  buildExperiment({
    source: (await content.read("labs-3d", summary.file)) as LabCompositionSourceDefinition,
    summary,
    values: Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)])),
    resolveTechnique: content.resolveTechnique,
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

/** Each shipped experiment, in the order the switcher lists them. */
export const judgeExperiments = async (read: PublicReader, answers: AnswersByExperiment = {}): Promise<JudgedSubject[]> => {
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
 * Each technique the parts library says experiments compose, in its order. A part with no defaults of its own
 * borrows from the first shipped experiment that uses it, and its answers are that experiment's for its steps.
 */
export const judgeParts = async (read: PublicReader, answers: AnswersByExperiment = {}): Promise<JudgedSubject[]> => {
  const content = await shipped(read);
  const hosts = new Map<string, Promise<BuildResult>>();
  const judged: JudgedSubject[] = [];
  for (const twin of catalogueTechniques(content.catalogue).filter((entry) => entry.composable)) {
    const part = await content.resolveTechnique(twin.id);
    const summary = content.summaries.find((candidate) => candidate.parts.some((entry) => entry.techniqueId === twin.id));
    const instanceId = summary?.parts.find((entry) => entry.techniqueId === twin.id)?.instanceId;
    let host: PartHost | undefined;
    let partAnswers: Record<string, string | number> = {};
    if (summary && instanceId) {
      if (!hosts.has(summary.id)) hosts.set(summary.id, buildShipped(content, summary));
      const built = await hosts.get(summary.id)!;
      const hostAnswers = answers[summary.id] ?? {};
      partAnswers = Object.fromEntries(Object.entries(hostAnswers)
        .filter(([actionId]) => actionId.startsWith(`${instanceId}--`))
        .map(([actionId, answer]) => [actionId.slice(instanceId.length + 2), answer]));
      if (built.ok) host = { built: built.built, instanceId, answers: hostAnswers };
    }
    judged.push({
      name: `${part.title ?? twin.id} (${twin.id})`,
      verdict: await checkPart(part, { answers: partAnswers, ...(host ? { host } : {}) }),
    });
  }
  return judged;
};

/** What the command prints, and whether anything is an error (the command then exits 1). */
export const report = (subjects: JudgedSubject[]): { lines: string[]; failed: boolean } => ({
  lines: subjects.flatMap((subject) => formatVerdict(subject.name, subject.verdict)),
  failed: subjects.some((subject) => subject.verdict.findings.some((finding) => finding.severity === "error")),
});
