import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { RuntimeState } from "../../domain/types";
import { filtrationTechnique } from "../../domain/fixtures";
import { usePlayerRuntime } from "../../player/usePlayerRuntime";
import { createRuntimeState, getProcess } from "../../runtime";
import { createBlankStudioTechniqueLab } from "../../studio/studioArtifact";
import { STUDIO3D_DRAFT_KEY, useStudio3DDraft } from "../studio/useStudio3DDraft";

/**
 * Two changes Emil approved after S09 (2026-11-11). The player's runtime hook can start from a given state (Studio 3D's
 * "Preview from here"), so the 3D copy of it is gone. And the Undo on a technique-mode "Deleted" toast, which is the
 * `undo` of the render before the deletion, undoes the deletion and nothing else.
 */

describe("the player's runtime hook started from a state", () => {
  const [first, second] = getProcess(filtrationTechnique).nodes;
  const fresh = createRuntimeState(filtrationTechnique, "guided");
  const partway: RuntimeState = { ...fresh, currentNodeId: second.id, completedNodes: [first.id] };

  it("starts there, and reset goes back there in the mode the player is in", () => {
    const { result } = renderHook(() => usePlayerRuntime(filtrationTechnique, "guided", undefined, 0, partway));
    expect(result.current.state.currentNodeId).toBe(second.id);
    expect(result.current.state.completedNodes).toEqual([first.id]);
    act(() => { result.current.setMode("assessment"); });
    act(() => { result.current.reset(); });
    expect(result.current.state).toEqual({ ...partway, mode: "assessment" });
  });

  it("starts again from a fresh state when the starting state is taken away", () => {
    const { result, rerender } = renderHook(({ start }: { start?: RuntimeState }) => usePlayerRuntime(filtrationTechnique, "guided", undefined, 0, start),
      { initialProps: { start: partway } as { start?: RuntimeState } });
    rerender({ start: undefined });
    expect(result.current.state.currentNodeId).toBe(fresh.currentNodeId);
    expect(result.current.state.completedNodes).toEqual([]);
  });

  it("starts fresh when given no starting state, as the 2D player calls it", () => {
    const { result } = renderHook(() => usePlayerRuntime(filtrationTechnique, "guided"));
    expect(result.current.state.currentNodeId).toBe(fresh.currentNodeId);
    expect(result.current.state.completedNodes).toEqual([]);
  });
});

describe("the Undo on a technique-mode toast", () => {
  beforeEach(() => window.localStorage.removeItem(STUDIO3D_DRAFT_KEY));

  const titled = (title: string) => ({ ...createBlankStudioTechniqueLab(), title });

  it("undoes the deletion only, though it is the undo of the render before the deletion", () => {
    const { result } = renderHook(() => useStudio3DDraft());
    act(() => { result.current.commit("Rename", [{ type: "replaceDraft", draft: titled("Before the deletion") }]); });
    // The toast is made in the same event as the deletion, so it holds this render's undo.
    const toastUndo = result.current.undo;
    act(() => { result.current.commit("Delete", [{ type: "replaceDraft", draft: titled("After the deletion") }]); });
    act(() => { toastUndo(); });
    expect(result.current.draft.title).toBe("Before the deletion");
    expect(result.current.canUndo).toBe(true);
    act(() => { result.current.redo(); });
    expect(result.current.draft.title).toBe("After the deletion");
  });
});
