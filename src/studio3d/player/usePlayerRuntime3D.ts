import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RuntimeActionRequest, RuntimeState } from "../../domain/types";
import {
  appendFailedAssessmentAttempt,
  createRuntimeState,
  getActions,
  getProcess,
  performRuntimeAction,
  type RuntimeDefinition,
} from "../../runtime";

/**
 * The 3D player's runtime state: the 2D player's `usePlayerRuntime` (src/player/usePlayerRuntime.ts), which the 3D
 * player used until stage S09, with one more ability: it can start from a given state. The Studio's "Preview from
 * here" plays an experiment to the first step of a part with the automatic player (`playTo`) and opens the player
 * there, with the earlier parts' work done; Restart goes back to that state. Every change is still
 * `performRuntimeAction`, so nothing here is more lenient than the runtime.
 *
 * It is a copy because `src/player/` is not 3D code and was not to be changed in S09; giving the 2D hook a starting
 * state and using it here again would remove the copy (offered in the S09 evidence note). Only what the 3D player
 * uses is kept: the 2D player's `performIntents` is not.
 */
export interface RuntimeStart {
  /** Start at this step, with an otherwise fresh state (the technique preview's focus, plan §4.6). */
  nodeId?: string;
  /** A new version moves to `nodeId` again. */
  version?: number;
  /** Start from this state instead of a fresh one; Restart returns to it. */
  state?: RuntimeState;
}

export const usePlayerRuntime3D = (
  definition: RuntimeDefinition,
  initialMode: RuntimeState["mode"] = "guided",
  start: RuntimeStart = {},
) => {
  const { nodeId: focusNodeId, version: focusVersion = 0, state: startState } = start;
  const focusedNodeId = useCallback(
    () => (focusNodeId && getProcess(definition).nodes.some((node) => node.id === focusNodeId) ? focusNodeId : undefined),
    [definition, focusNodeId],
  );
  const createStartState = useCallback(
    (nextMode: RuntimeState["mode"]) => {
      const nextState = startState ? { ...startState, mode: nextMode } : createRuntimeState(definition, nextMode);
      const nodeId = focusedNodeId();
      return nodeId ? { ...nextState, currentNodeId: nodeId } : nextState;
    },
    [definition, focusedNodeId, startState],
  );
  const [mode, setMode] = useState<RuntimeState["mode"]>(initialMode);
  const [state, setState] = useState(() => createStartState(initialMode));
  const stateRef = useRef(state);
  const commitState = useCallback((nextState: RuntimeState) => {
    stateRef.current = nextState;
    setState(nextState);
    return nextState;
  }, []);
  stateRef.current = state;
  const process = useMemo(() => getProcess(definition), [definition]);
  const actions = useMemo(() => getActions(definition), [definition]);
  const currentNode = process.nodes.find((node) => node.id === state.currentNodeId) ?? process.nodes[0];
  const expectedAction = actions.find((action) => action.id === currentNode?.actionId);

  // Another definition, or another starting state, starts again.
  const startKey = useRef({ id: definition.id, state: startState });
  useLayoutEffect(() => {
    if (startKey.current.id === definition.id && startKey.current.state === startState) return;
    startKey.current = { id: definition.id, state: startState };
    commitState(createStartState(stateRef.current.mode));
  }, [commitState, createStartState, definition.id, startState]);

  useLayoutEffect(() => {
    const nodeId = focusedNodeId();
    if (!nodeId) return;
    const current = stateRef.current;
    if (current.currentNodeId !== nodeId) commitState({ ...current, currentNodeId: nodeId });
  }, [commitState, focusedNodeId, focusVersion]);

  const performAction = useCallback(
    (request: RuntimeActionRequest) => commitState(performRuntimeAction(definition, stateRef.current, request)),
    [commitState, definition],
  );

  const reset = useCallback(() => commitState(createStartState(stateRef.current.mode)), [commitState, createStartState]);

  const getState = useCallback(() => stateRef.current, []);

  const switchMode = useCallback(
    (nextMode: RuntimeState["mode"]) => {
      setMode(nextMode);
      commitState({ ...stateRef.current, mode: nextMode });
    },
    [commitState],
  );

  const recordAssessmentFailure = useCallback(
    (message: string) => {
      const current = stateRef.current;
      if (current.mode !== "assessment") return;
      const node = getProcess(definition).nodes.find((candidate) => candidate.id === current.currentNodeId);
      const action = node?.actionId ? getActions(definition).find((candidate) => candidate.id === node.actionId) : undefined;
      if (!node || !action) return;
      commitState(appendFailedAssessmentAttempt(current, {
        nodeId: node.id,
        actionId: action.id,
        verb: action.verb,
        message,
        timestamp: new Date().toISOString(),
      }));
    },
    [commitState, definition],
  );

  return {
    actions,
    currentNode,
    expectedAction,
    mode,
    performAction,
    process,
    recordAssessmentFailure,
    reset,
    setMode: switchMode,
    state,
    getState,
  };
};
