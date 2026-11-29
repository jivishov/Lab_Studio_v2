import { afterEach, describe, expect, it, vi } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { buildFromDocument, type BuildDiagnostic, type ExperimentAuthority } from "../experiment/build";
import { loadCatalogue, resolvePart } from "../experiment/catalogue";
import { resolveDocumentParts, validateExperimentDocument } from "../experiment/compose";
import { declaredIn, type DeclaredFor } from "../experiment/connections";
import { MAX_LAB_STEPS, MAX_PARTS, MAX_STEP_GROUPS, documentShapeProblems, type ExperimentDocument } from "../experiment/document";
import { EXPERIMENT_DRAFT_KEY, loadExperimentDraft, saveExperimentDraft } from "../experiment/draftStore";
import type { ResolvePart } from "../experiment/partChoices";
import { STUDIO3D_DRAFT_KEY } from "../studio/useStudio3DDraft";
import { builtOf, shippedDocument } from "./support/experimentLibrary";
import { fingerprint, recorded } from "./support/fingerprint";
import { readPublic } from "./support/publicFiles";

/**
 * An experiment as a document (composable 3D plan, stage S07, 2026-11-10). Each shipped experiment's document
 * (`public/labs-3d/documents/<id>.json`) builds through `buildFromDocument`, with the parts library as it ships, to
 * the fingerprint `goldenLabs.test.ts` holds for the shipped experiment, for a teacher as for the bundled file. A
 * choice the part allows is made in the part; one it does not allow, a document that is not one, and every problem
 * in a document that is come back as plain sentences, all at once, never as an exception. The draft a teacher is
 * building is kept in the browser under its own key, and reads back unfinished (`draftStore.ts`).
 */

const library = async (): Promise<ResolvePart> => {
  const catalogue = await loadCatalogue(readPublic);
  return (part, choices) => resolvePart(catalogue, part, choices);
};

const build = async (document: ExperimentDocument, authority: ExperimentAuthority = "teacher", declared?: DeclaredFor) =>
  buildFromDocument({ document, resolvePart: await library(), authority, ...(declared ? { declared } : {}) });

const messages = (diagnostics: BuildDiagnostic[]) => diagnostics.map((diagnostic) => diagnostic.message);

/** The techniques the shipped document's parts resolve to, by instance id, for checking a changed copy of it. */
const shippedTechniques = async (document: ExperimentDocument) => {
  const { techniques, refusals } = await resolveDocumentParts(document, await library());
  expect([...refusals]).toEqual([]);
  return (instanceId: string): TechniqueDefinition | undefined => techniques.get(instanceId);
};

describe("the shipped experiment documents", () => {
  it("each build, for a teacher as for the bundled file, to the fingerprint recorded in golden/labs.json", async () => {
    const index = await readPublic("labs-3d", "index.json") as Array<{ id: string }>;
    const golden = recorded();
    expect(Object.keys(golden)).toEqual(expect.arrayContaining(["intro-filtration-demo", "hard-water-demo", "paper-chromatography"]));
    expect(index.map(({ id }) => id)).toEqual(expect.arrayContaining(Object.keys(golden)));
    // With the parts library's declarations, as every product path builds a shipped experiment (`openShared`, the
    // Studio's draft and `scripts/practice3d/build.mjs`): the sulfate experiment's precipitate mass is worked out from
    // its amounts (the fidelity review of S00-S20, M12), and only the declarations name that setting (test triage,
    // 2026-11-28, group 5).
    const declared = declaredIn(await loadCatalogue(readPublic));
    for (const { id } of index) {
      const document = await shippedDocument(id);
      expect(document.id).toBe(id);
      expect(validateExperimentDocument(document, await shippedTechniques(document), undefined, declared), id).toEqual([]);
      for (const authority of ["bundled", "teacher"] as const) {
        const result = builtOf(await build(document, authority, declared));
        const actual = { sha256: fingerprint(result), steps: result.lab.process.nodes.length, benchItems: result.lab.initialState?.equipment.length ?? 0 };
        const { sha256, steps, benchItems } = golden[id];
        expect(actual, `${id}, ${authority}`).toEqual({ sha256, steps, benchItems });
      }
    }
  });
});

describe("buildFromDocument", () => {
  it("makes a choice the part allows in the part: a 1 L sample bottle for the sample", async () => {
    const document = structuredClone(await shippedDocument("intro-filtration-demo"));
    document.bench.find((item) => item.id === "sample-bottle-1")!.definitionId = "sample-bottle-1l";
    const result = builtOf(await build(document));
    const measuring = result.source.techniqueInstances.find((instance) => instance.instanceId === "measuring-volume")!;
    const technique = result.techniques.get(measuring.techniqueId)!;
    expect(technique.id).not.toBe("measuring-volume-3d");
    expect(technique.initialState.equipment.find((item) => item.id === "sample-bottle-1")?.definitionId).toBe("sample-bottle-1l");
    expect(result.lab.initialState?.equipment.find((item) => item.id === "sample-bottle-1")?.definitionId).toBe("sample-bottle-1l");
  });

  const funnelRefused = "The part \"Measure the sample\" could not be made from \"measuring-volume-3d\": measuring-volume: a funnel cannot do the job of "
    + "\"sample-bottle-1\" here; it can be naoh-bottle, reagent-bottle, sample-bottle, sample-bottle-1l, wash-bottle.";

  it("names the part when the library refuses a choice it does not allow", async () => {
    const document = structuredClone(await shippedDocument("intro-filtration-demo"));
    document.bench.find((item) => item.id === "sample-bottle-1")!.definitionId = "funnel";
    const result = await build(document);
    // Only the refusal: the refused part's setup values still count as used.
    expect(result).toEqual({ ok: false, diagnostics: [{ severity: "error", instanceId: "measuring-volume", message: funnelRefused }] });
  });

  it("keeps checking the other parts when the library refuses one", async () => {
    const document = structuredClone(await shippedDocument("intro-filtration-demo"));
    document.bench.find((item) => item.id === "sample-bottle-1")!.definitionId = "funnel";
    const [, transfer, , filtration] = document.parts;
    delete transfer.values.transferObservation;
    delete filtration.items["analytical-balance-1"];
    expect(messages((await build(document)).diagnostics)).toEqual([
      funnelRefused,
      "The part \"Transfer the sample\" has no value for \"transferObservation\".",
      "The part \"Filter the precipitate\" needs an analytical balance for its \"analytical-balance-1\", and no bench item is chosen.",
      "No part uses the bench item \"Analytical balance\" (analytical-balance-1).",
      "The setup field \"Observation after the transfer\" is not used anywhere.",
    ]);
  });

  it("returns the shape's problems without asking the library for any part", async () => {
    const resolve = vi.fn<ResolvePart>();
    const result = await buildFromDocument({ document: { format: "lab-studio-experiment" } as unknown as ExperimentDocument, resolvePart: resolve, authority: "teacher" });
    expect(result).toEqual({ ok: false, diagnostics: [{
      severity: "error", message: "This is not an experiment document: it needs the format \"lab-studio-experiment\", version 1.",
    }] });
    expect(resolve).not.toHaveBeenCalled();
  });
});

describe("checking an experiment document", () => {
  it("says what is not an experiment document, and which ids are used twice", async () => {
    expect(documentShapeProblems(null)).toEqual(["This is not an experiment document: it needs the format \"lab-studio-experiment\", version 1."]);
    const document = structuredClone(await shippedDocument("intro-filtration-demo"));
    const { title: _, ...untitled } = document;
    expect(documentShapeProblems({ ...untitled, learningGoals: "Filter." })).toEqual([
      "The experiment's title must be text.",
      "The experiment's learningGoals must be a list of sentences.",
    ]);
    document.bench.push(structuredClone(document.bench[0]));
    document.parts.push(structuredClone(document.parts[1]));
    document.setup.push({ ...document.setup[0], label: "Again" });
    expect(documentShapeProblems(document)).toEqual([
      "Two bench items have the id \"sample-bottle-1\".",
      "Two parts have the id \"transfer\".",
      "Two setup fields have the id \"sampleVolumeMl\".",
    ]);
  });

  it("refuses more parts, step groups or lab steps than an experiment may have, before looking at them (M10, 2026-11-27)", async () => {
    const document = structuredClone(await shippedDocument("intro-filtration-demo"));
    const parts = Array.from({ length: MAX_PARTS + 1 }, (_, index) => ({ ...structuredClone(document.parts[0]), id: `part-${index}` }));
    expect(documentShapeProblems({ ...document, parts })).toEqual([`The experiment has ${MAX_PARTS + 1} parts; an experiment may have at most ${MAX_PARTS}.`]);
    const groups = Array.from({ length: MAX_STEP_GROUPS + 1 }, (_, index) => ({ id: `group-${index}`, steps: [] }));
    expect(documentShapeProblems({ ...document, steps: groups })).toEqual([
      `The experiment has ${MAX_STEP_GROUPS + 1} groups of lab steps; an experiment may have at most ${MAX_STEP_GROUPS}.`,
    ]);
    const steps = Array.from({ length: MAX_LAB_STEPS + 1 }, (_, index) => ({ id: `step-${index}` }));
    expect(documentShapeProblems({ ...document, steps: [{ id: "group", steps }] })).toEqual([
      `The experiment has ${MAX_LAB_STEPS + 1} lab steps; an experiment may have at most ${MAX_LAB_STEPS}.`,
    ]);
  });

  it("reads an unfinished draft, then says what it still needs", async () => {
    const draft: ExperimentDocument = { ...await shippedDocument("intro-filtration-demo"), title: "", bench: [], parts: [], setup: [], rules: [] };
    expect(documentShapeProblems(draft)).toEqual([]);
    const result = await build(draft);
    expect(result).toEqual({ ok: false, diagnostics: [
      { severity: "error", message: "The experiment has no title." },
      { severity: "error", message: "The experiment has no parts." },
    ] });
  });

  it("reports every problem at once, each naming what it is about", async () => {
    const shipped = await shippedDocument("intro-filtration-demo");
    const techniqueFor = await shippedTechniques(shipped);
    const document = structuredClone(shipped);
    const [measuring, transfer, precipitation, filtration] = document.parts;
    document.title = "";
    // A bench item no part uses, and one a part names that the bench does not have.
    document.bench.push({ ...structuredClone(document.bench.find((item) => item.id === "reagent-beaker-1")!), id: "spare-beaker-1", label: "Spare beaker" });
    document.bench = document.bench.filter((item) => item.id !== "funnel-1");
    // A bench item of the wrong kind for the part's job.
    transfer.items["beaker-250ml-1"] = "reagent-beaker-1";
    // A value missing (which leaves its setup field unused), one the part has no slot for, and an unknown setup field.
    delete transfer.values.transferObservation;
    measuring.values.colour = "blue";
    precipitation.values.precipitateMassG = { setup: "precipitateMg" };
    // A model slot the part does not have, and the experiment's model with a front of zero and an unknown field.
    filtration.models = { paperModel: "spots" };
    document.chromatographyModels = [{ id: "spots", solventFrontMm: 0, bands: [{ id: "red", label: "Red dye", color: "#c00", distanceMm: { setup: "redMm" } }] }];
    // A field with no label and no starting value, used nowhere; a rule naming a field there is not.
    document.setup.push({ id: "spare", label: "", kind: "number", defaultValue: "none" as unknown as number });
    document.rules.push({ fields: ["sampleVolumeMl", "rinseMl"], plus: 0, atMost: 100, message: "Too much liquid." });
    // Lab steps: a group whose id is a part's, placed after no part, with steps malformed or naming no part's result.
    document.steps = [{ id: "transfer", title: "Check the results", after: "weighing", steps: [
      { kind: "note", id: "read-notes", title: "Read", description: "Read the notes." } as never,
      { kind: "record", id: "pick-colour", title: "Pick a colour", description: "Pick the filtrate's colour.", input: { inputMode: "choice", inputLabel: "Colour" } },
      { kind: "calculation", id: "count-masses", title: "Count the masses", description: "Count the masses.", parameters: { template: "measurementCount" } as never },
      { kind: "calculation", id: "count-dried", title: "Count the dried masses", description: "Count the dried masses.",
        parameters: { calculationId: "dried-counted", template: "measurementCount", measurementIds: ["drying--precipitate-mass"], tolerance: 0, unit: "readings" } },
    ] }];

    const diagnostics = validateExperimentDocument(document, techniqueFor);
    expect(messages(diagnostics)).toEqual([
      "The experiment has no title.",
      "The setup field \"spare\" has no label.",
      "The setup field \"spare\" has no starting value.",
      "The model \"spots\"'s solvent front must be a distance above zero.",
      "The model \"spots\"'s band \"red\" uses the setup field \"redMm\", which the experiment does not have.",
      "The part \"Measure the sample\" has a value for \"colour\", which the part does not have.",
      "The part \"Transfer the sample\" needs a 250 mL beaker for its \"beaker-250ml-1\", but the bench item \"Sodium carbonate solution\" is a 150 mL beaker.",
      "The part \"Transfer the sample\" has no value for \"transferObservation\".",
      "The part \"Precipitate the calcium\"'s value for \"precipitateMassG\" uses the setup field \"precipitateMg\", which the experiment does not have.",
      "The part \"Filter the precipitate\" puts \"funnel-1\" in for its \"funnel-1\", but the bench has no item \"funnel-1\".",
      "The part \"Filter the precipitate\" binds a model to \"paperModel\", which the part does not have.",
      "No part uses the bench item \"Spare beaker\" (spare-beaker-1).",
      "The setup field \"Observation after the transfer\" is not used anywhere.",
      "The setup field \"Precipitate mass (the model's value)\" is not used anywhere.",
      "The setup field \"spare\" is not used anywhere.",
      "A rule (\"Too much liquid.\") names \"rinseMl\", which is not a setup field.",
      "The group of lab steps \"Check the results\" has the id \"transfer\", which a part or another group already has.",
      "The group of lab steps \"Check the results\" comes after \"weighing\", which is not a part.",
      "The lab step \"read-notes\" is not a record, a calculation or a teacher's check.",
      "The lab step \"pick-colour\" asks a question without a kind of answer (numeric, text or choice), a label, and for a choice its options.",
      "The lab step \"count-masses\" names no result: it needs parameters with a calculationId.",
      "The lab step \"Count the dried masses\" names drying--precipitate-mass, which no part in the experiment makes.",
    ]);
    // Each is placed where a part, a slot or a lab step has it.
    expect(diagnostics.find((entry) => entry.message.includes("no value for"))).toMatchObject({ instanceId: "transfer", slotId: "transferObservation" });
    expect(diagnostics.find((entry) => entry.message.includes("\"colour\""))).toMatchObject({ instanceId: "measuring-volume", slotId: "colour" });
    expect(diagnostics.find((entry) => entry.message.includes("150 mL beaker"))).toMatchObject({ instanceId: "transfer" });
    expect(diagnostics.find((entry) => entry.message.includes("count-masses"))).toMatchObject({ nodeId: "count-masses-node" });
    expect(diagnostics.find((entry) => entry.message.includes("drying--precipitate-mass"))).toMatchObject({ nodeId: "count-dried-node" });
  });
});

describe("the experiment draft in this browser", () => {
  /** A store like the browser's, with what it holds open to the test. */
  const memoryStore = (held: Map<string, string>) => ({
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, String(value)),
    removeItem: (key: string) => void held.delete(key),
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("keeps an unfinished draft under its own key and reads it back as it was, leaving the technique draft alone", async () => {
    const held = new Map([[STUDIO3D_DRAFT_KEY, "the technique draft"]]);
    vi.stubGlobal("localStorage", memoryStore(held));
    const draft: ExperimentDocument = { ...await shippedDocument("intro-filtration-demo"), title: "", parts: [], layout: { transfer: { x: 40, y: 120 } } };
    expect(loadExperimentDraft()).toBeUndefined();
    expect(saveExperimentDraft(draft)).toBe(true);
    expect(loadExperimentDraft()).toEqual(draft);
    expect([...held.keys()]).toEqual([STUDIO3D_DRAFT_KEY, EXPERIMENT_DRAFT_KEY]);
    expect(EXPERIMENT_DRAFT_KEY).toBe("lab-studio:3d:v1:experiment-draft");
    expect(held.get(STUDIO3D_DRAFT_KEY)).toBe("the technique draft");
  });

  it("reads nothing from a value that is not JSON or not an experiment document", () => {
    const held = new Map<string, string>();
    vi.stubGlobal("localStorage", memoryStore(held));
    for (const stored of ["{\"format\": \"lab-studio-exp", "{\"format\": \"lab-studio-technique\"}", "null"]) {
      held.set(EXPERIMENT_DRAFT_KEY, stored);
      expect(loadExperimentDraft(), stored).toBeUndefined();
    }
  });

  it("neither throws nor saves when the store refuses or is missing", async () => {
    const draft = await shippedDocument("intro-filtration-demo");
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("The store is blocked."); },
      setItem: () => { throw new Error("The store is full."); },
    });
    expect(saveExperimentDraft(draft)).toBe(false);
    expect(loadExperimentDraft()).toBeUndefined();
    vi.stubGlobal("localStorage", undefined);
    expect(saveExperimentDraft(draft)).toBe(false);
    expect(loadExperimentDraft()).toBeUndefined();
  });
});
