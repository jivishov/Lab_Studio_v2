// Types for scripts/practice3d/modelCosts.mjs (stage S18), so tests can import it with types.
import type { DrawCost, ModelCost } from "../../src/studio3d/check/benchCost";

export declare const MODELS_FOLDER: string;
export declare const OUTPUT: string;
export declare const REGISTRY: string;

/** One part a node of the scene draws. */
export interface GlbPart {
  node: string;
  part: number;
  material: string;
  triangles: number;
  /** Its node's name and the names of every node above it. */
  within: string[];
}

export declare const glbHeader: (bytes: Uint8Array) => unknown;
export declare const glbCost: (bytes: Uint8Array) => Omit<ModelCost, "id" | "file" | "switched"> & { parts: GlbPart[] };
export declare const switchedNames: (registry?: { entries: unknown[] }) => Map<string, string[]>;
export declare const switchedCost: (parts: GlbPart[], names: string[], file: string) => Record<string, DrawCost>;
export declare const modelCosts: (folder?: string, switched?: Map<string, string[]>) => ModelCost[];
export declare const modelCostsText: (models?: ModelCost[]) => string;
