import type {
  ActionParameterValue,
  EquipmentInstance,
  LabCompositionSourceDefinition,
  RuntimeState,
  TechniqueConfigurationValue,
  TechniqueDefinition,
  TechniqueModelKind,
} from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { buildExperiment, type BuildResult, type BuiltExperiment } from "../experiment/build";
import { playTo } from "./autoPlay";
import { runExperimentChecks, stepName, stopFinding, type ExperimentVerdict, type Finding } from "./checkExperiment";

/**
 * Judges one finished part (stage S03 of the composable 3D plan, 2026-11-10), the checks every part in the
 * catalogue must pass: it is a valid technique; it builds alone, in a one-part experiment made from its own bench
 * and default values; the automatic player completes it; two copies of it, one after the other, share no name
 * and each records its own results; and the one-part experiment raises none of `checkExperiment`'s findings.
 *
 * It knows nothing of the choices a generic part offers (S04, S05): the caller specialises the part first and
 * calls this once for each finished technique.
 */
export interface PartHost {
  /** A built experiment that uses the part. */
  built: BuiltExperiment;
  /** The part's instance id in it. */
  instanceId: string;
  /** By compiled action id, for playing the host up to the part. */
  answers?: Record<string, string | number>;
}

export interface PartContext {
  /** Values for the part's configuration slots, over the slots' own defaults (S05 keeps defaults in the part's sheet). */
  values?: Record<string, TechniqueConfigurationValue>;
  /** By the part's own action id: what a student writes where the player cannot work it out. */
  answers?: Record<string, string | number>;
  /**
   * Where to take a bench and values from when the part has none of its own (today's twins): its values there,
   * and its own bench with each bound item holding what the host's item holds when the part begins.
   */
  host?: PartHost;
}

export interface PartVerdict extends ExperimentVerdict {
  /** How the two-copy experiment played, when the part completed alone and the two copies built. */
  twoCopies?: { completes: boolean; steps: number };
}

const MODEL_LISTS: Record<TechniqueModelKind, "titrationModels" | "chromatographyModels" | "kineticsModels"> = {
  titration: "titrationModels",
  chromatography: "chromatographyModels",
  kinetics: "kineticsModels",
};

type ModelLists = Partial<Record<(typeof MODEL_LISTS)[TechniqueModelKind], unknown[]>>;

/** What a copy of the part is built from. */
interface PartSetup {
  bench: EquipmentInstance[];
  configuration: Record<string, TechniqueConfigurationValue>;
  /** Model slot id to the lab's model id. */
  models: Record<string, string>;
  modelLists: ModelLists;
}

/** One instance id for the one-part experiment, two for the two copies. */
const ALONE = ["part"];
const PAIR = ["copy-1", "copy-2"];
const itemId = (id: string, copy: number): string => (copy === 0 ? id : `${id}-${copy + 1}`);

const WHOLE_CONFIG = /^\{\{config\.([A-Za-z0-9_-]+)\}\}$/;

/**
 * The part's bench with each value written as a whole `{{config.x}}` filled in, as the practice player fills it
 * ("hold {{config.transferVolumeMl}} mL"). In the one-part experiment the bench is the experiment's own, which the
 * compiler takes as written, so nothing else would fill it (found in stage S04, 2026-11-10). A number slot's value
 * given as text is read as a number.
 */
const filledBench = (part: TechniqueDefinition, configuration: Record<string, TechniqueConfigurationValue>): EquipmentInstance[] => {
  const numberSlots = new Set(part.composition!.configurationSlots.filter((slot) => slot.valueType === "number").map((slot) => slot.id));
  const fill = (value: unknown): unknown => {
    if (typeof value === "string") {
      const slotId = WHOLE_CONFIG.exec(value)?.[1];
      if (slotId === undefined || !Object.hasOwn(configuration, slotId)) return value;
      const chosen = configuration[slotId];
      return numberSlots.has(slotId) && typeof chosen === "string" ? Number(chosen) : chosen;
    }
    if (Array.isArray(value)) return value.map(fill);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fill(entry)]));
    return value;
  };
  return fill(structuredClone(part.initialState?.equipment ?? [])) as EquipmentInstance[];
};

/** The part's own bench, values and models, or what it lacks. */
const ownSetup = (part: TechniqueDefinition, values: Record<string, TechniqueConfigurationValue>): PartSetup | { missing: string[] } => {
  const contract = part.composition!;
  const missing: string[] = [];
  const configuration: Record<string, TechniqueConfigurationValue> = {};
  for (const slot of contract.configurationSlots) {
    const value = values[slot.id] ?? slot.defaultValue;
    if (value !== undefined) configuration[slot.id] = value;
    else if (slot.required) missing.push(`"${slot.id}"`);
  }
  const models: Record<string, string> = {};
  const modelLists: ModelLists = {};
  for (const slot of contract.modelSlots) {
    const list = MODEL_LISTS[slot.kind];
    const model = (part[list] as Array<{ id: string }> | undefined)?.find((candidate) => candidate.id === slot.sourceModelId);
    if (model) {
      models[slot.id] = model.id;
      (modelLists[list] ??= []).push(model);
    } else if (slot.required) {
      missing.push(`the model "${slot.id}"`);
    }
  }
  return missing.length ? { missing } : { bench: filledBench(part, configuration), configuration, models, modelLists };
};

/** The host's values and models for the part, and the part's bench holding what the host's items hold when it begins. */
const borrowedSetup = (part: TechniqueDefinition, host: PartHost): PartSetup => {
  const { built } = host;
  const instance = built.configured.techniqueInstances.find((candidate) => candidate.instanceId === host.instanceId);
  if (!instance) throw new Error(`"${built.summary.title}" has no part "${host.instanceId}".`);
  const firstNodeId = built.lab.compositionManifest?.origins.find((origin) => origin.instanceId === host.instanceId)?.nodeId;
  if (!firstNodeId) throw new Error(`"${built.summary.title}" compiled no step of "${host.instanceId}".`);
  const state = playTo(built.lab, { nodeId: firstNodeId }, { answers: host.answers });

  const hostItemOf = new Map<string, string>();
  for (const role of part.composition!.equipmentRoles) {
    const binding = instance.bindings.equipment[role.roleId];
    if (!binding) continue;
    if (binding.sourceInstances) {
      for (const source of binding.sourceInstances) hostItemOf.set(source.sourceInstanceId, source.instanceId);
    } else if (role.sourceInstanceIds?.length === 1) {
      hostItemOf.set(role.sourceInstanceIds[0], binding.instanceId);
    }
  }
  const bench = (part.initialState?.equipment ?? []).map((item) => {
    const hostItem = state.equipmentInstances.find((candidate) => candidate.id === hostItemOf.get(item.id));
    return { ...structuredClone(item), ...(hostItem ? { contents: structuredClone(hostItem.contents) } : {}) };
  });
  const models = { ...instance.bindings.models };
  const modelIds = new Set(Object.values(models));
  const modelLists: ModelLists = {};
  for (const list of Object.values(MODEL_LISTS)) {
    const used = ((built.configured[list] ?? []) as Array<{ id: string }>).filter((model) => modelIds.has(model.id));
    if (used.length) modelLists[list] = used;
  }
  return { bench, configuration: { ...instance.bindings.configuration }, models, modelLists };
};

/**
 * An experiment of copies of the part, one after the other, each with its own bench items (`id`, `id-2`), in the
 * shape `scripts/practice3d/composeLab.mjs` writes. S07 moves composing into `src/studio3d/experiment/`; this
 * should then use it.
 */
const experimentSource = (part: TechniqueDefinition, setup: PartSetup, instanceIds: string[]): LabCompositionSourceDefinition => {
  const contract = part.composition!;
  const definitionOf = new Map(setup.bench.map((item) => [item.id, item.definitionId]));
  const bench = instanceIds.flatMap((_, copy) => setup.bench.map((item) => ({ ...structuredClone(item), id: itemId(item.id, copy) })));
  const source = {
    id: `check-${part.id}`,
    title: part.title,
    description: `${part.title}, checked on its own.`,
    audience: "teachers",
    learningGoals: [],
    safetyNotes: [],
    equipment: [...new Set(bench.map((item) => item.definitionId))],
    techniques: [],
    initialState: { equipment: bench },
    ...setup.modelLists,
    actions: [],
    process: { startNodeId: `${instanceIds[0]}--start`, nodes: [], edges: [] },
    assessments: [],
    metadata: { version: "1.0.0", author: "Lab Studio", updatedAt: "2026-11-10T00:00:00.000Z", tags: ["lab", "lab-3d"] },
    techniqueInstances: instanceIds.map((instanceId, copy) => ({
      instanceId,
      techniqueId: part.id,
      version: part.metadata.version,
      bindings: {
        equipment: Object.fromEntries(contract.equipmentRoles.map((role) => [role.roleId, {
          sourceInstances: (role.sourceInstanceIds ?? []).map((sourceInstanceId) => ({
            sourceInstanceId,
            definitionId: definitionOf.get(sourceInstanceId) ?? "",
            instanceId: itemId(sourceInstanceId, copy),
          })),
        }])),
        models: setup.models,
        configuration: setup.configuration,
      },
    })),
    compositionStart: { kind: "technique-port", instanceId: instanceIds[0], portId: "entry" },
    compositionConnections: instanceIds.slice(1).map((instanceId, index) => ({
      id: `${instanceIds[index]}-to-${instanceId}`,
      from: { kind: "technique-port", instanceId: instanceIds[index], portId: "exit" },
      to: { kind: "technique-port", instanceId, portId: "entry" },
      label: "Next",
      condition: { type: "validationPassed" },
    })),
    reachabilityWitnesses: [{ id: "default", configuration: {}, approvalGates: {} }],
  };
  return source as unknown as LabCompositionSourceDefinition;
};

const buildCopies = (part: TechniqueDefinition, setup: PartSetup, instanceIds: string[]): Promise<BuildResult> => {
  const source = experimentSource(part, setup, instanceIds);
  return buildExperiment({
    source,
    summary: {
      id: source.id, title: source.title, description: source.description, file: "",
      parts: instanceIds.map((instanceId, copy) => ({
        instanceId, techniqueId: part.id, techniqueTitle: part.title,
        title: instanceIds.length === 1 ? part.title : `${part.title}, copy ${copy + 1}`,
      })),
      setup: [], rules: [],
    },
    values: {},
    resolveTechnique: async (id) => {
      if (id === part.id) return part;
      throw new Error(`Only "${part.id}" is in this check, not "${id}".`);
    },
    authority: "teacher",
  });
};

const answersFor = (answers: Record<string, string | number>, instanceIds: string[]): Record<string, string | number> =>
  Object.fromEntries(instanceIds.flatMap((instanceId) => Object.entries(answers).map(([actionId, answer]) => [`${instanceId}--${actionId}`, answer])));

const noBuild = (result: Extract<BuildResult, { ok: false }>, what: string): Finding => ({
  severity: "error",
  kind: "no-build",
  message: `${what} did not build: ${result.diagnostics.find((diagnostic) => diagnostic.severity === "error")?.message ?? "no reason given"}`,
});

/**
 * Parameter names that name something a copy owns: a measurement, a calculation, a notebook tag, an evidence
 * item, a step. The compiler's own patterns (`src/data/compileLabComposition.ts`, `rewriteBoundValue`) are of this
 * family, and so is `measurementPrefix`, which the runtime turns into reading names. Attachment points
 * (`snapZoneId`), substances, models and chromatography bands are the same in both copies on purpose and do not match.
 */
const OWNED_NAME = /^tags?$|(?:measurement|calculation|notebook|evidence|output|reference|series|progress|action|node|step)\w*(?:Ids?|Prefix|Tags?)$/i;

/** Each string under `value` by its path, with the parameter name it sits under. */
const stringsIn = (value: ActionParameterValue | unknown, path: string, key: string, out: Map<string, { key: string; value: string }>): void => {
  if (typeof value === "string") out.set(path, { key, value });
  else if (Array.isArray(value)) value.forEach((item, index) => stringsIn(item, `${path}[${index}]`, key, out));
  else if (value && typeof value === "object") for (const [child, item] of Object.entries(value)) stringsIn(item, `${path}.${child}`, child, out);
};

/**
 * Names both copies use for something each owns: a parameter value equal at matching steps, or a result
 * compiled to the same name. A value the teacher supplies through a configuration slot names another part's
 * result on purpose (`{{config.x}}` in the part; the compiler keeps it as written) and is not counted.
 */
const sharedNames = (part: TechniqueDefinition, built: BuiltExperiment): Finding[] => {
  const { lab } = built;
  const origins = lab.compositionManifest?.origins ?? [];
  const actionOf = new Map(lab.actions.map((action) => [action.id, action]));
  const compiledAction = (instanceId: string, sourceActionId: string) => {
    const origin = origins.find((candidate) => candidate.instanceId === instanceId && candidate.sourceActionId === sourceActionId && candidate.actionId);
    return origin?.actionId ? { action: actionOf.get(origin.actionId), nodeId: origin.nodeId } : undefined;
  };
  const findings: Finding[] = [];
  const seen = new Set<string>();
  const report = (name: string, what: string, nodeId?: string) => {
    if (seen.has(name)) return;
    seen.add(name);
    findings.push({
      severity: "error",
      kind: "shared-name",
      message: `Both copies of "${part.title}" use the name "${name}" for ${what}${nodeId ? ` at ${stepName(built, nodeId)}` : ""}, so one copy's results can be taken for the other's.`,
      ...(nodeId ? { instanceId: PAIR[0], nodeId } : {}),
    });
  };
  for (const sourceAction of part.actions) {
    const first = compiledAction(PAIR[0], sourceAction.id);
    const second = compiledAction(PAIR[1], sourceAction.id);
    if (!first?.action || !second?.action) continue;
    const written = new Map<string, { key: string; value: string }>();
    const a = new Map<string, { key: string; value: string }>();
    const b = new Map<string, { key: string; value: string }>();
    stringsIn(sourceAction.parameters, "", "", written);
    stringsIn(first.action.parameters, "", "", a);
    stringsIn(second.action.parameters, "", "", b);
    for (const [path, { key, value }] of a) {
      if (b.get(path)?.value !== value || !OWNED_NAME.test(key)) continue;
      if (/^\{\{config\.[^}]+\}\}$/.test(written.get(path)?.value ?? "")) continue;
      report(value, `"${key}"`, first.nodeId);
    }
  }
  const [one, two] = PAIR.map((instanceId) => lab.compositionManifest?.instances.find((instance) => instance.instanceId === instanceId));
  for (const output of one?.evidenceOutputs ?? []) {
    const twin = two?.evidenceOutputs.find((candidate) => candidate.sourceId === output.sourceId);
    if (output.referenceId && twin?.referenceId === output.referenceId) report(output.referenceId, `the result "${output.sourceId}"`);
  }
  return findings;
};

/** Each copy's results in the final state, under its own names and recorded by its own steps. */
const lostResults = (part: TechniqueDefinition, built: BuiltExperiment, state: RuntimeState): Finding[] => {
  const manifest = built.lab.compositionManifest;
  const instanceOfNode = new Map((manifest?.origins ?? []).map((origin) => [origin.nodeId, origin.instanceId]));
  const findings: Finding[] = [];
  PAIR.forEach((instanceId, copy) => {
    const instance = manifest?.instances.find((candidate) => candidate.instanceId === instanceId);
    for (const output of instance?.evidenceOutputs ?? []) {
      const name = output.referenceId;
      if (!name) continue;
      const recordedBy: string[] = output.kind === "measurement"
        ? state.measurements.filter((record) => record.id === name).map((record) => record.nodeId)
        : output.kind === "data-series"
          ? state.dataSeries.filter((record) => record.id === name).map((record) => record.nodeId)
          : output.kind === "notebook"
            ? state.notebook.filter((entry) => entry.tags.includes(name)).map((entry) => entry.nodeId)
            : output.kind === "calculation"
              ? state.calculations.filter((record) => record.id === name).map(() => "")
              : [""];
      const own = recordedBy.some((nodeId) => nodeId === "" || instanceOfNode.get(nodeId) === instanceId);
      if (own) continue;
      findings.push({
        severity: "error",
        kind: "lost-result",
        message: recordedBy.length
          ? `Copy ${copy + 1} of "${part.title}" finished, but its result "${output.sourceId}" ("${name}") was recorded by the other copy.`
          : `Copy ${copy + 1} of "${part.title}" finished without its result "${output.sourceId}" ("${name}").`,
        instanceId,
      });
    }
  });
  return findings;
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const checkPart = async (input: unknown, context: PartContext = {}): Promise<PartVerdict> => {
  const findings: Finding[] = [];
  const stop = (finding: Finding): PartVerdict => ({ completes: false, steps: 0, findings: [...findings, finding] });

  const validation = validateTechniqueDefinition(input);
  if (!validation.ok || !validation.value) {
    const more = validation.errors.length > 1 ? ` (and ${validation.errors.length - 1} more)` : "";
    return stop({ severity: "error", kind: "invalid", message: `This part is not a valid technique: ${validation.errors[0] ?? "no reason given"}${more}` });
  }
  const part = validation.value;
  if (!part.composition) {
    return stop({ severity: "error", kind: "invalid", message: "This part has no composition contract, so no experiment can use it." });
  }

  const own = ownSetup(part, context.values ?? {});
  let setup: PartSetup;
  if ("missing" in own) {
    const lacks = `${own.missing.join(", ")} ${own.missing.length === 1 ? "has" : "have"} no default`;
    if (!context.host) return stop({ severity: "error", kind: "no-defaults", message: `This part cannot build on its own: ${lacks}.` });
    findings.push({
      severity: "warning",
      kind: "no-defaults",
      message: `This part has no defaults of its own (${lacks}), so it was checked with the bench and values it has in "${context.host.built.summary.title}".`,
    });
    try {
      setup = borrowedSetup(part, context.host);
    } catch (error) {
      return stop({ severity: "error", kind: "no-defaults", message: `This part's bench and values could not be taken from "${context.host.built.summary.title}": ${messageOf(error)}` });
    }
  } else {
    setup = own;
  }

  const answers = context.answers ?? {};
  const alone = await buildCopies(part, setup, ALONE);
  if (!alone.ok) return stop(noBuild(alone, "The part on its own"));
  const solo = runExperimentChecks(alone.built, { answers: answersFor(answers, ALONE) });
  findings.push(...solo.verdict.findings);

  const pair = await buildCopies(part, setup, PAIR);
  if (!pair.ok) {
    findings.push(noBuild(pair, "Two copies of the part"));
    return { ...solo.verdict, findings };
  }
  findings.push(...sharedNames(part, pair.built));
  // Played only when the part completes alone: otherwise the first copy stops where the part did, which says nothing new.
  if (!solo.verdict.completes) return { ...solo.verdict, findings };
  const both = runExperimentChecks(pair.built, { answers: answersFor(answers, PAIR) });
  if (both.verdict.completes) {
    findings.push(...lostResults(part, pair.built, both.state));
  } else if (both.stop) {
    // The step's part title says which copy ("Transfer, copy 2").
    findings.push(stopFinding(pair.built, both.stop));
  }
  return { ...solo.verdict, findings, twoCopies: { completes: both.verdict.completes, steps: both.verdict.steps } };
};
