import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { compileLabComposition } from "../../data/compileLabComposition";
import { PER_COPY_PARAMETER_NAMES } from "../../domain/compositionValidation";
import type { LabCompositionSourceDefinition, LabDefinition, TechniqueDefinition } from "../../domain/types";
import { buildExperiment, type BuildResult, type ExperimentAuthority } from "../experiment/build";
import type * as Labs3D from "../labs3d";
import type { Lab3DSummary } from "../labs3d";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";

/**
 * The one build function (composable 3D plan, stage S01, 2026-11-09). A teacher's experiment is compiled by the
 * compiler directly, without the bundled catalogue policy that only files in `public/labs-3d/` go through. For
 * each shipped experiment the two ways in must give the same lab. A failure comes back as diagnostics in the
 * thrower's own words, never as an exception.
 */
const SHIPPED = ["intro-filtration-demo", "hard-water-demo", "paper-chromatography"];

const defaults = (summary: Lab3DSummary) =>
  Object.fromEntries(summary.setup.map((field) => [field.id, String(field.defaultValue)]));

let labs3d: typeof Labs3D;
beforeEach(async () => { ({ labs3d } = await useBundledFiles()); });
afterEach(releaseBundledFiles);

const build = async (summary: Lab3DSummary, authority: ExperimentAuthority): Promise<BuildResult> => buildExperiment({
  source: await labs3d.loadLab3DSource(summary),
  summary,
  values: defaults(summary),
  resolveTechnique: labs3d.lab3DResolver(summary.id),
  authority,
});

const built = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((diagnostic) => diagnostic.message).join("\n"));
  return result.built;
};

describe("buildExperiment", () => {
  it("builds each shipped experiment into the same lab for a teacher as for the bundled file", async () => {
    const summaries = await labs3d.loadLab3DSummaries();
    expect(summaries.map((summary) => summary.id)).toEqual(expect.arrayContaining(SHIPPED));
    for (const summary of summaries) {
      const bundled = built(await build(summary, "bundled"));
      const teacher = built(await build(summary, "teacher"));
      expect(teacher.lab, summary.id).toEqual(bundled.lab);
      expect(teacher.authored, summary.id).toEqual(bundled.authored);
      expect(teacher.parts, summary.id).toEqual(bundled.parts);
    }
  });

  it("returns a diagnostic, not an exception, for a technique the resolver does not know", async () => {
    const [summary] = await labs3d.loadLab3DSummaries();
    const source = structuredClone(await labs3d.loadLab3DSource(summary));
    const part = source.techniqueInstances[0];
    part.techniqueId = "no-such-technique";
    const input = { source, summary, values: defaults(summary), authority: "teacher" as const };

    // The 3D resolver itself does not know it.
    const fromFiles = await buildExperiment({ ...input, resolveTechnique: labs3d.resolve3DTechnique });
    expect(fromFiles.ok).toBe(false);
    expect(fromFiles.diagnostics).toEqual([expect.objectContaining({ severity: "error", instanceId: part.instanceId })]);
    expect(fromFiles.diagnostics[0].message).not.toBe("");

    // A catalogue's own words reach the diagnostic unchanged.
    const catalogue = async (id: string): Promise<TechniqueDefinition> => {
      if (id === "no-such-technique") throw new Error(`The catalogue has no technique "${id}".`);
      return labs3d.resolve3DTechnique(id);
    };
    expect((await buildExperiment({ ...input, resolveTechnique: catalogue })).diagnostics).toEqual([
      { severity: "error", message: 'The catalogue has no technique "no-such-technique".', instanceId: part.instanceId },
    ]);
  });

  it("puts a validator's message on the part its path points at", async () => {
    const [summary] = await labs3d.loadLab3DSummaries();
    const source = structuredClone(await labs3d.loadLab3DSource(summary));
    const part = source.techniqueInstances[1];
    part.version = "^1.0.0";
    const result = await buildExperiment({ source, summary, values: defaults(summary), resolveTechnique: labs3d.resolve3DTechnique, authority: "teacher" });
    expect(result.ok).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      severity: "error",
      instanceId: part.instanceId,
      message: expect.stringContaining("must be an exact version"),
    }));
  });

  it("leaves loadLab3D throwing the build's first error in its own words", async () => {
    const [summary] = await labs3d.loadLab3DSummaries();
    const [field] = summary.setup;
    await expect(labs3d.loadLab3D(summary, { ...defaults(summary), [field.id]: "" }))
      .rejects.toMatchObject({ message: `Enter ${field.label.toLowerCase()}.` });
  });
});

/**
 * B3 item 5 (composable 3D plan, decided 2026-11-10). The runtime makes a chromatography trial's reading names from
 * its `measurementPrefix`, so the 3D build gives each copy of a part its own prefix, as the compiler already does for
 * the readings. A lab may keep a prefix as written, as the shipped experiment does. The 2D paths pass no
 * `perCopyParameterNames`, so they leave it as written.
 */
describe("a part's measurementPrefix", () => {
  const chromatography = async () => {
    const summary = (await labs3d.loadLab3DSummaries()).find((entry) => entry.id === "paper-chromatography")!;
    return built(await build(summary, "teacher")).configured;
  };
  const withoutKeptNames = (source: LabCompositionSourceDefinition): LabCompositionSourceDefinition => {
    const copy = structuredClone(source);
    for (const instance of copy.techniqueInstances) delete instance.preserveIds?.references;
    return copy;
  };
  const compile = (source: LabCompositionSourceDefinition, perCopy: boolean) =>
    compileLabComposition(source, labs3d.resolve3DTechnique, perCopy ? { perCopyParameterNames: PER_COPY_PARAMETER_NAMES } : {});
  const withPrefix = (lab: LabDefinition) =>
    lab.actions.filter((action) => typeof action.parameters?.measurementPrefix === "string").map((action) => action.parameters!);
  const prefixes = (lab: LabDefinition) => [...new Set(withPrefix(lab).map((parameters) => parameters.measurementPrefix))].sort();

  it("is kept as written in the shipped experiment, which therefore compiles the same either way", async () => {
    const configured = await chromatography();
    const scoped = await compile(configured, true);
    expect(prefixes(scoped)).toEqual(["propanol", "water"]);
    expect(scoped).toEqual(await compile(configured, false));
  });

  it("gets a per-copy name from the 3D build when not kept, matching the readings made from it", async () => {
    const lab = await compile(withoutKeptNames(await chromatography()), true);
    expect(prefixes(lab)).toEqual(["trial-propanol--propanol", "trial-water--water"]);
    const fronts = withPrefix(lab).filter((parameters) => parameters.solventFrontMeasurementId !== undefined);
    expect(fronts).not.toHaveLength(0);
    for (const parameters of fronts) expect(parameters.solventFrontMeasurementId).toBe(`${parameters.measurementPrefix}-solvent-front`);
  });

  it("stays as written when the caller passes no per-copy names, as the 2D paths do", async () => {
    const lab = await compile(withoutKeptNames(await chromatography()), false);
    expect(prefixes(lab)).toEqual(["propanol", "water"]);
  });
});
