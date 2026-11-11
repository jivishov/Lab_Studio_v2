import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkExperiment } from "../check/checkExperiment";
import { buildFromDocument } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart } from "../experiment/catalogue";
import { checkDocument, resolveDocumentParts } from "../experiment/compose";
import type { ExperimentDocument } from "../experiment/document";
import { benchLab, setBeforeText, startingInstance } from "../studio/experiment/experimentBench";
import { partEntryNode, previewStart } from "../studio/experiment/ExperimentPreview";
import {
  addPart,
  addStepGroup,
  blankExperiment,
  clearLayout,
  EditRefused,
  exposeValue,
  movePart,
  newPartId,
  placeOnCanvas,
  removeBenchItem,
  removePart,
  removeStepGroup,
  renamePart,
  setExperimentInfo,
  setSetupField,
  setValue,
  unexposeValue,
  writeBenchItem,
} from "../studio/experiment/experimentEdits";
import { experimentFileName, experimentFileText, readExperimentFile } from "../studio/experiment/experimentFiles";
import { checkItems, runCards, runVerdict } from "../studio/experiment/experimentFlowModel";
import { madePart, partFamilies, type MadePart } from "../studio/experiment/partsLibrary";
import { changeValue, fieldUses, limitsText, parseValue, partValueRows, rowText } from "../studio/experiment/partValues";
import type { ExperimentCheck } from "../studio/experiment/useExperimentDraft";

/**
 * The experiment mode's changes (stage S09 of the composable 3D plan, 2026-11-10), against the parts library and the
 * shipped experiment documents as they are on disk.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const library = async () => {
  const catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: Parameters<typeof resolvePart>[2]) => resolvePart(catalogue, part, choices);
  return {
    catalogue,
    /** What the Studio's draft hook keeps after a change: the parts made, the build, and the automatic player's verdict. */
    studioCheck: async (document: ExperimentDocument): Promise<ExperimentCheck> => {
      const { techniques, refusals } = await resolveDocumentParts(document, resolve);
      const result = await buildFromDocument({ document, resolvePart: resolve, authority: "teacher" });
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
      ["part", "hard-water-precipitation", "Precipitate the calcium", "Hard-Water Calcium Carbonate Precipitation"],
      ["part", "filtration", "Filter the precipitate", "Filter a Precipitate"],
    ]);
    // Nothing is claimed before the first check; the cards stand in a row.
    expect(unchecked.every((card) => card.status.label === "Not checked yet" && card.steps === undefined)).toBe(true);
    expect(unchecked.map((card) => card.position.y)).toEqual([0, 0, 0, 0]);
    expect(new Set(unchecked.map((card) => card.position.x)).size).toBe(4);

    // Built as a teacher's experiment, the shipped example plays through. Its one warning (the wash water that wets
    // the filter paper goes nowhere) sits on the part whose step it names, with the check's own sentence.
    const check = await studioCheck(intro);
    expect(check.verdict?.completes).toBe(true);
    const warnings = check.verdict!.findings.filter((finding) => finding.severity === "warning");
    expect(warnings.map((finding) => finding.kind)).toEqual(["vanishes"]);
    const cards = runCards(intro, catalogue, check);
    expect(cards.map((card) => card.status)).toEqual([
      { tone: "ok", label: "Plays through" },
      { tone: "ok", label: "Plays through" },
      { tone: "ok", label: "Plays through" },
      { tone: "warn", label: "1 warning", reason: warnings[0].message },
    ]);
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
      ["Measurement", ["transfer-3d", "measuring-volume-3d"]],
      ["Gravimetry", ["hard-water-precipitation-3d", "drying-3d", "hard-water-calculation-3d"]],
      ["Filtration", ["filtration-3d"]],
      ["Thermal decomposition", ["thermal-decomposition-mass-loss-practice"]],
      ["Chromatography", ["paper-chromatography-water-3d", "paper-chromatography-propanol-3d"]],
    ]);
    const cards = new Map(families.flatMap((family) => family.cards).map((card) => [card.id, card]));
    // Only the part that is not composable yet is unavailable, with the reason; every card has the catalogue's description.
    expect([...cards.values()].filter((card) => card.unavailable).map((card) => card.id)).toEqual(["thermal-decomposition-mass-loss-practice"]);
    expect(cards.get("thermal-decomposition-mass-loss-practice")!.unavailable).toMatch(/cannot go into an experiment yet/);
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
    const intro = await shipped("intro-filtration-demo");
    const introCheck = await studioCheck(intro);
    const vanishes = introCheck.verdict!.findings.find((finding) => finding.kind === "vanishes")!;
    expect(checkItems(intro, introCheck)).toEqual([{ severity: "warning", message: vanishes.message, owner: "filtration" }]);
    expect(checkItems(intro, undefined)).toEqual([]);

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
