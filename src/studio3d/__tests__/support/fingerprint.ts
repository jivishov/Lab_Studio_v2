import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { RuntimeState } from "../../../domain/types";
import type { Loaded3DLab } from "../../labs3d";

/**
 * The shipped 3D experiments' fingerprints (stage S00, 2026-11-09; how each ends, S02), shared by `goldenLabs.test.ts`,
 * which records and checks them, and `experimentDocument.test.ts`, which builds each experiment document to the same
 * fingerprint (stage S07, 2026-11-10). What goes into each is described in `goldenLabs.test.ts`.
 */
export const GOLDEN = join(process.cwd(), "src", "studio3d", "__tests__", "golden", "labs.json");

export interface Fingerprint {
  sha256: string;
  steps: number;
  benchItems: number;
  completedSteps: number;
  endState: string;
}

export const recorded = (): Record<string, Partial<Fingerprint>> =>
  existsSync(GOLDEN) ? JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, Partial<Fingerprint>> : {};

const byCodeUnits = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The value as plain JSON data with every object's keys sorted. A `Map` becomes the list of its entries sorted
 * by key (JSON would write it as `{}` and drop it). Anything else that JSON would not write faithfully is refused,
 * so nothing can drop out of the fingerprint unnoticed.
 */
export const canonical = (value: unknown): unknown => {
  if (value instanceof Map) {
    return [...value.entries()].map(([key, entry]) => [String(key), canonical(entry)] as const)
      .sort(([a], [b]) => byCodeUnits(a, b));
  }
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(`The fingerprint cannot hold a ${prototype?.constructor?.name ?? "non-plain object"}.`);
    }
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort(byCodeUnits).map((key) => [key, canonical(record[key])]));
  }
  if (typeof value === "function" || typeof value === "symbol" || typeof value === "bigint") {
    throw new Error(`The fingerprint cannot hold a ${typeof value}.`);
  }
  return value;
};

const hash = (value: unknown): string => createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");

export const fingerprint = ({ lab, authored, parts }: Pick<Loaded3DLab, "lab" | "authored" | "parts">): string => hash({ lab, authored, parts });

export const endStateFingerprint = (state: RuntimeState): string => hash({
  measurements: state.measurements,
  calculations: state.calculations,
  notebook: state.notebook.map(({ timestamp, ...entry }) => entry),
  contents: state.equipmentInstances.map((item) => [item.id, item.contents]),
});
