import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { EquipmentInstance, RuntimeState } from "../../domain/types";
import { createRuntimeState } from "../../runtime/createRuntime";
import { autoPlay } from "../check/autoPlay";
import { namesByPosition, sameExperiment, type ComparedExperiment } from "../check/sameExperiment";
import { buildFromDocument, type BuiltExperiment } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import type { ExperimentDocument } from "../experiment/document";
import { startingInstance } from "../studio/experiment/experimentBench";
import {
  addPart,
  addRule,
  assignJob,
  blankExperiment,
  confirmConnection,
  exposeBenchVolume,
  exposeValue,
  removeRule,
  renamePart,
  setExperimentInfo,
  setFieldWords,
  unexposeValue,
  workOutFrom,
  writeBenchItem,
} from "../studio/experiment/experimentEdits";
import { partValueRows } from "../studio/experiment/partValues";
import { endStateFingerprint } from "./support/fingerprint";
import { readPublic } from "./support/publicFiles";

/**
 * Milestone A of the composable 3D plan (stage S11, 2026-11-11): the shipped "Determine Water Hardness" rebuilt from
 * an empty experiment, in the order a teacher works, using only the Studio's own changes (`experimentEdits.ts`), the
 * functions its buttons and fields call. No field of the document is written here; each document a change returns
 * is frozen, so a change that wrote into the one it was given would fail. The shipped document is read only as the
 * teacher's worksheet: the words to type and the numbers to set.
 *
 * Then the rebuilt experiment and the shipped one are built the same way and compared apart from names
 * (`sameExperiment`), and both are played to the end by the automatic player, whose end states must match once
 * the same renaming is applied.
 */

const freeze = <T>(value: T): T => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};

let catalogue: Catalogue;
let worksheet: ExperimentDocument;
let rebuilt: ExperimentDocument;
let built: { shipped: BuiltExperiment; rebuilt: BuiltExperiment };

const build = async (document: ExperimentDocument): Promise<BuiltExperiment> => {
  const result = await buildFromDocument({ document, resolvePart: (part, choices) => resolvePart(catalogue, part, choices), authority: "teacher" });
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};

/** The parts in the order the shipped experiment runs them, with the short titles its step cards show. */
const PARTS: Array<[part: string, title: string]> = [
  ["measuring-volume-3d", "Measure the sample"],
  ["transfer-3d", "Transfer the sample"],
  ["hard-water-precipitation-3d", "Precipitate the calcium"],
  ["filtration-3d", "Filter the precipitate"],
  ["drying-3d", "Dry and weigh the solid"],
  ["hard-water-calculation-3d", "Calculate the hardness"],
];

const rebuild = async (): Promise<ExperimentDocument> => {
  let document = freeze(blankExperiment());
  const change = (edit: (current: ExperimentDocument) => ExperimentDocument) => { document = freeze(edit(document)); };
  const partId = (part: string) => document.parts.find((entry) => entry.part === part)!.instanceId;
  const itemDoing = (part: string, job: string) => document.parts.find((entry) => entry.part === part)!.items[job];
  const jobOf = (part: string, job: string) => catalogueTechnique(catalogue, part)!.part.jobs.find((entry) => entry.itemId === job)!;

  // 1. About the experiment: its title, description, audience, goals and safety notes.
  const { title, description, audience, learningGoals, safetyNotes } = worksheet;
  change((current) => setExperimentInfo(current, { title, description, audience, learningGoals, safetyNotes }));

  // 2. The six parts from the parts library, each added at the end (the Studio's "Add"), each given its short title.
  for (const [part, partTitle] of PARTS) {
    const entry = catalogueTechnique(catalogue, part)!;
    const technique = await resolvePart(catalogue, entry.id, {});
    change((current) => addPart(current, { entry, technique }, undefined, catalogue));
    change((current) => renamePart(current, partId(part), partTitle));
  }

  // 3. Sharing. Adding a part already shares the vessel the part before hands on (the cylinder, the beaker, the
  //    filter paper). The rest the teacher shares by giving a job the item an earlier part uses.
  const share = (part: string, job: string, from: string, fromJob = job) =>
    change((current) => assignJob(current, partId(part), jobOf(part, job), itemDoing(from, fromJob)));
  share("hard-water-precipitation-3d", "wash-bottle-1", "transfer-3d");
  share("filtration-3d", "stirring-rod-1", "hard-water-precipitation-3d");
  share("filtration-3d", "wash-bottle-1", "transfer-3d");
  share("drying-3d", "funnel-stand-1", "filtration-3d");
  share("drying-3d", "erlenmeyer-flask-250ml-1", "filtration-3d");
  share("drying-3d", "analytical-balance-1", "filtration-3d");
  share("hard-water-calculation-3d", "graduated-cylinder-1", "measuring-volume-3d");
  share("hard-water-calculation-3d", "watch-glass-1", "drying-3d");
  share("hard-water-calculation-3d", "filter-paper-1", "drying-3d");

  // 4. The starting bench: two pipettes and the sample beaker named, the wash bottle put out on the bench, the
  //    working portion of sodium carbonate poured into its beaker, and the drying part's oven, pad and sink left
  //    for the bench to place. The drying part's own bench stands those three at places of their own (x, y), which
  //    the 3D bench keeps; the shipped file leaves them to the bench's plan, as it does every other item.
  //    Each change hands writeBenchItem the whole item with one thing changed, which is what the starting item's
  //    inspector hands it from its Name box, its Location list, its Contents boxes, its Look list and its "Let the
  //    bench place it" button (StartingItemInspector in BenchSetupView.tsx). The browser pass used those controls
  //    themselves; the experiment it saved is checked below.
  const write = (part: string, job: string, edit: (instance: EquipmentInstance) => EquipmentInstance) => change((current) => {
    const item = current.bench.find((entry) => entry.id === itemDoing(part, job))!;
    return writeBenchItem(current, edit(structuredClone(startingInstance(current, item))));
  });
  write("measuring-volume-3d", "beral-pipette-1", (item) => ({ ...item, label: "Dropping pipette (sample)" }));
  write("transfer-3d", "beaker-250ml-1", (item) => ({ ...item, label: "Sample beaker" }));
  write("transfer-3d", "wash-bottle-1", (item) => ({ ...item, location: "workbench" }));
  write("hard-water-precipitation-3d", "reagent-beaker-1", (item) => ({
    ...item,
    contents: { ...item.contents, kind: "solution", label: "Sodium carbonate solution", wetState: "wet", visualState: "clear-solution", volumeMl: 50 },
  }));
  write("hard-water-precipitation-3d", "beral-pipette-1", (item) => ({ ...item, label: "Dropping pipette (carbonate)" }));
  for (const job of ["drying-oven-1", "heat-safe-pad-1", "lab-sink-1"]) write("drying-3d", job, ({ x: _x, y: _y, ...item }) => item);

  // 5. Connections: the Studio connected each result a part reads when the part was added; the teacher looks at
  //    each and keeps it.
  for (const part of document.parts) {
    for (const [slot, value] of Object.entries(part.values)) {
      if (value && typeof value === "object" && "from" in value) change((current) => confirmConnection(current, part.instanceId, slot));
    }
  }

  // 6. The "Before you start" page, in the worksheet's order: each value ticked "The teacher can change this before
  //    class" (with the parts library's words, as the inspector offers them), then the field's name, unit, limits
  //    and help as the worksheet has them, typed into the boxes under "Name, unit, limits and help"
  //    (`setFieldWords`, which refuses what those boxes refuse). A value worked out from a field (the drying part's
  //    paper mass, the filtration's) is set from it. The sample volume is not on the page since Emil's answers of
  //    2026-12-24 (item 1): the measuring part keeps the 20 mL line and the 19 mL pour it was added with, the values
  //    the shipped experiment fixes, so the precipitate's fixed mass always gives the same hardness.
  const sheet = new Map(worksheet.setup.map((field) => [field.id, field]));
  const expose = async (part: string, slot: string, worksheetField: string) => {
    const entry = catalogueTechnique(catalogue, part)!;
    const row = partValueRows(document, partId(part), entry, await resolvePart(catalogue, part, {})).find((candidate) => candidate.slot === slot)!;
    change((current) => exposeValue(current, partId(part), slot, row.text));
    tidy(worksheetField);
  };
  const tidy = (worksheetField: string) => {
    const { label, unit, min, max, help } = sheet.get(worksheetField)!;
    change((current) => setFieldWords(current, current.setup.at(-1)!.id, { label, unit, min, max, help }));
  };
  const fieldFor = (label: string) => document.setup.find((field) => field.label === label)!.id;
  await expose("transfer-3d", "transferObservation", "transferObservation");
  change((current) => exposeBenchVolume(current, itemDoing("hard-water-precipitation-3d", "reagent-beaker-1"), { label: "Working portion" }));
  tidy("workingPortionMl");
  await expose("hard-water-precipitation-3d", "reagentVolumeMl", "reagentVolumeMl");
  await expose("hard-water-precipitation-3d", "precipitateObservation", "precipitateObservation");
  await expose("hard-water-precipitation-3d", "completenessObservation", "completenessObservation");
  await expose("filtration-3d", "paperMassG", "paperMassG");
  change((current) => workOutFrom(current, partId("drying-3d"), "paperMassG", fieldFor("Dry filter paper's mass"), 0));
  await expose("drying-3d", "watchGlassMassG", "watchGlassMassG");
  await expose("drying-3d", "firstDryingMinutes", "firstDryingMinutes");

  // 7. The two rules checked before class. The fixed 20 mL sample is in the first rule's amount added.
  change((current) => addRule(current, {
    fields: [fieldFor("Sodium carbonate added")], plus: 57.25, atMost: 250,
    message: worksheet.rules[0].message, vessel: itemDoing("filtration-3d", "erlenmeyer-flask-250ml-1"),
  }));
  change((current) => addRule(current, {
    fields: [fieldFor("Sodium carbonate added")], plus: 1, atMost: fieldFor("Sodium carbonate working portion"),
    message: worksheet.rules[1].message,
  }));
  return document;
};

beforeAll(async () => {
  catalogue = await loadCatalogue(readPublic);
  worksheet = await readPublic("labs-3d/documents", "hard-water-demo.json") as ExperimentDocument;
  rebuilt = await rebuild();
  built = { shipped: await build(worksheet), rebuilt: await build(rebuilt) };
});

/** How a run ended, with each experiment's names given by position and the items in name order. */
const ending = (experiment: ComparedExperiment, state: RuntimeState): string => {
  const renamed = namesByPosition(experiment).rename(state);
  const byName = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return endStateFingerprint({ ...renamed, equipmentInstances: [...renamed.equipmentInstances].sort(byName) });
};

describe("Milestone A: the shipped hard-water experiment rebuilt in the Studio", () => {
  it("rebuilds from an empty experiment through the Studio's own changes alone", () => {
    expect(rebuilt.parts.map((part) => part.part)).toEqual(PARTS.map(([part]) => part));
    expect(rebuilt.bench).toHaveLength(worksheet.bench.length);
    expect(rebuilt.setup).toHaveLength(worksheet.setup.length);
    expect(rebuilt.rules).toHaveLength(worksheet.rules.length);
  });

  it("is the shipped experiment apart from names", () => {
    const result = sameExperiment(built.shipped, built.rebuilt);
    expect(result.differences).toEqual([]);
    expect(result.wording).toEqual([]);
    expect(result.same).toBe(true);
    // The same items, in another order: a part adds its own bench in its own order (the cylinder first), the shipped
    // file lists the sample bottle first, and no change in the Studio reorders the bench. The order decides which of
    // the 3D bench's slots an item without a place of its own stands in, so the two starting benches look different.
    expect(result.benchOrder).toEqual([
      "The starting bench holds the same items in another order, from the 1st place on: the 2nd item the run uses (sample-bottle) in the first experiment, the 1st item the run uses (graduated-cylinder-25ml) in the second.",
    ]);
    // The Studio names a new field after the value it sets (a slot's own id, or a bench item and what it holds), and
    // one of the shipped file's fields has a hand-written id (two until the sample volume left the page on
    // 2026-12-24). The page shows the id as a grey tag, so it is reported apart.
    expect(result.fieldIds).toEqual([
      "Setup field 2 (“Sodium carbonate working portion”) is called “workingPortionMl” in the first experiment and “reagent-beaker-1-volume” in the second.",
    ]);
  });

  it("plays to the same end as the shipped experiment", () => {
    const played = { shipped: autoPlay(built.shipped.lab, { answers: {} }), rebuilt: autoPlay(built.rebuilt.lab, { answers: {} }) };
    expect(played.shipped.stop).toBeUndefined();
    expect(played.rebuilt.stop).toBeUndefined();
    expect(played.rebuilt.completedNodeIds).toHaveLength(played.shipped.completedNodeIds.length);
    expect(ending(built.rebuilt, played.rebuilt.state)).toBe(ending(built.shipped, played.shipped.state));
  });
});

/**
 * The experiments the Studio itself saved in the browser pass, where a script drove its controls ("Save to file"),
 * before and after S11's fixes. They and the script are in the plan's evidence folder (`S11_browser_rebuild*`).
 */
describe("Milestone A: the experiments the Studio saved in the browser pass", () => {
  const saved = async (tag: "before" | "after") => JSON.parse(await readFile(
    join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", `S11_browser_rebuild_${tag}.experiment.json`), "utf8")) as ExperimentDocument;

  it("after the fixes, is the shipped experiment apart from names and the flask rule, and plays to the same end", async () => {
    // The saved experiment is a record of what the Studio saved in S11, and is kept as it was saved. Since Emil's
    // answers of 2026-12-15 (item 4) the shipped experiment fixes the precipitate's mass in the part and has no field
    // for it on the "Before you start" page; the record still has the field, so it is taken off the page here with
    // the Studio's own change ("The teacher can change this before class" unticked), which keeps its value.
    const record = unexposeValue(await saved("after"), "hard-water-precipitation", "precipitateMassG");
    // Since Emil's answers of 2026-12-24 (item 1) the sample volume is fixed too, and is taken off the page the same
    // way: the line first, then the pour worked out from it, which keep 20 mL and 19 mL. A rule goes with a field it
    // adds up, so the record's receiving-flask rule goes too. That rule was the record's only difference from the
    // shipped experiment besides names: since M7 of the fidelity review of S00-S20 (2026-11-27) the shipped rule adds
    // what the run puts in the flask besides the fields, not the 32.25 mL typed by hand, and names the 250 mL flask
    // it guards (test triage, 2026-11-28, group 8). So the record is compared with the shipped experiment without
    // that rule. A rule limits only the setup page, so both play to the same end.
    const unpaged = unexposeValue(unexposeValue(record, "measuring-volume", "targetVolumeMl"), "measuring-volume", "pourVolumeMl");
    expect(unpaged.rules.map((rule) => rule.message)).toEqual([worksheet.rules[1].message]);
    const after = await build(unpaged);
    const result = sameExperiment(await build(removeRule(worksheet, 0)), after);
    expect(result.differences).toEqual([]);
    expect(result.wording).toEqual([]);
    expect(result.same).toBe(true);
    expect(result.fieldIds).toEqual(sameExperiment(built.shipped, built.rebuilt).fieldIds);
    const played = { shipped: autoPlay(built.shipped.lab, { answers: {} }), after: autoPlay(after.lab, { answers: {} }) };
    expect(played.after.stop).toBeUndefined();
    expect(ending(after, played.after.state)).toBe(ending(built.shipped, played.shipped.state));
  });

  it("starts the calculation part's own filter paper on its own watch glass, not the drying part's as the first pass did", async () => {
    // Friction item 15: the calculation part seats its paper on a watch glass without naming which, and a run puts
    // such an item on the first of that kind on the bench. In the first pass that was the drying part's, which the
    // balance then could not weigh, and the run stopped at the drying part. Since 2026-12-14 the composition orders
    // the bench's watch glasses so the run finds the part's own first (`holders.ts`); the saved file is unchanged.
    const before = await saved("before");
    const of = (name: string) => before.parts.find((entry) => entry.part === name)!;
    const calculation = of("hard-water-calculation-3d");
    const lab = (await build(before)).lab;
    const seat = createRuntimeState(lab).attachments.find((entry) => entry.childInstanceId === calculation.items["filter-paper-1"]);
    expect(seat?.parentInstanceId).toBe(calculation.items["watch-glass-1"]);
    const order = (lab.initialState?.equipment ?? []).map((entry) => entry.id);
    expect(order.indexOf(calculation.items["watch-glass-1"])).toBeLessThan(order.indexOf(of("drying-3d").items["watch-glass-1"]));
    const share = (part: string, job: string, from: string) => {
      const jobOf = catalogueTechnique(catalogue, part)!.part.jobs.find((entry) => entry.itemId === job)!;
      return assignJob(before, of(part).instanceId, jobOf, of(from).items[job]);
    };
    const stopOf = async (document: ExperimentDocument) => autoPlay((await build(document)).lab, { answers: {} }).stop;
    expect((await stopOf(before))?.reason ?? "").not.toMatch(/empty watch glass/);
    expect(await stopOf(share("hard-water-calculation-3d", "filter-paper-1", "drying-3d"))).toBeUndefined();
  });
});
