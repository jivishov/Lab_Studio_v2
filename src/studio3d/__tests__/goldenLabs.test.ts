import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { RuntimeState } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import type * as Labs3D from "../labs3d";
import type { Lab3DSummary, Loaded3DLab } from "../labs3d";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { modelAnswers } from "./support/modelAnswers";

/**
 * Fingerprints of the shipped 3D experiments (composable 3D plan, stage S00, 2026-11-09). Each experiment is
 * loaded as `#/3d/play/<labId>` loads it, with the setup page's default values, and what Player3D receives
 * (`lab`, `authored` and the part labels) is written as JSON with object keys sorted and arrays in order, then
 * hashed. Later work on composing experiments must leave these three compiling exactly as they did.
 *
 * Stage S02 (2026-11-10) adds how each one ends: played to the end by the automatic player with the same values
 * and the model answers (each document's own, read by `support/modelAnswers.ts`), the number of steps completed and a fingerprint of the
 * measurements, calculations, notebook entries and every item's contents it left. A notebook entry's clock time
 * is left out; it is when the run happened, not what it did.
 *
 * `golden/labs.json` holds, per experiment, the SHA-256, the number of steps and the number of bench items,
 * then the steps completed and the end state's SHA-256. To rewrite it from what the experiments do now:
 *
 *   UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts
 *
 * Rewriting an existing entry needs Emil's yes: a different fingerprint means a shipped experiment changed.
 * Adding the entry for a new experiment changes no existing one.
 */
const GOLDEN = join(process.cwd(), "src", "studio3d", "__tests__", "golden", "labs.json");

interface Fingerprint {
  sha256: string;
  steps: number;
  benchItems: number;
  completedSteps: number;
  endState: string;
}

const recorded = (): Record<string, Partial<Fingerprint>> =>
  existsSync(GOLDEN) ? JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, Partial<Fingerprint>> : {};

/**
 * Under UPDATE_GOLDEN=1, rewrites golden/labs.json with an entry for each experiment in `actual`, its fields from
 * `actual` and any others it had kept as they were.
 */
const update = (actual: Record<string, Partial<Fingerprint>>) => {
  if (process.env.UPDATE_GOLDEN !== "1") return;
  const golden = recorded();
  const entries = Object.entries(actual).map(([id, fields]) => [id, { ...golden[id], ...fields }]);
  writeFileSync(GOLDEN, `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
};

const byCodeUnits = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The value as plain JSON data with every object's keys sorted. A `Map` becomes the list of its entries sorted
 * by key (JSON would write it as `{}` and drop it). Anything else that JSON would not write faithfully is refused,
 * so nothing can drop out of the fingerprint unnoticed.
 */
const canonical =(value: unknown): unknown => {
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

const fingerprint = ({ lab, authored, parts }: Pick<Loaded3DLab, "lab" | "authored" | "parts">): string => hash({ lab, authored, parts });

const endStateFingerprint = (state: RuntimeState): string => hash({
  measurements: state.measurements,
  calculations: state.calculations,
  notebook: state.notebook.map(({ timestamp, ...entry }) => entry),
  contents: state.equipmentInstances.map((item) => [item.id, item.contents]),
});

const defaults = (summary: Lab3DSummary) =>
  Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)]));

let labs3d: typeof Labs3D;
beforeEach(async () => { ({ labs3d } = await useBundledFiles()); });
afterEach(releaseBundledFiles);

describe("the shipped 3D experiments", () => {
  it("compile with the setup page's defaults exactly as recorded in golden/labs.json", async () => {
    const actual: Record<string, Pick<Fingerprint, "sha256" | "steps" | "benchItems">> = {};
    for (const summary of await labs3d.loadLab3DSummaries()) {
      const loaded = await labs3d.loadLab3D(summary, defaults(summary));
      actual[summary.id] = {
        sha256: fingerprint(loaded),
        steps: loaded.lab.process.nodes.length,
        benchItems: loaded.lab.initialState?.equipment.length ?? 0,
      };
    }
    update(actual);
    expect(existsSync(GOLDEN), "golden/labs.json is missing; see this file's comment").toBe(true);
    const golden = recorded();
    // Every recorded experiment still ships and compiles to the same thing. A new experiment fails nothing here.
    expect(Object.keys(golden)).toEqual(expect.arrayContaining(["intro-filtration-demo", "hard-water-demo", "paper-chromatography"]));
    for (const id of Object.keys(golden)) {
      const { sha256, steps, benchItems } = golden[id];
      expect(actual[id], id).toEqual({ sha256, steps, benchItems });
    }
  });

  it("play to the end with the defaults and the model answers, ending exactly as recorded in golden/labs.json", async () => {
    const actual: Record<string, Pick<Fingerprint, "completedSteps" | "endState">> = {};
    for (const summary of await labs3d.loadLab3DSummaries()) {
      const { lab } = await labs3d.loadLab3D(summary, defaults(summary));
      // Every shipped experiment plays to the end; one that needs written answers has them in modelAnswers.
      const played = autoPlay(lab, { answers: modelAnswers[summary.id] });
      expect(played.stop, summary.id).toBeUndefined();
      actual[summary.id] = { completedSteps: played.completedNodeIds.length, endState: endStateFingerprint(played.state) };
    }
    update(actual);
    const golden = recorded();
    for (const id of ["intro-filtration-demo", "hard-water-demo", "paper-chromatography"]) expect(golden[id]?.endState, id).toBeDefined();
    for (const id of Object.keys(golden)) {
      const { completedSteps, endState } = golden[id];
      expect(actual[id], id).toEqual({ completedSteps, endState });
    }
  });

  it("changes when one part label changes, so the labels are inside the fingerprint", async () => {
    const [summary] = await labs3d.loadLab3DSummaries();
    const loaded = await labs3d.loadLab3D(summary, defaults(summary));
    const parts = new Map(loaded.parts);
    const [nodeId, label] = [...parts][0];
    parts.set(nodeId, { ...label, title: `${label.title} (changed)` });
    expect(fingerprint({ ...loaded, parts })).not.toBe(fingerprint(loaded));
  });

  it("refuses a value JSON would drop or change", () => {
    expect(() => canonical({ items: new Set(["a"]) })).toThrow(/Set/);
    expect(() => canonical({ when: new Date(0) })).toThrow(/Date/);
    expect(canonical(new Map<string, unknown>([["b", 1], ["a", { z: 1, y: 2 }]]))).toEqual([["a", { y: 2, z: 1 }], ["b", 1]]);
  });
});
