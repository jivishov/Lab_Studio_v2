import { compileBundledLabCompositionWithPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { compileLabComposition } from "../../data/compileLabComposition";
import { PER_COPY_PARAMETER_NAMES } from "../../domain/compositionValidation";
import type { LabCompositionSourceDefinition, LabDefinition, TechniqueDefinition } from "../../domain/types";
import { validateLabCompositionSource } from "../../domain/validation";
import { applyLab3DSetup, lab3DDefaults, parseLab3DValues, type Lab3DSummary } from "../labs3dSetup";
import { preparedLab3DSource, withLabStopDistances } from "../prepared3d";
import { checkDocument, resolveDocumentParts } from "./compose";
import type { DeclaredFor } from "./connections";
import { documentShapeProblems, type ExperimentDocument } from "./document";
import type { ResolvePart } from "./partChoices";
import { authoredLabView, fillStepText, inRunOrder, labPartLabels } from "./repairs";
import type { Lab3DPartLabel } from "./types";

/**
 * One build function for a 3D experiment (stage S01 of the composable 3D plan, 2026-11-09): from a composition
 * source, the teacher's setup values and a technique resolver to the lab the player plays. It is the half of
 * `loadLab3D` that came after fetching, with its inputs passed in, so it runs the same in the browser, in tests
 * and under Node. It fetches nothing and touches no browser API.
 *
 * Two ways in:
 * - `bundled`, for the files in `public/labs-3d/`: exactly what `loadLab3D` did, including the bundled
 *   catalogue policy (`compileBundledLabCompositionWithPolicy`, authority "public-bundle").
 * - `teacher`, for an experiment a teacher built: the source is validated, then compiled by
 *   `compileLabComposition` directly, because the policy boundary is for bundled files only (its own comment
 *   says generic and Studio paths do not call it). It uses only the techniques its resolver returns.
 *
 * Both apply the same setup values, prepared values and repairs, and both give each copy of a part its own
 * `measurementPrefix` (`PER_COPY_PARAMETER_NAMES`, B3 item 5, decided 2026-11-10), which the 2D paths do not. A
 * thrown error becomes a diagnostic with the thrower's own words, never an exception.
 */
export type ExperimentAuthority = "bundled" | "teacher";

export interface BuildInput {
  /** The composition source as written. */
  source: LabCompositionSourceDefinition;
  /** Its parts, setup fields and rules. */
  summary: Lab3DSummary;
  /** The setup page's strings. */
  values: Record<string, string>;
  resolveTechnique: (id: string) => Promise<TechniqueDefinition>;
  authority: ExperimentAuthority;
  /** The file's name, for the bundled policy's messages; `public/labs-3d/<summary.file>` when left out. */
  artifact?: string;
}

export interface BuildDiagnostic {
  severity: "error" | "warning";
  /** The compiler's, validator's or setup's own words. */
  message: string;
  instanceId?: string;
  nodeId?: string;
  slotId?: string;
}

export interface BuiltExperiment {
  summary: Lab3DSummary;
  /** The source as written. */
  source: LabCompositionSourceDefinition;
  /** With the teacher's values and the prepared values in place: what was compiled. */
  configured: LabCompositionSourceDefinition;
  /** The setup page's values as the build took them, by field id (the experiment check reads the rules' fields). */
  setupValues: Record<string, number | string>;
  /** The compiled, repaired lab the player plays. */
  lab: LabDefinition;
  /** The same lab with each action's parameters as its technique wrote them (for the provenance chips). */
  authored: LabDefinition;
  /** Each compiled node's part. */
  parts: Map<string, Lab3DPartLabel>;
  /** The techniques the resolver returned, by id. */
  techniques: Map<string, TechniqueDefinition>;
}

export type BuildResult =
  | { ok: true; built: BuiltExperiment; diagnostics: BuildDiagnostic[] }
  | { ok: false; diagnostics: BuildDiagnostic[] };

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** How the compiler, the validators and the setup name a part, a step and a configuration slot in their messages. */
const INSTANCE_NAMED = /(?:\bInstance|\b[Tt]echnique instance|\b[Rr]epeated instance|\bfor instance|\bcompositionStart instance|\bendpoint instance|\bhas no part) "([^"]+)"/;
const INSTANCE_AT = /\blab\.techniqueInstances\[(\d+)\]/;
const NODE_NAMED = /\blab(?:-local)? node "([^"]+)"/;
const NODE_AT = /\blab\.process\.nodes\[(\d+)\]/;
/** Either `"slotId"` or `"instanceId.slotId"`; neither id may hold a dot. */
const SLOT_NAMED = /\bconfiguration slot "([^"]+)"/;

/** The id of the entry a message's path points at (`lab.techniqueInstances[2]`), if the source has it. */
const idAt = (pattern: RegExp, message: string, list: unknown, key: "instanceId" | "id"): string | undefined => {
  const index = pattern.exec(message)?.[1];
  const entry: unknown = index !== undefined && Array.isArray(list) ? list[Number(index)] : undefined;
  const id = entry && typeof entry === "object" ? (entry as Record<string, unknown>)[key] : undefined;
  return typeof id === "string" ? id : undefined;
};

/**
 * A message as a diagnostic, with the part, step and slot it names filled in. A message of several lines (the
 * compiler joins its errors) stays one diagnostic, located by the first part and step it names.
 */
const diagnosticFor = (message: string, source: LabCompositionSourceDefinition): BuildDiagnostic => {
  const slot = SLOT_NAMED.exec(message)?.[1];
  const [slotInstanceId, slotId] = slot?.includes(".") ? slot.split(".", 2) : [undefined, slot];
  const instanceId = INSTANCE_NAMED.exec(message)?.[1]
    ?? idAt(INSTANCE_AT, message, source.techniqueInstances, "instanceId")
    ?? slotInstanceId;
  const nodeId = NODE_NAMED.exec(message)?.[1] ?? idAt(NODE_AT, message, source.process?.nodes, "id");
  return {
    severity: "error",
    message,
    ...(instanceId ? { instanceId } : {}),
    ...(nodeId ? { nodeId } : {}),
    ...(slotId ? { slotId } : {}),
  };
};

/** The teacher's way in: the compiler itself, which must report the lab compiled. */
const compileTeacherExperiment = async (
  configured: LabCompositionSourceDefinition,
  resolveTechnique: (id: string) => Promise<TechniqueDefinition>,
): Promise<LabDefinition> => {
  const compiled = await compileLabComposition(configured, resolveTechnique, { perCopyParameterNames: PER_COPY_PARAMETER_NAMES });
  if (compiled.compositionManifest?.status !== "compiled") {
    throw new Error(`Experiment "${configured.id}" did not compile to a compiled manifest.`);
  }
  return compiled;
};

export const buildExperiment = async (input: BuildInput): Promise<BuildResult> => {
  const { source, summary, values, authority } = input;
  if (authority === "teacher") {
    const validation = validateLabCompositionSource(source);
    if (!validation.ok) return { ok: false, diagnostics: validation.errors.map((message) => diagnosticFor(message, source)) };
  }

  const techniques = new Map<string, TechniqueDefinition>();
  let unresolvedTechniqueId: string | undefined;
  const resolveTechnique = async (id: string): Promise<TechniqueDefinition> => {
    let technique: TechniqueDefinition;
    try {
      technique = await input.resolveTechnique(id);
    } catch (error) {
      unresolvedTechniqueId = id;
      throw error;
    }
    techniques.set(technique.id, technique);
    return structuredClone(technique);
  };

  try {
    // The prepared values the 3D version works out (Pack 3a): a solvent's depth, each Rf, each stop distance.
    const configured = preparedLab3DSource(applyLab3DSetup(source, summary, values));
    const compiled = authority === "bundled"
      ? await compileBundledLabCompositionWithPolicy({
        authority: "public-bundle",
        artifact: input.artifact ?? `public/labs-3d/${summary.file}`,
        catalogSource: source,
        compilationSource: configured,
        resolveTechnique,
        perCopyParameterNames: PER_COPY_PARAMETER_NAMES,
      })
      : await compileTeacherExperiment(configured, resolveTechnique);
    const lab = inRunOrder(fillStepText(withLabStopDistances(compiled), configured));
    return {
      ok: true,
      built: {
        summary, source, configured, setupValues: parseLab3DValues(summary, values), lab, authored: authoredLabView(lab, techniques),
        parts: labPartLabels(lab, summary), techniques,
      },
      diagnostics: [],
    };
  } catch (error) {
    const diagnostic = diagnosticFor(messageOf(error), source);
    // A technique the resolver could not give is put on the first part that names it: the compiler resolves the
    // parts in source order and stops at the first failure.
    if (unresolvedTechniqueId !== undefined && !diagnostic.instanceId) {
      const instanceId = source.techniqueInstances.find((instance) => instance.techniqueId === unresolvedTechniqueId)?.instanceId;
      if (instanceId) diagnostic.instanceId = instanceId;
    }
    return { ok: false, diagnostics: [diagnostic] };
  }
};

export interface DocumentBuildInput {
  /** An experiment document (`document.ts`). It may come from a file, a link or a saved draft, so its shape is checked. */
  document: ExperimentDocument;
  /** The parts library, bound (`resolvePart` in `catalogue.ts`). */
  resolvePart: ResolvePart;
  /**
   * What each part records and reads, as the parts library declares it (`declaredIn` in `connections.ts`). With it
   * the check also wants every result a part reads connected, and warns about one named by hand.
   */
  declared?: DeclaredFor;
  /** The setup page's strings; each field's default where one is left out. */
  values?: Record<string, string>;
  authority: ExperimentAuthority;
}

/**
 * An experiment document to the lab the player plays (stage S07 of the composable 3D plan, 2026-11-10): each part
 * resolved through the parts library with the document's choices (`resolveDocumentParts`), the document checked
 * against what they resolved to and composed (`compose.ts`), then built as `buildExperiment` builds a source. A
 * problem at any step comes back as diagnostics, never as an exception: the document's shape; or every problem the
 * check finds, a part the library cannot make among them; or the compiler's. The check's warnings come back with
 * the build's diagnostics.
 */
export const buildFromDocument = async (input: DocumentBuildInput): Promise<BuildResult> => {
  const { document, authority } = input;
  const shape = documentShapeProblems(document);
  if (shape.length) return { ok: false, diagnostics: shape.map((message) => ({ severity: "error", message })) };
  const { techniques, refusals } = await resolveDocumentParts(document, input.resolvePart);
  const { diagnostics, composed } = checkDocument(document, (instanceId) => techniques.get(instanceId), refusals, input.declared);
  if (!composed) return { ok: false, diagnostics };
  const byId = new Map([...techniques.values()].map((technique) => [technique.id, technique]));
  const built = await buildExperiment({
    source: composed.source,
    summary: composed.summary,
    values: { ...lab3DDefaults(composed.summary), ...input.values },
    resolveTechnique: async (id) => {
      const technique = byId.get(id);
      if (!technique) throw new Error(`No part of the experiment is the technique "${id}".`);
      return technique;
    },
    authority,
  });
  return diagnostics.length ? { ...built, diagnostics: [...diagnostics, ...built.diagnostics] } : built;
};
