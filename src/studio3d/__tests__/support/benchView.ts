import * as THREE from "three";
import { applyView, safeRects, type OrbitView, type Rect, type Size } from "../../bench/camera/benchCamera";

/**
 * The 3D lab's screen, for the camera tests (S20, 2026-11-26: each of these was copied into the tests that used it).
 */

/** The lab's stage: the 52 px top bar, the step card at the top left (to 388 px across), the dock from `dockTop` down. */
export const stage = (size: Size, dockTop: number): Rect[] =>
  safeRects(size, [{ left: 0, top: 0, right: size.w, bottom: 52 }, { left: 14, top: 64, right: 388, bottom: 480 }], dockTop);

/** The screen box, in px, round `points` as `view` shows them on a screen of `size`. */
export const projected = (view: OrbitView, size: Size, points: readonly THREE.Vector3[]) => {
  const camera = new THREE.PerspectiveCamera();
  applyView(camera, view, size.w / size.h);
  const xs: number[] = [], ys: number[] = [];
  for (const p of points) {
    const q = p.clone().project(camera);
    xs.push((q.x + 1) * 0.5 * size.w);
    ys.push((1 - q.y) * 0.5 * size.h);
  }
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};
