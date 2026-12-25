import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { buildFromDocument } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn, FORMULA_RESULT_LABEL, resultsOf } from "../experiment/connections";
import { checkDocument, resolveDocumentParts } from "../experiment/compose";
import { documentShapeProblems, type ExperimentDocument } from "../experiment/document";
import { matchResults, type StudentResults } from "../experiment/results";
import type { PartContentsMaterial, PartProductMaterial } from "../experiment/partSheet";
import { benchLab, setBeforeText, startingInstance } from "../studio/experiment/experimentBench";
import { labStepNode, partEntryNode, previewStart } from "../studio/experiment/ExperimentPreview";
import {
  addBenchItem,
  addPart,
  addRule,
  addStepGroup,
  assignJob,
  blankExperiment,
  clearLayout,
  confirmConnection,
  connectResult,
  disconnectResult,
  EditRefused,
  exposeBenchVolume,
  exposeValue,
  followField,
  jobRefusal,
  liquidLooks,
  movePart,
  moveSetupField,
  newItemForJob,
  newPartId,
  placeOnCanvas,
  removeBenchItem,
  removePart,
  removeRule,
  removeStepGroup,
  renamePart,
  sameLiquidLater,
  setContentsMaterial,
  setExperimentId,
  setExperimentInfo,
  setFieldWords,
  setFormula,
  setProductMaterial,
  setSetupField,
  setValue,
  setWord,
  slugOf,
  substanceId,
  unexposeBenchVolume,
  unexposeValue,
  unusedBenchItems,
  workOutFrom,
  writeBenchItem,
} from "../studio/experiment/experimentEdits";
import { experimentFileName, experimentFileText, readExperimentFile } from "../studio/experiment/experimentFiles";
import { checkItems, runCards, runVerdict } from "../studio/experiment/experimentFlowModel";
import {
  choicesFor, connectionRowText, connectionsOf, needHandle, needPoints, resultFor, resultHandle, resultPoints, resultProvenance,
} from "../studio/experiment/partConnections";
import { formulaDraft, formulaInputs, readFormula, type FormulaDraft } from "../studio/experiment/partFormula";
import { capacityWarnings, chooseForJob, jobRows, jobsWithChoice, listText, sharedItems, takenOver } from "../studio/experiment/partEquipment";
import { amountText, contentsFill, lookName, materialRows, wordRows } from "../studio/experiment/partMaterials";
import { madePart, partFamilies, type MadePart } from "../studio/experiment/partsLibrary";
import { changeValue, fieldUses, followableFields, FORMULA_TOLERANCE_LABEL, limitsText, parseValue, partValueRows, rowText, settingText } from "../studio/experiment/partValues";
import type { ExperimentCheck } from "../studio/experiment/useExperimentDraft";
import { readPublic } from "./support/publicFiles";

/**
 * The experiment mode's changes (stage S09 of the composable 3D plan, 2026-11-10), against the parts library and the
 * shipped experiment documents as they are on disk.
 */

const library = async () => {
  const catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: Parameters<typeof resolvePart>[2]) => resolvePart(catalogue, part, choices);
  /** What the parts library declares each part reads, records and works out (S08, S17), as the Studio passes it. */
  const declared = declaredIn(catalogue);
  return {
    catalogue,
    /**
     * What the Studio's draft hook keeps after a change: the parts made, the build with the parts library's
     * declarations (`useExperimentDraft.ts`; test triage, 2026-11-28, group 5), and the automatic player's verdict.
     */
    studioCheck: async (document: ExperimentDocument): Promise<ExperimentCheck> => {
      const { techniques, refusals } = await resolveDocumentParts(document, resolve);
      const result = await buildFromDocument({ document, resolvePart: resolve, declared, authority: "teacher" });
      if (!result.ok) return { revision: 0, techniques, refusals, diagnostics: result.diagnostics };
      const verdict = checkExperiment(result.built, { answers: document.modelAnswers ?? {} });
      return { revision: 0, techniques, refusals, diagnostics: result.diagnostics, built: result.built, verdict };
    },
    /** A library entry as the Studio adds it: the entry and its technique with nothing chosen. */
    toAdd: async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolvePart(catalogue, id, {}) }),
    check: async (document: ExperimentDocument) => {
      const { techniques, refusals } = await resolveDocumentParts(document, resolve);
      return checkDocument(document, (instanceId) => techniques.get(instanceId), refusals);
    },
    build: (document: ExperimentDocument) => buildFromDocument({ document, resolvePart: resolve, authority: "teacher" }),
    /** The check as the Studio runs it, with what the parts library declares each part reads and records (S08). */
    checkDeclared: async (document: ExperimentDocument) => {
      const { techniques, refusals } = await resolveDocumentParts(document, resolve);
      return checkDocument(document, (instanceId) => techniques.get(instanceId), refusals, declared);
    },
  };
};

const shipped = async (id: string) => readPublic("labs-3d/documents", `${id}.json`) as Promise<ExperimentDocument>;

/** Freezes a document all the way down, so a change that writes into the document it is given throws. */
const frozen = <T>(value: T): T => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
};

const ABOUT = { description: "Measure a hard water sample, then precipitate and filter its calcium.", audience: "Grade 10 chemistry" };
/** A new experiment with the two things the compiler asks of every teacher's experiment before its parts. */
const described = () => setExperimentInfo(blankExperiment(), ABOUT);

const INTRO = ["measuring-volume-3d", "transfer-3d", "hard-water-precipitation-3d", "filtration-3d"];

describe("Experiment mode's changes", () => {
  it("builds the intro filtration's four parts from nothing, each with its own bench and the library's values", async () => {
    const { toAdd, check, build } = await library();
    let document = frozen(blankExperiment());
    for (const id of INTRO) document = frozen(addPart(document, await toAdd(id)));
    expect(document.parts.map((part) => [part.instanceId, part.part])).toEqual([
      ["measuring-volume", "measuring-volume-3d"], ["transfer", "transfer-3d"],
      ["hard-water-precipitation", "hard-water-precipitation-3d"], ["filtration", "filtration-3d"],
    ]);
    // Every item of each part's own starting bench, none shared: 4 + 3 + 5 + 9.
    expect(document.bench).toHaveLength(21);
    expect(document.parts[1].items).toEqual({ "graduated-cylinder-1": "graduated-cylinder-2", "beaker-250ml-1": "beaker-250ml-1", "wash-bottle-1": "wash-bottle-1" });
    expect(document.parts[3].items["beaker-250ml-1"]).toBe("beaker-250ml-3");
    expect(document.parts.map((part) => part.values)).toEqual([
      { targetVolumeMl: 20, pourVolumeMl: 19 },
      { transferObservation: "The sample is clear and colourless, and none was spilled." },
      { reagentVolumeMl: 20, precipitateMassG: 0.0075, precipitateObservation: "A white precipitate forms where the carbonate meets the sample.",
        completenessObservation: "No new cloudiness where the drop meets the clear liquid." },
      { paperMassG: 0.553 },
    ]);
    expect((await check(document)).diagnostics.map((entry) => entry.message)).toEqual(["The experiment has no description.", "The experiment has no audience."]);
    document = setExperimentInfo(document, ABOUT);
    expect((await check(document)).diagnostics).toEqual([]);

    // It builds, and the check plays it honestly: the transfer's own cylinder starts empty, because nothing hands the
    // measured sample on until bench items are shared (S10).
    const result = await build(document);
    if (!result.ok) expect(result.diagnostics).toEqual([]);
    const verdict = checkExperiment((result as Extract<typeof result, { ok: true }>).built, { answers: {} });
    expect(verdict.completes).toBe(false);
    expect(verdict.findings.find((finding) => finding.kind === "stops")).toMatchObject({ instanceId: "transfer" });
  });

  it("adds a second copy of a part with its own id and bench items, and adds between two parts", async () => {
    const { toAdd, check } = await library();
    const transfer = await toAdd("transfer-3d");
    const once = addPart(described(), transfer);
    expect(newPartId(once, transfer.entry)).toBe("transfer-2");
    const twice = addPart(once, transfer);
    expect(twice.parts.map((part) => part.instanceId)).toEqual(["transfer", "transfer-2"]);
    expect(Object.values(twice.parts[1].items)).toEqual(["graduated-cylinder-2", "beaker-250ml-2", "wash-bottle-2"]);
    expect((await check(twice)).diagnostics).toEqual([]);

    const between = addPart(twice, await toAdd("measuring-volume-3d"), 1);
    expect(between.parts.map((part) => part.instanceId)).toEqual(["transfer", "measuring-volume", "transfer-2"]);
    expect(movePart(between, "measuring-volume", 0).parts.map((part) => part.instanceId)).toEqual(["measuring-volume", "transfer", "transfer-2"]);
    expect(renamePart(between, "transfer-2", "  Pour it again ").parts[2].title).toBe("Pour it again");
    expect(renamePart(renamePart(between, "transfer-2", "Pour"), "transfer-2", " ").parts[2]).not.toHaveProperty("title");
  });

  it("copies a chromatography preset's model into the experiment, and takes it away with the part", async () => {
    const { toAdd, check } = await library();
    const water = await toAdd("paper-chromatography-water-3d");
    const document = addPart(addPart(described(), water), water);
    expect(document.chromatographyModels?.map((model) => model.id)).toEqual(["water-food-dyes-paper"]);
    expect(document.chromatographyModels![0].bands[0]).not.toHaveProperty("expectedRf");
    expect(document.parts.map((part) => part.models)).toEqual([
      { "chromatography-water-food-dyes-paper": "water-food-dyes-paper" }, { "chromatography-water-food-dyes-paper": "water-food-dyes-paper" },
    ]);
    expect((await check(document)).diagnostics).toEqual([]);
    expect(removePart(document, "paper-chromatography-water").chromatographyModels).toHaveLength(1);
    expect(removePart(removePart(document, "paper-chromatography-water"), "paper-chromatography-water-2")).not.toHaveProperty("chromatographyModels");
  });

  it("copies a titration part's model into the experiment as it is, and takes it away with the part", async () => {
    const { toAdd, check } = await library();
    const sample = await toAdd("peroxide-sample-3d");
    const document = addPart(addPart(described(), sample), sample);
    expect(document.titrationModels?.map((model) => model.id)).toEqual(["sample-a-peroxide"]);
    expect(document.titrationModels![0]).toMatchObject({ type: "redox", analyteMolarityM: 0.88, stoichiometricRatio: { analyte: 5, titrant: 2 } });
    expect(document.parts.map((part) => part.models)).toEqual([{ "peroxide-sample": "sample-a-peroxide" }, { "peroxide-sample": "sample-a-peroxide" }]);
    expect(document).not.toHaveProperty("chromatographyModels");
    expect((await check(document)).diagnostics).toEqual([]);
    expect(removePart(document, "peroxide-sample").titrationModels).toHaveLength(1);
    expect(removePart(removePart(document, "peroxide-sample"), "peroxide-sample-2")).not.toHaveProperty("titrationModels");
    // A document's titration model needs an id and a type.
    expect(documentShapeProblems({ ...document, titrationModels: [{ id: "x" }] } as unknown as ExperimentDocument))
      .toContain('The titration model "x" needs an id and a type, "redox" or "acidBase".');
  });

  it("copies a timed-series part's reaction-rate model into the experiment as it is, and takes it away with the part", async () => {
    // The fidelity review of S00-S20 (2026-11-26, H2): Collect a Gas in a Syringe, added in the Studio, lost its model.
    const { toAdd, check } = await library();
    const gas = await toAdd("gas-collection-3d");
    const one = addPart(described(), gas);
    expect(one.kineticsModels).toEqual(gas.technique.kineticsModels);
    expect((await check(one)).diagnostics).toEqual([]);
    const document = addPart(one, gas);
    expect(document.kineticsModels?.map((model) => model.id)).toEqual(["marble-gas-syringe-model"]);
    expect(document.parts.map((part) => part.models)).toEqual([
      { "marble-gas-syringe-model": "marble-gas-syringe-model" }, { "marble-gas-syringe-model": "marble-gas-syringe-model" },
    ]);
    expect(document).not.toHaveProperty("titrationModels");
    expect(removePart(document, "gas-collection").kineticsModels).toHaveLength(1);
    expect(removePart(removePart(document, "gas-collection"), "gas-collection-2")).not.toHaveProperty("kineticsModels");
  });

  it("removes a part with only what it alone used, and moves the lab steps after it to the part before", async () => {
    const { check } = await library();
    const intro = frozen(await shipped("intro-filtration-demo"));
    const withSteps = frozen(addStepGroup(intro, { title: "Check the beaker", after: "transfer", steps: [
      { kind: "record", id: "check-beaker", title: "Check the beaker", description: "Look at the beaker and confirm nothing was spilled." },
    ] }));
    expect(withSteps.steps).toEqual([expect.objectContaining({ id: "check-the-beaker", after: "transfer" })]);
    expect((await check(withSteps)).diagnostics).toEqual([]);

    const without = removePart(withSteps, "transfer");
    // The cylinder, the beaker and the wash bottle do jobs in other parts; only the transfer read its observation.
    expect(without.bench).toEqual(intro.bench);
    expect(without.setup.map((field) => field.id)).not.toContain("transferObservation");
    expect(without.rules).toEqual(intro.rules);
    expect(without.steps![0].after).toBe("measuring-volume");
    expect((await check(without)).diagnostics).toEqual([]);

    const noFiltration = removePart(intro, "filtration");
    expect(noFiltration.bench.map((item) => item.id)).toEqual(intro.bench.map((item) => item.id).filter((id) =>
      !["analytical-balance-1", "ring-stand-1", "funnel-1", "funnel-stand-1", "filter-paper-1", "erlenmeyer-flask-250ml-1"].includes(id)));
    expect(noFiltration.setup.map((field) => field.id)).not.toContain("paperMassG");
    // The receiving-flask rule names the 250 mL flask only the filtration used (M7): no step left puts anything in it,
    // so the rule goes with it. The working-portion rule names no vessel and stays (test triage, 2026-11-28, group 4).
    expect(intro.rules.map((rule) => rule.vessel)).toEqual(["erlenmeyer-flask-250ml-1", undefined]);
    expect(noFiltration.rules).toEqual([intro.rules[1]]);
    expect((await check(noFiltration)).diagnostics).toEqual([]);
  });

  it("puts a value on the \"Before you start\" page and takes it off again", async () => {
    const { toAdd, check } = await library();
    const base = frozen(addPart(addPart(described(), await toAdd("filtration-3d")), await toAdd("filtration-3d")));
    const text = { label: "Dry filter paper's mass", unit: "g", min: 0.1, max: 2 };
    const exposed = exposeValue(base, "filtration", "paperMassG", text);
    expect(exposed.setup).toEqual([{ id: "paperMassG", label: "Dry filter paper's mass", kind: "number", defaultValue: 0.553, unit: "g", min: 0.1, max: 2 }]);
    expect(exposed.parts[0].values.paperMassG).toEqual({ setup: "paperMassG" });
    expect(exposeValue(exposed, "filtration", "paperMassG", text)).toBe(exposed);
    // The second copy's field gets a free id.
    const both = exposeValue(exposed, "filtration-2", "paperMassG", text);
    expect(both.setup.map((field) => field.id)).toEqual(["paperMassG", "paperMassG-2"]);
    expect((await check(both)).diagnostics).toEqual([]);

    expect(() => setValue(exposed, "filtration", "paperMassG", 0.6)).toThrow(EditRefused);
    const changed = setSetupField(exposed, "paperMassG", { defaultValue: 0.61 });
    expect(() => setSetupField(exposed, "paperMassG", { defaultValue: "heavy" })).toThrow(/takes a number/);
    // Taken off, the slot keeps the value the page gave it, and the field goes.
    expect(unexposeValue(changed, "filtration", "paperMassG")).toEqual(setValue(base, "filtration", "paperMassG", 0.61));
    expect(unexposeValue(exposed, "filtration", "paperMassG")).toEqual(base);
  });

  it("writes a bench item's place and contents, keeping a starting volume set from the setup page while it is unchanged", async () => {
    const { check } = await library();
    const intro = frozen(await shipped("intro-filtration-demo"));
    const stored = intro.bench.find((item) => item.id === "reagent-beaker-1")!;
    expect(stored.contents.volumeMl).toEqual({ setup: "workingPortionMl" });
    const drawn = { ...stored, x: 120, y: 80, contents: { ...stored.contents, volumeMl: 50 } };
    const moved = writeBenchItem(intro, drawn);
    expect(moved.bench.find((item) => item.id === "reagent-beaker-1")).toEqual({ ...drawn, contents: { ...drawn.contents, volumeMl: { setup: "workingPortionMl" } } });
    expect(moved.setup).toEqual(intro.setup);

    // A different volume replaces the setup value; the field and the rule about it go, since nothing else reads it.
    const refilled = writeBenchItem(intro, { ...drawn, contents: { ...drawn.contents, volumeMl: 60 } });
    expect(refilled.bench.find((item) => item.id === "reagent-beaker-1")!.contents.volumeMl).toBe(60);
    expect(refilled.setup.map((field) => field.id)).not.toContain("workingPortionMl");
    expect(refilled.rules).toEqual([intro.rules[0]]);
    expect((await check(refilled)).diagnostics).toEqual([]);

    expect(() => writeBenchItem(intro, { ...drawn, definitionId: "beaker-250ml" })).toThrow(/another kind of equipment/);
    expect(() => removeBenchItem(intro, "beaker-250ml-1")).toThrow(/does a job in "Transfer the sample", "Precipitate the calcium" and "Filter the precipitate"/);
  });
});

describe("The experiment canvas's cards", () => {
  it("shows a shipped example's parts in run order, and what the automatic player made of each", async () => {
    const { catalogue, studioCheck } = await library();
    const intro = await shipped("intro-filtration-demo");
    const unchecked = runCards(intro, catalogue, undefined);
    expect(unchecked.map((card) => [card.kind, card.id, card.title, card.eyebrow])).toEqual([
      ["part", "measuring-volume", "Measure the sample", "Measure Liquid Volume"],
      ["part", "transfer", "Transfer the sample", "Transfer Liquid"],
      ["part", "hard-water-precipitation", "Precipitate the calcium", "Precipitate in Portions and Test for Completeness"],
      ["part", "filtration", "Filter the precipitate", "Filter a Precipitate"],
    ]);
    // Nothing is claimed before the first check; the cards stand in a row.
    expect(unchecked.every((card) => card.status.label === "Not checked yet" && card.steps === undefined)).toBe(true);
    expect(unchecked.map((card) => card.position.y)).toEqual([0, 0, 0, 0]);
    expect(new Set(unchecked.map((card) => card.position.x)).size).toBe(4);

    // Built as a teacher's experiment, the shipped example plays through with no warning (since C2 the water that
    // wets the filter paper drains into the flask).
    const check = await studioCheck(intro);
    expect(check.verdict?.completes).toBe(true);
    expect(check.verdict!.findings.filter((finding) => finding.severity === "warning")).toEqual([]);
    const cards = runCards(intro, catalogue, check);
    expect(cards.map((card) => card.status)).toEqual(Array(4).fill({ tone: "ok", label: "Plays through" }));
    // A part with warnings says how many on its card, with the first one's sentence: each Paper Chromatography trial
    // has four (the dye written as a mixture, and the spots).
    const chroma = await shipped("paper-chromatography");
    const chromaCheck = await studioCheck(chroma);
    const chromaWarnings = chromaCheck.verdict!.findings.filter((finding) => finding.severity === "warning");
    const warned = runCards(chroma, catalogue, chromaCheck).filter((card) => card.status.tone === "warn");
    expect(warned.map((card) => [card.id, card.status])).toEqual(["trial-water", "trial-propanol"].map((id) => [id, {
      tone: "warn", label: "4 warnings", reason: chromaWarnings.find((finding) => finding.nodeId?.startsWith(`${id}--`))!.message,
    }]));
    expect(cards.reduce((sum, card) => sum + card.steps!, 0)).toBe(check.built!.lab.process.nodes.length);
    expect(cards[3].equipment).toContain("filter-paper");
  });

  it("marks where a part built from nothing stops, with the reason, and what the player never reached", async () => {
    const { catalogue, toAdd, studioCheck } = await library();
    let document = described();
    for (const id of INTRO) document = addPart(document, await toAdd(id));
    const cards = runCards(document, catalogue, await studioCheck(document));
    expect(cards.map((card) => card.status.label)).toEqual(["Plays through", "Stops here", "Not reached", "Not reached"]);
    expect(cards[1].status).toMatchObject({ tone: "err", reason: expect.stringMatching(/^The automatic player stopped at /) });

    // A document that does not build plays nothing; an error that names no part stays off the cards.
    const undescribed = { ...document, description: "" };
    const refused = runCards(undescribed, catalogue, await studioCheck(undescribed));
    expect(refused.map((card) => card.status.label)).toEqual(["Not played", "Not played", "Not played", "Not played"]);
  });

  it("places lab steps after the part they follow, and keeps the canvas's places only for what is still there", async () => {
    const { catalogue } = await library();
    const intro = await shipped("intro-filtration-demo");
    const withSteps = addStepGroup(intro, { title: "Check the beaker", after: "transfer", steps: [
      { kind: "record", id: "check-beaker", title: "Check the beaker", description: "Look at the beaker and confirm nothing was spilled." },
    ] });
    const cards = runCards(withSteps, catalogue, undefined);
    expect(cards.map((card) => card.id)).toEqual(["measuring-volume", "transfer", "check-the-beaker", "hard-water-precipitation", "filtration"]);
    expect(cards[2]).toMatchObject({ kind: "group", eyebrow: "Lab steps", steps: 1, equipment: [] });

    const placed = placeOnCanvas(placeOnCanvas(withSteps, "check-the-beaker", { x: 300.4, y: 220.6 }), "filtration", { x: 0, y: 400 });
    expect(runCards(placed, catalogue, undefined)[2].position).toEqual({ x: 300, y: 221 });
    expect(removeStepGroup(placed, "check-the-beaker").layout).toEqual({ filtration: { x: 0, y: 400 } });
    expect(removePart(placed, "filtration").layout).toEqual({ "check-the-beaker": { x: 300, y: 221 } });
    expect(clearLayout(placed)).not.toHaveProperty("layout");
    expect(clearLayout(intro)).toBe(intro);
  });
});

describe("The parts library in experiment mode", () => {
  it("lists every part and preset an experiment can use by family, and says why a part cannot be added", async () => {
    const { catalogue, toAdd } = await library();
    const before = partFamilies(catalogue, new Map());
    const made = new Map<string, MadePart>();
    for (const card of before.flatMap((family) => family.cards).filter((card) => !card.unavailable)) made.set(card.id, madePart((await toAdd(card.id)).technique));
    const families = partFamilies(catalogue, made);
    expect(families.map((family) => [family.label, family.cards.map((card) => card.id)])).toEqual([
      ["Measurement", ["transfer-3d", "measuring-volume-3d", "making-solution-3d", "dilution-3d", "dissolving-3d", "measured-dilution-3d",
        // The brass pack (S19 pack 8, 2026-11-26).
        "measured-dilution-molar-3d", "measured-portion-3d", "quantitative-transfer-3d", "dissolving-in-acid-3d",
        // S24-parts-1 (2026-12-14): Calculate from Earlier Results.
        "result-calculation-3d"]],
      ["Gravimetry", ["hard-water-precipitation-3d", "drying-3d", "hard-water-calculation-3d", "constant-mass-drying-3d"]],
      ["Filtration", ["filtration-3d", "vacuum-filtration-3d"]],
      // S24-parts-2 (2026-12-14): Heat a Solid to Constant Mass.
      ["Thermal decomposition", ["thermal-decomposition-mass-loss-3d", "heat-to-constant-mass-3d"]],
      ["Chromatography", ["paper-chromatography-water-3d", "paper-chromatography-propanol-3d"]],
      ["Weighing", ["weighing-3d"]],
      ["Spectrophotometry", ["photometer-blank-3d", "photometer-reading-3d", "photometer-transmittance-3d", "timed-reaction-3d",
        "timed-reading-3d"]],
      ["Titration", ["burette-preparation-3d", "permanganate-standardization-3d", "peroxide-sample-3d",
        "peroxide-sample-standardized-3d", "standardization-mean-3d", "standardization-mean-of-trials-3d", "sample-mean-3d",
        "sample-mean-of-trials-3d", "indicator-titration-3d", "ph-curve-titration-3d", "drop-count-practice-3d",
        "formal-ph-curve-3d",
        // S24-parts-1 (2026-12-14): Standardize a Titrant against a Weighed Solid.
        "weighed-standard-titration-3d",
        // The answers of 2026-12-24, item 2: Screen a Solution with pH Paper.
        "ph-paper-screen-3d",
        // The verifiers' S3 and C2 of 2026-12-25: Screen the Titrant with pH Paper.
        "ph-paper-screen-titrant-3d",
        // Titration Curve Analysis in 3D (2026-12-25): Read the Equivalence Volume off a pH Curve.
        "equivalence-volume-3d"]],
      // The qualitative tests pack (S19, 2026-11-25).
      ["Qualitative analysis", ["water-test-3d", "solvent-test-3d", "dry-test-3d", "property-test-3d"]],
      // The extraction and recovery pack (S19 pack 7, 2026-11-26).
      ["Separation", ["liquid-extraction-3d", "solvent-recovery-3d"]],
      ["Equilibrium", ["equilibrium-mixture-3d", "solid-equilibrium-mixture-3d", "equilibrium-addition-3d", "equilibrium-trial-3d",
        "equilibrium-portion-3d", "heat-trial-3d", "syringe-pressure-3d", "colour-display-3d",
        // S24-parts-2 (2026-12-14): Cool an Equilibrium Mixture.
        "cool-trial-3d",
        // The answers of 2026-12-15: Measure Out a Prepared Stock.
        "prepared-stock-3d"]],
      // The temperature and time pack (S19 pack 9, 2026-11-26).
      // S24-parts-1 (2026-12-14): Collect a Gas and Read its Volume.
      ["Kinetics", ["gas-collection-3d", "gas-volume-3d"]],
      // The answers of 2026-12-24, item 3: Mix Two Solutions in a Calorimeter.
      ["Calorimetry", ["calorimeter-calibration-3d", "temperature-change-practice", "temperature-change-3d", "solution-mixing-practice",
        "solution-mixing-3d"]],
    ]);
    const cards = new Map(families.flatMap((family) => family.cards).map((card) => [card.id, card]));
    // Every shipped part has a composable preset (S19 made Heat and Reweigh's), so no card is unavailable; a part
    // without one, the heating part stripped of its preset here, is listed unavailable with the reason.
    expect([...cards.values()].filter((card) => card.unavailable)).toEqual([]);
    const alone = { ...catalogue, parts: catalogue.parts.map((part) => (part.id === "thermal-decomposition" ? { ...part, presets: [] } : part)) };
    const lone = partFamilies(alone, made).flatMap((family) => family.cards).find((card) => card.id === "thermal-decomposition-mass-loss-practice");
    expect(lone?.unavailable).toMatch(/cannot go into an experiment yet/);
    // Every card has the catalogue's description.
    for (const card of cards.values()) expect(card.description).toBe(catalogue.parts.find((part) => part.techniqueId === card.id || part.presets.some((preset) => preset.id === card.id))!.description);
    // Once made, the two chromatography presets are told apart by their own titles, with their step counts and equipment.
    expect(cards.get("paper-chromatography-propanol-3d")!.title).toBe("Paper Chromatography (2-propanol)");
    expect(cards.get("paper-chromatography-water-3d")!.title).toBe("Paper Chromatography");
    const filtration = (await toAdd("filtration-3d")).technique;
    expect(cards.get("filtration-3d")).toMatchObject({ steps: filtration.process.nodes.length, equipment: expect.arrayContaining(["filter-paper", "funnel"]) });
    // Before they are made, the cards use the part's title and claim no step count.
    expect(before.flatMap((family) => family.cards).every((card) => card.steps === undefined)).toBe(true);
  });
});

describe("The experiment inspector's values and checks", () => {
  it("shows each of a part's values with the library's label and the limits of the field that sets it", async () => {
    const { toAdd } = await library();
    const intro = frozen(await shipped("intro-filtration-demo"));
    const { entry, technique } = await toAdd("measuring-volume-3d");
    const rows = partValueRows(intro, "measuring-volume", entry, technique);
    // One row per configuration slot of the part's technique, in its order.
    expect(rows.map((row) => row.slot)).toEqual(technique.composition!.configurationSlots!.map((slot) => slot.id));
    const target = rows.find((row) => row.slot === "targetVolumeMl")!;
    const pour = rows.find((row) => row.slot === "pourVolumeMl")!;
    // Both are set by the sample volume on the "Before you start" page; the pour stops 1 mL under the line.
    expect(target).toMatchObject({ role: "setting", value: 20, field: { id: "sampleVolumeMl" }, sharedUses: 1 });
    expect(target.offset).toBeUndefined();
    expect(pour).toMatchObject({ role: "setting", value: 19, offset: -1, field: { id: "sampleVolumeMl" }, sharedUses: 1 });
    // The library's label, with the field's own unit and limits.
    expect(target.text.label).toBe(entry.part.settings.find((setting) => setting.slot === "targetVolumeMl")!.label);
    expect(rowText(target)).toMatchObject({ label: target.text.label, unit: "mL", min: 5, max: 25 });
    expect(limitsText(rowText(target))).toBe("From 5 to 25 mL.");
    // A field counts every value it sets: two in the parts, or one in the bench's contents.
    expect(fieldUses(intro, "sampleVolumeMl")).toBe(2);
    expect(fieldUses(intro, "workingPortionMl")).toBe(1);

    // A part that reads earlier records shows them as records, with the library's words, not as values to type.
    const calculation = await toAdd("hard-water-calculation-3d");
    const withCalculation = addPart(described(), calculation);
    const records = partValueRows(withCalculation, withCalculation.parts[0].instanceId, calculation.entry, calculation.technique).filter((row) => row.role === "need");
    expect(records.map((row) => [row.slot, row.text.label])).toEqual(calculation.entry.part.needs.map((need) => [need.slot, need.label]));
  });

  it("changes a value through the field that sets it, and leaves a value worked out from a field alone", async () => {
    const { toAdd } = await library();
    const intro = frozen(await shipped("intro-filtration-demo"));
    const { entry, technique } = await toAdd("measuring-volume-3d");
    const [target, pour] = ["targetVolumeMl", "pourVolumeMl"].map((slot) => partValueRows(intro, "measuring-volume", entry, technique).find((row) => row.slot === slot)!);
    const changed = changeValue(intro, "measuring-volume", target, 22);
    expect(changed.setup.find((field) => field.id === "sampleVolumeMl")!.defaultValue).toBe(22);
    expect(changed.parts).toBe(intro.parts);
    expect(partValueRows(changed, "measuring-volume", entry, technique).find((row) => row.slot === "pourVolumeMl")!.value).toBe(21);
    expect(changeValue(intro, "measuring-volume", pour, 30)).toBe(intro);

    // A value of the part's own is set on the part.
    const filtration = await toAdd("filtration-3d");
    const base = frozen(addPart(described(), filtration));
    const paper = partValueRows(base, "filtration", filtration.entry, filtration.technique).find((row) => row.slot === "paperMassG")!;
    expect(paper).toMatchObject({ role: "setting", value: 0.553, sharedUses: 0 });
    expect(paper.field).toBeUndefined();
    expect(changeValue(base, "filtration", paper, 0.6).parts[0].values.paperMassG).toBe(0.6);
  });

  it("takes only a value of the right kind inside its limits, and otherwise says what is wanted", () => {
    const volume = { valueType: "number" as const, text: { label: "Sample volume", unit: "mL", min: 5, max: 25 } };
    expect(parseValue(" 12.5 ", volume)).toEqual({ value: 12.5 });
    expect(parseValue("30", volume)).toEqual({ error: "Sample volume: From 5 to 25 mL." });
    expect(parseValue("twenty", volume)).toEqual({ error: "Sample volume needs a number in mL." });
    expect(parseValue("", volume)).toEqual({ error: "Sample volume needs a number in mL." });
    expect(parseValue("", { valueType: "string", text: { label: "Observation" } })).toEqual({ error: "Observation needs a value." });
    expect(parseValue("c", { valueType: "string", allowedValues: ["a", "b"], text: { label: "Choice" } })).toEqual({ error: "Choose one of: a, b." });
    expect(parseValue("false", { valueType: "boolean", text: { label: "Rinse" } })).toEqual({ value: false });
    expect(limitsText({ min: 0.1, unit: "g" })).toBe("At least 0.1 g.");
    expect(limitsText({})).toBeUndefined();
  });

  it("lists what the last check said once each, with the part or group it belongs to", async () => {
    const { toAdd, studioCheck } = await library();
    // Paper Chromatography's warnings are each listed once, under the trial they belong to.
    const chroma = await shipped("paper-chromatography");
    const chromaCheck = await studioCheck(chroma);
    const chromaItems = checkItems(chroma, chromaCheck);
    expect(chromaItems.length).toBeGreaterThan(0);
    expect(chromaItems.every((item) => item.severity === "warning" && ["trial-water", "trial-propanol"].includes(item.owner!))).toBe(true);
    expect(new Set(chromaItems.map((item) => `${item.owner}|${item.message}`)).size).toBe(chromaItems.length);
    expect(checkItems(chroma, undefined)).toEqual([]);

    let document = described();
    for (const id of INTRO) document = addPart(document, await toAdd(id));
    const check = await studioCheck(document);
    const items = checkItems(document, check);
    const stop = check.verdict!.findings.find((finding) => finding.kind === "stops")!;
    expect(items).toContainEqual({ severity: "error", message: stop.message, owner: "transfer" });
    expect(new Set(items.map((item) => `${item.severity}|${item.owner}|${item.message}`)).size).toBe(items.length);

    // A document that does not build lists the build's words; one that names no part has no owner.
    const undescribed = { ...document, description: "" };
    const refused = checkItems(undescribed, await studioCheck(undescribed));
    expect(refused.some((item) => item.severity === "error" && item.owner === undefined)).toBe(true);
  });
});

describe("The experiment's starting bench and preview", () => {
  it("draws the last build's starting bench with each item as the document has it now", async () => {
    const { studioCheck } = await library();
    const intro = frozen(await shipped("intro-filtration-demo"));
    const lab = (await studioCheck(intro)).built!.lab;
    const built = lab.initialState!.equipment;
    const drawn = benchLab(intro, lab);
    expect(drawn.process).toBe(lab.process);
    expect(drawn.initialState!.equipment.map((item) => item.id)).toEqual(built.map((item) => item.id));
    const reagent = drawn.initialState!.equipment.find((item) => item.id === "reagent-beaker-1")!;
    expect(reagent.contents.volumeMl).toBe(50);

    // A move shows before the next build; the volume still comes from the "Before you start" page.
    const moved = benchLab(writeBenchItem(intro, { ...reagent, x: 120, y: 80 }), lab).initialState!.equipment.find((item) => item.id === "reagent-beaker-1")!;
    expect(moved).toMatchObject({ x: 120, y: 80, contents: { volumeMl: 50 } });

    // An item the document has dropped since the build is not drawn; one it has gained comes last.
    const rod = intro.bench.find((item) => item.id === "stirring-rod-1")!;
    const without = { ...intro, bench: intro.bench.filter((item) => item !== rod) };
    expect(benchLab(without, lab).initialState!.equipment.map((item) => item.id)).not.toContain("stirring-rod-1");
    const gained = { ...intro, bench: [...intro.bench, { ...rod, id: "stirring-rod-2" }] };
    expect(benchLab(gained, lab).initialState!.equipment.at(-1)!.id).toBe("stirring-rod-2");
  });

  it("fills a starting volume from the \"Before you start\" page and says where it is set", async () => {
    const intro = frozen(await shipped("intro-filtration-demo"));
    const item = intro.bench.find((entry) => entry.id === "reagent-beaker-1")!;
    expect(setBeforeText(intro, item)).toBe("Set on the “Before you start” page: “Sodium carbonate working portion”.");
    expect(setBeforeText(intro, intro.bench.find((entry) => entry.id === "sample-bottle-1"))).toBeUndefined();
    expect(setBeforeText(intro, undefined)).toBeUndefined();

    const changed = { ...intro, setup: intro.setup.map((field) => (field.id === "workingPortionMl" ? { ...field, defaultValue: 60 } : field)) };
    expect(startingInstance(changed, item).contents.volumeMl).toBe(60);

    const offset = { ...item, contents: { ...item.contents, volumeMl: { setup: "workingPortionMl", offset: -5 } } };
    expect(setBeforeText(intro, offset)).toBe("Worked out from “Sodium carbonate working portion” on the “Before you start” page: minus 5 mL.");
    expect(startingInstance(intro, offset).contents.volumeMl).toBe(45);
  });

  it("starts the preview at a part's first step, with the earlier parts played by the automatic player", async () => {
    const { toAdd, studioCheck } = await library();
    const intro = await shipped("intro-filtration-demo");
    const lab = (await studioCheck(intro)).built!.lab;
    expect(partEntryNode(lab, "measuring-volume")).toBe(lab.process.startNodeId);
    const entry = partEntryNode(lab, "filtration")!;
    expect(entry.startsWith("filtration--")).toBe(true);
    expect(lab.process.edges.some((edge) => edge.to === entry && !edge.from.startsWith("filtration--"))).toBe(true);
    expect(partEntryNode(lab, "no-such-part")).toBeUndefined();

    const start = previewStart(lab, "filtration", intro.modelAnswers);
    if (!("state" in start)) throw new Error(start.error);
    expect(start.nodeId).toBe(entry);
    expect(start.state.currentNodeId).toBe(entry);
    for (const earlier of ["measuring-volume", "transfer", "hard-water-precipitation"]) expect(start.state.completedNodes).toContain(partEntryNode(lab, earlier));
    expect(start.state.completedNodes.some((id) => id.startsWith("filtration--"))).toBe(false);
    expect(previewStart(lab, "no-such-part")).toEqual({ error: "The last build has no steps for this part yet." });

    // Where the run stops before the part, the preview says why and plays from the start.
    let document = described();
    for (const id of INTRO) document = addPart(document, await toAdd(id));
    const stops = (await studioCheck(document)).built!.lab;
    expect(previewStart(stops, "filtration")).toEqual({ error: expect.stringMatching(/^transfer--/) });
  });

  it("starts the preview at a group of lab steps' first step too (the fidelity review of S00-S20, Low, 2026-11-27)", async () => {
    const { studioCheck } = await library();
    const sulfate = await shipped("determine-sulfate-in-water");
    // Built as the Studio's draft hook builds it, with the parts library's declarations: without them the sulfate
    // experiment's worked-out precipitate mass has no value (the fidelity review of S00-S20, M12; test triage,
    // 2026-11-28, group 5).
    const lab = (await studioCheck(sulfate)).built!.lab;
    expect(labStepNode(lab, "barium-waste")).toBe("barium-waste-node");
    expect(labStepNode(lab, "no-such-step")).toBeUndefined();
    const start = previewStart(lab, "clean-up", sulfate.modelAnswers, "barium-waste");
    if (!("state" in start)) throw new Error(start.error);
    expect([start.nodeId, start.state.currentNodeId]).toEqual(["barium-waste-node", "barium-waste-node"]);
    expect(start.state.completedNodes).toHaveLength(59);
    expect(previewStart(lab, "clean-up", {}, "no-such-step")).toEqual({ error: "The last build does not have these steps yet." });
  });
});

describe("The experiment's verdict, and its file", () => {
  it("says in one sentence whether students can complete the experiment, and where it stops if not", async () => {
    const { catalogue, toAdd, studioCheck } = await library();
    const intro = await shipped("intro-filtration-demo");
    const introCheck = await studioCheck(intro);
    const plays = runVerdict(intro, introCheck, runCards(intro, catalogue, introCheck));
    expect(plays).toEqual({ tone: "ok", label: `Plays through: ${introCheck.verdict!.steps} steps`, text: `Students can complete this: ${introCheck.verdict!.steps} steps` });
    expect(runVerdict(intro, undefined, [])).toEqual({ tone: "neutral", label: "Not checked yet", text: "Not checked yet." });

    // Built from nothing, the run stops in the transfer: the verdict names the part, the step within it and the reason.
    let document = described();
    for (const id of INTRO) document = addPart(document, await toAdd(id));
    const check = await studioCheck(document);
    const cards = runCards(document, catalogue, check);
    const stop = check.verdict!.findings.find((finding) => finding.kind === "stops")!;
    const steps = check.built!.lab.process.nodes.filter((node) => node.id.startsWith("transfer--")).map((node) => node.id);
    const stops = runVerdict(document, check, cards);
    expect(stops).toMatchObject({ tone: "err", label: `Stops after ${check.verdict!.steps} steps`, owner: "transfer" });
    expect(stops.text).toBe(`Stops at ${cards[1].title}, step ${steps.indexOf(stop.nodeId!) + 1}: ${stop.message.split(`of "${cards[1].title}": `)[1]}`);
    expect(stops.text).toMatch(/^Stops at .+, step \d+: the /);

    // A player that completes is still not ready for students while an error stands, and one that does not build says so.
    const missing = { ...check, verdict: { completes: true, steps: 12, findings: [{ severity: "error" as const, kind: "no-model" as const, message: "There is no 3D model for X.", instanceId: "filtration" }] } };
    expect(runVerdict(document, missing, cards)).toEqual({ tone: "err", label: "Not ready for students", text: "Plays through 12 steps, but a problem needs fixing first: There is no 3D model for X.", owner: "filtration" });
    const undescribed = { ...document, description: "" };
    const refused = runVerdict(undescribed, await studioCheck(undescribed), cards);
    expect(refused).toMatchObject({ tone: "err", label: "Does not build", text: expect.stringMatching(/^Does not build: /) });
  });

  it("saves the experiment as it is and opens only experiment documents, saying what any other file is", async () => {
    const { toAdd, studioCheck } = await library();
    const intro = await shipped("intro-filtration-demo");
    expect(experimentFileName(intro)).toBe("precipitate-and-filter-calcium-carbonate.experiment.json");
    expect(experimentFileName({ ...intro, title: "!!" })).toBe("intro-filtration-demo.experiment.json");
    const text = experimentFileText(intro);
    expect(readExperimentFile("intro.json", text)).toEqual({ document: intro });

    const compiled = readExperimentFile("compiled.json", JSON.stringify((await studioCheck(intro)).built!.lab));
    expect(compiled).toEqual({ refusal: expect.stringMatching(/^“compiled\.json” is a compiled experiment \(“.+”\): a list of steps, not an experiment built from parts\. Import…, in the More menu, opens it/), problems: [] });
    const technique = readExperimentFile("transfer.json", JSON.stringify((await toAdd("transfer-3d")).technique));
    expect(technique).toEqual({ refusal: expect.stringMatching(/^“transfer\.json” is a technique \(“.+”\), not an experiment\. Import…/), problems: [] });
    expect(readExperimentFile("notes.txt", "not json")).toEqual({ refusal: "“notes.txt” is not a JSON file, so the Studio cannot read it.", problems: [] });
    const other = readExperimentFile("other.json", JSON.stringify({ format: "something-else" }));
    expect(other).toMatchObject({ refusal: "“other.json” cannot be opened as an experiment built from parts.", problems: [expect.stringMatching(/^This is not an experiment document/)] });
  });
});

/** Stage S10 (2026-11-11): which bench item does each job, materials and wording, and result connections. */
describe("Experiment mode's equipment choices and result connections", () => {
  const CHAIN = [...INTRO, "drying-3d", "hard-water-calculation-3d"];

  /** The parts, added one after another as the Studio adds them: with the parts library, so vessels are shared. */
  const chain = async (ids: string[]) => {
    const tools = await library();
    let document = frozen(described());
    for (const id of ids) document = frozen(addPart(document, await tools.toAdd(id), undefined, tools.catalogue));
    return { ...tools, document };
  };
  const jobIn = (catalogue: Catalogue, entryId: string, itemId: string) => catalogueTechnique(catalogue, entryId)!.part.jobs.find((job) => job.itemId === itemId)!;
  const materialIn = (catalogue: Catalogue, entryId: string, id: string) =>
    catalogueTechnique(catalogue, entryId)!.part.materials.find((input) => input.id === id) as PartContentsMaterial;
  const wordIn = (catalogue: Catalogue, entryId: string, id: string) => catalogueTechnique(catalogue, entryId)!.part.words.find((word) => word.id === id)!;
  /** The 150 mL beaker of carbonate, filled as the shipped intro fills it: a composed precipitation part leaves it empty. */
  const withReagent = (document: ExperimentDocument) => writeBenchItem(document, {
    ...document.bench.find((item) => item.id === "reagent-beaker-1")!,
    contents: { kind: "solution", label: "Sodium carbonate solution", solutes: [], contamination: [], wetState: "wet", visualState: "clear-solution", volumeMl: 50 },
  });

  it("shares the vessel each part hands on, and connects each result a part reads to the part before that gives it", async () => {
    const { document, check, studioCheck } = await chain(CHAIN);
    const items = Object.fromEntries(document.parts.map((part) => [part.instanceId, part.items]));
    expect(items.transfer["graduated-cylinder-1"]).toBe(items["measuring-volume"]["graduated-cylinder-1"]);
    expect(items["hard-water-precipitation"]["beaker-250ml-1"]).toBe(items.transfer["beaker-250ml-1"]);
    expect(items.filtration["beaker-250ml-1"]).toBe(items.transfer["beaker-250ml-1"]);
    expect(items.drying["filter-paper-1"]).toBe(items.filtration["filter-paper-1"]);
    // The calculation is handed nothing: its watch glass and paper are its own stand-ins.
    expect(items["hard-water-calculation"]["filter-paper-1"]).toBe("filter-paper-2");
    // 4 + 3 + 5 + 9 + 10 + 3 items of the parts' own benches, less the four shared.
    expect(document.bench).toHaveLength(30);
    expect(document.parts.find((part) => part.instanceId === "drying")!.values.filterPaperMassMeasurementId).toEqual({ from: { part: "filtration", output: "filter-paper-mass" } });
    expect(document.parts.at(-1)!.values).toMatchObject({
      sampleVolumeMeasurementId: { from: { part: "measuring-volume", output: "sample-volume" } },
      precipitateMassCalculationId: { from: { part: "drying", output: "precipitate-mass" } },
    });
    expect((await check(document)).diagnostics).toEqual([]);

    // The intro's four parts, with the carbonate poured: the sample the transfer pours is the one the precipitation
    // treats and the filtration filters, so the automatic player gets past the transfer (S09's stop).
    const intro = withReagent((await chain(INTRO)).document);
    const result = await studioCheck(intro);
    expect(result.diagnostics).toEqual([]);
    expect(result.verdict!.findings.find((finding) => finding.kind === "stops")?.instanceId).not.toBe("transfer");
  });

  it("shows on each card what the part takes over, and lists every shared item with the parts it goes through", async () => {
    const { document, catalogue } = await chain(CHAIN);
    const cards = runCards(document, catalogue, undefined);
    const titleOf = (id: string) => cards.find((card) => card.id === id)!.title;
    const beaker = document.parts[1].items["beaker-250ml-1"];
    expect(takenOver(document, "hard-water-precipitation")).toEqual([expect.objectContaining({ benchId: beaker, from: "transfer" })]);
    expect(cards.find((card) => card.id === "hard-water-precipitation")!.takesOver).toBe(`Takes over the 250 mL beaker from “${titleOf("transfer")}”.`);
    // The filtration takes the beaker from the nearest part before it that used it, not from the transfer.
    expect(takenOver(document, "filtration").map((entry) => entry.from)).toEqual(["hard-water-precipitation"]);
    // The first part and the calculation take nothing over.
    expect(cards[0].takesOver).toBeUndefined();
    expect(cards.at(-1)!.takesOver).toBeUndefined();
    expect(sharedItems(document).map(({ item, parts }) => [item.id, parts])).toEqual([
      [document.parts[0].items["graduated-cylinder-1"], ["measuring-volume", "transfer"]],
      [beaker, ["transfer", "hard-water-precipitation", "filtration"]],
      [document.parts[3].items["filter-paper-1"], ["filtration", "drying"]],
    ]);
    expect(listText(["a", "b", "c"])).toBe("a, b and c");
  });

  it("says on the part when what it puts into a vessel is more than the vessel holds, with both numbers", async () => {
    const { document, catalogue } = await chain(INTRO);
    const entry = catalogueTechnique(catalogue, "hard-water-precipitation-3d")!;
    const precipitation = (values: ExperimentDocument["parts"][number]["values"], from = document) =>
      ({ ...from, parts: from.parts.map((part) => (part.instanceId === "hard-water-precipitation" ? { ...part, values: { ...part.values, ...values } } : part)) });
    // The library's values fit: 20 mL of sample and 20 mL of reagent in the 250 mL beaker.
    expect(capacityWarnings(document, "hard-water-precipitation", entry)).toEqual([]);
    expect(runCards(document, catalogue, undefined).some((card) => card.capacity)).toBe(false);
    const over = precipitation({ sampleVolumeMl: 130, reagentVolumeMl: 140 });
    const sentence = "The 250 mL beaker holds 250 mL, but this part puts 270 mL in it (“The sample in the beaker”: 130 mL, “Reagent added”: 140 mL).";
    expect(capacityWarnings(over, "hard-water-precipitation", entry)).toEqual([sentence]);
    expect(runCards(over, catalogue, undefined).find((card) => card.id === "hard-water-precipitation")!.capacity).toEqual([sentence]);
    // A value the "Before you start" page sets counts with its offset.
    const field = exposeValue(over, "hard-water-precipitation", "sampleVolumeMl", { label: "Sample", unit: "mL" });
    expect(capacityWarnings(field, "hard-water-precipitation", entry)).toEqual([sentence]);
    // A slot with no number leaves the declaration unchecked rather than guessed.
    expect(capacityWarnings(precipitation({ sampleVolumeMl: { from: { part: "transfer", output: "transfer-observation" } } }, over), "hard-water-precipitation", entry)).toEqual([]);
  });

  it("shows what each vessel starts with, how much, its label and look, and the part's wording with its own", async () => {
    const { document, catalogue } = await chain(INTRO);
    const entry = catalogueTechnique(catalogue, "hard-water-precipitation-3d")!;
    const rows = materialRows(document, "hard-water-precipitation", entry);
    expect(rows.contents.map((row) => row.input.id)).toEqual(["sampleLiquid", "reagentSolution", "rinseWater"]);
    const [sample, reagent, rinse] = rows.contents;
    // The sample's beaker comes from the transfer, so it holds what the transfer leaves, not a material of its own.
    expect(sample.holders).toEqual([expect.objectContaining({ from: "transfer" })]);
    // The composed reagent beaker starts empty: the teacher fills it on the starting bench.
    expect(reagent.holders).toEqual([expect.objectContaining({ benchId: "reagent-beaker-1", empty: true })]);
    expect(rinse.holders[0].from).toBeUndefined();
    expect(amountText(document, rinse.holders[0].item)).toMatch(/^\d+(\.\d+)? mL$/);
    expect(contentsFill(rinse.holders[0].item)).toEqual(expect.any(String));
    expect(contentsFill(reagent.holders[0].item)).toBeUndefined();
    expect(rows.products).toEqual([expect.objectContaining({ value: { substance: "Calcium carbonate", soluteId: "calcium-carbonate" } })]);
    expect(lookName("clear-solution")).toBe("clear solution");

    // A material chosen shows as changed, and on a filled reagent beaker its name is written onto the bench item.
    const filled = withReagent(document);
    const iodide = setContentsMaterial(filled, "hard-water-precipitation", materialIn(catalogue, "hard-water-precipitation-3d", "reagentSolution"),
      { label: "Sodium carbonate, 0.5 M", kind: "solution", visualState: "clear-solution" });
    const after = materialRows(iodide, "hard-water-precipitation", entry).contents[1];
    expect(after.changed).toBe(true);
    expect(after.value.label).toBe("Sodium carbonate, 0.5 M");
    expect(after.holders[0].item.contents.label).toBe("Sodium carbonate, 0.5 M");
    expect(materialRows(filled, "hard-water-precipitation", entry).contents[1].changed).toBe(false);

    // Wording: each input with the part's own, until the teacher changes it.
    const words = wordRows(document, "hard-water-precipitation", entry);
    expect(words.map((row) => [row.word.id, row.changed])).toEqual(entry.part.words.map((word) => [word.id, false]));
    const colour = wordIn(catalogue, "hard-water-precipitation-3d", "colour");
    const changed = wordRows(setWord(document, "hard-water-precipitation", colour, "pale"), "hard-water-precipitation", entry).find((row) => row.word.id === "colour")!;
    expect(changed).toMatchObject({ text: "pale", changed: true });
  });

  it("marks a connection as a guess when another result fits as well, until the teacher confirms or changes it", async () => {
    const { document, catalogue, checkDeclared } = await chain(["measuring-volume-3d", "measuring-volume-3d", "hard-water-calculation-3d"]);
    const values = document.parts[2].values;
    expect(values.sampleVolumeMeasurementId).toEqual({ from: { part: "measuring-volume-2", output: "sample-volume" }, guess: true });
    // Nothing gives a precipitate mass, so the slot keeps its stand-in name and the check asks for a connection.
    expect(values.precipitateMassCalculationId).toBe(catalogueTechnique(catalogue, "hard-water-calculation-3d")!.part.needs[1].defaultValue);
    expect((await checkDeclared(document)).diagnostics).toEqual([expect.objectContaining({ severity: "warning",
      message: expect.stringMatching(/names a result by hand: .* No part before it records a result by that name/) })]);

    const confirmed = confirmConnection(document, "hard-water-calculation", "sampleVolumeMeasurementId");
    expect(confirmed.parts[2].values.sampleVolumeMeasurementId).toEqual({ from: { part: "measuring-volume-2", output: "sample-volume" } });
    expect(confirmConnection(confirmed, "hard-water-calculation", "sampleVolumeMeasurementId")).toBe(confirmed);
    const changed = connectResult(document, "hard-water-calculation", "sampleVolumeMeasurementId", { part: "measuring-volume", output: "sample-volume" }, catalogue);
    expect(changed.parts[2].values.sampleVolumeMeasurementId).toEqual({ from: { part: "measuring-volume", output: "sample-volume" } });
  });

  it("refuses a connection the check would refuse, with the check's own sentence, and takes one off", async () => {
    const { document, catalogue, checkDeclared } = await chain(CHAIN);
    const connect = (part: string, slot: string, from: { part: string; output: string }) => () => connectResult(document, part, slot, from, catalogue);
    expect(connect("drying", "filterPaperMassMeasurementId", { part: "hard-water-calculation", output: "hardness-mg-l" }))
      .toThrow(/^The part "drying" reads ".+" from the part "hard-water-calculation", which runs after it\./);
    expect(connect("hard-water-calculation", "sampleVolumeMeasurementId", { part: "filtration", output: "filter-paper-mass" }))
      .toThrow(/^The part "hard-water-calculation" reads ".+" \(.+mL.*\), but the part "filtration" gives ".+" \(.+g.*\)\.$/);
    expect(connect("drying", "filterPaperMassMeasurementId", { part: "filtration", output: "mixture-weighed" })).toThrow(/records no result "mixture-weighed"/);
    expect(connect("drying", "filterPaperMassMeasurementId", { part: "nowhere", output: "x" })).toThrow(/which is not a part of this experiment/);
    expect(connect("transfer", "sampleVolumeMeasurementId", { part: "measuring-volume", output: "sample-volume" })).toThrow(/reads no result through/);
    // A refused connection is never made: the document is the one it was.
    expect(document.parts.find((part) => part.instanceId === "drying")!.values.filterPaperMassMeasurementId).toEqual({ from: { part: "filtration", output: "filter-paper-mass" } });
    expect(connect("drying", "filterPaperMassMeasurementId", { part: "filtration", output: "filter-paper-mass" })()).toBe(document);

    const off = disconnectResult(document, "hard-water-calculation", "sampleVolumeMeasurementId");
    expect(off.parts.at(-1)!.values).not.toHaveProperty("sampleVolumeMeasurementId");
    expect((await checkDeclared(document)).diagnostics).toEqual([]);
    expect((await checkDeclared(off)).diagnostics.map((entry) => entry.message)).toEqual([expect.stringMatching(/reads ".+" \(a measurement in mL\), and no result is connected to it\./)]);
    expect(connectResult(off, "hard-water-calculation", "sampleVolumeMeasurementId", { part: "measuring-volume", output: "sample-volume" }, catalogue)).toEqual(document);
  });

  it("shows a part's results and the values it reads as points to connect, and each connection as a plain row with its result's chip", async () => {
    const { document, catalogue } = await chain(CHAIN);
    const titleOf = (instanceId: string) => `“${instanceId}”`;
    // A notebook entry is not a point: no part reads one.
    expect(resultPoints(document, "transfer", catalogue)).toEqual([]);
    expect(resultPoints(document, "filtration", catalogue)).toEqual([
      { result: expect.objectContaining({ name: "filter-paper-mass" }), readBy: [{ part: "drying", slot: "filterPaperMassMeasurementId" }] },
    ]);
    expect(resultPoints(document, "drying", catalogue).map((point) => [point.result.name, point.readBy.length]))
      .toEqual([["watch-glass-mass", 0], ["combined-mass", 0], ["precipitate-mass", 1]]);
    const needs = needPoints(document, "hard-water-calculation", catalogue);
    expect(needs.map((point) => [point.need.slot, point.from, point.guess])).toEqual([
      ["sampleVolumeMeasurementId", { part: "measuring-volume", output: "sample-volume" }, false],
      ["precipitateMassCalculationId", { part: "drying", output: "precipitate-mass" }, false],
    ]);
    expect(connectionsOf(document)).toHaveLength(3);
    expect(connectionsOf(document)).toContainEqual({ reader: "drying", slot: "filterPaperMassMeasurementId", from: { part: "filtration", output: "filter-paper-mass" }, guess: false });
    expect([needHandle("x"), resultHandle("y")]).toEqual(["need:x", "result:y"]);

    // The plain row, and the chip a connected value takes: its result's.
    const [paper] = needPoints(document, "drying", catalogue);
    expect(connectionRowText(paper, titleOf)).toBe("The dry filter paper's mass, weighed before filtering: from “filtration”");
    expect(resultProvenance(resultFor(document, paper.from!, catalogue)!.kind)).toBe("bench");
    expect(resultProvenance(resultFor(document, needs[1].from!, catalogue)!.kind)).toBe("calculated");
    expect(resultProvenance("notebook")).toBe("entry");
    const off = disconnectResult(document, "drying", "filterPaperMassMeasurementId");
    expect(connectionRowText(needPoints(off, "drying", catalogue)[0], titleOf)).toBe("The dry filter paper's mass, weighed before filtering: not connected");

    // The results a need can take: of a part before it, of its kind and unit, nearest first.
    expect(choicesFor(document, "drying", paper.need, catalogue).map((choice) => choice.from)).toEqual([{ part: "filtration", output: "filter-paper-mass" }]);
    expect(choicesFor(document, "hard-water-calculation", needs[0].need, catalogue).map((choice) => choice.from)).toEqual([{ part: "measuring-volume", output: "sample-volume" }]);
    expect(choicesFor(document, "hard-water-calculation", needs[1].need, catalogue).map((choice) => choice.from)).toEqual([{ part: "drying", output: "precipitate-mass" }]);
    const moved = movePart(document, "hard-water-calculation", 0);
    expect(choicesFor(moved, "hard-water-calculation", needs[0].need, catalogue)).toEqual([]);

    // The cards carry the same points.
    const cards = runCards(document, catalogue, undefined);
    const drying = cards.find((card) => card.id === "drying")!;
    expect(drying.needs?.map((point) => point.need.slot)).toEqual(["filterPaperMassMeasurementId"]);
    expect(drying.results?.map((point) => point.result.name)).toEqual(["watch-glass-mass", "combined-mass", "precipitate-mass"]);
    expect(cards.find((card) => card.id === "transfer")).not.toHaveProperty("needs");
    expect(cards.find((card) => card.id === "transfer")).not.toHaveProperty("results");

    // A guess, and a stand-in name nobody chose.
    const guessed = (await chain(["measuring-volume-3d", "measuring-volume-3d", "hard-water-calculation-3d"])).document;
    expect(needPoints(guessed, "hard-water-calculation", catalogue).map((point) => [point.guess, point.typed !== undefined, point.standIn]))
      .toEqual([[true, false, false], [false, true, true]]);
  });

  it("gives a job a bench item already on the bench, or a new one of another kind the job allows, and nothing else", async () => {
    const { document, catalogue, check, studioCheck, toAdd } = await chain(INTRO);
    const wash = jobIn(catalogue, "hard-water-precipitation-3d", "wash-bottle-1");
    // The precipitation's own wash bottle leaves the bench when the transfer's does its job.
    const oneBottle = assignJob(document, "hard-water-precipitation", wash, "wash-bottle-1");
    expect(oneBottle.parts[2].items["wash-bottle-1"]).toBe("wash-bottle-1");
    expect(oneBottle.bench.map((item) => item.id)).not.toContain("wash-bottle-2");
    expect((await check(oneBottle)).diagnostics).toEqual([]);
    expect(assignJob(oneBottle, "hard-water-precipitation", wash, "wash-bottle-1")).toBe(oneBottle);
    expect(() => assignJob(document, "hard-water-precipitation", wash, "beaker-250ml-1")).toThrow(/^A 250 mL beaker cannot be ".+" in "hard-water-precipitation"; it can be /);
    const reagentBeaker = jobIn(catalogue, "hard-water-precipitation-3d", "reagent-beaker-1");
    expect(() => assignJob(document, "hard-water-precipitation", reagentBeaker, "beaker-250ml-1")).toThrow(/already does another job in "hard-water-precipitation"; one bench item does one job in a part\./);

    // A job the parts library keeps from a kind says why.
    const flask = jobIn(catalogue, "filtration-3d", "erlenmeyer-flask-250ml-1");
    const reason = flask.excludes!.find((entry) => entry.kind === "beaker-250ml")!.reason;
    expect(() => newItemForJob(document, "filtration", flask, "beaker-250ml")).toThrow(`(${reason})`);
    expect(jobRefusal(document.parts[3], flask, "erlenmeyer-flask-250ml")).toBeUndefined();

    // The transfer pours into a flask instead: a new bench item of that kind, named by the catalogue, and the part's
    // steps are made for it (the bench item's kind and its name in the step text).
    const pour = jobIn(catalogue, "transfer-3d", "beaker-250ml-1");
    const solo = frozen(addPart(described(), await toAdd("transfer-3d")));
    const flasked = newItemForJob(solo, "transfer", pour, "erlenmeyer-flask-250ml");
    expect(flasked.bench.map((item) => [item.id, item.definitionId])).toEqual([
      ["graduated-cylinder-1", "graduated-cylinder-25ml"], ["erlenmeyer-flask-250ml-1", "erlenmeyer-flask-250ml"], ["wash-bottle-1", "wash-bottle"],
    ]);
    expect(flasked.parts[0].items["beaker-250ml-1"]).toBe("erlenmeyer-flask-250ml-1");
    const made = (await studioCheck(flasked)).techniques.get("transfer")!;
    expect(made.initialState.equipment.find((item) => item.id === "beaker-250ml-1")!.definitionId).toBe("erlenmeyer-flask-250ml");
    expect(JSON.stringify(made.actions)).toMatch(/flask/i);
    expect((await studioCheck(flasked)).diagnostics).toEqual([]);

    // An item no part uses is reported, for the Studio to offer to remove.
    const stray = addBenchItem(oneBottle, { ...document.bench.find((item) => item.id === "wash-bottle-2")!, id: "wash-bottle-9" });
    expect(unusedBenchItems(stray).map((item) => item.id)).toEqual(["wash-bottle-9"]);
    expect(unusedBenchItems(removeBenchItem(stray, "wash-bottle-9"))).toEqual([]);
  });

  it("lists each job with the bench item doing it, and a choice only where the parts library allows another kind", async () => {
    const { document, catalogue } = await chain(INTRO);
    const entry = catalogueTechnique(catalogue, "hard-water-precipitation-3d")!;
    const rows = jobRows(document, "hard-water-precipitation", entry, (id) => id);
    expect(rows.map((row) => [row.job.itemId, row.benchId, row.sharedWith])).toEqual([
      ["beaker-250ml-1", "beaker-250ml-1", ["transfer", "filtration"]], ["reagent-beaker-1", "reagent-beaker-1", []],
      ["stirring-rod-1", "stirring-rod-1", []], ["beral-pipette-1", "beral-pipette-2", []], ["wash-bottle-1", "wash-bottle-2", []],
    ]);
    // One kind, and shared: a new one of its own kind stops the sharing.
    expect(rows[0].choices!.map((choice) => choice.value)).toEqual(["item:beaker-250ml-1", "new:beaker-250ml"]);
    // One kind, with another part's item of that kind on the bench: the part can share it (S11; before, a job of one
    // kind had no list, so the rebuild of hard water could not share the balance, the stand or the cylinder).
    expect(rows[2].choices).toEqual([
      { value: "item:stirring-rod-1", label: "Stirring rod" },
      { value: "item:stirring-rod-2", label: "Stirring rod · in filtration" },
    ]);
    const filtration = jobRows(document, "filtration", catalogueTechnique(catalogue, "filtration-3d")!, (id) => id);
    const rod = filtration.find((row) => row.job.itemId === "stirring-rod-1")!;
    const sharedRod = chooseForJob(document, "filtration", rod.job, "item:stirring-rod-1");
    expect(sharedRod.parts[3].items["stirring-rod-1"]).toBe("stirring-rod-1");
    expect(sharedRod.bench.map((item) => item.id)).not.toContain("stirring-rod-2");
    // Nothing else on the bench could do it: no list, so no pretended choice.
    expect(filtration.find((row) => row.job.itemId === "funnel-stand-1")).not.toHaveProperty("choices");
    // Bench items of a kind the job allows (not the beaker doing another job here), then a new item of each other
    // kind: the 100 mL beaker is made for the 3D player only (S15, 2026-11-16).
    expect(rows[1].choices).toEqual([
      { value: "item:sample-portion-1", label: "Sample for the dropper · 150 mL beaker · in measuring-volume" },
      { value: "item:reagent-beaker-1", label: "Sodium carbonate solution · 150 mL beaker" },
      { value: "new:beaker-100ml", label: "Add a new 100 mL beaker" },
      { value: "new:beaker-250ml", label: "Add a new 250 mL beaker" },
    ]);
    expect(rows[4].choices!.map((choice) => choice.value)).toEqual(["item:wash-bottle-1", "item:wash-bottle-2", "item:wash-bottle-3", "new:distilled-water-bottle"]);
    // A shared item can be swapped for a new one of its own kind, which stops the sharing.
    const transfer = jobRows(document, "transfer", catalogueTechnique(catalogue, "transfer-3d")!, (id) => id);
    expect(transfer[1].choices!.filter((choice) => choice.value.startsWith("new:")).map((choice) => choice.value))
      .toEqual(["new:beaker-100ml", "new:beaker-150ml", "new:beaker-250ml", "new:erlenmeyer-flask-125ml", "new:erlenmeyer-flask-250ml"]);

    expect(chooseForJob(document, "hard-water-precipitation", rows[4].job, "item:wash-bottle-1"))
      .toEqual(assignJob(document, "hard-water-precipitation", rows[4].job, "wash-bottle-1"));
    const bigger = chooseForJob(document, "hard-water-precipitation", rows[1].job, "new:beaker-250ml");
    expect(bigger.parts[2].items["reagent-beaker-1"]).toBe("beaker-250ml-2");
    expect(bigger.bench.map((item) => item.id)).not.toContain("reagent-beaker-1");
    // The figure the evidence note gives Emil: how many of the library's jobs offer a real choice of kind. S12 added
    // one (2026-11-15): where Dry and Weigh's filtrate goes, the sink or a waste container. S15 added two
    // (2026-11-16): Measure Liquid Volume's cylinder, 25 mL or the new 10 mL, and Filter a Precipitate's filtrate
    // flask, 250 mL or the new 125 mL. S19 (2026-11-22) added Heat and Reweigh's 11 jobs, 3 with a choice (its sample
    // container and two recovery containers), and the weighing and solutions pack's 20, 8 with a choice: Weigh a
    // Solid's stock container and spatula, Make a Solution's wash bottle and water beaker, and Dilute's stock bottle,
    // working-portion beaker, wash bottle and water beaker. Dissolve a Solid (C19, 2026-11-22) added 6 jobs, 3 with a
    // choice: the bottle the water is measured from, the cylinder and the wash bottle. Mix a Dilution from Measured
    // Volumes (the absorbance pack, 2026-11-22) added 5 jobs, 3 with a choice: the cylinder, the stock bottle and the
    // wash bottle. Blank the Spectrophotometer added 2 jobs and Read a Sample's Absorbance 4, none with a choice: the
    // spectrophotometer, the cuvettes and the sample's test tube are each the only kind that does the job. Start a
    // Timed Reaction added 8 jobs, 4 with a choice: its two solution bottles and its two cylinders; Read Absorbance at
    // a Set Time added 3, none with a choice. Read a Sample's Percent Transmittance (2026-11-23) added 4, none with a
    // choice, as Read a Sample's Absorbance. Prepare a Burette (the titration pack, 2026-11-23) added 5, 1 with a
    // choice: the titration flask, 250 mL or 125 mL; the ring stand with burette clamp, the burette, the titrant's
    // reagent bottle and the waste beaker are each the only kind that does the job. Standardize the Permanganate
    // (2026-11-24) added 11, 5 with a choice: the flask, the iron(II) standard's and the acid's bottles, the cylinder and
    // the wash bottle. Titrate a Hydrogen Peroxide Sample added 10, 4 with a choice: the flask, the sample's and the
    // acid's bottles and the wash bottle. Titrate an Acid to an Indicator Endpoint added 11, 3 with a choice: the acid's
    // bottle, the cylinder and the wash bottle; its flask has no other kind, since the 125 mL flask has no place for
    // the pH meter's probe. Titrate an Acid and Record its pH Curve added 11, 2 with a choice: the acid's bottle and the
    // wash bottle; the 10 mL graduated pipette is the only kind that measures with a pipette. Count Drops to an
    // Indicator Endpoint added 7, 2 with a choice: the acid's bottle and the wash bottle; the base's bottle has none,
    // and neither has the test tube, the pipette, the indicator's dropper bottle or the waste beaker. Record an
    // Indicator-Free pH Curve added 10, 3 with a choice: the sample's bottle, the 25 mL cylinder and the wash bottle; its
    // flask has none, as Titrate an Acid to an Indicator Endpoint's. Filter by Suction (the vacuum pack, 2026-11-24)
    // added 8, 2 with a choice: the slurry's beaker and the wash bottle; the Büchner funnel, its flask and the pump are
    // each the only kind. Dry to Constant Mass added 10, 2 with a choice: the sink or a waste beaker, and the scoopula
    // or a spatula, as Dry and Weigh a Precipitate. The qualitative tests pack (2026-11-25) added 49, 20 with a choice:
    // each test's sample vial, spatula and test liquid, each stock's bottles, cylinder and beaker, and each stress
    // reagent; the heat and pressure trials and the colour display have none. Its NaOH and dropper bottles also gave nine
    // jobs of the parts above a choice they did not have: the titrant's bottle in six, and the indicator's dropper
    // bottle in the three that have one. The extraction and recovery pack (2026-11-26) added 11, 8 with a choice: the
    // sample's beaker, the wash's bottle and both layers' receivers; the flask, drying agent, spatula and evaporating
    // beaker of the recovery. The separatory funnel, the watch glass and the balance are each the only kind. The brass
    // pack (2026-11-26) added 21, 11 with a choice: the cylinder and the stock's bottle of the two test-tube parts, the
    // dilution's water bottle, the rinse's beaker, wash bottle and water beaker, and the acid's bottle, its cylinder
    // and the wash bottle of the metal dissolved in acid. The tubes, stoppers, flask, funnel, pipette, beaker, boat
    // and rod are each the only kind. The temperature and time pack (2026-11-26) added 20, 7 with a choice: the acid's
    // bottle and the weighing boat of the gas collection, the cylinder and water bottle of the calibration, and the
    // cylinder, water bottle and weighing boat of the temperature change. The others are each the only kind. The fidelity
    // review of S00-S20 added 7, none with a choice: Prepare a Burette's filling funnel (M11, 2026-11-27); Keep a
    // Portion of an Equilibrium Mixture's stock beaker and comparison test tube (M13, 2026-11-27); and the pump on the
    // pipette of Count Drops, Standardize the Permanganate, Titrate a Hydrogen Peroxide Sample and Titrate an Acid and
    // Record its pH Curve (M11, 2026-11-28) (test triage, 2026-11-28, group 9). S24-parts-1 (2026-12-14) added 15, 6
    // with a choice: Standardize a Titrant against a Weighed Solid's titrant bottle, standard's container, spatula, water
    // bottle, indicator and wash bottle. Calculate from Earlier Results has no jobs. Collect a Gas and Read its Volume
    // added 6, 2 with a choice, as Collect a Gas in a Syringe: the acid's bottle and the weighing boat. S24-parts-2
    // (2026-12-14) added 11, 3 with a choice, as Heat and Reweigh a Carbonate Mixture: the solid's container and the
    // two recovery containers. Cool an Equilibrium Mixture added 4, none with a choice, as Heat an Equilibrium Mixture.
    // The answers of 2026-12-15: Measure Out a Prepared Stock added 3, all with a choice, as Dissolve a Solid for an
    // Equilibrium Mixture's: the bottle, the cylinder and the beaker. The answers of 2026-12-24 (item 3): Mix Two
    // Solutions in a Calorimeter added 7, 2 with a choice: the two solutions' bottles. Its cylinder is the 100 mL one
    // only, since the 10 and 25 mL ones cannot hold its 50 mL. Item 2: Screen a Solution with pH Paper added 2, 1 with a
    // choice: the vessel of the portion screened (a beaker or an Erlenmeyer flask); the strip is the strip. The
    // verifiers' S3 and C2 of 2026-12-25: Screen the Titrant with pH Paper added the same 2, 1 with a choice. Their C3:
    // Mix Two Solutions in a Calorimeter's second cylinder added 1 with no choice, as its first cylinder. The bottle
    // offer that depends on the liquid (2026-12-25): the "Rinse water" wash bottles of Titrate an Acid to an Indicator
    // Endpoint and Standardize a Titrant against a Weighed Solid had the distilled water bottle as their one other
    // kind, and rinse water is not known to be distilled water, so 2 fewer jobs have a choice.
    expect(jobsWithChoice(catalogue)).toEqual({ choice: 130, all: 339 });
  });

  it("sets what a vessel starts with, only as a liquid look the Studio can draw, and writes it onto the vessels the part fills", async () => {
    const { document, catalogue, check } = await chain(INTRO);
    const reagent = materialIn(catalogue, "hard-water-precipitation-3d", "reagentSolution");
    const looks = liquidLooks();
    expect(looks).toEqual(expect.arrayContaining(["clear-solution", "clear-liquid"]));
    expect(looks).not.toContain("cooled-dry-precipitate");

    // The composed precipitation part's carbonate beaker starts empty, so it keeps its contents until it is filled; the
    // beaker is named after the reagent, so it takes the new name (S12 gap 4).
    const named = setContentsMaterial(document, "hard-water-precipitation", reagent, { label: "Sodium carbonate, 0.10 mol/L" });
    expect(named.parts[2].materials).toEqual({ reagentSolution: { ...reagent.defaultValue, label: "Sodium carbonate, 0.10 mol/L" } });
    const beaker = (current: ExperimentDocument) => current.bench.find((item) => item.id === "reagent-beaker-1")!;
    expect(beaker(document).label).toBe(reagent.defaultValue.label);
    expect(beaker(named)).toEqual({ ...beaker(document), label: "Sodium carbonate, 0.10 mol/L" });
    expect(named.bench.filter((item) => item.id !== "reagent-beaker-1")).toEqual(document.bench.filter((item) => item.id !== "reagent-beaker-1"));
    // A vessel the teacher named otherwise keeps its name.
    const ownName = { ...document, bench: document.bench.map((item) => (item.id === "reagent-beaker-1" ? { ...item, label: "Reagent A" } : item)) };
    expect(beaker(setContentsMaterial(ownName, "hard-water-precipitation", reagent, { label: "Sodium carbonate, 0.10 mol/L" })).label).toBe("Reagent A");

    const filled = withReagent(document);
    const relabelled = setContentsMaterial(filled, "hard-water-precipitation", reagent, { label: "Sodium carbonate, 0.10 mol/L" });
    expect(beaker(relabelled)).toMatchObject({ label: "Sodium carbonate, 0.10 mol/L", contents: { label: "Sodium carbonate, 0.10 mol/L", kind: "solution", volumeMl: 50 } });
    expect((await check(relabelled)).diagnostics).toEqual([]);
    // The default again takes the choice away.
    const back = setContentsMaterial(relabelled, "hard-water-precipitation", reagent, reagent.defaultValue);
    expect(back.parts[2]).not.toHaveProperty("materials");
    expect(back.bench).toEqual(filled.bench);

    // The beaker the precipitation receives holds what the transfer poured: naming the sample leaves it alone.
    const sample = materialIn(catalogue, "hard-water-precipitation-3d", "sampleLiquid");
    expect(setContentsMaterial(filled, "hard-water-precipitation", sample, { label: "Tap water sample" }).bench).toEqual(filled.bench);

    expect(() => setContentsMaterial(filled, "hard-water-precipitation", reagent, { label: "Carbonate", visualState: "cooled-dry-precipitate" })).toThrow(/cannot draw a liquid that looks "cooled-dry-precipitate"/);
    const rinse = materialIn(catalogue, "hard-water-precipitation-3d", "rinseWater");
    expect(() => setContentsMaterial(filled, "hard-water-precipitation", rinse, { label: "Water", kind: "solution" })).toThrow(/^The rinse water can be a liquid, not a solution\.$/);
    expect(() => setContentsMaterial(filled, "hard-water-precipitation", rinse, { label: "  " })).toThrow(/^The rinse water needs a name\.$/);
  });

  it("names the sample once: the later parts that hold the same liquid follow (S12 friction 3)", async () => {
    // The sample was named three times, in the measuring, the transfer and the precipitation.
    const { catalogue } = await library();
    const document = frozen(await shipped("hard-water-demo"));
    const sample = (entryId: string) => materialIn(catalogue, entryId, "sampleLiquid");
    const along = sameLiquidLater(document, "measuring-volume", sample("measuring-volume-3d"), catalogue);
    expect(along.map((later) => [later.part.instanceId, later.input.id])).toEqual([["transfer", "sampleLiquid"], ["hard-water-precipitation", "sampleLiquid"]]);
    const named = setContentsMaterial(document, "measuring-volume", sample("measuring-volume-3d"), { label: "Sulfate sample" }, catalogue);
    const labelIn = (current: ExperimentDocument, instanceId: string) =>
      (current.parts.find((part) => part.instanceId === instanceId)!.materials as Record<string, { label: string }> | undefined)?.sampleLiquid?.label;
    expect(["measuring-volume", "transfer", "hard-water-precipitation"].map((id) => labelIn(named, id))).toEqual(["Sulfate sample", "Sulfate sample", "Sulfate sample"]);
    // The rinse water shares the wash bottle but is another liquid, so it keeps its name.
    expect(named.parts.find((part) => part.instanceId === "hard-water-precipitation")!.materials).not.toHaveProperty("rinseWater");
    // Without the parts library, only the part itself.
    expect(labelIn(setContentsMaterial(document, "measuring-volume", sample("measuring-volume-3d"), { label: "Sulfate sample" }), "transfer")).toBeUndefined();
    // The default again takes every choice away.
    const back = setContentsMaterial(named, "measuring-volume", sample("measuring-volume-3d"), sample("measuring-volume-3d").defaultValue, catalogue);
    expect(back.parts.filter((part) => part.materials)).toEqual([]);

    // A part the teacher named otherwise does not follow, and nor does a part after it that receives only from it.
    const tap = setContentsMaterial(document, "transfer", sample("transfer-3d"), { label: "Tap water" });
    const renamed = setContentsMaterial(tap, "measuring-volume", sample("measuring-volume-3d"), { label: "Sulfate sample" }, catalogue);
    expect(["measuring-volume", "transfer", "hard-water-precipitation"].map((id) => labelIn(renamed, id))).toEqual(["Sulfate sample", "Tap water", undefined]);
  });

  it("names what a part's steps make, and the steps and the solid the student collects carry the name (S12)", async () => {
    const { document, catalogue, studioCheck } = await chain(INTRO);
    const entry = catalogueTechnique(catalogue, "hard-water-precipitation-3d")!;
    const product = entry.part.materials.find((input) => input.id === "product") as PartProductMaterial;
    // The shipped substance's id is the one its name gives, so a teacher's name is filed the same way.
    expect(substanceId(product.defaultValue.substance)).toBe(product.defaultValue.soluteId);
    expect(substanceId(" Barium sulfate ")).toBe("barium-sulfate");

    const filled = withReagent(document);
    const named = setProductMaterial(filled, "hard-water-precipitation", product, "  Barium sulfate ");
    expect(named.parts[2].materials).toEqual({ product: { substance: "Barium sulfate", soluteId: "barium-sulfate" } });
    expect(named.bench).toEqual(filled.bench);
    expect(materialRows(named, "hard-water-precipitation", entry).products).toEqual([expect.objectContaining({ value: { substance: "Barium sulfate", soluteId: "barium-sulfate" }, changed: true })]);
    const result = await studioCheck(named);
    expect(result.verdict?.completes).toBe(true);
    const portions = result.techniques.get("hard-water-precipitation")!.actions.filter((action) => product.actions.includes(action.id));
    expect(portions.map((action) => action.parameters)).toEqual(product.actions.map(() => expect.objectContaining({ precipitateSubstance: "Barium sulfate", precipitateSoluteId: "barium-sulfate" })));
    const played = autoPlay(result.built!.lab, { answers: named.modelAnswers ?? {} });
    expect(played.completes).toBe(true);
    const paper = played.state.equipmentInstances.find((item) => item.definitionId === "filter-paper")!;
    expect(paper.contents).toMatchObject({ label: "Barium sulfate", precipitate: expect.objectContaining({ substance: "Barium sulfate" }) });
    expect(JSON.stringify(played.state)).not.toContain("Calcium carbonate");

    // The default name again takes the choice away; an empty name is refused.
    expect(setProductMaterial(named, "hard-water-precipitation", product, product.defaultValue.substance)).toEqual(filled);
    expect(() => setProductMaterial(named, "hard-water-precipitation", product, "  ")).toThrow(/^The precipitate needs a name\.$/);
    expect(() => setProductMaterial(named, "hard-water-precipitation", product, "+ -")).toThrow(/needs a name with a letter or a digit in it/);
  });

  it("sets a part's wording, and the steps follow it", async () => {
    const { document, catalogue, studioCheck } = await chain(["measuring-volume-3d", "transfer-3d"]);
    const sample = wordIn(catalogue, "transfer-3d", "sample");
    const worded = setWord(document, "transfer", sample, "  tap-water sample ");
    expect(worded.parts[1].words).toEqual({ sample: "tap-water sample" });
    expect(JSON.stringify((await studioCheck(worded)).techniques.get("transfer")!.actions)).toContain("tap-water sample");
    expect(setWord(worded, "transfer", sample, sample.defaultValue).parts[1]).not.toHaveProperty("words");
    expect(setWord(worded, "transfer", sample, "").parts[1]).toEqual(document.parts[1]);
  });

  it("works a value out from a number on the \"Before you start\" page", async () => {
    const { document, check } = await chain(["measuring-volume-3d", "transfer-3d"]);
    const line = exposeValue(document, "measuring-volume", "targetVolumeMl", { label: "Sample volume", unit: "mL", min: 5, max: 25 });
    const ownPour = exposeValue(line, "measuring-volume", "pourVolumeMl", { label: "Pour to", unit: "mL" });
    // The pour follows the sample's line, 1 mL under it, and the field the pour had of its own goes.
    const worked = workOutFrom(ownPour, "measuring-volume", "pourVolumeMl", "targetVolumeMl", -1);
    expect(worked.parts[0].values).toEqual({ targetVolumeMl: { setup: "targetVolumeMl" }, pourVolumeMl: { setup: "targetVolumeMl", offset: -1 } });
    expect(worked.setup.map((field) => field.id)).toEqual(["targetVolumeMl"]);
    expect((await check(worked)).diagnostics).toEqual([]);
    expect(workOutFrom(line, "measuring-volume", "pourVolumeMl", "targetVolumeMl", 0).parts[0].values.pourVolumeMl).toEqual({ setup: "targetVolumeMl" });

    const noted = exposeValue(worked, "transfer", "transferObservation", { label: "Observation" });
    expect(() => workOutFrom(noted, "measuring-volume", "pourVolumeMl", "transferObservation", -1)).toThrow(/"Observation" is text/);
    expect(() => workOutFrom(noted, "transfer", "transferObservation", "targetVolumeMl", 0)).toThrow(/is not a number/);
    expect(() => workOutFrom(noted, "measuring-volume", "pourVolumeMl", "nothing", 0)).toThrow(/has no field "nothing"/);
    expect(() => workOutFrom(noted, "measuring-volume", "pourVolumeMl", "targetVolumeMl", Number.NaN)).toThrow(/needs to be a number/);
  });
});

describe("The calculating part's formula in the inspector (S06 step 6)", () => {
  it("reads a typed formula into the part, connected through the part's needs, and the shipped hard-water example still plays through", async () => {
    const { catalogue, studioCheck } = await library();
    const document = frozen(await shipped("hard-water-demo"));
    const entry = catalogueTechnique(catalogue, "hard-water-calculation-3d")!;
    const own = (current: ExperimentDocument) => current.parts.find((part) => part.instanceId === "hard-water-calculation")!;

    // The formula's inputs are the part's needs, each named after its label and connected as the need is.
    const inputs = formulaInputs(document, "hard-water-calculation", catalogue);
    expect(inputs.map((row) => [row.name, row.point.need.slot, row.point.from])).toEqual([
      ["volume", "sampleVolumeMeasurementId", { part: "measuring-volume", output: "sample-volume" }],
      ["mass", "precipitateMassCalculationId", { part: "drying", output: "precipitate-mass" }],
    ]);
    const blank = formulaDraft(own(document), entry);
    expect(blank).toEqual({ text: "", unit: "mg/L as CaCO3", places: "", constants: [] });

    // The part's own hardness, typed as a formula, rounded as the hardness template rounds.
    const read = readFormula({ ...blank, text: "mass × 1000000 ÷ volume", places: "2" }, inputs);
    const tree = { op: "div", args: [{ op: "mul", args: [{ input: "mass" }, { number: 1000000 }] }, { input: "volume" }] };
    expect(read).toEqual({
      formula: {
        tree,
        inputs: {
          volume: { need: "sampleVolumeMeasurementId", label: "the sample's volume, as measured" },
          mass: { need: "precipitateMassCalculationId", label: "the dry solid's mass, by difference" },
        },
        decimalPlaces: 2,
        unit: "mg/L as CaCO3",
      },
    });
    const formula = "formula" in read ? read.formula : undefined;
    const typed = frozen(setFormula(document, "hard-water-calculation", formula, catalogue));
    expect(own(typed).formula).toEqual(formula);
    expect(formulaDraft(own(typed), entry)).toEqual({ text: "mass × 1000000 ÷ volume", unit: "mg/L as CaCO3", places: "2", constants: [] });
    expect(formulaInputs(typed, "hard-water-calculation", catalogue).map((row) => row.name)).toEqual(["volume", "mass"]);

    // The part is made with the formula template, and students can still complete the experiment.
    const check = await studioCheck(typed);
    const step = check.techniques.get("hard-water-calculation")!.actions.find((action) => action.id === "calculate-hardness")!;
    expect(step.parameters).toMatchObject({ template: "formula", unit: "mg/L as CaCO3" });
    expect(step.formula?.tree).toEqual(tree);
    expect(runVerdict(typed, check, runCards(typed, catalogue, check))).toMatchObject({ tone: "ok", text: expect.stringMatching(/^Students can complete this: \d+ steps$/) });

    // Back to the part's own calculation: the document as it was.
    expect(setFormula(typed, "hard-water-calculation", undefined, catalogue)).toEqual(document);

    // A formula is written only for a part that takes one, reading the part's own needs, every one of them.
    expect(() => setFormula(document, "drying", formula, catalogue)).toThrow(EditRefused);
    expect(() => setFormula(document, "drying", formula, catalogue)).toThrow(/takes no formula/);
    expect(() => setFormula(document, "hard-water-calculation", { ...formula!, inputs: { mass: formula!.inputs.mass } }, catalogue))
      .toThrow("The formula does not read the sample's volume, as measured, which the part's own calculation reads.");
    expect(() => setFormula(document, "hard-water-calculation", { ...formula!, inputs: { ...formula!.inputs, other: { need: "nothing" } } }, catalogue))
      .toThrow(/reads “nothing”, which .+ does not read/);
    const broken = { ...typed, parts: typed.parts.map((part) => (part.instanceId === "hard-water-calculation" ? { ...part, formula: { tree: {} } } : part)) };
    expect(documentShapeProblems(broken)).toContainEqual(expect.stringMatching(/formula needs its arithmetic, its inputs and its unit\.$/));
  });

  it("reads the tolerance in the formula's unit, naming no quantity, once a formula replaces the part's own calculation (S12)", async () => {
    const { catalogue, studioCheck } = await library();
    const document = frozen(await shipped("hard-water-demo"));
    const entry = catalogueTechnique(catalogue, "hard-water-calculation-3d")!;
    const own = (current: ExperimentDocument) => current.parts.find((part) => part.instanceId === "hard-water-calculation")!;
    const slot = entry.part.formula!.tolerance;
    const sheet = entry.part.settings.find((setting) => setting.slot === slot)!;
    // The part's own calculation: the parts library's words, hardness and all.
    expect(settingText(own(document), entry, slot)).toEqual({ label: sheet.label, unit: sheet.unit });

    const read = readFormula({ text: "mass × 1000000 ÷ volume", unit: "mg/L", places: "2", constants: [] }, formulaInputs(document, "hard-water-calculation", catalogue));
    const typed = setFormula(document, "hard-water-calculation", "formula" in read ? read.formula : undefined, catalogue);
    expect(settingText(own(typed), entry, slot)).toEqual({ label: FORMULA_TOLERANCE_LABEL, unit: "mg/L" });
    const technique = (await studioCheck(typed)).techniques.get("hard-water-calculation")!;
    expect(partValueRows(typed, "hard-water-calculation", entry, technique).find((row) => row.slot === slot)!.text).toEqual({ label: FORMULA_TOLERANCE_LABEL, unit: "mg/L" });
    expect(settingText(own(typed), entry, "noSuchSetting")).toBeUndefined();

    // The step's result is the formula's answer, in its unit, wherever results are read (gap 5).
    const declared = entry.part.results.find((result) => result.actionId === entry.part.formula!.actionId)!;
    const from = { part: "hard-water-calculation", output: declared.name };
    expect(resultFor(document, from, catalogue)).toEqual(declared);
    expect(resultPoints(document, "hard-water-calculation", catalogue).map((point) => point.result)).toEqual([declared]);
    const answer = { ...declared, label: FORMULA_RESULT_LABEL, unit: "mg/L" };
    expect(resultFor(typed, from, catalogue)).toEqual(answer);
    expect(resultPoints(typed, "hard-water-calculation", catalogue).map((point) => point.result)).toEqual([answer]);
    expect(resultsOf(declaredIn(catalogue), own(typed))).toEqual(entry.part.results.map((result) => (result.name === declared.name ? answer : result)));
  });

  it("says in one sentence what is wrong with a draft, and the field it is about, before the document changes", async () => {
    const { catalogue } = await library();
    const document = await shipped("hard-water-demo");
    const inputs = formulaInputs(document, "hard-water-calculation", catalogue);
    const blank: FormulaDraft = { text: "", unit: "mg/L as CaCO3", places: "", constants: [] };
    const draft = (text: string, extra: Partial<FormulaDraft> = {}) => readFormula({ ...blank, text, ...extra }, inputs);
    const constant = { name: "k", value: "1000000", label: "mg/L in 1 g/mL", source: "1 g is 1000 mg and 1 L is 1000 mL" };

    expect(draft("")).toEqual({ field: "formula", message: "The formula is empty." });
    expect(draft("mass × 1000000")).toEqual({
      field: "formula",
      message: "The formula does not use “volume” (the sample's volume, as measured). The part's own calculation reads it, so a formula here reads it too.",
    });
    expect(draft("mass × k ÷ volume")).toEqual({ field: "formula", message: "“k” is not one of this formula's inputs or constants (volume, mass)." });
    expect(draft("mass ÷ volume", { constants: [constant] })).toEqual({ field: "constants", message: "The formula does not use the constant “k”. Use it, or remove it." });
    expect(draft("mass × k ÷ volume", { constants: [{ ...constant, source: " " }] }))
      .toEqual({ field: "constants", message: "The constant “k” needs a label and a source: what the number is, and where it comes from." });
    expect(draft("mass × k ÷ volume", { constants: [{ ...constant, value: "a lot" }] })).toEqual({ field: "constants", message: "The constant “k” needs a number as its value." });
    expect(draft("mass × k ÷ volume", { constants: [constant, constant] })).toEqual({ field: "constants", message: "Two constants are called “k”." });
    expect(draft("mass × volume", { constants: [{ ...constant, name: "volume" }] }))
      .toEqual({ field: "constants", message: "“volume” is already the name of an input. Give the constant another name." });
    expect(draft("mass × volume", { constants: [{ ...constant, name: "2k" }] })).toMatchObject({ field: "constants", message: expect.stringContaining("“2k” is not") });
    expect(draft("mass ÷ volume", { unit: " " })).toEqual({ field: "unit", message: "Give the answer's unit, as the student reads it." });
    expect(draft("mass ÷ volume", { places: "1.5" })).toEqual({ field: "places", message: "Round to a whole number of decimal places from 0 to 12, or leave it empty." });

    // A constant with its value, label and source goes into the formula as the runtime takes it.
    expect(draft("mass × k ÷ volume", { constants: [constant] })).toMatchObject({
      formula: { constants: { k: { value: 1000000, label: "mg/L in 1 g/mL", source: "1 g is 1000 mg and 1 L is 1000 mL" } } },
    });
  });
});

describe("What rebuilding the shipped hard water needed (S11)", () => {
  it("puts a bench item's starting volume on the \"Before you start\" page, and adds and removes the rules that page checks", async () => {
    const tools = await library();
    let document = frozen(described());
    for (const id of ["measuring-volume-3d", "transfer-3d"]) document = frozen(addPart(document, await tools.toAdd(id), undefined, tools.catalogue));
    const itemOf = (current: ExperimentDocument, kind: string) => current.bench.find((item) => item.definitionId === kind)!;

    // The sample bottle starts with 120 mL: the page takes the volume, and the bottle reads it from there.
    const bottle = itemOf(document, "sample-bottle");
    const field = `${bottle.id}-volume`;
    const exposed = frozen(exposeBenchVolume(document, bottle.id, { label: "Sample in the bottle", max: 500 }));
    expect(exposed.setup.at(-1)).toEqual({ id: field, label: "Sample in the bottle", kind: "number", defaultValue: 120, unit: "mL", max: 500 });
    expect(itemOf(exposed, "sample-bottle").contents.volumeMl).toEqual({ setup: field });
    expect(setBeforeText(exposed, itemOf(exposed, "sample-bottle"))).toBe("Set on the “Before you start” page: “Sample in the bottle”.");
    expect(exposeBenchVolume(exposed, bottle.id, { label: "Again" })).toBe(exposed);
    // Taken off again, the bottle keeps the volume the page gives it now, and the field goes.
    const changed = frozen(setSetupField(exposed, field, { defaultValue: 90 }));
    const kept = unexposeBenchVolume(changed, bottle.id);
    expect(itemOf(kept, "sample-bottle").contents.volumeMl).toBe(90);
    expect(kept.setup.map((entry) => entry.id)).not.toContain(field);
    expect(unexposeBenchVolume(kept, bottle.id)).toBe(kept);
    expect((await tools.check(exposed)).diagnostics).toEqual([]);
    expect(() => exposeBenchVolume(document, itemOf(document, "graduated-cylinder-25ml").id, { label: "Cylinder" })).toThrow(/starts with no volume/);
    // Writing the bottle with another volume takes it off the page again.
    const poured = writeBenchItem(exposed, { ...startingInstance(exposed, itemOf(exposed, "sample-bottle")), contents: { ...startingInstance(exposed, itemOf(exposed, "sample-bottle")).contents, volumeMl: 100 } });
    expect(itemOf(poured, "sample-bottle").contents.volumeMl).toBe(100);
    expect(poured.setup.map((entry) => entry.id)).not.toContain(field);

    // A rule: the sample measured may not be more than the bottle holds.
    const line = frozen(exposeValue(exposed, "measuring-volume", "targetVolumeMl", { label: "Sample volume", unit: "mL" }));
    const ruled = frozen(addRule(line, { fields: ["targetVolumeMl"], plus: 0, atMost: field, message: "  The bottle must hold the sample.  " }));
    expect(ruled.rules).toEqual([{ fields: ["targetVolumeMl"], plus: 0, atMost: field, message: "The bottle must hold the sample." }]);
    expect((await tools.check(ruled)).diagnostics).toEqual([]);
    expect(removeRule(ruled, 0).rules).toEqual([]);
    // A rule about the bottle's volume goes with its field.
    expect(unexposeBenchVolume(ruled, bottle.id).rules).toEqual([]);
    expect(() => removeRule(line, 0)).toThrow("The experiment has no rule 1.");

    // Only number fields on the page add up, a rule needs one at least, and a sentence for the teacher.
    const noted = exposeValue(line, "transfer", "transferObservation", { label: "Observation" });
    const rule = { fields: ["targetVolumeMl"], plus: 0, atMost: 25, message: "Too much." };
    expect(() => addRule(noted, { ...rule, fields: ["transferObservation"] })).toThrow(/"Observation" is text/);
    expect(() => addRule(noted, { ...rule, atMost: "transferObservation" })).toThrow(/"Observation" is text/);
    expect(() => addRule(line, { ...rule, fields: ["nothing"] })).toThrow(/has no field "nothing"/);
    expect(() => addRule(line, { ...rule, fields: [] })).toThrow(/at least one field/);
    expect(() => addRule(line, { ...rule, plus: Number.NaN })).toThrow(/amount added needs to be a number/);
    expect(() => addRule(line, { ...rule, message: " " })).toThrow(EditRefused);
  });

  it("rewrites a \"Before you start\" field's name, unit, limits and help, and takes empty ones off", async () => {
    // The page took the parts library's words ("The line the sample is measured to"); the worksheet's are its own.
    // Since Emil's answers of 2026-12-24 (item 1) hard water's sample volume is fixed and off its page; Precipitate and
    // Filter Calcium Carbonate, whose page hard water's repeats, still has the field.
    const document = frozen(await shipped("intro-filtration-demo"));
    const sample = document.setup[0]!;
    expect(sample).toMatchObject({ id: "sampleVolumeMl", label: "Sample volume", unit: "mL", min: 5, max: 25, defaultValue: 20 });
    const worded = frozen(setFieldWords(document, sample.id, { label: "  Water sample  ", unit: " mL ", min: 10, max: 25, help: "  From the tap. " }));
    expect(worded.setup[0]).toEqual({ ...sample, label: "Water sample", unit: "mL", min: 10, max: 25, help: "From the tap." });
    const bare = setFieldWords(worded, sample.id, { label: "Water sample", unit: "", min: undefined, max: undefined, help: " " });
    expect(bare.setup[0]).toEqual({ id: sample.id, label: "Water sample", kind: "number", defaultValue: 20 });
    // The other fields and the rules are left as they were.
    expect(bare.setup.slice(1)).toEqual(document.setup.slice(1));
    expect(bare.rules).toEqual(document.rules);

    const words = { label: "Sample volume", unit: "mL", min: 5, max: 25 };
    expect(() => setFieldWords(document, sample.id, { ...words, label: "  " })).toThrow("A field needs a name on the page.");
    expect(() => setFieldWords(document, sample.id, { ...words, min: 30 })).toThrow("The lowest value, 30, is above the highest, 25.");
    expect(() => setFieldWords(document, sample.id, { ...words, max: 15 })).toThrow(/starts at 20, outside the new limits/);
    expect(() => setFieldWords(document, sample.id, { ...words, min: Number.NaN })).toThrow("A limit must be a number.");
    expect(() => setFieldWords(document, "nothing", words)).toThrow(/has no field "nothing"/);
    const observation = document.setup.find((field) => field.kind === "text")!;
    expect(() => setFieldWords(document, observation.id, { label: observation.label, unit: "mL" })).toThrow(/holds text, so it has no unit or limits/);
    expect(setFieldWords(document, observation.id, { label: "What the transfer looks like" }).setup.find((field) => field.id === observation.id)?.label)
      .toBe("What the transfer looks like");
  });

  it("renames a field whose start a file put outside its limits, and checks the start again only when the limits change", async () => {
    // A rename used to be refused as "outside the new limits" though the limits were the ones the field already had.
    // The sample volume is on Precipitate and Filter's page, no longer on hard water's (2026-12-24).
    const shippedDocument = await shipped("intro-filtration-demo");
    const outside = frozen({ ...shippedDocument, setup: shippedDocument.setup.map((field, index) => (index === 0 ? { ...field, defaultValue: 30 } : field)) });
    const sample = outside.setup[0]!;
    expect(sample).toMatchObject({ min: 5, max: 25, defaultValue: 30 });
    const renamed = setFieldWords(outside, sample.id, { label: "Water sample", unit: "mL", min: 5, max: 25 });
    expect(renamed.setup[0]).toMatchObject({ label: "Water sample", min: 5, max: 25, defaultValue: 30 });
    expect(() => setFieldWords(outside, sample.id, { label: "Water sample", unit: "mL", min: 5, max: 28 })).toThrow(/starts at 30, outside the new limits/);
    expect(setFieldWords(outside, sample.id, { label: "Water sample", unit: "mL", min: 5, max: 30 }).setup[0]).toMatchObject({ max: 30 });
  });

  it("moves a field up or down the \"Before you start\" page, keeping its words, limits and rules (S11 friction 9)", async () => {
    const document = frozen(await shipped("hard-water-demo"));
    const ids = document.setup.map((field) => field.id);
    expect(ids.length).toBeGreaterThan(2);
    const last = ids.at(-1)!;
    const moved = frozen(moveSetupField(document, last, 0));
    expect(moved.setup.map((field) => field.id)).toEqual([last, ...ids.slice(0, -1)]);
    expect(moved.setup[0]).toEqual(document.setup.at(-1));
    expect(moved.rules).toEqual(document.rules);
    expect((await (await library()).check(moved)).diagnostics).toEqual([]);
    // Down one, past the end, and to where it already is.
    expect(moveSetupField(document, ids[0]!, 1).setup.map((field) => field.id)).toEqual([ids[1], ids[0], ...ids.slice(2)]);
    expect(moveSetupField(document, ids[0]!, 99).setup.map((field) => field.id)).toEqual([...ids.slice(1), ids[0]]);
    expect(moveSetupField(document, ids[1]!, 1)).toBe(document);
    expect(() => moveSetupField(document, "nothing", 0)).toThrow(/has no field "nothing"/);
  });

  it("sets a value from a field already on the page, so two parts follow one field (S11 friction 12)", async () => {
    // The filtration and drying parts both read the dry filter paper's mass from one field. Ticking the box in the
    // drying part made a second field; the S11 rebuild used "Work it out from" with an amount of 0.
    const document = frozen(await shipped("hard-water-demo"));
    const plain = frozen(unexposeValue(document, "drying", "paperMassG"));
    expect(typeof plain.parts.find((part) => part.instanceId === "drying")!.values.paperMassG).toBe("number");
    const row = { slot: "paperMassG", role: "setting" as const, text: { label: "Dry filter paper's mass", unit: "g" }, valueType: "number" as const, value: 0.5, sharedUses: 0 };
    // The precipitate's mass is fixed in the experiment, not a field, since the answers of 2026-12-15.
    expect(followableFields(plain, row).map((field) => field.id)).toEqual(["paperMassG", "watchGlassMassG"]);
    expect(followField(plain, "drying", "paperMassG", "paperMassG")).toEqual(document);
    expect(followableFields(plain, { ...row, field: plain.setup.find((field) => field.id === "paperMassG")! })).toEqual([]);
    expect(followableFields(plain, { ...row, valueType: "boolean" })).toEqual([]);

    // A text value follows a text field; the field it followed before goes when nothing else uses it.
    const noted = frozen(unexposeValue(document, "hard-water-precipitation", "precipitateObservation"));
    expect(followableFields(noted, { ...row, slot: "precipitateObservation", text: { label: "Observation" }, valueType: "string", value: "cloudy" }).map((field) => field.id))
      .toEqual(["transferObservation", "completenessObservation"]);
    const followed = followField(noted, "hard-water-precipitation", "precipitateObservation", "transferObservation");
    expect(followed.parts.find((part) => part.instanceId === "hard-water-precipitation")!.values.precipitateObservation).toEqual({ setup: "transferObservation" });
    const moved = followField(document, "hard-water-precipitation", "completenessObservation", "transferObservation");
    expect(moved.setup.map((field) => field.id)).not.toContain("completenessObservation");
    expect(followField(followed, "hard-water-precipitation", "precipitateObservation", "transferObservation")).toBe(followed);

    // Only a field of the value's own kind.
    expect(() => followField(document, "drying", "watchGlassMassG", "transferObservation")).toThrow(/is not text/);
    expect(() => followField(document, "transfer", "transferObservation", "paperMassG")).toThrow(/is not a number/);
    expect(() => followField(document, "drying", "paperMassG", "nothing")).toThrow(/has no field "nothing"/);
  });
});

describe("a new experiment's id (the fidelity review of S00-S20, M1)", () => {
  it("gives every new experiment an id of its own, so the results reader does not take one for another", () => {
    const [first, second] = [blankExperiment(), blankExperiment()];
    expect(first.id).toMatch(/^untitled-experiment-[0-9a-f]{8}$/);
    expect(second.id).not.toBe(first.id);
    expect(documentShapeProblems(first)).toEqual([]);
    // Results from one new experiment, read with another new experiment open, are from another experiment.
    const results = { experiment: { id: first.id, title: first.title, catalogueVersion: "v", fingerprint: "a" } } as StudentResults;
    expect(matchResults(results, { id: second.id, fingerprint: "b" })).toBe("other");
    expect(matchResults(results, { id: first.id, fingerprint: "b" })).toBe("changed");
  });

  it("takes the id the experiment ships under, so it is not set by hand at shipping (S12 friction 10)", () => {
    const named = frozen(setExperimentInfo(blankExperiment(), { title: "Determine Sulfate in Water" }));
    const titled = setExperimentId(named, ` ${slugOf(named.title, named.id)} `);
    expect(titled).toEqual({ ...named, id: "determine-sulfate-in-water" });
    expect(experimentFileName(titled)).toBe("determine-sulfate-in-water.experiment.json");
    expect(setExperimentId(titled, "determine-sulfate-in-water")).toBe(titled);
    for (const bad of ["", "Determine-Sulfate", "sulfate--water", "-sulfate", "sulfate_water", "sulfate water"]) {
      expect(() => setExperimentId(named, bad)).toThrow(/lower-case letters and digits, in words joined by single hyphens/);
    }
  });
});

/*
 * The bottle offer that depends on the liquid (2026-12-25, Emil: "Make the bottle offer depend on the liquid"): a
 * bottle with a contents name written on its model is offered for a job only while the job's liquid is that liquid,
 * and the Studio checks again whenever the teacher changes the liquid (`experiment/printedLabels.ts`).
 */
describe("The bottle offer that depends on the liquid", () => {
  const RAINBOW = "equilibrium-rainbow-display-3d";
  const secondOf = (catalogue: Catalogue) =>
    catalogueTechnique(catalogue, "equilibrium-mixture-3d")!.part.materials.find((input) => input.id === "second") as PartContentsMaterial;
  const WATER = { label: "Distilled water", kind: "liquid", visualState: "clear-liquid" } as const;
  const KSCN = { label: "0.10 M KSCN", kind: "solution", visualState: "clear-solution" } as const;
  const bottleRow = (document: ExperimentDocument, instanceId: string, catalogue: Catalogue) =>
    jobRows(document, instanceId, catalogueTechnique(catalogue, "equilibrium-mixture-3d")!, (id) => id)
      .find((row) => row.job.itemId === "second-liquid-1")!;

  it("offers the distilled water bottle for the second liquid only while that liquid is water", async () => {
    const { catalogue, toAdd } = await library();
    const document = frozen(addPart(described(), await toAdd("equilibrium-mixture-3d")));
    const instanceId = document.parts[0].instanceId;
    // The default second liquid is bromothymol blue: the bottle marked "Distilled water" is not offered, and a teacher
    // who asks for it reads why.
    const indicator = bottleRow(document, instanceId, catalogue);
    expect(indicator.job.allowedKinds).not.toContain("distilled-water-bottle");
    expect(indicator.choices!.map((choice) => choice.value)).not.toContain("new:distilled-water-bottle");
    expect(jobRefusal(document.parts[0], indicator.job, "distilled-water-bottle"))
      .toMatch(/^A distilled water bottle cannot be "the bottle of the second liquid" in .*\(its model has “Distilled water” written on it, and what it holds here, “Bromothymol blue indicator”, is not known to be that\); it can be /);
    expect(() => newItemForJob(document, instanceId, indicator.job, "distilled-water-bottle")).toThrow(EditRefused);

    // Named distilled water, or deionised water (the same substance), the bottle is offered and can be chosen.
    for (const label of ["Distilled water", "Deionised water", "deionized  WATER"]) {
      const water = setContentsMaterial(document, instanceId, secondOf(catalogue), { ...WATER, label }, catalogue);
      const row = bottleRow(water, instanceId, catalogue);
      expect(row.job.allowedKinds, label).toContain("distilled-water-bottle");
      expect(row.choices!.map((choice) => choice.value), label).toContain("new:distilled-water-bottle");
    }
    // A liquid that is only near the name is not water: rinse water, a hard water sample, plain "water".
    for (const label of ["Rinse water", "Hard water sample", "Water"]) {
      const other = setContentsMaterial(document, instanceId, secondOf(catalogue), { ...WATER, label }, catalogue);
      expect(bottleRow(other, instanceId, catalogue).job.allowedKinds, label).not.toContain("distilled-water-bottle");
    }
  }, 120_000);

  it("checks the bottle again when the teacher changes the liquid, and refuses one its name would make false", async () => {
    const { catalogue, toAdd, check } = await library();
    const added = addPart(described(), await toAdd("equilibrium-mixture-3d"));
    const instanceId = added.parts[0].instanceId;
    const water = setContentsMaterial(added, instanceId, secondOf(catalogue), WATER, catalogue);
    const bottled = frozen(chooseForJob(water, instanceId, bottleRow(water, instanceId, catalogue).job, "new:distilled-water-bottle"));
    const bottle = bottled.bench.find((item) => item.id === bottled.parts[0].items["second-liquid-1"])!;
    expect(bottle.definitionId).toBe("distilled-water-bottle");
    expect(bottle.contents.label).toBe("Distilled water");
    expect((await check(bottled)).diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
    // The thiocyanate in that bottle would be a false label: refused, with what to do instead.
    expect(() => setContentsMaterial(bottled, instanceId, secondOf(catalogue), KSCN, catalogue)).toThrow(
      "“Distilled water bottle” is a distilled water bottle with “Distilled water” written on it, and 0.10 M KSCN is not known to be that, "
      + "so it cannot hold it. Choose another bottle for the second liquid first, then change the liquid.",
    );
    // Deionised water is water, so it may stay.
    expect(() => setContentsMaterial(bottled, instanceId, secondOf(catalogue), { ...WATER, label: "Deionised water" }, catalogue)).not.toThrow();
    // With another bottle first, the liquid can change.
    const reagentBottle = chooseForJob(bottled, instanceId, bottleRow(bottled, instanceId, catalogue).job, "new:reagent-bottle");
    const kscn = setContentsMaterial(reagentBottle, instanceId, secondOf(catalogue), KSCN, catalogue);
    expect(kscn.bench.find((item) => item.id === kscn.parts[0].items["second-liquid-1"])!.contents.label).toBe("0.10 M KSCN");
    // A document that says otherwise, written outside the Studio, is an error in the check: the part refuses the bottle,
    // and the bench item is a bottle whose name is not what it holds.
    const forged: ExperimentDocument = {
      ...bottled,
      parts: bottled.parts.map((part) => ({ ...part, materials: { second: KSCN } })),
      bench: bottled.bench.map((item) => (item.id === bottle.id ? { ...item, contents: { ...item.contents, ...KSCN } } : item)),
    };
    const errors = (await check(forged)).diagnostics.filter((entry) => entry.severity === "error").map((entry) => entry.message);
    expect(errors.some((message) => /distilled-water-bottle cannot do the job of "second-liquid-1" here \(its model has “Distilled water” written on it/.test(message))).toBe(true);
    expect(errors).toContain("The bench item “Distilled water bottle” is a distilled water bottle with “Distilled water” written on it, but it holds 0.10 M KSCN.");
  }, 120_000);

  it("keeps the shipped rainbow's water bottle for its thiocyanate solution, whose second liquid is stated as water", async () => {
    const { catalogue, check } = await library();
    const rainbow = await shipped(RAINBOW);
    const iron = rainbow.parts.find((part) => part.instanceId === "iron-stock")!;
    const bottle = rainbow.bench.find((item) => item.id === iron.items["second-liquid-1"])!;
    expect(bottle.definitionId).toBe("distilled-water-bottle");
    expect(iron.materials).toEqual({ second: { ...WATER, solutes: [] } });
    expect(bottleRow(rainbow, "iron-stock", catalogue).job.allowedKinds).toContain("distilled-water-bottle");
    expect((await check(rainbow)).diagnostics.filter((entry) => entry.severity === "error")).toEqual([]);
    // Without the statement the part's own second liquid, bromothymol blue, would be in the bottle: refused.
    const { materials: _stated, ...unstated } = iron;
    const without = { ...rainbow, parts: rainbow.parts.map((part) => (part === iron ? unstated : part)) };
    const errors = (await check(without)).diagnostics.filter((entry) => entry.severity === "error").map((entry) => entry.message);
    expect(errors.join(" ")).toMatch(/distilled-water-bottle cannot do the job of "second-liquid-1" here \(its model has “Distilled water” written on it, and what it holds here, “Bromothymol blue indicator”, is not known to be that\)/);
  }, 120_000);
});
