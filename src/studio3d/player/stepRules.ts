import type { ActionDefinition, ActionInteractionSpec, ProcessNode, RuntimeState, ValidationRule } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { actionInputField, resolveActionInput, type ActionInputField, type ActionInputResolution } from "../../runtime/actionInputs";
import { isWithinTolerance } from "../../runtime/calculations";
import { configurationLockFor, type ConfigurationLock } from "../../runtime/configurationGate";

/**
 * The step card's enabling rules, replicated from the 2D `ProcessSidebar` (src/player/
 * ProcessSidebar.tsx: rulesPass, displayRulePasses, source/targetDefinitionFor, endpointLabel,
 * stationLabel, usesAccessibleConfirmation, interactionRequiresSource/Target, and the canRecord /
 * canRecordObservation / canSubmitCalculation / Confirm conditions). They are private to that UI
 * file; exporting them would be a 2D refactor outside plan §4.7, so they are copied here with this
 * note. Two differences are intended. In assessment mode an unselected required endpoint reads
 * "Choose…" where 2D reads "Not selected" (handoff §5.5). And a calculation answered wrongly can be
 * submitted again, where 2D's sidebar leaves the step no way through (2026-10-10). (A third since 2026-12-14: in
 * guided mode an empty Source or Target names the item by its bench label, where 2D names its kind; S12 friction 9.)
 * The drop-dispense and
 * time-series controls are not copied: no Pack 1 action uses them. The drift risk and a proposal
 * to extract the rules into a shared module are recorded in evidence/M5_EVIDENCE.md.
 */
const stringParam = (action: ActionDefinition | undefined, key: string): string | undefined => {
  const value = action?.parameters[key];
  return typeof value === "string" && value.trim() ? value : undefined;
};

const rulesPass = (rules: ValidationRule[], state: RuntimeState, type: "measurementRecorded" | "notebookEntry" | "dataSeriesRecorded"): boolean =>
  rules.filter((rule) => rule.type === type).every((rule) =>
    type === "measurementRecorded"
      ? state.measurements.some((m) => m.id === rule.measurementId)
      : type === "dataSeriesRecorded"
        ? state.dataSeries.some((s) => s.id === rule.dataSeriesId)
        : state.notebook.some((e) => e.tags.includes(rule.notebookTag ?? "")));

const statePathValue = (state: RuntimeState, path: string): unknown =>
  path.split(".").reduce<unknown>((value, segment) => {
    if (typeof value !== "object" || value === null) return undefined;
    if (Array.isArray(value) && /^\d+$/.test(segment)) return value[Number(segment)];
    return (value as Record<string, unknown>)[segment];
  }, state);

/** ProcessSidebar.displayRulePasses, for the prerequisite count that gates Confirm. */
export const displayRulePasses = (rule: ValidationRule, state: RuntimeState, nodeId: string): boolean => {
  if (rule.type === "actionEvidence") return Boolean(rule.actionId && state.attemptHistory.some((a) => a.actionId === rule.actionId && a.success));
  if (rule.type === "measurementRecorded") return Boolean(rule.measurementId && state.measurements.some((m) => m.id === rule.measurementId));
  if (rule.type === "dataSeriesRecorded") return Boolean(rule.dataSeriesId && state.dataSeries.some((s) => s.id === rule.dataSeriesId));
  if (rule.type === "notebookEntry") return Boolean(rule.notebookTag && state.notebook.some((e) => e.tags.includes(rule.notebookTag ?? "")));
  if (rule.type === "calculationWithinTolerance") {
    const calculation = state.calculations.find((entry) => entry.id === rule.calculationId);
    return Boolean(calculation && calculation.expected !== undefined
      && isWithinTolerance(calculation.value, calculation.expected, rule.tolerance ?? calculation.tolerance ?? 0));
  }
  if (rule.type === "statePath" && rule.path) return statePathValue(state, rule.path) === rule.equals;
  return rule.type === "processCompleted" && state.completedNodes.includes(nodeId);
};

export const sourceDefinitionFor = (action?: ActionDefinition, interaction?: ActionInteractionSpec): string | undefined =>
  interaction?.sourceDefinitionId ?? stringParam(action, "sourceDefinitionId") ?? stringParam(action, "equipmentDefinitionId");

export const targetDefinitionFor = (action?: ActionDefinition, interaction?: ActionInteractionSpec): string | undefined =>
  interaction?.targetDefinitionId ?? stringParam(action, "targetDefinitionId") ?? stringParam(action, "instrumentDefinitionId") ?? stringParam(action, "ovenDefinitionId");

export const usesAccessibleConfirmation = (interaction?: ActionInteractionSpec): boolean =>
  Boolean(interaction && interaction.type !== "dispenseDrops" && interaction.type !== "recordNotebook"
    && interaction.type !== "recordTimeSeries" && interaction.type !== "submitCalculation");

export const interactionRequiresSource = (interaction?: ActionInteractionSpec): boolean =>
  Boolean(interaction && (interaction.sourceDefinitionId || ["dragToZone", "snapIntoTarget", "pourInto", "dispenseDrops",
    "spotOnto", "rinseTarget", "placeInInstrument", "readInstrument"].includes(interaction.type)));

export const interactionRequiresTarget = (interaction?: ActionInteractionSpec): boolean =>
  Boolean(interaction && (["snapIntoTarget", "pourInto", "dispenseDrops", "spotOnto", "rinseTarget", "placeInInstrument"].includes(interaction.type)
    || (interaction.type === "readInstrument" && Boolean(interaction.targetDefinitionId))));

/**
 * StudentPlayer.currentStepEquipmentIds: the definitions the shelf marks "Needed now" in guided
 * mode, the step's source, target and station, where each is a catalogue item. The 3D player also
 * marks a step's solid-transfer tool, which it asks the learner to use (decided 2026-09-25).
 */
export const currentStepEquipmentIds = (interaction?: ActionInteractionSpec, toolDefinitionId?: string): string[] =>
  [interaction?.sourceDefinitionId, interaction?.targetDefinitionId, interaction?.stationId, toolDefinitionId]
    .filter((definitionId): definitionId is string => Boolean(definitionId && equipmentById.has(definitionId)));

/**
 * The tool a step's item is handled with (`handledWithDefinitionId`: the crucible tongs that move a hot watch glass),
 * which the runtime wants on the bench before the step (S12 friction 7, decided 2026-12-14).
 */
export const handlingToolId = (parameters?: Record<string, unknown>): string | undefined => {
  const id = parameters?.handledWithDefinitionId;
  return typeof id === "string" && equipmentById.has(id) ? id : undefined;
};

/**
 * The tools a step is done with besides its source, target and station (S12 friction 7, decided 2026-12-14): the tool
 * its item is handled with (`handlingToolId`), and the tool a bench operation is done with (a `benchOperation`'s
 * `sourceDefinitionId`: the metal scoop that breaks up the dried solid). Guided mode marks them "needed now" too.
 */
export const stepToolDefinitionIds = (parameters?: Record<string, unknown>): string[] => {
  const operationTool = parameters?.benchOperation ? parameters.sourceDefinitionId : undefined;
  return [handlingToolId(parameters), typeof operationTool === "string" && equipmentById.has(operationTool) ? operationTool : undefined]
    .filter((id): id is string => Boolean(id));
};

/**
 * The items a step names itself (decided 2026-10-05): its `equipmentInstanceId`, `sourceInstanceId` and
 * `targetInstanceId`. Where a step names one item of a kind, only that one is "needed now", and only a
 * drop of that one is the step; another of the same kind (a sample cuvette at "Remove the blank
 * cuvette") is a free move.
 */
export const currentStepInstanceIds = (parameters?: Record<string, unknown>): string[] =>
  ["equipmentInstanceId", "sourceInstanceId", "targetInstanceId"]
    .map((key) => parameters?.[key])
    .filter((id): id is string => typeof id === "string" && id.length > 0);

/**
 * The vessel a reading step is read from, if any (fidelity review, 2026-10-10): a `record` step whose field takes
 * the student's reading (`inputRole: "studentResponse"`) of a measurement already taken on a vessel, as the 3D
 * Measure Liquid Volume's "Read the volume" reads the cylinder its level step brought to the line. The auto view
 * puts the eye level with that vessel's liquid, so the bottom of the meniscus can be read.
 */
export const readingVesselId = (
  action: ActionDefinition | undefined,
  measurements: RuntimeState["measurements"],
): string | undefined => {
  if (action?.verb !== "record" || action.parameters.inputRole !== "studentResponse") return undefined;
  const id = stringParam(action, "measurementId");
  return id ? measurements.find((measurement) => measurement.id === id)?.equipmentInstanceId : undefined;
};

/** The one item a placement step names, if any: its `equipmentInstanceId`, else its `sourceInstanceId`. */
export const placedInstanceId = (parameters?: Record<string, unknown>): string | undefined => {
  const named = parameters?.equipmentInstanceId ?? parameters?.sourceInstanceId;
  return typeof named === "string" && named.length > 0 ? named : undefined;
};

/**
 * Whether a seated part must stay where it is (decided 2026-10-05): a step not yet done needs it
 * seated there (`requiredAttachmentState: "attached"` naming its kind, its holder's kind and the
 * zone, and the items where the step names them). A free move never re-seats a part, so lifting it
 * off would leave that step no way through. The step that takes it off may still lift it.
 */
export const seatNeededLater = (
  actions: readonly ActionDefinition[],
  nodes: readonly ProcessNode[],
  completedNodeIds: readonly string[],
  currentAction: ActionDefinition | undefined,
  child: { instanceId: string; definitionId: string },
  parent: { instanceId: string; definitionId: string },
  zoneId: string,
): boolean => {
  const needsIt = (action: ActionDefinition): boolean => {
    const p = action.parameters;
    return p.requiredAttachmentState === "attached" && p.attachmentChildDefinitionId === child.definitionId
      && p.attachmentParentDefinitionId === parent.definitionId && p.attachmentSnapZoneId === zoneId
      && (p.attachmentChildInstanceId === undefined || p.attachmentChildInstanceId === child.instanceId)
      && (p.attachmentParentInstanceId === undefined || p.attachmentParentInstanceId === parent.instanceId);
  };
  if (currentAction && needsIt(currentAction) && currentAction.verb === "place" && placedInstanceId(currentAction.parameters) === child.instanceId) return false;
  return nodes.some((node) => {
    if (!node.actionId || completedNodeIds.includes(node.id)) return false;
    const action = actions.find((candidate) => candidate.id === node.actionId);
    return Boolean(action && needsIt(action));
  });
};

/**
 * Whether an accepted pour's source is set down on the bench afterwards (usePlayer3D.parkAfterPour,
 * 2026-11-29): only when it stands free on the bench. A pour into a seated vessel can leave its
 * `location` reading "workbench" (reducer.ts:3872 and the other receiver writes,
 * evidence/C3D_SEATED_POUR_LOCATION_2026-11-29.md §1), so a seat is read from the stored attachments,
 * as the scene draws it (runtimeToScene.ts:361). Parking a seated vessel would lift it out of its
 * seat, and a free move never re-seats it.
 */
export const parksAfterPour = (state: Pick<RuntimeState, "equipmentInstances" | "attachments">, sourceId: string): boolean =>
  state.equipmentInstances.some((instance) => instance.id === sourceId && instance.location === "workbench")
  && !state.attachments.some((relation) => relation.childInstanceId === sourceId);

/** ProcessSidebar.stationLabel: what an optional target shows when the step names no equipment. */
export const stationLabel = (stationId?: string): string => {
  if (!stationId) return "No target required";
  if (stationId === "shelf") return "Equipment shelf";
  if (stationId === "workbench") return "Workbench";
  return equipmentById.get(stationId)?.label ?? stationId;
};

/** ProcessSidebar.submitCalculationLabel: the calculation button's wording. */
export const submitCalculationLabel = (label: string): string => {
  const normalized = label.trim();
  if (normalized.toLowerCase().includes("hardness")) return "Submit hardness calculation";
  if (normalized.toLowerCase().startsWith("calculate ")) return `Submit ${normalized.slice("Calculate ".length).toLowerCase()} calculation`;
  return `Submit ${normalized.toLowerCase()}`;
};

export interface Endpoint {
  definitionId?: string;
  /**
   * The student's choice, else the instance the step names (2026-10-11): with two of a kind on the bench, a lab's
   * 2-propanol trial names its own strip and chamber, and the beacon and the framing follow those, not the first.
   */
  instanceId?: string;
  label: string;
  missing: boolean;
}

/** The instance a step names for its source (a place step's item) or its target. */
const namedInstanceId = (action: ActionDefinition | undefined, end: "source" | "target"): string | undefined =>
  end === "source" ? placedInstanceId(action?.parameters) : stringParam(action, "targetInstanceId");

const endpoint = (state: RuntimeState, selected: string | undefined, expectedDefinitionId: string | undefined,
  required: boolean, optionalLabel: string, showGuidance: boolean, namedId?: string): Endpoint => {
  if (selected) {
    const instance = state.equipmentInstances.find((i) => i.id === selected);
    if (!instance) return { label: "Selected equipment is unavailable", missing: true };
    const mismatched = Boolean(expectedDefinitionId && instance.definitionId !== expectedDefinitionId);
    return { definitionId: instance.definitionId, instanceId: instance.id,
      label: mismatched ? `${instance.label} (does not match required equipment)` : instance.label, missing: mismatched };
  }
  const expected = showGuidance && expectedDefinitionId ? equipmentById.get(expectedDefinitionId)?.label ?? expectedDefinitionId : undefined;
  if (expected) {
    const ofKind = state.equipmentInstances.filter((i) => i.definitionId === expectedDefinitionId);
    const named = ofKind.find((i) => i.id === namedId);
    // The item by the label the Bench list gives it (S12 friction 9, decided 2026-12-14): the one the step names, else
    // the only one of its kind. With several and none named, any of them will do, so the kind is named.
    const item = named ?? (ofKind.length === 1 ? ofKind[0] : undefined);
    return { definitionId: expectedDefinitionId, ...(named ? { instanceId: named.id } : {}),
      label: ofKind.length ? item?.label ?? expected : `${expected} unavailable`, missing: !ofKind.length };
  }
  return required ? { label: showGuidance ? "Not selected" : "Choose…", missing: true } : { label: optionalLabel, missing: false };
};

export interface StepFlow {
  node: ProcessNode;
  action?: ActionDefinition;
  interaction?: ActionInteractionSpec;
  nodeCompleted: boolean;
  inputField?: ActionInputField;
  inputResolution: ActionInputResolution & { field?: ActionInputField };
  inputReady: boolean;
  configurationLock?: ConfigurationLock;
  prerequisitesReady: boolean;
  source: Endpoint;
  target: Endpoint;
  /** Confirm drives the interaction (drag, snap, pour, instrument read). */
  canConfirm: boolean;
  confirmEnabled: boolean;
  /** The notebook and calculation controls, as the 2D sidebar shows them. */
  canRecord: boolean;
  canRecordObservation: boolean;
  canSubmitCalculation: boolean;
  /**
   * A timed series (S19, the temperature-and-time pack, 2026-11-26): the step card's "Record the readings" sends
   * the runtime's time-series intent, which writes the whole series from the part's kinetics model at once, as the
   * 2D sidebar's "Record timed gas data" does.
   */
  canRecordTimeSeries: boolean;
}

export const stepFlow = (args: {
  state: RuntimeState;
  node: ProcessNode;
  action?: ActionDefinition;
  interaction?: ActionInteractionSpec;
  inputValue: string;
  selectedSource?: string;
  selectedTarget?: string;
  showGuidance: boolean;
}): StepFlow => {
  const { state, node, action, interaction, showGuidance } = args;
  const nodeCompleted = state.completedNodes.includes(node.id);
  const inputField = actionInputField(action);
  const inputResolution = { ...resolveActionInput(action, args.inputValue), field: inputField };
  // A value the teacher set up is shown in the step card, not asked for (StepCard): it is ready as set.
  const configuredByTeacher = inputField?.role === "teacherConfiguration" && typeof action?.parameters.configuredValue === "number";
  const inputReady = !inputField || configuredByTeacher || inputResolution.valid;
  const configurationLock = configurationLockFor(action, inputField?.role === "teacherConfiguration" && inputResolution.valid);
  const prerequisites = action?.prerequisites ?? [];
  const prerequisitesReady = prerequisites.every((rule) => displayRulePasses(rule, state, node.id));
  const measurementId = stringParam(action, "measurementId");
  const pending = measurementId ? state.measurements.find((m) => m.id === measurementId) : undefined;
  const supplied = action?.parameters.value;
  const recordEvidence = Boolean(pending
    || (inputField?.mode === "numeric" && inputResolution.valid && inputResolution.value !== undefined)
    || typeof supplied === "number");
  const base = !configurationLock && inputReady && prerequisitesReady && !nodeCompleted;
  const canRecord = action?.verb === "record" && interaction?.type === "recordNotebook" && base && recordEvidence;
  // A bench operation (Pack 2, decided 2026-10-05) is a typed process-control action too: the 3D player
  // performs it from the step card, a click on the vessel or a hand gesture.
  // So is a chromatography operation (Pack 3a): the pencil's lines, a drying wait, the lid, the development.
  // And so are the temperature-change part's stirrer setting and its reading of the highest or lowest temperature
  // (fidelity review, Low, 2026-11-27): the runtime does each from the step's own parameters, and without them the
  // card's button stayed off, so no student could stir, read the extreme or switch the stirrer off.
  const typedNotebookOperation = Boolean(action?.parameters.titrationOperation || action?.parameters.mixOperation || action?.parameters.benchOperation
    || action?.parameters.controlType === "stirrer" || typeof action?.parameters.temperatureEvidenceKind === "string"
    || action?.parameters.chromatographyOperation || action?.parameters.chamberOperation || action?.verb === "developChromatogram"
    || action?.fractionHandling || action?.extractionOperation
    || action?.extractionObservation || action?.extractionIdentity || action?.choiceObservation);
  const configuredObservation = action?.verb === "observe" && inputField !== undefined && inputField !== null;
  const scoped = (action?.verb === "observe" || action?.verb === "record") && typeof action.parameters.evidenceScopeSlotId === "string" && !canRecord;
  const canRecordObservation = interaction?.type === "recordNotebook"
    && (typedNotebookOperation || scoped || configuredObservation || action?.verb === "stressEquilibrium" || (action?.verb === "observe" && Boolean(stringParam(action, "note"))))
    && base;
  // A wrong answer is kept as a failed calculation and the step stays open; the runtime replaces it on the next
  // submission. So only a calculation that did not fail (passed, or written by another step) settles the step's id.
  // 2D blocks any recorded one, which leaves a wrong answer stuck (fidelity review, 2026-10-10).
  const calculationId = stringParam(action, "calculationId");
  const calculationSettled = calculationId ? state.calculations.some((c) => c.id === calculationId && c.passed !== false) : false;
  const canSubmitCalculation = action?.verb === "calculate" && interaction?.type === "submitCalculation" && base && !calculationSettled
    && rulesPass(prerequisites, state, "measurementRecorded") && rulesPass(prerequisites, state, "notebookEntry") && rulesPass(prerequisites, state, "dataSeriesRecorded");
  const canRecordTimeSeries = interaction?.type === "recordTimeSeries" && base;
  const canConfirm = usesAccessibleConfirmation(interaction);
  const sourceRequired = interactionRequiresSource(interaction);
  const targetRequired = interactionRequiresTarget(interaction);
  const source = endpoint(state, args.selectedSource, sourceDefinitionFor(action, interaction), sourceRequired, "No source required", showGuidance,
    namedInstanceId(action, "source"));
  const target = endpoint(state, args.selectedTarget, targetDefinitionFor(action, interaction), targetRequired, stationLabel(interaction?.stationId), showGuidance,
    namedInstanceId(action, "target"));
  const missingRequired = canConfirm && ((sourceRequired && source.missing) || (targetRequired && target.missing));
  const confirmEnabled = canConfirm && !configurationLock && inputReady && prerequisitesReady && !nodeCompleted && !missingRequired;
  return { node, action, interaction, nodeCompleted, inputField: inputField ?? undefined, inputResolution, inputReady, configurationLock,
    prerequisitesReady, source, target, canConfirm, confirmEnabled, canRecord, canRecordObservation, canSubmitCalculation, canRecordTimeSeries };
};
