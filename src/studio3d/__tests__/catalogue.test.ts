import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LabCompositionSourceDefinition, TechniqueDefinition } from "../../domain/types";
import {
  catalogueProblems,
  catalogueTechnique,
  catalogueTechniques,
  catalogueVersion,
  loadCatalogue,
  resolvePart,
  type Catalogue,
  type CatalogueFile,
} from "../experiment/catalogue";
import { resolveDocumentParts } from "../experiment/compose";
import type { ExperimentDocument } from "../experiment/document";

/**
 * The parts library (stage S05 of the composable 3D plan, 2026-11-10): `public/techniques-3d/catalogue.json`,
 * which `npm run practice3d:build` writes from the part modules, and `catalogue.ts`, which reads it.
 */
const text = (folder: string, file: string): Promise<string> => readFile(join(process.cwd(), "public", folder, file), "utf8");
const read = async (folder: string, file: string): Promise<unknown> => JSON.parse(await text(folder, file));
/** As the build writes a technique file. */
const asFile = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
const library = (): Promise<Catalogue> => loadCatalogue(read);
const rawLibrary = async (): Promise<CatalogueFile> => (await read("techniques-3d", "catalogue.json")) as CatalogueFile;

describe("the parts library", () => {
  it("lists the six generic parts of the hard-water chain, the heating part, the weighing and solutions pack, the absorbance pack, the titration pack, the vacuum and qualitative packs and the part not yet generic", async () => {
    const catalogue = await library();
    expect(catalogue.parts.map((part) => `${part.id} ${part.generic ? "generic" : "not yet generic"}`)).toEqual([
      "transfer generic",
      "precipitation generic",
      "filtration generic",
      "drying generic",
      "thermal-decomposition generic",
      "paper-chromatography not yet generic",
      "calculation generic",
      "measuring-volume generic",
      // The weighing and solutions pack (S19, 2026-11-22), after Measure Liquid Volume: parts kept out of the practice list.
      "weighing generic",
      "making-solution generic",
      "dilution generic",
      // Dissolve a Solid, the dissolving Hard-Water Practice Preparation does twice (C19, 2026-11-22).
      "dissolving generic",
      // The colour and absorbance pack (S19, 2026-11-22): one standard of a dilution series, then the spectrophotometer
      // zeroed on its blank and one sample's absorbance read; then the crystal violet fading started and one timed reading.
      "measured-dilution generic",
      // The brass pack (S19 pack 8, 2026-11-26): the dilution in mol/L, a measured portion, the rinse into a flask and
      // the metal dissolved in acid.
      "measured-dilution-molar generic",
      "measured-portion generic",
      "quantitative-transfer generic",
      "dissolving-in-acid generic",
      "photometer-blank generic",
      "photometer-reading generic",
      // The same reading in percent transmittance, for Blue #1 (2026-11-23, C22).
      "photometer-transmittance generic",
      "timed-reaction generic",
      "timed-reading generic",
      // The titration pack (S19, 2026-11-23): the burette set up in its stand and conditioned with titrant; one
      // titration of the iron(II) standard that gives the permanganate's molarity (2026-11-24).
      "burette-preparation generic",
      "permanganate-standardization generic",
      "peroxide-sample generic",
      "standardization-mean generic",
      "sample-mean generic",
      "indicator-titration generic",
      "ph-curve-titration generic",
      "drop-count-practice generic",
      "formal-ph-curve generic",
      // The vacuum filtration and drying pack (S19, 2026-11-24): filtering by suction, and drying to constant mass.
      "vacuum-filtration generic",
      "constant-mass-drying generic",
      // The qualitative tests pack (S19, 2026-11-25): a solid's tests in water, in a solvent and dry, and one property
      // reading; then the equilibrium rainbow's stocks, stresses, heat and pressure trials and the colour display.
      "water-test generic",
      "solvent-test generic",
      "dry-test generic",
      "property-test generic",
      // The extraction and recovery pack (S19 pack 7, 2026-11-26): the separatory funnel and the solvent evaporated off.
      "liquid-extraction generic",
      "solvent-recovery generic",
      "equilibrium-mixture generic",
      "solid-equilibrium-mixture generic",
      "equilibrium-addition generic",
      "equilibrium-trial generic",
      // Added by the fidelity review of S00-S20 (M13, 2026-11-27): the Rainbow's unstressed cobalt portion.
      "equilibrium-portion generic",
      "heat-trial generic",
      "syringe-pressure generic",
      "colour-display generic",
      // The temperature and time pack (S19 pack 9, 2026-11-26): a gas collected in a syringe for the marble statue;
      // the calorimeter's heat capacity and a temperature change on dissolving for the hand warmer.
      "gas-collection generic",
      "calorimeter-calibration generic",
      "temperature-change generic",
      // S24-parts-1 (2026-12-14): Calculate from Earlier Results.
      "result-calculation generic",
      // S24-parts-1: Standardize a Titrant against a Weighed Solid.
      "weighed-standard-titration generic",
      // S24-parts-1: Collect a Gas and Read its Volume.
      "gas-volume generic",
      // S24-parts-2 (2026-12-14): Heat a Solid to Constant Mass.
      "heat-to-constant-mass generic",
      // S24-parts-2: Cool an Equilibrium Mixture.
      "cool-trial generic",
      // The answers of 2026-12-15: Measure Out a Prepared Stock.
      "prepared-stock generic",
      // The answers of 2026-12-24, item 3: Mix Two Solutions in a Calorimeter.
      "solution-mixing generic",
      // The answers of 2026-12-24, item 2: Screen a Solution with pH Paper.
      "ph-paper-screen generic",
      // The verifiers' S3 and C2 of 2026-12-25: Screen the Titrant with pH Paper.
      "ph-paper-screen-titrant generic",
      // Emil, 2026-12-25 (Titration Curve Analysis in 3D): Read the Equivalence Volume off a pH Curve.
      "equivalence-volume generic",
    ]);
    // A part not yet generic has nothing to choose.
    for (const part of catalogue.parts.filter((entry) => !entry.generic)) {
      expect([part.jobs, part.settings, part.needs, part.results, part.words, part.materials], part.id).toEqual([[], [], [], [], [], []]);
    }
  });

  it("covers every technique the shipped experiments compose", async () => {
    const catalogue = await library();
    const summaries = (await read("labs-3d", "index.json")) as Array<{ id: string; file: string }>;
    for (const summary of summaries) {
      const source = (await read("labs-3d", summary.file)) as LabCompositionSourceDefinition;
      // A part is the library's own technique or, where the teacher chose something, one the library makes from the
      // experiment's document with those choices, under an id no file holds (stage S12: the sulfate experiment).
      const document = (await read("labs-3d", `documents/${summary.id}.json`)) as ExperimentDocument;
      const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(catalogue, part, choices));
      expect([...refusals.values()], summary.id).toEqual([]);
      for (const instance of source.techniqueInstances) {
        const name = `${summary.id}: ${instance.techniqueId}`;
        const part = document.parts.find((entry) => entry.instanceId === instance.instanceId);
        expect(catalogueTechnique(catalogue, part?.part ?? "")?.composable, name).toBe(true);
        const made = techniques.get(instance.instanceId);
        expect(made?.id, name).toBe(instance.techniqueId);
        expect(made?.composition?.catalogDisposition, name).toBe("composable");
      }
    }
  });

  it("gives every input of a generic part a default, and declares every configuration slot once", async () => {
    const catalogue = await library();
    for (const part of catalogue.parts.filter((entry) => entry.generic)) {
      const technique = (await read("techniques-3d", part.file)) as TechniqueDefinition;
      const slots = technique.composition!.configurationSlots.map((slot) => slot.id).sort();
      const declared = [...part.settings.map((setting) => setting.slot), ...part.needs.map((need) => need.slot)].sort();
      expect(declared, part.id).toEqual(slots);
      for (const input of [...part.settings, ...part.needs]) {
        expect(input.defaultValue === undefined || input.defaultValue === "", `${part.id}: ${input.slot}`).toBe(false);
      }
      // A need played alone reads its own stand-in's record, which the part's steps write.
      for (const need of part.needs) expect(technique.actions.some((action) => action.id === need.standIn), `${part.id}: ${need.slot}`).toBe(true);
      const jobs = part.jobs.map((job) => job.itemId);
      for (const itemId of [part.handsOn.receives, part.handsOn.passes].filter(Boolean)) expect(jobs, part.id).toContain(itemId);
    }
  });

  it("lets every job be its own kind, and lists each kind once", async () => {
    const catalogue = await library();
    for (const part of catalogue.parts) {
      for (const job of part.jobs) {
        expect(job.allowedKinds, `${part.id}: ${job.itemId}`).toContain(job.kind);
        expect(new Set(job.allowedKinds).size, `${part.id}: ${job.itemId}`).toBe(job.allowedKinds.length);
      }
    }
  });

  it("makes each part's default and each preset exactly as its shipped file", async () => {
    const catalogue = await library();
    const techniques = catalogueTechniques(catalogue);
    // Mix a Dilution from Measured Volumes (S19, the absorbance pack) added two: its default and its preset; Blank the
    // Spectrophotometer, Read a Sample's Absorbance, Start a Timed Reaction and Read Absorbance at a Set Time two each;
    // Read a Sample's Percent Transmittance two more (2026-11-23). Prepare a Burette (the titration pack) one: its default;
    // Standardize the Permanganate one more (2026-11-24), and Titrate a Hydrogen Peroxide Sample two: its default and
    // its preset; the two averages two each; Titrate an Acid to an Indicator Endpoint one: its default; Titrate an Acid
    // and Record its pH Curve one: its default; Count Drops to an Indicator Endpoint one: its default; Record an
    // Indicator-Free pH Curve one: its default. Filter by Suction and Dry to Constant Mass (the vacuum pack, 2026-11-24)
    // two each: their defaults and presets. The qualitative tests pack (2026-11-25) eleven more: one default each.
    // The extraction and recovery pack (2026-11-26) two each: Separate Two Layers and Recover a Solid by Evaporating.
    // The brass pack (2026-11-26) two each: the dilution in mol/L, the measured portion, the rinse into a flask and the
    // metal dissolved in acid. The temperature and time pack (2026-11-26) four: Collect a Gas in a Syringe and Find a
    // Calorimeter's Heat Capacity one each, their defaults; Measure a Temperature Change on Dissolving two: its default
    // and its preset. The fidelity review of S00-S20 (M13, 2026-11-27) one: Keep a Portion of an Equilibrium Mixture's
    // default (test triage, 2026-11-28, group 9). S24-parts-1 (2026-12-14) two: Calculate from Earlier Results' default
    // and its preset; and one each: the defaults of Standardize a Titrant against a Weighed Solid and of Collect a Gas
    // and Read its Volume. S24-parts-2 (2026-12-14) two: Heat a Solid to Constant Mass's default and its preset; and
    // one: Cool an Equilibrium Mixture's default. The answers of 2026-12-15 one: Measure Out a Prepared Stock's default.
    // The answers of 2026-12-24 two: Mix Two Solutions in a Calorimeter's default and its preset; and one, item 2:
    // Screen a Solution with pH Paper's default. The verifiers' S3 and C2 of 2026-12-25 one: Screen the Titrant with
    // pH Paper's default. Titration Curve Analysis in 3D (2026-12-25) one: Read the Equivalence Volume off a pH Curve's
    // default.
    expect(techniques).toHaveLength(93);
    for (const entry of techniques) {
      const shipped = await text("techniques-3d", entry.file);
      expect(asFile(await resolvePart(catalogue, entry.id, {})), entry.id).toBe(shipped);
    }
    // A part's own id is its default.
    for (const part of catalogue.parts) {
      expect(asFile(await resolvePart(catalogue, part.id, {})), part.id).toBe(await text("techniques-3d", part.file));
    }
  });

  it("recomputes its version from its parts and the files they name", async () => {
    const raw = await rawLibrary();
    const named = [...new Set(raw.parts.flatMap((part) => [part.file, ...part.presets.map((preset) => preset.file)]))];
    const files = Object.fromEntries(await Promise.all(named.map(async (file) => [file, await text("techniques-3d", file)] as const)));
    expect(catalogueVersion(raw.parts, files)).toBe(raw.version);
    expect(catalogueVersion(raw.parts, { ...files, "transfer-3d.json": `${files["transfer-3d.json"]} ` })).not.toBe(raw.version);
    expect(() => catalogueVersion(raw.parts, { ...files, "transfer-3d.json": undefined as unknown as string })).toThrow(/transfer-3d\.json/);
  });

  it("matches the three connections Determine Water Hardness makes by hand, by kind and unit", async () => {
    const catalogue = await library();
    const source = (await read("labs-3d", "hard-water-demo.json")) as LabCompositionSourceDefinition;
    const instanceOf = new Map(source.techniqueInstances.map((instance) => [instance.instanceId, instance]));
    const connections: string[] = [];
    for (const instance of source.techniqueInstances) {
      const reader = catalogueTechnique(catalogue, instance.techniqueId)!;
      for (const need of reader.part.needs.filter((entry) => reader.preset?.needs.includes(entry.slot))) {
        const value = String(instance.bindings.configuration[need.slot]);
        const [producerId, name] = value.split("--");
        const producer = catalogueTechnique(catalogue, instanceOf.get(producerId)!.techniqueId)!;
        const result = producer.part.results.find((entry) => entry.name === name);
        expect(result, value).toBeDefined();
        // The producer keeps the step that records it: a preset lists what it keeps; a part's default keeps every result.
        expect(producer.preset?.results ?? producer.part.results.map((entry) => entry.name), value).toContain(name);
        expect({ kind: result!.kind, unit: result!.unit }, `${instance.instanceId}.${need.slot}`).toEqual({ kind: need.kind, unit: need.unit });
        connections.push(`${instance.instanceId}.${need.slot} <- ${value}`);
      }
    }
    expect(connections).toEqual([
      "drying.filterPaperMassMeasurementId <- filtration--filter-paper-mass",
      "hard-water-calculation.sampleVolumeMeasurementId <- measuring-volume--sample-volume",
      "hard-water-calculation.precipitateMassCalculationId <- drying--precipitate-mass",
    ]);
  });

  it("specialises a part or a preset to a choice under a new id", async () => {
    const catalogue = await library();
    const beaker = { items: { "beaker-250ml-1": "beaker-150ml" } };
    const part = await resolvePart(catalogue, "transfer", beaker);
    expect(part.id).toMatch(/^transfer-practice_[0-9a-f]{8}$/);
    expect(part.initialState.equipment.find((item) => item.id === "beaker-250ml-1")?.definitionId).toBe("beaker-150ml");
    const preset = await resolvePart(catalogue, "transfer-3d", beaker);
    expect(preset.id).toMatch(/^transfer-3d_[0-9a-f]{8}$/);
    expect(preset.composition?.catalogDisposition).toBe("composable");
  });

  it("refuses choices for a part not yet generic, and an id it does not have", async () => {
    const catalogue = await library();
    await expect(resolvePart(catalogue, "paper-chromatography-water-3d", { items: { "beaker-150ml-1": "beaker-250ml" } }))
      .rejects.toThrow(/not generic yet/);
    await expect(resolvePart(catalogue, "no-such-part", {})).rejects.toThrow(/no part or preset "no-such-part"/);
  });

  it("refuses a catalogue file it cannot use", async () => {
    const raw = await rawLibrary();
    expect(catalogueProblems(raw)).toEqual([]);
    expect(catalogueProblems({ ...raw, version: "" })).toHaveLength(1);
    const broken = structuredClone(raw);
    broken.parts[0].jobs[0].allowedKinds = ["beaker-250ml"];
    broken.parts[1].presets.push({ ...broken.parts[0].presets[0] });
    expect(catalogueProblems(broken)).toEqual([
      `The part "transfer"'s job "graduated-cylinder-1" does not allow its own kind.`,
      `The id "transfer-3d" is used twice.`,
    ]);
    await expect(loadCatalogue(async () => broken)).rejects.toThrow(/catalogue\.json cannot be used/);
  });
});
