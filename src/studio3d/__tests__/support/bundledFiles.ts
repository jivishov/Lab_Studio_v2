import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { vi } from "vitest";
import type * as Labs3D from "../../labs3d";

/**
 * The 3D experiments loaded the way `#/3d/play/<labId>` loads them: `fetch` is answered from the files in
 * `public/`. One fixture for every test that needs it (composable 3D plan, stage S00; moved here from
 * `lab3d.test.ts`, unchanged in behaviour).
 *
 * ```ts
 * let labs3d: typeof Labs3D;
 * let fetched: string[];
 * beforeEach(async () => { ({ labs3d, fetched } = await useBundledFiles()); });
 * afterEach(releaseBundledFiles);
 * ```
 */
export interface BundledFiles {
  /** `src/studio3d/labs3d.ts`, imported afresh, so no list or twin it caches carries over from another test. */
  labs3d: typeof Labs3D;
  /** Every path `fetch` was asked for since `useBundledFiles` was called, in order, without its leading slash. */
  fetched: string[];
}

/** Call from `beforeEach`: stands in for `fetch`, starts a new `fetched` list, and re-imports the loader. */
export const useBundledFiles = async (): Promise<BundledFiles> => {
  const fetched: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input).replace(/^\/+/, "");
    fetched.push(path);
    try {
      return new Response(await readFile(join(process.cwd(), "public", ...path.split("/")), "utf8"), { status: 200 });
    } catch {
      return new Response("", { status: 404 });
    }
  }));
  vi.resetModules();
  const labs3d = await import("../../labs3d");
  return { labs3d, fetched };
};

/** Call from `afterEach`: puts the real `fetch` back. */
export const releaseBundledFiles = (): void => {
  vi.unstubAllGlobals();
};
