import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { buildFromDocument, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import type { PartChoices } from "../experiment/partChoices";
import { addPart, removePart, settleStoppers } from "../studio/experiment/experimentEdits";

/**
 * Mix a Dilution from Measured Volumes (stage S19, the colour and absorbance pack, 2026-11-22): one standard of a
 * dilution series, against the parts library as it is on disk. The experiment the pack saved makes the shipped
 * crystal violet series' four standards; composed after Make a Solution, the part takes the stopper out of the stock
 * flask first (C20), as Dilute does.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const STOCK = "stock-bottle-1";
const STOPPER_JOB = "stock-stopper-1";
/** The experiment S19 saved: four crystal violet standards from one stock bottle, one cylinder and one water bottle. */
const SAVED = "S19_cv_standards.experiment.json";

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

describe("Mix a Dilution from Measured Volumes", () => {
  it("makes the shipped series' four crystal violet standards in the experiment S19 saved", async () => {
    const { catalogue, build } = await library();
    const document = JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", SAVED), "utf8")) as ExperimentDocument;
    // No part hands its stock on stoppered, so the Studio would leave the document as it is.
    expect(settleStoppers(document, catalogue)).toBe(document);
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const played = autoPlay(labOf(result), { answers: {} });
    expect(played.completes).toBe(true);
    // 25.0 micromolar stock: 2, 4, 6 and 8 mL made up to 10 mL (crystal-violet-micromolar-dilution-series.json).
    expect(played.state.calculations.map((entry) => [entry.id, entry.value, entry.unit, entry.passed])).toEqual([
      ["standard-05--diluted-concentration", 5, "uM", true],
      ["standard-10--diluted-concentration", 10, "uM", true],
      ["standard-15--diluted-concentration", 15, "uM", true],
      ["standard-20--diluted-concentration", 20, "uM", true],
    ]);
    // Each tube ends holding 10 mL of crystal violet solution, stoppered. The bottle's 1.00 x 10^-6 mol of dye splits
    // with the volume poured, so 2 mL of its 40 carries 5.0 x 10^-8 mol, and so on.
    for (const [index, part] of document.parts.entries()) {
      const tube = played.state.equipmentInstances.find((item) => item.id === part.items["standard-tube-1"])!;
      expect(tube.contents.volumeMl, part.instanceId).toBe(10);
      const dye = tube.contents.solutes.find((solute) => solute.id === "crystal-violet");
      expect(dye?.unit, part.instanceId).toBe("mol");
      expect((dye?.amount ?? 0) * 1e8, part.instanceId).toBeCloseTo(5 * (index + 1), 9);
      expect(played.state.attachments.some((entry) => entry.parentInstanceId === tube.id && entry.childInstanceId === part.items["tube-stopper-1"]),
        part.instanceId).toBe(true);
    }
    // The stock bottle gave 20 mL of its 40; the water bottle 20 mL of its 50.
    const left = (id: string) => played.state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl;
    expect([left("cv-stock-bottle-1"), left("water-bottle-1")]).toEqual([20, 30]);
  });

  it("takes the stopper out of the stock flask when it follows Make a Solution, as Dilute does (C20)", async () => {
    // The weighing pack's saved experiment (weigh, make up 0.100 M sodium carbonate, dilute), with Dilute swapped for
    // this part as the Studio does it: removed, then added after Make a Solution.
    const { toAdd, build, catalogue } = await library();
    const saved = JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", "S19_weighing_solutions.experiment.json"), "utf8")) as ExperimentDocument;
    const added = addPart(removePart(saved, "dilute", catalogue), await toAdd("measured-dilution-3d"), undefined, catalogue);
    const [, make, mix] = added.parts;
    expect(mix.part).toBe("measured-dilution-3d");
    expect(mix.items[STOCK]).toBe(make.items["volumetric-flask-1"]);
    expect(mix.receivesStoppered).toBe(true);
    expect(mix.items[STOPPER_JOB]).toBe(make.items["flask-stopper-1"]);
    // Make a Solution's flask holds 0.100 M sodium carbonate (1.060 g in 100 mL).
    const document: ExperimentDocument = { ...added, parts: added.parts.map((part) => (part === mix ? { ...part, values: { ...part.values, stockConcentrationM: 0.1 } } : part)) };
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const lab = labOf(result);
    const nodes = lab.process.nodes.map((node) => node.id);
    const at = nodes.indexOf(`${mix.instanceId}--unstopper-stock-node`);
    expect(nodes[at - 1].startsWith(`${make.instanceId}--`)).toBe(true);
    expect(nodes[at + 1]).toBe(`${mix.instanceId}--place-tube-node`);
    const played = autoPlay(lab, { answers: saved.modelAnswers ?? {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // 0.100 M x 2 mL / 10 mL = 0.0200 M, which is 20000 micromolar.
    expect(played.state.calculations.find((entry) => entry.id === `${mix.instanceId}--diluted-concentration`)).toMatchObject({ value: 20000, unit: "uM", passed: true });
    // The tube the part hands on ends stoppered, as its sheet says (`passesStoppered`).
    const tube = mix.items["standard-tube-1"];
    expect(played.state.attachments.some((entry) => entry.parentInstanceId === tube && entry.childInstanceId === mix.items["tube-stopper-1"])).toBe(true);
  });
});
