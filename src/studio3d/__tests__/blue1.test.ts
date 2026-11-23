import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { displayedReading, instrumentDisplay } from "../adapters/instrumentDisplay";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { buildFromDocument, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import type { PartChoices } from "../experiment/partChoices";
import { addPart, assignJob, settleStoppers } from "../studio/experiment/experimentEdits";

/**
 * Read a Sample's Percent Transmittance (stage S19, the colour and absorbance pack, 2026-11-23), against the parts
 * library as it is on disk. The experiment the pack saved makes six Blue #1 standards from 2.31 micromolar stock,
 * zeroes the spectrophotometer on the blank at 630 nm, reads each standard's percent transmittance in its own cuvette,
 * and turns each reading into decimal transmittance and absorbance, as the shipped Blue #1 Class Calibration does.
 * The stock, the concentrations and the readings are Emil's Blue #1 app's (virtual_lab/experiments/spectrophotometry
 * _3D/v2-studio/src/model.js: the stock on line 5, the dilution on lines 16 to 20, the %T table on line 11), chosen by
 * him (C22). The two end standards are left out: the 10 mL stock / 0 mL water one is read straight from the stock,
 * and the 0 mL stock / 10 mL water one is the water blank.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));
const evidence = async (file: string) =>
  JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", file), "utf8")) as ExperimentDocument;
const SAVED = "S19_blue1_calibration.experiment.json";
/** Each standard: mL of stock and of water, its concentration in micromolar (2.31 x stock / 10), and the app's %T. */
const STANDARDS: Array<[string, number, number]> = [
  ["8-2", 1.848, 58], ["6-4", 1.386, 65.1], ["4-6", 0.924, 77], ["3-7", 0.693, 81], ["2-8", 0.462, 87], ["1-9", 0.231, 95],
];
const TAGS = STANDARDS.map(([tag]) => tag);

const library = async () => {
  const catalogue: Catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: PartChoices) => resolvePart(catalogue, part, choices);
  const toAdd = async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolve(id, {}) });
  const build = (document: ExperimentDocument) =>
    buildFromDocument({ document, resolvePart: resolve, authority: "teacher", declared: declaredIn(catalogue) });
  return { catalogue, toAdd, build };
};
const errors = (diagnostics: Array<{ severity: string; message: string }>) => diagnostics.filter((entry) => entry.severity !== "info");
const builtOf = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};

describe("The percent transmittance part", () => {
  it("reads six Blue #1 standards and turns each reading into absorbance in the experiment S19 saved", async () => {
    const { catalogue, build } = await library();
    const document = await evidence(SAVED);
    // Each reading receives its standard's tube stoppered, as the Studio sets it from the run order.
    expect(settleStoppers(document, catalogue)).toBe(document);
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const { lab } = built;
    // Six standards, one zero, six readings (stopper out, 3 mL into the cuvette, in, read, record, out), then two
    // conversions per reading.
    const nodes = lab.process.nodes.map((node) => node.id);
    expect(nodes).toHaveLength(107);
    for (const tag of TAGS) {
      expect(nodes.filter((id) => id.startsWith(`read-${tag}--`)), tag).toEqual(["unstopper-tube", "fill-cuvette", "insert-cuvette",
        "read-percent-transmittance", "record-percent-transmittance", "remove-cuvette"].map((step) => `read-${tag}--${step}-node`));
    }
    expect(nodes.slice(-12)).toEqual(TAGS.flatMap((tag) => [`decimal-t-${tag}-node`, `absorbance-${tag}-node`]));
    const read = lab.actions.find((action) => action.id === "read-4-6--read-percent-transmittance")!;
    expect(read.parameters).toMatchObject({ wavelengthMeasurementId: "blank--wavelength", requiresZeroNotebookTag: "photometer-blanked",
      photometricQuantity: "percentTransmittance", unit: "%T", inputMax: 100, teacherPreparedReading: 77 });
    // The 3D check finds nothing: every step plays, nothing vanishes, the bench is not too heavy.
    expect(checkExperiment({ lab, parts: built.parts }, { answers: {} })).toEqual({ completes: true, steps: 107, findings: [] });

    // What the display shows once each standard is in the slot.
    const shown = new Map<string, string | undefined>();
    const played = autoPlay(lab, {
      answers: {},
      observe: (state, node) => {
        const photometer = state.equipmentInstances.find((item) => item.definitionId === "spectrophotometer");
        if (node && photometer) shown.set(node.id, displayedReading(instrumentDisplay("photometer-settings-status-and-entry", lab, state, photometer)));
      },
    });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    expect(TAGS.map((tag) => shown.get(`read-${tag}--insert-cuvette-node`))).toEqual(STANDARDS.map(([, , percentT]) => `${percentT} %T`));
    const measured = (id: string) => played.state.measurements.find((entry) => entry.id === id);
    const calculated = (id: string) => played.state.calculations.find((entry) => entry.id === id);
    expect(measured("blank--wavelength")).toMatchObject({ value: 630, unit: "nm" });
    // Each standard's concentration is the app's: 2.31 micromolar x mL of stock / 10 mL.
    expect(TAGS.map((tag) => [calculated(`standard-${tag}--diluted-concentration`)?.value, calculated(`standard-${tag}--diluted-concentration`)?.unit]))
      .toEqual(STANDARDS.map(([, micromolar]) => [expect.closeTo(micromolar, 6), "uM"]));
    // The readings are the app's, then T = (%T)/100 and A = -log T, each passing.
    expect(TAGS.map((tag) => [measured(`read-${tag}--percent-transmittance`)?.value, measured(`read-${tag}--percent-transmittance`)?.unit]))
      .toEqual(STANDARDS.map(([, , percentT]) => [percentT, "%T"]));
    for (const [tag, , percentT] of STANDARDS) {
      const decimal = calculated(`decimal-t-${tag}`)!;
      const absorbance = calculated(`absorbance-${tag}`)!;
      expect([decimal.value, decimal.unit, decimal.passed], tag).toEqual([expect.closeTo(percentT / 100, 12), "T", true]);
      expect([absorbance.value, absorbance.unit, absorbance.passed], tag).toEqual([expect.closeTo(-Math.log10(percentT / 100), 4), "absorbance", true]);
    }
    // Each cuvette holds 3 mL of its standard and each tube has 7 mL left; 24 mL of the 34 mL stock is used.
    const volume = (id: string) => played.state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl;
    for (const tag of TAGS) expect([volume(`standard-${tag}-cuvette`), volume(`standard-${tag}-tube`)], tag).toEqual([3, 7]);
    expect([volume("blue1-stock-bottle-1"), volume("water-bottle-1")]).toEqual([10, 14]);
  });

  it("goes together in the Studio: the reading connects its wavelength, and its tube and instrument are picked by hand", async () => {
    const { catalogue, toAdd, build } = await library();
    const saved = await evidence(SAVED);
    // The six standards alone, with no spectrophotometer or cuvettes on the bench, then the blanking part and one
    // percent transmittance reading added as a teacher would.
    const standards: ExperimentDocument = {
      ...saved,
      bench: saved.bench.filter((item) => item.definitionId !== "spectrophotometer" && item.definitionId !== "cuvette"),
      parts: saved.parts.filter((part) => part.part === "measured-dilution-3d"),
      steps: [],
    };
    const withBlank = addPart(standards, await toAdd("photometer-blank-3d"), undefined, catalogue);
    const blank = withBlank.parts.at(-1)!;
    let document = addPart(withBlank, await toAdd("photometer-transmittance-3d"), undefined, catalogue);
    const reading = document.parts.at(-1)!.instanceId;
    expect(document.parts.at(-1)!.items["sample-tube-1"]).not.toMatch(/^standard-/);
    expect(document.parts.at(-1)!.values.wavelengthMeasurementId).toEqual({ from: { part: blank.instanceId, output: "wavelength" } });
    const jobs = catalogue.parts.find((part) => part.id === "photometer-transmittance")!.jobs;
    const picks: Array<[string, string]> = [
      ["spectrophotometer-1", blank.items["spectrophotometer-1"]],
      ["blank-cuvette-1", blank.items["blank-cuvette-1"]],
      ["sample-tube-1", "standard-4-6-tube"],
    ];
    for (const [itemId, benchId] of picks) document = assignJob(document, reading, jobs.find((job) => job.itemId === itemId)!, benchId);
    // The 4 mL stock / 6 mL water tube was left stoppered, so the reading now takes that stopper out first.
    document = settleStoppers(document, catalogue);
    expect(document.parts.at(-1)).toMatchObject({ receivesStoppered: true, items: { "sample-stopper-1": "standard-4-6-stopper" } });
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const played = autoPlay(builtOf(result).lab, { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The reading's default is the app's for its 0.924 micromolar standard, 77 %T; the blanking part added fresh keeps
    // its own default wavelength, crystal violet's, until the teacher sets Blue #1's.
    expect(played.state.measurements.find((entry) => entry.id === `${reading}--percent-transmittance`)).toMatchObject({ value: 77, unit: "%T" });
  });
});
