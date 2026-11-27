import { getInteractionZone } from "../../domain/interactionZones";
import { resolveActionInteraction } from "../../domain/interactions";
import type { ActionDefinition, ActionInteractionSpec, ProcessNode, RuntimeState } from "../../domain/types";
import { resolveActionInput, type ActionInputResolution } from "../../runtime/actionInputs";
import { zoneOccupancy } from "../../runtime/attachments";
import { createRuntimeState, getActions, getProcess, type RuntimeDefinition } from "../../runtime/createRuntime";
import { resolveInteractionIntent, type RuntimeInteractionIntent } from "../../runtime/interactionIntents";
import { performRuntimeAction } from "../../runtime/reducer";
import { benchMoveRequest, benchOpStepFor, intentTypeForInteraction, mergeActionInput } from "../adapters/sceneToIntent";
import { displayRulePasses, stepFlow } from "../player/stepRules";
import { answerFor, waitBeforeMs } from "./answers";

/**
 * The automatic player (S02): plays a compiled experiment, or a single technique with its configuration already
 * applied, through the same runtime and the same adapter functions the 3D player uses, and says where it stopped
 * and why, in the runtime's own words. It knows nothing of shelves, scenes or test libraries, and names no step,
 * experiment or equipment.
 */
export interface AutoPlayOptions {
  /** By action id; overrides what the player would type. */
  answers?: Record<string, string | number>;
  /** By action id; a bench item to put on the bench before the step's first try. */
  moves?: Record<string, string>;
  /** Stop before this step. */
  untilNodeId?: string;
  /** The same, named by the step's action. */
  untilActionId?: string;
  /** Loop guard: the most runtime actions to perform, moves included. */
  maxActions?: number;
  /** Play a drop-to-the-line step wrongly on purpose: drops past the count (negative for short), then drawn back. */
  mistakes?: { extraDrops?: number; drawnBackDrops?: number };
  /** Called at the start (with no step) and after each completed step. */
  observe?: (state: RuntimeState, node: ProcessNode | null) => void;
  /** Called before each try at a step begins, once the items it needs are on the bench (S20). */
  beforeStep?: (state: RuntimeState, node: ProcessNode) => void;
  /**
   * Called after each runtime action the player keeps, with the step it was for: a free move (no action) or a try
   * at the step (the step's action). Never for a try it undoes, nor for one it makes only to test an answer.
   */
  afterAction?: (state: RuntimeState, node: ProcessNode, action: ActionDefinition | undefined) => void;
}

export interface AutoPlayStop {
  kind: "refused" | "cannot-perform" | "needs-answer" | "loop-limit";
  nodeId: string;
  actionId: string;
  /** The part the step came from, from the compiled manifest, when there is one. */
  instanceId?: string;
  /** The runtime's own message, word for word, where there is one. */
  reason: string;
}

export interface AutoPlayResult {
  /** True when the run reached a completed step with no way on. False when it stopped, or stopped where asked. */
  completes: boolean;
  state: RuntimeState;
  completedNodeIds: string[];
  actionsPerformed: number;
  /** Why the run stopped short; absent when it completed or stopped before the step it was asked to stop at. */
  stop?: AutoPlayStop;
}

/** The tries a step gets before the player gives up on it, as the hand-written copies allowed. */
const TRIES_PER_STEP = 40;
/** The most drops sent in one squeeze of the pipette. */
const DROPS_PER_SQUEEZE = 40;
/** Where a moved item is put down: open bench in front of the student, as the copies put it. */
const MOVE_POINT = { x: 300, y: 380 };
const MOVE_Z_INDEX = 50;

const stepAt = (definition: RuntimeDefinition, state: RuntimeState) => {
  const node = getProcess(definition).nodes.find((candidate) => candidate.id === state.currentNodeId);
  const action = node?.actionId ? getActions(definition).find((candidate) => candidate.id === node.actionId) : undefined;
  return { node, action, interaction: action ? resolveActionInteraction(action) : undefined };
};

/**
 * The drops a drop-to-the-line step needs: those that deliver the set volume from a pipette's line, or that bring
 * the target to its mark from where it stands now, at the step's drop volume, rounded.
 */
export const dropsToTheLine = (action: ActionDefinition, state: RuntimeState): number => {
  const p = action.parameters;
  const level = state.equipmentInstances.find((instance) => instance.id === String(p.targetInstanceId))?.contents.volumeMl ?? 0;
  const ml = p.markDispense === "source" ? Number(p.deliverMl) : Number(p.markVolumeMl) - level;
  return Math.round(ml / Number(p.dropVolumeMl));
};

/**
 * The free moves a student makes before a step, worked out from what the step declares (S02). Each item is put on
 * open bench in front of the student, as the 3D player's drag to the bench does:
 * - a step handled with a tool (`handledWithDefinitionId`, the tongs): one of that kind, if none is on the bench;
 * - a target that must stand on the bench (`requireTargetUnseated`): lifted off whatever holds it;
 * - the item a bench operation is done with (the adapter's `toolInstanceId`): brought from the shelf, or lifted off
 *   an instrument some step reads (an item stays on a balance's pan only to be weighed). Seated anywhere else, on
 *   a pad or a ring stand, it is where the operation wants it, and stays;
 * - whatever fills the seat a placement aims at (S19 pack 5, 2026-11-24): the last weighing's boat or watch glass
 *   still on the balance's pan, lifted off before the next item goes on, as a student clears the pan. The runtime
 *   refuses a full seat, so a run that played before never reaches this.
 */
export const movesFor = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition): string[] => {
  const p = action.parameters;
  const byId = (id: unknown) => (typeof id === "string" ? state.equipmentInstances.find((instance) => instance.id === id) : undefined);
  const holderOf = (id: string) => state.attachments.find((relation) => relation.childInstanceId === id)?.parentInstanceId;
  const instruments = new Set(getActions(definition)
    .filter((candidate) => resolveActionInteraction(candidate)?.type === "readInstrument")
    .map((candidate) => candidate.parameters.targetInstanceId));
  const moves: string[] = [];
  const tool = p.handledWithDefinitionId;
  if (typeof tool === "string" && !state.equipmentInstances.some((instance) => instance.definitionId === tool && instance.location === "workbench")) {
    const spare = state.equipmentInstances.find((instance) => instance.definitionId === tool);
    if (spare) moves.push(spare.id);
  }
  const target = p.requireTargetUnseated === true ? byId(p.targetInstanceId) : undefined;
  if (target && holderOf(target.id)) moves.push(target.id);
  const worked = byId(benchOpStepFor(action, false)?.toolInstanceId);
  if (worked) {
    const holder = holderOf(worked.id);
    if (worked.location === "shelf" || (holder !== undefined && instruments.has(holder))) moves.push(worked.id);
  }
  const seat = p.location === "snapZone" ? getInteractionZone(typeof p.snapZoneId === "string" ? p.snapZoneId : undefined) : undefined;
  const seatOwner = seat ? byId(p.targetInstanceId) : undefined;
  if (seat && seatOwner) {
    const others = zoneOccupancy(state, seatOwner.id, seat.id).filter((relation) => relation.childInstanceId !== p.equipmentInstanceId);
    if (others.length >= seat.maxOccupancy) moves.push(...others.map((relation) => relation.childInstanceId));
  }
  return moves;
};

interface Sent { state: RuntimeState; refusal?: string; performed: number }

/**
 * One intent the way the 3D player's runIntent sends it: the step's entry merged in, resolved, then performed.
 * A refusal is the resolver's message, or the error the runtime added as it performed.
 */
const send = (definition: RuntimeDefinition, state: RuntimeState, action: ActionDefinition, input: ActionInputResolution,
  intent: RuntimeInteractionIntent): Sent => {
  const resolved = resolveInteractionIntent(definition, state, mergeActionInput(intent, input, action));
  if (!resolved.ok) return { state, refusal: resolved.feedback.message, performed: 0 };
  const next = performRuntimeAction(definition, state, resolved.request);
  const error = next.feedbackQueue.slice(state.feedbackQueue.length).find((entry) => entry.severity === "error");
  return { state: next, refusal: error?.message, performed: 1 };
};

/**
 * Plays `play` as if `ms` more had passed, for the wait a student makes before a step (`waitBeforeMs`: watching an
 * endpoint's colour last). The runtime reads the computer's clock for it, so the clock is moved on for this one
 * synchronous call and put back after; the player never sleeps.
 */
const afterWaiting = <T>(ms: number, play: () => T): T => {
  if (ms <= 0) return play();
  const now = Date.now;
  Date.now = () => now() + ms;
  try {
    return play();
  } finally {
    Date.now = now;
  }
};

interface Attempt { state: RuntimeState; refusal?: string; needsAnswer?: boolean; cannotPerform?: boolean; performed: number }

/** The steps a student does only from the step card: a record, a calculation, a timed series. */
const CARD_ONLY = new Set(["recordNotebook", "submitCalculation", "recordTimeSeries"]);

/**
 * Why the step card leaves its button off at a card-only step, or undefined when it is on. It asks stepRules'
 * `stepFlow`, the function the card itself asks (fidelity review, Low, 2026-11-27): the lock, the prerequisites as
 * the card counts them, the entry, and for a record the evidence it records.
 */
const cardButtonOff = (state: RuntimeState, node: ProcessNode, action: ActionDefinition, interaction: ActionInteractionSpec,
  text: string): string | undefined => {
  const flow = stepFlow({ state, node, action, interaction, inputValue: text, showGuidance: false });
  const on = interaction.type === "recordNotebook" ? flow.canRecord || flow.canRecordObservation
    : interaction.type === "submitCalculation" ? flow.canSubmitCalculation : flow.canRecordTimeSeries;
  if (on) return undefined;
  if (flow.configurationLock) return flow.configurationLock.message;
  const unmet = (action.prerequisites ?? []).find((rule) => !displayRulePasses(rule, state, node.id));
  if (unmet) return `The step card's button stays off until this is done: ${unmet.label}.`;
  if (!flow.inputReady) return flow.inputResolution.error ?? "The step card's button stays off until the entry is valid.";
  return "The step card's button stays off at this step: it has nothing it can record or submit.";
};

const attempt = (definition: RuntimeDefinition, state: RuntimeState, options: AutoPlayOptions): Attempt => {
  const { node, action, interaction } = stepAt(definition, state);
  if (!node || !action || !interaction) return { state, refusal: undefined, performed: 0 };
  // The step card's buttons send "programmatic" intents (usePlayer3D's recordEvidence and the rest), so the player
  // does too. It sent "keyboard" until 2026-11-27; nothing in the runtime reads an intent's origin.
  const mainIntent = { origin: "programmatic", type: intentTypeForInteraction[interaction.type] } as RuntimeInteractionIntent;
  const trial = (text: string) => {
    const tried = send(definition, state, action, resolveActionInput(action, text), mainIntent);
    return tried.refusal ? undefined : tried.state;
  };
  const answer = answerFor(definition, state, action, node.id, options.answers?.[action.id], trial);
  const input = resolveActionInput(action, answer.text);
  const needsAnswer = !answer.text.trim() && Boolean(input.field?.required) && input.field?.role === "studentResponse";

  // A record, a calculation or a timed series is made only from the step card (its button, a key, the instrument's
  // control), and each waits until the entry is valid (stepRules' `inputReady`): a required entry left empty, or a
  // number out of range, cannot be sent, so the player does not send it either. The runtime would take some of
  // them, writing the step's prompt where the student's answer belongs. A value the teacher set up is ready as set.
  // Any other step can also be done on the bench, which does not wait for the entry, so there the runtime decides.
  const configuredByTeacher = input.field?.role === "teacherConfiguration" && typeof action.parameters.configuredValue === "number";
  const cardOnly = CARD_ONLY.has(interaction.type);
  if (cardOnly && input.field && !configuredByTeacher && !input.valid) return { state, refusal: input.error, needsAnswer, performed: 0 };

  if (interaction.type !== "dispenseDrops") {
    const sent = afterWaiting(waitBeforeMs(action, answer.text), () => send(definition, state, action, input, mainIntent));
    // Where the runtime refuses, its own words say why, as before. Where it takes a card-only step the card would
    // not have let the student send, the try is undone and the run stops: no student gets past that step.
    const off = cardOnly && !sent.refusal ? cardButtonOff(state, node, action, interaction, answer.text) : undefined;
    if (off) return { state, refusal: off, cannotPerform: true, performed: 0 };
    if (sent.performed) options.afterAction?.(sent.state, node, action);
    return { ...sent, needsAnswer: needsAnswer && Boolean(sent.refusal) };
  }
  // A drop-to-the-line step: the drops, a squeeze at a time; any drawn back; then "at the line".
  let current: Sent = { state, performed: 0 };
  const run = (intent: RuntimeInteractionIntent) => {
    const sent = send(definition, current.state, action, input, intent);
    current = { ...sent, performed: current.performed + sent.performed };
    if (sent.performed) options.afterAction?.(current.state, node, action);
    return !sent.refusal;
  };
  const drops = dropsToTheLine(action, state) + (options.mistakes?.extraDrops ?? 0);
  for (let sent = 0; sent < drops; sent += DROPS_PER_SQUEEZE) {
    const dropCount = Math.min(DROPS_PER_SQUEEZE, drops - sent);
    if (!run({ origin: "programmatic", type: "dispenseDropIntent", runtimeParameters: { dropCount } } as RuntimeInteractionIntent)) return current;
  }
  const drawnBack = options.mistakes?.drawnBackDrops;
  if (drawnBack && !run({ origin: "programmatic", type: "dispenseDrawBackIntent", runtimeParameters: { dropCount: drawnBack } } as RuntimeInteractionIntent)) {
    return current;
  }
  run({ origin: "programmatic", type: "dispenseCompleteIntent" } as RuntimeInteractionIntent);
  return current;
};

/**
 * One try at the current step, as a student makes it from the step card: what the player would type (or the
 * caller's answer), and for a drop-to-the-line step the whole run of drops. Never throws, and moves nothing onto
 * the bench first; `refusal` is the runtime's own message.
 */
export const attemptStep = (definition: RuntimeDefinition, state: RuntimeState, options: AutoPlayOptions = {}): { state: RuntimeState; refusal?: string } => {
  const result = attempt(definition, state, options);
  return { state: result.state, refusal: result.refusal };
};

const partOf = (definition: RuntimeDefinition, nodeId: string) =>
  ("compositionManifest" in definition ? definition.compositionManifest?.origins : undefined)?.find((origin) => origin.nodeId === nodeId)?.instanceId;

/**
 * Plays from the start, following the step the runtime names as current, until the run completes, a step is
 * refused or cannot be performed, an answer is missing, the loop guard trips, or the step asked to stop before.
 */
export const autoPlay = (definition: RuntimeDefinition, options: AutoPlayOptions = {}): AutoPlayResult => {
  let state = createRuntimeState(definition);
  const completedNodeIds: string[] = [];
  let actionsPerformed = 0;
  const maxActions = options.maxActions ?? Number.POSITIVE_INFINITY;
  options.observe?.(state, null);
  const finish = (completes: boolean, stop?: Omit<AutoPlayStop, "instanceId">): AutoPlayResult => ({
    completes, state, completedNodeIds, actionsPerformed,
    ...(stop ? { stop: { ...stop, ...(partOf(definition, stop.nodeId) ? { instanceId: partOf(definition, stop.nodeId) } : {}) } } : {}),
  });

  for (;;) {
    const { node, action, interaction } = stepAt(definition, state);
    if (!node) return finish(false, { kind: "cannot-perform", nodeId: state.currentNodeId, actionId: "", reason: `The run names no step "${state.currentNodeId}".` });
    if (state.completedNodes.includes(node.id)) return finish(true);
    if (node.id === options.untilNodeId || (node.actionId !== undefined && node.actionId === options.untilActionId)) return finish(false);
    const where = { nodeId: node.id, actionId: node.actionId ?? "" };
    if (!action || !interaction) {
      return finish(false, { kind: "cannot-perform", ...where, reason: action ? `"${action.id}" has no interaction a student can perform.` : "The step names no action." });
    }
    const given = options.moves?.[action.id];
    for (const moved of given ? [given] : movesFor(definition, state, action)) {
      state = performRuntimeAction(definition, state, benchMoveRequest(moved, MOVE_POINT, MOVE_Z_INDEX));
      actionsPerformed += 1;
      options.afterAction?.(state, node, undefined);
    }
    options.beforeStep?.(state, node);
    // Again until the step is complete, as its own parameters require (a rinse in portions, a pour in parts);
    // a failed try that sends the run back along a retry edge leaves the step, and the loop follows the runtime.
    for (let tries = 0; !state.completedNodes.includes(node.id) && state.currentNodeId === node.id; tries += 1) {
      if (tries === TRIES_PER_STEP || actionsPerformed >= maxActions) {
        // A step left open (a calculation marked wrong) is not refused; the runtime's last word on it says why.
        const said = state.feedbackQueue.filter((entry) => entry.nodeId === node.id).at(-1)?.message;
        return finish(false, { kind: "loop-limit", ...where, reason: tries < TRIES_PER_STEP
          ? `Stopped at the limit of ${maxActions} actions.` : said ?? `Not complete after ${TRIES_PER_STEP} tries.` });
      }
      const result = attempt(definition, state, options);
      state = result.state;
      actionsPerformed += result.performed;
      if (result.refusal) {
        return finish(false, { kind: result.cannotPerform ? "cannot-perform" : result.needsAnswer ? "needs-answer" : "refused", ...where, reason: result.refusal });
      }
    }
    if (state.completedNodes.includes(node.id)) {
      completedNodeIds.push(node.id);
      options.observe?.(state, node);
    }
  }
};

/** The state just before a named step: an experiment's or a single technique's. Throws if the run stops first. */
export const playTo = (definition: RuntimeDefinition, stopBefore: { nodeId?: string; actionId?: string }, options: AutoPlayOptions = {}): RuntimeState => {
  const result = autoPlay(definition, { ...options, untilNodeId: stopBefore.nodeId, untilActionId: stopBefore.actionId });
  if (result.stop) throw new Error(`${result.stop.nodeId}: ${result.stop.reason}`);
  if (result.completes) throw new Error(`The run completed without reaching ${stopBefore.nodeId ?? stopBefore.actionId}.`);
  return result.state;
};
