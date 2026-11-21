/**
 * How heavy a starting bench may be before the Studio warns (stage S18 of the composable 3D plan, 2026-11-21).
 *
 * PROVISIONAL. Nobody has measured how fast any bench draws on a student's device. These lines are counts, not
 * times, chosen like this:
 *
 * - The yardstick is the heaviest starting bench among the 3D experiments that ship, counted by `benchCost`. They
 *   are known to run acceptably on Emil's computer, so they are the only honest reference without a measurement.
 *   Triangles and draws are taken separately, since nobody yet knows which matters more on school devices.
 * - The warning line is twice the yardstick, as the stage brief proposed to start.
 * - The second line, where the Studio says the bench will probably be slow, is four times the yardstick: a guess,
 *   twice the warning line.
 *
 * Both lines become real only when Emil agrees them or after someone, with his go-ahead, runs a heavy bench on the
 * weakest device students use (the recipe is in `planning/2026-09-23_lab-studio-3d/evidence/C3D_S18_PERFORMANCE_BUDGET_EVIDENCE.md`).
 * `benchCost.test.ts` fails when a shipped bench's count no longer matches the yardstick written here, so this
 * comment and the numbers stay true.
 */

/** The heaviest shipped starting bench, by each count (2026-11-21, four shipped experiments). */
export const SHIPPED_HEAVIEST = {
  triangles: { experiment: "determine-sulfate-in-water", count: 147_960 },
  draws: { experiment: "hard-water-demo", count: 150 },
} as const;

export interface BenchLine {
  /** The multiple of the yardstick. */
  multiple: number;
  triangles: number;
  draws: number;
}

const line = (multiple: number): BenchLine => ({
  multiple,
  triangles: SHIPPED_HEAVIEST.triangles.count * multiple,
  draws: SHIPPED_HEAVIEST.draws.count * multiple,
});

/** Past either count, the Studio warns that the bench is heavy to draw. */
export const HEAVY_BENCH: BenchLine = line(2);

/** Past either count, the Studio warns that the bench will probably be slow. */
export const SLOW_BENCH: BenchLine = line(4);
