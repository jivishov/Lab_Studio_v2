import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { TechniqueDefinition } from "../../../domain/types";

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
