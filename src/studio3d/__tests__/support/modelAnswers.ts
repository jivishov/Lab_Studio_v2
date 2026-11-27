import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * What a student writes in the shipped 3D experiments, by experiment id and then compiled action id: the answers the
 * automatic player cannot work out for itself (S02). It reads the cylinders, balances and rulers, sets the oven, works
 * out the calculations and takes the teacher's approval; free text it has to be given.
 *
 * Since stage S07 (2026-11-10) each experiment document holds its own (`modelAnswers`, written in
 * `scripts/practice3d/experiments/`). This reads them from the shipped documents, `public/labs-3d/documents/`, for
 * each experiment `public/labs-3d/index.json` lists; one that asks for no free text has none. Used by `lab3d.test.ts`,
 * `goldenLabs.test.ts`, `acceptance.test.ts` and others, each run from the repository's root, as
 * `support/bundledFiles.ts` reads `public/`. `c3d:check` reads the same answers through `check/shipped.ts`
 * (`shippedModelAnswers`), so no script imports a test file.
 */
const readLabs = (...path: string[]): unknown => JSON.parse(readFileSync(join(process.cwd(), "public", "labs-3d", ...path), "utf8"));

export const modelAnswers: Record<string, Record<string, string>> = Object.fromEntries(
  (readLabs("index.json") as Array<{ id: string }>).map(({ id }) =>
    [id, (readLabs("documents", `${id}.json`) as { modelAnswers?: Record<string, string> }).modelAnswers ?? {}]),
);
