import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileBundledLabCompositionWithPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { createRuntimeState, type RuntimeDefinition } from "../../runtime";
import { autoPlay } from "../check/autoPlay";
import { catalogueTechnique, loadCatalogue, type CatalogueFile } from "../experiment/catalogue";
import { specialisedTechniques } from "../experiment/compose";
import { shelfDealtLongestFirst, stableShelfOrder } from "../adapters/shelfSpots";
import { applyLab3DSetup, type Lab3DSummary } from "../labs3dSetup";
import { describeTechnique } from "../studio/techniqueCatalog";
import { shelfLaidOut, shelfObserver } from "./shelfLayout";
import { builtOf, EVIDENCE, library as partsLibrary } from "./support/experimentLibrary";
import { readRepoJson } from "./support/publicFiles";

/**
 * Tray-to-shelf build, phase 4: every 3D technique and lab starts with its items on the shelf or at the side station,
 * and plays as before. The practice versions and the labs play to completion in pack2Practice, pack3Practice and
 * lab3d, which check the shelf at every step; the 2D techniques that open in 3D play here.
 */

const practice = readRepoJson("public/techniques-3d/index.json") as Array<{ id: string; file: string }>;
const library = readRepoJson("public/techniques-3d/catalogue.json") as CatalogueFile;
const labs = readRepoJson("public/labs-3d/index.json") as Array<Lab3DSummary & { file: string }>;
const catalogue = (readRepoJson("public/techniques/index.json") as Array<{ id: string }>)
  .map(({ id }) => readRepoJson(`public/techniques/${id}.json`) as TechniqueDefinition);
/**
 * The 2D catalogue's techniques that open in 3D: every model drawn, no host lab needed, and neither a 3D version standing
 * in for it, a 3D experiment playing in its place nor a reason it is held from 3D (`standIns.ts`; the 3D home's rule).
 * Beer's Law Calibration plays as its 3D version in pack3Practice (Emil's answers of 2026-12-15, item 3); Titration Curve
 * Analysis as its 3D experiment, which lab3d and the experiment checks play (2026-12-25).
 */
const opensIn3D = catalogue.filter((technique) => ["ready", "setup"].includes(describeTechnique(technique).status ?? ""));

const compileLab = async (entry: (typeof labs)[number]): Promise<RuntimeDefinition> => {
  const source = readRepoJson(`public/labs-3d/${entry.file}`);
  const values = Object.fromEntries(entry.setup.map((field) => [field.id, String(field.defaultValue)]));
  // A part the experiment's document specialises with the teacher's choices has no file of its own: it is made from
  // the parts library with the document's choices, as the player makes it (`labs3d.ts`, stage S12).
  const parts = await loadCatalogue(async (folder, file) => readRepoJson(`public/${folder}/${file}`));
  const specialised = await specialisedTechniques(readRepoJson(`public/labs-3d/documents/${entry.id}.json`), parts);
  return compileBundledLabCompositionWithPolicy({
    authority: "public-bundle", artifact: `public/labs-3d/${entry.file}`, catalogSource: source,
    compilationSource: applyLab3DSetup(source, entry, values),
    resolveTechnique: async (id: string) => {
      const named = catalogueTechnique(library, id);
      return named ? readRepoJson(`public/techniques-3d/${named.file}`) : specialised.get(id) ?? readRepoJson(`public/techniques/${id}.json`);
    },
  } as Parameters<typeof compileBundledLabCompositionWithPolicy>[0]) as unknown as Promise<RuntimeDefinition>;
};

/**
 * Each 2D technique's classroom values and the student's written answers, by action id. The automatic player reads
 * the balance and the photometer off their displays (S02).
 */
const PLAYS: Record<string, { config: Record<string, string>; answers?: Record<string, string> }> = {
  weighing: { config: { solidMassG: "2.037", supportEmptyMassG: "31.4" } },
  "making-solution": { config: { soluteMassG: "2.5", solutionObservation: "The solid dissolved completely." } },
  dilution: { config: { aliquotVolumeMl: "5", stockConcentrationM: "0.2" } },
  "transmittance-dilution": {
    config: { stockConcentrationM: "0.1", wavelengthNm: "635", stockAliquotVolumeMl: "2", waterVolumeMl: "8", finalVolumeMl: "10", samplePercentTransmittance: "45" },
    answers: {
      "transmittance-dilution-wipe-blank-cuvette": "Held by the frosted faces; the clear faces wiped and kept in the light path.",
      "transmittance-dilution-wipe-orient-sample-cuvette": "Held by the frosted faces; the clear faces wiped and kept in the light path.",
    },
  },
};

/** Plays a technique through the automatic player, as the step card's Confirm does, checking the shelf at every step. */
const play = (technique: TechniqueDefinition, answers?: Record<string, string>): RuntimeState => {
  const result = autoPlay(technique, { answers, observe: shelfObserver(technique, technique.id) });
  expect(result.stop, technique.id).toBeUndefined();
  return result.state;
};

/** The parts that only calculate: they bring nothing to the shelf. */
const EMPTY_SHELVES = ["hard-water-calculation-practice.json", "standardization-mean-3d.json", "sample-mean-3d.json",
  // Calculate from Earlier Results (S24-parts-1, 2026-12-14), played alone from its practice version.
  "result-calculation-practice.json",
  // Read the Equivalence Volume off a pH Curve (2026-12-25), one record step.
  "equivalence-volume-3d.json"];

describe("every 3D technique and lab, with the shelf in place of the tray", () => {
  it("covers the eight practice versions, the four 2D techniques that open in 3D, and the four first labs", () => {
    expect(practice).toHaveLength(8);
    // A technique that comes to open in 3D needs its play here.
    expect(opensIn3D.map((technique) => technique.id)).toEqual(Object.keys(PLAYS));
    // The experiments the growth plan ships (S21, 2026-12-14) follow the first four; each is laid out below.
    expect(labs.slice(0, 4).map((entry) => entry.id)).toEqual(["intro-filtration-demo", "hard-water-demo", "paper-chromatography", "determine-sulfate-in-water"]);
  });

  it.each(practice.map((entry) => entry.id))("%s starts with its items on the shelf or at the side station, each on its own spot", (id) => {
    const definition = readRepoJson(`public/techniques-3d/${practice.find((entry) => entry.id === id)!.file}`) as RuntimeDefinition;
    shelfLaidOut(createRuntimeState(definition), definition, id);
  });

  it.each(Object.keys(PLAYS))("%s starts with its items on the shelf or at the side station, and plays to completion", (id) => {
    const technique = applyTechniqueConfiguration(opensIn3D.find((t) => t.id === id)!, PLAYS[id].config);
    const state = play(technique, PLAYS[id].answers);
    expect(state.completedNodes).toHaveLength(technique.process.nodes.length);
  });

  it.each(labs.map((entry) => entry.id))("the %s lab starts with its items on the shelf or at the side station, each on its own spot", async (id) => {
    const lab = await compileLab(labs.find((entry) => entry.id === id)!);
    shelfLaidOut(createRuntimeState(lab), lab as never, id);
  });

  it("deals every shelf a 3D lab, part or saved experiment starts with in start order, as before C26, but Quick Ache Relief's", async () => {
    // C26 (2026-11-24): a shelf whose start order would overfill a tier is dealt longest first. A shelf that fits in
    // start order is dealt exactly as before, so this list is every start shelf whose layout C26 changed.
    const shelves: Array<{ id: string; definition: RuntimeDefinition }> = [];
    for (const file of new Set([...practice, ...library.parts].map((entry) => entry.file))) {
      shelves.push({ id: file, definition: readRepoJson(`public/techniques-3d/${file}`) });
    }
    for (const id of Object.keys(PLAYS)) {
      shelves.push({ id, definition: applyTechniqueConfiguration(opensIn3D.find((t) => t.id === id)!, PLAYS[id].config) as never });
    }
    for (const entry of labs) shelves.push({ id: entry.id, definition: await compileLab(entry) });
    const { build } = await partsLibrary();
    for (const file of readdirSync(EVIDENCE).filter((name) => name.endsWith(".experiment.json"))) {
      const document = JSON.parse(readFileSync(join(EVIDENCE, file), "utf8"));
      shelves.push({ id: file, definition: builtOf(await build(document)).lab as never });
    }
    const starts = shelves.map(({ id, definition }) => ({ id, order: stableShelfOrder(createRuntimeState(definition).equipmentInstances, undefined) }));
    // Only the calculation parts start with nothing on the shelf.
    expect(starts.filter(({ order }) => order.length === 0).map(({ id }) => id)).toEqual(EMPTY_SHELVES);
    expect(starts.filter(({ order }) => order.length > 0).length).toBeGreaterThan(40);
    // Quick Ache Relief (S19 pack 7, 2026-11-26) starts with 20 items on its shelf, too many for its tiers in start order (C26).
    // The fruit juice titration's shelf fits in start order since its 10 mL graduated pipette starts on the bench with
    // its pump (M11, the fidelity review of S00-S20, 33aa6c7; test triage, 2026-11-28, group 10).
    // Since S21-inquiry (2026-12-14) it also ships, so it is here twice: as a shipped lab and as its saved evidence.
    expect(starts.filter(({ order }) => shelfDealtLongestFirst(order)).map(({ id }) => id)).toEqual([
      "quick-ache-relief-3d", "S19_quick_ache_relief.experiment.json"]);
  });
});
