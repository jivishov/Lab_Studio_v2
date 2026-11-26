import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { TechniqueDefinition } from "../../../domain/types";
import type { RuntimeDefinition } from "../../../runtime/createRuntime";

/**
 * Reading the files the app serves, for the 3D tests (S20, 2026-11-26: each of these was copied into the test files
 * that used it). Paths are from the repository's root, where the tests run.
 */

/** A file the app serves from `public/`, read as the app reads it. */
export const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

/** A JSON file by its path from the repository's root, such as "public/techniques/weighing.json". */
export const readRepoJson = (path: string) => JSON.parse(readFileSync(join(process.cwd(), ...path.split("/")), "utf8"));

/** A 2D technique as it ships in `public/techniques/`. */
export const readTechnique = (id: string): TechniqueDefinition => readRepoJson(`public/techniques/${id}.json`) as TechniqueDefinition;

/** A technique as the 3D room plays it: its practice version where the 3D practice list has one, else the 2D original. */
export const technique3d = (id: string): RuntimeDefinition => {
  const entry = (readRepoJson("public/techniques-3d/index.json") as Array<{ id: string; file: string }>).find((t) => t.id === id);
  return readRepoJson(entry ? `public/techniques-3d/${entry.file}` : `public/techniques/${id}.json`);
};
