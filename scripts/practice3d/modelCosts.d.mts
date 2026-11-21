// Types for scripts/practice3d/modelCosts.mjs (stage S18), so tests can import it with types.
import type { ModelCost } from "../../src/studio3d/check/benchCost";

export declare const MODELS_FOLDER: string;
export declare const OUTPUT: string;

/** One part a node of the scene draws. */
export interface GlbPart {
  node: string;
  part: number;
  material: string;
  triangles: number;
}

export declare const glbHeader: (bytes: Uint8Array) => unknown;
export declare const glbCost: (bytes: Uint8Array) => Omit<ModelCost, "id" | "file"> & { parts: GlbPart[] };
export declare const modelCosts: (folder?: string) => ModelCost[];
export declare const modelCostsText: (models?: ModelCost[]) => string;
