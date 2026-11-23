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
 * Start a Timed Reaction and Read Absorbance at a Set Time (stage S19, the colour and absorbance pack, 2026-11-22),
 * against the parts library as it is on disk. The experiment the pack saved is the crystal violet calibration, then
 * the fading: 5 mL of crystal violet and 5 mL of 0.200 M sodium hydroxide mixed in a tube, 3 mL of it read in one
 * cuvette at the shipped eight times, and the shipped integrated rate-law steps: the readings turned into
 * concentrations with the calibration line, the three plots fitted, the order chosen and k* worked out.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));
const evidence = async (file: string) =>
  JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", file), "utf8")) as ExperimentDocument;
/** The experiment S19 saved, and the calibration it continues. */
const SAVED = "S19_cv_fading.experiment.json";
const CALIBRATION = "S19_cv_calibration.experiment.json";
/** The shipped Rate Law of Crystal Violet Fading's eight readings (kinetics-reading-1 to -8): time in s, absorbance. */
const READINGS: Array<[number, number]> = [[15, 0.397], [45, 0.277], [75, 0.193], [105, 0.134], [135, 0.094], [165, 0.065], [195, 0.046], [225, 0.032]];

const library = async () => {
  const catalogue: Catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: PartChoices) => resolvePart(catalogue, part, choices);
  const toAdd = async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolve(id, {}) });
  const build = (document: ExperimentDocument) =>
    buildFromDocument({ document, resolvePart: resolve, authority: "teacher", declared: declaredIn(catalogue) });
  const job = (part: string, itemId: string) => catalogue.parts.find((entry) => entry.id === part)!.jobs.find((entry) => entry.itemId === itemId)!;
  return { catalogue, toAdd, build, job };
};
const errors = (diagnostics: Array<{ severity: string; message: string }>) => diagnostics.filter((entry) => entry.severity !== "info");
const builtOf = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};

describe("The timed reaction parts", () => {
  it("start the crystal violet fading, read it eight times and find the rate law in the experiment S19 saved", async () => {
    const { catalogue, build } = await library();
    const document = await evidence(SAVED);
    expect(settleStoppers(document, catalogue)).toBe(document);
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const nodes = built.lab.process.nodes.map((node) => node.id);
    // The fading: both solutions measured into the tube, time zero noted, 3 mL drawn into the cuvette and put in.
    expect(nodes.filter((id) => id.startsWith("start-fading--"))).toEqual(["place-tube", "place-first-cylinder", "measure-first",
      "pour-first", "place-second-cylinder", "measure-second", "start-reaction", "note-mixing", "draw-portion", "fill-cuvette",
      "insert-cuvette"].map((step) => `start-fading--${step}-node`));
    // Each reading: the time noted, the absorbance read and recorded, in the cuvette left in the instrument.
    for (let index = 1; index <= 8; index += 1) {
      expect(nodes.filter((id) => id.startsWith(`reading-${index}--`)), String(index)).toEqual(["note-time", "read-absorbance",
        "record-absorbance"].map((step) => `reading-${index}--${step}-node`));
    }
    expect(nodes.slice(-7)).toEqual(["concentration-series", "zero-order", "first-order", "second-order", "compare-fits", "order-w",
      "k-star"].map((step) => `${step}-node`));
    // The 3D check finds nothing: every step plays, nothing vanishes, the bench is not too heavy.
    expect(checkExperiment(built, { answers: {} })).toEqual({ completes: true, steps: 108, findings: [] });

    const played = autoPlay(built.lab, { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    const measured = (id: string) => played.state.measurements.find((entry) => entry.id === id);
    expect(READINGS.map((_, index) => [measured(`reading-${index + 1}--elapsed-time`)?.value, measured(`reading-${index + 1}--absorbance`)?.value]))
      .toEqual(READINGS);
    // 5 + 5 mL mixed, 3 mL of it in the cuvette; each solution's bottle 5 mL down (the crystal violet stock also gave
    // the four standards 20 mL).
    const volume = (id: string) => played.state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl;
    expect([volume("reaction-tube-1"), volume("reaction-cuvette-1"), volume("naoh-bottle-1"), volume("cv-stock-bottle-1")]).toEqual([7, 3, 35, 15]);
    // The shipped analysis on these readings: the ln[CV+] plot is the straight one, so w is 1, and k* is minus its slope.
    const calculation = (id: string) => {
      const entry = played.state.calculations.find((record) => record.id === id)!;
      return [entry.value, entry.unit, entry.passed];
    };
    expect(calculation("concentration-series")).toEqual([expect.closeTo(10.433, 3), "micromolar at first recorded time", true]);
    expect(calculation("zero-order-fit")).toEqual([expect.closeTo(0.891, 3), "R^2", true]);
    expect(calculation("first-order-fit")).toEqual([expect.closeTo(0.99996, 5), "R^2", true]);
    expect(calculation("second-order-fit")).toEqual([expect.closeTo(0.896, 3), "R^2", true]);
    expect(calculation("order-w")).toEqual([1, "order", true]);
    expect(calculation("k-star")).toEqual([expect.closeTo(0.01193, 5), "s^-1", true]);
  });

  it("show each reading on the spectrophotometer in turn, as the time for it comes (C22)", async () => {
    const { build } = await library();
    const built = builtOf(await build(await evidence(SAVED)));
    // What the display shows after each step, step by step through the whole run.
    const shown = new Map<string, string | undefined>();
    const played = autoPlay(built.lab, {
      answers: {},
      observe: (state, node) => {
        const photometer = state.equipmentInstances.find((item) => item.definitionId === "spectrophotometer");
        if (node && photometer) shown.set(node.id, displayedReading(instrumentDisplay("photometer-settings-status-and-entry", built.lab, state, photometer)));
      },
    });
    expect(played.completes).toBe(true);
    // Once a reading's time is noted the display shows that time's reading, and still shows it when it is read.
    expect(READINGS.map((_, index) => shown.get(`reading-${index + 1}--note-time-node`)))
      .toEqual(READINGS.map(([, absorbance]) => `A\u2009${absorbance}`));
    expect(shown.get("reading-8--record-absorbance-node")).toBe("A\u20090.032");
    // The calibration's cuvettes, each read once, show their one reading.
    expect(shown.get("read-05--read-absorbance-node")).toBe("A\u20090.19");
  });

  it("go together in the Studio: each reading takes the cuvette the one before it hands on, the instrument is picked by hand", async () => {
    const { catalogue, toAdd, build, job } = await library();
    const calibration = await evidence(CALIBRATION);
    const blank = calibration.parts.find((part) => part.part === "photometer-blank-3d")!;
    let document = addPart(calibration, await toAdd("timed-reaction-3d"), undefined, catalogue);
    const start = document.parts.at(-1)!.instanceId;
    document = addPart(document, await toAdd("timed-reading-3d"), undefined, catalogue);
    const reading = document.parts.at(-1)!;
    // The reading receives the cuvette the reaction put in the instrument, and its wavelength is the blanking part's.
    expect(reading.items["reaction-cuvette-1"]).toBe(document.parts.at(-2)!.items["reaction-cuvette-1"]);
    expect(reading.values.wavelengthMeasurementId).toEqual({ from: { part: blank.instanceId, output: "wavelength" } });
    // The last calibration reading hands on its cuvette, not the instrument, so the spectrophotometer, the stock bottle
    // and the reading's blank cuvette are picked by hand; the spare items the Studio set out go.
    const picks: Array<[string, string, string, string]> = [
      [start, "timed-reaction", "spectrophotometer-1", blank.items["spectrophotometer-1"]],
      [start, "timed-reaction", "first-solution-bottle-1", "cv-stock-bottle-1"],
      [reading.instanceId, "timed-reading", "spectrophotometer-1", blank.items["spectrophotometer-1"]],
      [reading.instanceId, "timed-reading", "blank-cuvette-1", blank.items["blank-cuvette-1"]],
    ];
    for (const [instanceId, part, itemId, benchId] of picks) document = assignJob(document, instanceId, job(part, itemId), benchId);
    expect(document.bench.filter((item) => item.definitionId === "spectrophotometer").map((item) => item.id)).toEqual([blank.items["spectrophotometer-1"]]);
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const played = autoPlay(builtOf(result).lab, { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    const measured = (id: string) => played.state.measurements.find((entry) => entry.id === `${reading.instanceId}--${id}`)?.value;
    expect([measured("elapsed-time"), measured("absorbance")]).toEqual([15, 0.397]);
  });
});
