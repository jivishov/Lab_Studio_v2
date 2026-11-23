import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { buildFromDocument, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import type { PartChoices } from "../experiment/partChoices";
import { addPart, assignJob, settleStoppers } from "../studio/experiment/experimentEdits";

/**
 * Blank the Spectrophotometer and Read a Sample's Absorbance (stage S19, the colour and absorbance pack, 2026-11-22),
 * against the parts library as it is on disk. The experiment the pack saved makes the shipped crystal violet series'
 * four standards, zeroes the spectrophotometer on the blank once, reads each standard in its own cuvette and fits the
 * calibration line: the shipped Crystal Violet Spectrophotometer Calibration without its 25 micromolar point, which
 * is read straight from the stock bottle, and a bottle cannot do the reading part's test tube's job.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));
const evidence = async (file: string) =>
  JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", file), "utf8")) as ExperimentDocument;
/** The experiment S19 saved, and the four standards it starts from. */
const SAVED = "S19_cv_calibration.experiment.json";
const STANDARDS = "S19_cv_standards.experiment.json";
const TAGS = ["05", "10", "15", "20"];

const library = async () => {
  const catalogue: Catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: PartChoices) => resolvePart(catalogue, part, choices);
  const toAdd = async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolve(id, {}) });
  const build = (document: ExperimentDocument) =>
    buildFromDocument({ document, resolvePart: resolve, authority: "teacher", declared: declaredIn(catalogue) });
  return { catalogue, toAdd, build };
};
const errors = (diagnostics: Array<{ severity: string; message: string }>) => diagnostics.filter((entry) => entry.severity !== "info");
const labOf = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built.lab;
};

describe("The spectrophotometer parts", () => {
  it("read the four crystal violet standards and fit the calibration line in the experiment S19 saved", async () => {
    const { catalogue, build } = await library();
    const document = await evidence(SAVED);
    // Each reading receives its standard's tube stoppered, as the Studio sets it from the run order.
    expect(settleStoppers(document, catalogue)).toBe(document);
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const lab = labOf(result);
    // One zero, then each reading: stopper out, 3 mL into the standard's own cuvette, in, read, record, out.
    const nodes = lab.process.nodes.map((node) => node.id);
    expect(nodes).toHaveLength(66);
    expect(nodes.filter((id) => id.startsWith("blank--"))).toEqual(["blank--place-spectrophotometer-node", "blank--set-wavelength-node",
      "blank--insert-blank-node", "blank--zero-on-blank-node", "blank--remove-blank-node"]);
    for (const tag of TAGS) {
      expect(nodes.filter((id) => id.startsWith(`read-${tag}--`)), tag).toEqual(["unstopper-tube", "fill-cuvette", "insert-cuvette",
        "read-absorbance", "record-absorbance", "remove-cuvette"].map((step) => `read-${tag}--${step}-node`));
    }
    expect(nodes.at(-1)).toBe("fit-calibration-node");
    // Each reading looks for the zero the blanking part made, at its wavelength: the notebook name is kept as written.
    const read = lab.actions.find((action) => action.id === "read-05--read-absorbance")!;
    expect(read.parameters).toMatchObject({ wavelengthMeasurementId: "blank--wavelength", requiresZeroNotebookTag: "photometer-blanked" });
    // The 3D check finds nothing: every step plays, nothing vanishes, the bench is not too heavy.
    expect(checkExperiment({ lab, parts: result.ok ? result.built.parts : new Map() }, { answers: {} })).toEqual({ completes: true, steps: 66, findings: [] });

    const played = autoPlay(lab, { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    const measured = (id: string) => played.state.measurements.find((entry) => entry.id === id);
    expect(measured("blank--wavelength")).toMatchObject({ value: 590, unit: "nm" });
    // The shipped calibration's readings (crystal-violet-spectrophotometer-calibration.json, instrumentReadingValue).
    expect(TAGS.map((tag) => [measured(`read-${tag}--absorbance`)?.value, measured(`read-${tag}--absorbance`)?.unit]))
      .toEqual([[0.19, "absorbance"], [0.381, "absorbance"], [0.57, "absorbance"], [0.762, "absorbance"]]);
    // Each cuvette holds 3 mL of its standard; each tube has 7 mL left.
    const volume = (id: string) => played.state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl;
    for (const tag of TAGS) expect([volume(`standard-${tag}-cuvette`), volume(`standard-${tag}-tube`)], tag).toEqual([3, 7]);
    // Four points give a slope of 0.0381 absorbance per micromolar, inside the shipped 0.03802 +/- 0.002.
    const fit = played.state.calculations.find((entry) => entry.id === "calibration-regression")!;
    expect([fit.value, fit.unit, fit.passed]).toEqual([expect.closeTo(0.0381, 6), "absorbance/uM", true]);
  });

  it("go together in the Studio: the reading connects its wavelength, and its tube and instrument are picked by hand", async () => {
    const { catalogue, toAdd, build } = await library();
    const withBlank = addPart(await evidence(STANDARDS), await toAdd("photometer-blank-3d"), undefined, catalogue);
    const blank = withBlank.parts.at(-1)!;
    let document = addPart(withBlank, await toAdd("photometer-reading-3d"), undefined, catalogue);
    const reading = document.parts.at(-1)!.instanceId;
    // The blanking part hands on the spectrophotometer, which is not what the reading receives, so the reading starts
    // with its own tube, instrument and blank cuvette; its wavelength is connected to the blanking part's.
    expect(document.parts.at(-1)!.items["sample-tube-1"]).not.toMatch(/^standard-/);
    expect(document.parts.at(-1)!.values.wavelengthMeasurementId).toEqual({ from: { part: blank.instanceId, output: "wavelength" } });
    const jobs = catalogue.parts.find((part) => part.id === "photometer-reading")!.jobs;
    const picks: Array<[string, string]> = [
      ["spectrophotometer-1", blank.items["spectrophotometer-1"]],
      ["blank-cuvette-1", blank.items["blank-cuvette-1"]],
      ["sample-tube-1", "standard-05-tube"],
    ];
    for (const [itemId, benchId] of picks) document = assignJob(document, reading, jobs.find((job) => job.itemId === itemId)!, benchId);
    // The 5 micromolar tube was left stoppered, so the reading now takes that stopper out first.
    document = settleStoppers(document, catalogue);
    expect(document.parts.at(-1)).toMatchObject({ receivesStoppered: true, items: { "sample-stopper-1": "standard-05-stopper" } });
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const played = autoPlay(labOf(result), { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    expect(played.state.measurements.find((entry) => entry.id === `${reading}--absorbance`)).toMatchObject({ value: 0.19, unit: "absorbance" });
  });
});
