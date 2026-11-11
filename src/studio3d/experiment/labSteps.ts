import type {
  ActionDefinition,
  ActionEffectContract,
  ActionInteractionSpec,
  ActionParameterValue,
  ActionVerb,
  ProcessNode,
  ProcessNodeType,
  RuntimeInvalidCase,
  ValidationRule,
} from "../../domain/types";
import type { DocumentLabStep } from "./document";

/**
 * The step builders the 3D practice techniques and the 3D experiments share (stage S07 of the composable 3D plan,
 * 2026-11-10): `action` and `node`, which `scripts/practice3d/common.mjs` re-exports for the part modules, and the
 * lab steps an experiment runs between its parts (Pack 3, decided 2026-10-10; `proposals/PACK3_ATOMIZATION.md`,
 * "Lab steps in 3D labs"). An experiment document stores a lab step as a short description (`DocumentLabStep`);
 * `expandLabStep` turns it into the action and process node the compiler takes, as the build's helpers did before.
 */

export const INVALID_CASES: RuntimeInvalidCase[] = [
  {
    id: "wrong-order",
    when: "current node expects a different action",
    message: "That action is out of sequence for the current technique step.",
    recovery: "Check the process map and perform the highlighted step first.",
  },
  {
    id: "missing-source",
    when: "source equipment or contents are missing",
    message: "The selected source does not contain the material required for this action.",
    recovery: "Select equipment that contains the required liquid, solid, solution, or precipitate.",
  },
  {
    id: "overflow",
    when: "target capacity would be exceeded",
    message: "The target equipment cannot hold the requested volume.",
    recovery: "Use a larger container or transfer a smaller measured amount.",
  },
];

export interface ActionOptions {
  prerequisites?: ValidationRule[];
  success?: string;
  evidence?: string[];
  /** Authored when the verb's default interaction is not the one the step uses; its accessible label is the action's. */
  interaction?: Omit<ActionInteractionSpec, "accessibleLabel"> & { accessibleLabel?: string };
  atomId?: string;
  /** The atom's role bindings (role -> definition id); a technique's equipment roles are derived from them. */
  roles?: Record<string, string>;
}

/** One action. */
export const action = (
  id: string,
  verb: ActionVerb,
  label: string,
  parameters: Record<string, ActionParameterValue>,
  options: ActionOptions = {},
): ActionDefinition => ({
  id,
  verb,
  label,
  parameters,
  prerequisites: options.prerequisites ?? [],
  stateChanges: [`${label}: changes the named equipment and contents only.`],
  invalidCases: INVALID_CASES,
  feedback: {
    success: options.success ?? `${label} complete.`,
    invalid: "The simulator could not complete that action. Review the step requirements.",
  },
  evidence: options.evidence ?? [verb],
  ...(options.interaction ? { interaction: { accessibleLabel: label, ...options.interaction } } : {}),
  ...(options.atomId ? { atomId: options.atomId } : {}),
  ...(options.roles ? { equipmentRoleBindings: options.roles } : {}),
});

/**
 * What finishes a node: the action's evidence, or what it records (a notebook tag, a measurement, a calculation).
 * A step that should finish only on acceptance is judged by what it records, never by `actionEvidence`
 * (SESSION_HANDOFF.md).
 */
export interface NodeValidation {
  action?: string;
  notebookTag?: string;
  measurementId?: string;
  calculationId?: string;
}

/** One process node, `<actionId>-node`. */
export const node = (
  actionId: string,
  title: string,
  description: string,
  validation: NodeValidation = { action: actionId },
  type: ProcessNodeType = "action",
): ProcessNode => {
  const id = `${actionId}-node`;
  const rule: ValidationRule = validation.notebookTag
    ? { id: `${id}-done`, type: "notebookEntry", label: `${title} was completed.`, notebookTag: validation.notebookTag }
    : validation.measurementId
      ? { id: `${id}-done`, type: "measurementRecorded", label: `${title} was recorded.`, measurementId: validation.measurementId }
      : validation.calculationId
        ? { id: `${id}-done`, type: "calculationWithinTolerance", label: `${title} was submitted.`, calculationId: validation.calculationId }
        : { id: `${id}-done`, type: "actionEvidence", label: `Action ${actionId} was completed.`, actionId };
  return {
    id,
    type,
    title,
    description,
    actionId,
    config: {},
    validation: [rule],
    hints: [],
    feedback: { success: `${title} complete.`, retry: `Review ${title} and try again.` },
  };
};

/** A lab step as the compiler takes it: a lab-local action, which must carry its own effect, and its node. */
export interface ExpandedLabStep {
  action: ActionDefinition & { effect: ActionEffectContract };
  node: ProcessNode;
}

const labAction = (
  id: string,
  verb: ActionVerb,
  label: string,
  parameters: Record<string, ActionParameterValue>,
  effect: ActionEffectContract,
  options: ActionOptions,
): ExpandedLabStep["action"] => ({ ...action(id, verb, label, parameters, options), effect });

/**
 * The kind of record a calculation's parameter reads, by the parameter's name in any case: each `…measurementId(s)`
 * a measurement, each `…calculationId(s)` a calculation, except `calculationId`, the calculation's own result.
 */
export const readsRecord = (key: string): "measurement" | "calculation" | undefined =>
  (key === "calculationId" ? undefined : /measurementids?$/i.test(key) ? "measurement" : /calculationids?$/i.test(key) ? "calculation" : undefined);

/**
 * The action and node of a lab step. A record is a note to read and confirm, or, with `input`, the student's own
 * words or choice. A calculation works on the parts' evidence; its effect names its result and every id it reads.
 * A teacher check is a record the teacher confirms; a composition's approval gates are chosen when compiling, not
 * here. A step that reads a result by reference (`{ from }`) is expanded once compose has put the result's compiled
 * name in its place (`compose.ts`).
 */
export const expandLabStep = (step: DocumentLabStep<ActionParameterValue>): ExpandedLabStep => {
  const { id, title, description } = step;
  if (step.kind === "record") {
    const tag = step.tag ?? `${id}-recorded`;
    return {
      action: labAction(id, "observe", title, { note: step.note ?? description, tag, ...(step.input ?? {}) },
        { classes: ["evidence-recording"], targets: [{ domain: "evidence", reference: tag }] },
        { evidence: ["observe", "notebook", tag], success: `${title} recorded.` }),
      node: node(id, title, description, { notebookTag: tag }, "observation"),
    };
  }
  if (step.kind === "calculation") {
    const { parameters } = step;
    const read = Object.entries(parameters)
      .filter(([key]) => readsRecord(key) !== undefined)
      .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
      .filter((value): value is string => typeof value === "string");
    return {
      action: labAction(id, "calculate", title, parameters, {
        classes: ["calculation-analysis"],
        targets: [{ domain: "analysis", reference: parameters.calculationId },
          ...(read.length ? read.map((reference) => ({ domain: "evidence" as const, reference })) : [{ domain: "evidence" as const }])],
      }, { evidence: ["calculate"], success: `${title} worked out.` }),
      node: node(id, title, description, { calculationId: parameters.calculationId }, "calculation"),
    };
  }
  const tag = step.tag ?? `${id}-approved`;
  return {
    action: labAction(id, "observe", title,
      { note: description, tag, inputMode: "choice", inputLabel: title, inputOptions: [step.option ?? "Approved by the teacher"] },
      { classes: ["evidence-recording", "pedagogical-orchestration"], targets: [{ domain: "evidence", reference: tag }, { domain: "approval", reference: tag }] },
      { evidence: ["observe", "notebook", tag], success: `${title}: approved.` }),
    node: node(id, title, description, { notebookTag: tag }, "observation"),
  };
};
