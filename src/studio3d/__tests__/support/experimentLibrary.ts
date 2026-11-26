import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildFromDocument, type BuildResult } from "../../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../../experiment/catalogue";
import { declaredIn } from "../../experiment/connections";
import type { DocumentPart, ExperimentDocument } from "../../experiment/document";
import type { PartChoices } from "../../experiment/partChoices";
import { addPart, assignJob, connectResult, renamePart } from "../../studio/experiment/experimentEdits";
import { readPublic } from "./publicFiles";

/**
 * What the tests of the experiments S19 composed share (2026-11-24): the parts library as the Studio loads it, the
 * experiments saved in the evidence folder, and a teacher's session in the Studio that puts one together a control
 * at a time. Each experiment's test was carrying its own copy of these until the titration pack.
 */

/** The plan's evidence folder, where each composed experiment is saved. */
export const EVIDENCE = join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence");
export const evidence = async (file: string) => JSON.parse(await readFile(join(EVIDENCE, file), "utf8")) as ExperimentDocument;

/** The parts library, what the Studio adds from it, and the build a teacher's experiment goes through. */
export const library = async () => {
  const catalogue: Catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: PartChoices) => resolvePart(catalogue, part, choices);
  const toAdd = async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolve(id, {}) });
  const build = (document: ExperimentDocument) =>
    buildFromDocument({ document, resolvePart: resolve, authority: "teacher", declared: declaredIn(catalogue) });
  const job = (part: string, itemId: string) => catalogue.parts.find((entry) => entry.id === part)!.jobs.find((entry) => entry.itemId === itemId)!;
  return { catalogue, toAdd, build, job };
};

/** A build's warnings and errors: everything but its notes. */
export const errors = (diagnostics: Array<{ severity: string; message: string }>) => diagnostics.filter((entry) => entry.severity !== "info");

/** The built experiment, or the build's messages as the failure. */
export const builtOf = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};
export const labOf = (result: BuildResult) => builtOf(result).lab;

type Library = Awaited<ReturnType<typeof library>>;

/**
 * A teacher at the Studio with one experiment open: each call is one control, and `document` is the experiment as
 * it stands after it.
 */
export const studioSession = ({ catalogue, toAdd }: Pick<Library, "catalogue" | "toAdd">, start: ExperimentDocument) => {
  const jobsOf = (part: DocumentPart) =>
    catalogue.parts.find((entry) => entry.techniqueId === part.part || entry.presets.some((preset) => preset.id === part.part))!.jobs;
  const session = {
    document: start,
    /** The part with that instance id. */
    part: (instanceId: string) => session.document.parts.find((part) => part.instanceId === instanceId)!,
    /** Adds a part from the library at the end and titles it; gives back its instance id. */
    add: async (id: string, title: string) => {
      session.document = addPart(session.document, await toAdd(id), undefined, catalogue);
      const instanceId = session.document.parts.at(-1)!.instanceId;
      session.document = renamePart(session.document, instanceId, title);
      return instanceId;
    },
    /** Gives each of the part's listed jobs to the bench item that does it in the part `from`. */
    share: (instanceId: string, from: string, itemIds: string[]) => {
      for (const itemId of itemIds) {
        const job = jobsOf(session.part(instanceId)).find((entry) => entry.itemId === itemId)!;
        session.document = assignJob(session.document, instanceId, job, session.part(from).items[itemId]);
      }
    },
    /** Connects one of the part's inputs to an earlier part's result. */
    connect: (instanceId: string, slot: string, part: string, output: string) => {
      session.document = connectResult(session.document, instanceId, slot, { part, output }, catalogue);
    },
    /** Any other control, as a change to the whole experiment. */
    edit: (change: (document: ExperimentDocument) => ExperimentDocument) => {
      session.document = change(session.document);
    },
  };
  return session;
};

/** A shipped experiment document, from `public/labs-3d/documents/`. */
export const shippedDocument = async (id: string) =>
  await readPublic("labs-3d/documents", `${id}.json`) as ExperimentDocument;
