import { act, fireEvent, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { filtrationTechnique } from "../../domain/fixtures";
import type { BenchEngine } from "../bench/BenchEngine";
import { DRAG_START_PX, useBenchCarry } from "../bench/input/useBenchCarry";
import { usePlayer3D } from "../player/usePlayer3D";

/**
 * Taking an item off the shelf with the mouse, by touch and by hand (the shelf in place of the tray, approved 2026-10-11):
 * a drag from a shelf item starts the tray's own carry (the mouse drags and drops, decided 2026-10-22), letting go on
 * the bench runs `dropFromTray`'s intent or move, and letting go back over the shelf puts it back on its spot with
 * nothing changed. jsdom has no WebGL, so the engine is a fake
 * that answers where the pointer is: over a shelf item, over the shelf, or over the bench.
 */

const fakeEngine = () => {
  const canvas = document.createElement("canvas");
  canvas.setPointerCapture = vi.fn();
  canvas.releasePointerCapture = vi.fn();
  canvas.hasPointerCapture = () => false;
  document.body.appendChild(canvas);
  const where = { shelfItem: undefined as string | undefined, benchItem: undefined as string | undefined, overShelf: false };
  const engine = {
    canvasElement: canvas,
    pick: () => where.benchItem,
    pickControl: () => undefined,
    pickShelf: () => where.shelfItem,
    overShelf: () => where.overShelf,
    onShelf: (id: string) => id === where.shelfItem,
    carryPointAt: () => ({ xMm: 0, yMm: 120, surfaceMm: 0 }),
    benchPointAt: () => ({ xMm: 0, yMm: 120 }),
    screenPoint: () => ({ x: 0, y: 0 }),
    previewCarry: vi.fn(),
    endCarryPreview: vi.fn(),
    setTargetRing: vi.fn(),
    setToolHeld: vi.fn(),
    setToolLoad: vi.fn(),
    holdCameraInput: vi.fn(),
    sync: vi.fn(() => Promise.resolve()),
    tipOffsetMm: () => undefined,
    solidRestOffsetMm: () => undefined,
  };
  return { engine, where, canvas };
};

const setUp = (onRender?: () => void) => {
  const fake = fakeEngine();
  const hook = renderHook(() => {
    onRender?.();
    const player = usePlayer3D(filtrationTechnique);
    const carry = useBenchCarry(fake.engine as unknown as BenchEngine, player, () => undefined);
    return { player, carry };
  });
  const first = hook.result.current.player.scene.tray[0];
  fake.where.shelfItem = first.instanceId;
  const location = () => hook.result.current.player.runtime.getState().equipmentInstances.find((i) => i.id === first.instanceId)?.location;
  const press = (x: number, y: number, pointerType = "mouse") => act(() => { fireEvent.pointerDown(fake.canvas, { button: 0, pointerType, clientX: x, clientY: y, pointerId: 1 }); });
  const up = (x: number, y: number, pointerType = "mouse") => act(() => { fireEvent.pointerUp(window, { button: 0, pointerType, clientX: x, clientY: y, pointerId: 1 }); });
  const move = (x: number, y: number, pointerType = "mouse") => act(() => { fireEvent.pointerMove(window, { pointerType, clientX: x, clientY: y, pointerId: 1 }); });
  return { ...fake, hook, first, location, press, up, move };
};

describe("taking an item off the shelf", () => {
  afterEach(() => { document.body.innerHTML = ""; });

  it("with the mouse: a drag takes it, the item itself follows the pointer onto the bench, and letting go sets it down", () => {
    const t = setUp();
    expect(t.location()).toBe("shelf");
    t.press(100, 80);
    t.move(100 + DRAG_START_PX - 1, 80);
    // Held, but it stays on its spot until the pointer moves away: it may still be a click.
    expect(t.engine.previewCarry).not.toHaveBeenCalled();
    t.move(300, 400);
    expect(t.hook.result.current.carry.carrying).toBe(true);
    // The item drawn lifted toward the bench point under the pointer, not a thumbnail.
    expect(t.engine.previewCarry).toHaveBeenCalledWith(t.first.instanceId, 0, 120, expect.any(Number));
    t.where.shelfItem = undefined;
    t.up(300, 400);
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).not.toBe("shelf");
  });

  it(`with the mouse: a click, or a press that moves under ${DRAG_START_PX} px, places it in its own slot`, () => {
    const t = setUp();
    t.press(100, 80);
    t.move(100 + DRAG_START_PX - 1, 80);
    t.up(100 + DRAG_START_PX - 1, 80);
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).not.toBe("shelf");
  });

  it("with the mouse: dragged back over the shelf and let go, it goes back on its spot, and nothing changes", async () => {
    const t = setUp();
    const before = t.hook.result.current.player.runtime.getState();
    t.press(100, 80);
    t.move(300, 400);
    t.where.overShelf = true;
    t.move(160, 90);
    t.up(160, 90);
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).toBe("shelf");
    expect(t.hook.result.current.player.runtime.getState().equipmentInstances).toEqual(before.equipmentInstances);
    // Drawn on its spot again, and said where.
    expect(t.engine.sync).toHaveBeenCalled();
    // Announced on a short timer (usePlayer3D's announce).
    await waitFor(() => expect(t.hook.result.current.player.announcement).toMatch(/^Put back on the shelf\. Nothing moved\./));
  });

  it("with the mouse: the camera stays held for the whole drag, however often the player redraws", () => {
    const t = setUp();
    t.press(100, 80);
    expect(t.engine.holdCameraInput).toHaveBeenLastCalledWith(true);
    t.move(300, 400);
    t.move(320, 410);
    t.hook.rerender();
    // The pointer listeners are attached once per engine, so a redraw no longer lets the view slide with the item.
    expect(t.engine.holdCameraInput).not.toHaveBeenCalledWith(false);
    t.up(320, 410);
    expect(t.engine.holdCameraInput).toHaveBeenLastCalledWith(false);
  });

  it("with the mouse: dragging over the same kind of spot redraws the item, not the player", () => {
    let renders = 0;
    const t = setUp(() => { renders += 1; });
    t.press(100, 80);
    t.move(300, 400);
    const drawn = renders;
    for (let step = 1; step <= 5; step += 1) t.move(300 + step * 10, 400 + step * 5);
    expect(t.engine.previewCarry).toHaveBeenCalledTimes(6);
    // The callout's words and kind are unchanged, so it is not set again (the player docks it).
    expect(renders).toBe(drawn);
  });

  it("with the mouse: Esc while dragging puts it back", () => {
    const t = setUp();
    t.press(100, 80);
    t.move(300, 400);
    act(() => { fireEvent.keyDown(window, { key: "Escape" }); });
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).toBe("shelf");
  });

  it("with the mouse: a bench item dragged and let go moves there, clear of everything else", () => {
    const t = setUp();
    t.press(100, 80);
    t.up(100, 80);
    expect(t.location()).toBe("workbench");
    const placed = () => t.hook.result.current.player.runtime.getState().equipmentInstances.find((i) => i.id === t.first.instanceId)!;
    const from = { x: placed().x, y: placed().y };
    t.where.shelfItem = undefined;
    t.where.benchItem = t.first.instanceId;
    t.press(400, 300);
    t.move(400 + DRAG_START_PX - 1, 300);
    expect(t.hook.result.current.carry.carrying).toBe(false);
    t.move(450, 320);
    expect(t.hook.result.current.carry.carrying).toBe(true);
    t.up(450, 320);
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(placed().location).toBe("workbench");
    expect({ x: placed().x, y: placed().y }).not.toEqual(from);
  });

  it("by touch: press, drag onto the bench and lift sets it down; a tap places it in its own slot", () => {
    const t = setUp();
    t.press(100, 80, "touch");
    expect(t.engine.holdCameraInput).toHaveBeenCalledWith(true);
    t.move(300, 400, "touch");
    expect(t.hook.result.current.carry.carrying).toBe(true);
    t.up(300, 400, "touch");
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).not.toBe("shelf");

    const tap = setUp();
    tap.press(100, 80, "touch");
    tap.up(100, 80, "touch");
    expect(tap.location()).not.toBe("shelf");
  });

  it("by touch: dragged back over the shelf and lifted, it goes back on its spot", () => {
    const t = setUp();
    t.press(100, 80, "touch");
    t.move(300, 400, "touch");
    t.where.overShelf = true;
    t.move(110, 85, "touch");
    t.up(110, 85, "touch");
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).toBe("shelf");
  });
});

describe("taking an item off the shelf by hand (tray-to-shelf build, phase 3)", () => {
  // jsdom has no layout: say which element is under the hand.
  const under = (element: Element | null) => Object.defineProperty(document, "elementFromPoint", { value: () => element, configurable: true });
  afterEach(() => { Reflect.deleteProperty(document, "elementFromPoint"); document.body.innerHTML = ""; });

  it("a grip takes it, the item itself follows the hand onto the bench, and letting go there sets it down", () => {
    const t = setUp();
    under(t.canvas);
    let taken = false;
    act(() => { taken = t.hook.result.current.carry.startGestureTrayCarry(t.first.definitionId, t.first.instanceId); });
    expect(taken).toBe(true);
    expect(t.hook.result.current.carry.gestureCarrying).toBe(true);
    act(() => { t.hook.result.current.carry.gestureCarryTo(300, 400); });
    // The item drawn lifted toward the bench point under the hand, not a thumbnail.
    expect(t.engine.previewCarry).toHaveBeenCalledWith(t.first.instanceId, 0, 120, expect.any(Number));
    act(() => { t.hook.result.current.carry.releaseGesture(300, 400); });
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).not.toBe("shelf");
  });

  it("let go off the bench, it goes back on its spot and nothing changes", async () => {
    const t = setUp();
    const before = t.hook.result.current.player.runtime.getState().equipmentInstances;
    under(t.canvas);
    act(() => { t.hook.result.current.carry.startGestureTrayCarry(t.first.definitionId, t.first.instanceId); });
    act(() => { t.hook.result.current.carry.gestureCarryTo(300, 400); });
    // Over a panel, say, not the bench.
    under(document.body);
    act(() => { t.hook.result.current.carry.gestureCarryTo(20, 20); });
    act(() => { t.hook.result.current.carry.releaseGesture(20, 20); });
    expect(t.hook.result.current.carry.carrying).toBe(false);
    expect(t.location()).toBe("shelf");
    expect(t.hook.result.current.player.runtime.getState().equipmentInstances).toEqual(before);
    // Said where, on usePlayer3D's short timer (awaited, so it does not fire after the file ends).
    await waitFor(() => expect(t.hook.result.current.player.announcement).toMatch(/^Put back on the shelf\. Nothing moved\./));
  });
});
