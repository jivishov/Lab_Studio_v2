import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { assessBundledTechniqueCatalogPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { resolveActionInteraction } from "../../domain/interactions";
import type { LabDefinition, NotebookEntry, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { createRuntimeState } from "../../runtime";
import { attemptStep, autoPlay, playTo, type AutoPlayOptions } from "../check/autoPlay";
import { equipment3dReadiness } from "../equipment3d/readiness";
import { catalogueTechniques, type CatalogueFile } from "../experiment/catalogue";
import type * as Labs3D from "../labs3d";
import { parseLab3DValues, type Lab3DSummary } from "../labs3dSetup";
import { measurementProvenance, notebookProvenance } from "../player/provenance";
import { readingVesselId, stepFlow } from "../player/stepRules";
import { shelfObserver } from "./shelfLayout";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { modelAnswers } from "./support/modelAnswers";
import { readRepoJson } from "./support/publicFiles";

/**
 * D8 E3 (decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0 design"): the twins and the
 * generated 3D lab, loaded the way `#/3d/play/<labId>` loads them (the public files served by a stub fetch).
 * Part 1 is the 3D twin of Measure Liquid Volume and the parts carry short titles (you, 2026-10-10).
 */
/** What the labs compose: the techniques the parts library marks composable (stage S05). */
const twins = catalogueTechniques(readRepoJson("public/techniques-3d/catalogue.json") as CatalogueFile).filter((entry) => entry.composable);
const practiceIndex = readRepoJson("public/techniques-3d/index.json") as Array<{ id: string }>;
const catalogue = readRepoJson("public/techniques/index.json") as Array<{ id: string }>;
const labIndex = readRepoJson("public/labs-3d/index.json") as Lab3DSummary[];
const demo = labIndex.find((entry) => entry.id === "intro-filtration-demo")!;
const defaults = Object.fromEntries(demo.setup.map((field) => [field.id, String(field.defaultValue)]));

let labs3d: typeof Labs3D;
let fetched: string[] = [];
beforeEach(async () => { ({ labs3d, fetched } = await useBundledFiles()); });
afterEach(releaseBundledFiles);

type Mistakes = AutoPlayOptions["mistakes"];

/**
 * Plays a compiled lab through the automatic player, checking the shelf at every step. It reads the cylinder and
 * the balance, and moves the folded paper off the pan, itself; `answers` by compiled action id. At a drop-to-the-line
 * step `mistakes.extraDrops` adds drops past the line, and `mistakes.drawnBackDrops` draws that many back up into
 * the pipette before it says it is at the line.
 */
const playLab = (lab: LabDefinition, answers: Record<string, string> = {}, mistakes?: Mistakes) =>
  autoPlay(lab, { answers, mistakes, observe: shelfObserver(lab, lab.id) });
/** A play that must reach the end: its final state. */
const completes = (lab: LabDefinition, answers?: Record<string, string>, mistakes?: Mistakes): RuntimeState => {
  const played = playLab(lab, answers, mistakes);
  expect(played.stop, lab.id).toBeUndefined();
  return played.state;
};
/** Why a play stopped, in the runtime's words. */
const stopReason = (lab: LabDefinition, mistakes: Mistakes) => playLab(lab, {}, mistakes).stop?.reason;
function contents(state: RuntimeState, id: string) { return state.equipmentInstances.find((item) => item.id === id)?.contents; }

/** Parts whose practice version is in the catalogue only, not the practice list (S19). */
const OUT_OF_PRACTICE_LIST = ["weighing", "making-solution", "dilution", "dissolving", "measured-dilution", "photometer-blank", "photometer-reading",
  "photometer-transmittance", "timed-reaction", "timed-reading", "burette-preparation", "permanganate-standardization",
  "peroxide-sample", "standardization-mean", "sample-mean", "indicator-titration", "ph-curve-titration", "drop-count-practice",
  "formal-ph-curve", "vacuum-filtration", "constant-mass-drying",
  // The extraction and recovery pack (S19 pack 7, 2026-11-26): built on Quick Ache's extraction, which plays in 2D.
  "liquid-extraction", "solvent-recovery",
  // The brass pack (S19 pack 8, 2026-11-26): built on Brass Spectrophotometry, which plays in 2D.
  "measured-dilution-molar", "measured-portion", "quantitative-transfer", "dissolving-in-acid",
  // The temperature and time pack (S19 pack 9, 2026-11-26): built on the Hand Warmer lab, which plays in 2D.
  "temperature-change",
  // S24-parts-1 (2026-12-14): built on Calculate Hardness, the endpoint titration and the marble lab, which play in 2D.
  "result-calculation", "weighed-standard-titration", "gas-volume",
  // S24-parts-2 (2026-12-14): built on the carbonate heating lab, which plays in 2D.
  "heat-to-constant-mass",
  // The answers of 2026-12-24 (item 3): built on the Hand Warmer lab, which plays in 2D.
  "solution-mixing"];

describe("D8 twins", () => {
  it("lists the sixty-four twins the labs compose, each a composable copy of a practice version or a Pack 1 original", async () => {
    // Pack 3a adds Dry and Weigh's and Calculate Hardness's, in the practice list's order (2026-10-10), and Paper
    // Chromatography's two trials, water then 2-propanol, both from its one module (2026-10-11). Stage S19 adds Heat and
    // Reweigh's, in the practice list's order, and the weighing and solutions pack's four after Measure Liquid Volume;
    // the colour and absorbance pack adds Mix a Dilution from Measured Volumes's, Blank the Spectrophotometer's and Read
    // a Sample's Absorbance's, then Start a Timed Reaction's and Read Absorbance at a Set Time's last; Read a Sample's
    // Percent Transmittance's follows Read a Sample's Absorbance's (2026-11-23). The titration pack adds Prepare a Burette's
    // and Standardize the Permanganate's last, then Titrate a Hydrogen Peroxide Sample's
    // default and its preset, then each average's, then Titrate an Acid to an Indicator Endpoint's, then Titrate an
    // Acid and Record its pH Curve's, then Count Drops to an Indicator Endpoint's, then Record an Indicator-Free pH
    // Curve's. The vacuum pack (2026-11-24) adds Filter by Suction's and Dry to Constant Mass's last, and the
    // qualitative tests pack (2026-11-25) its eleven parts after them. The brass pack (2026-11-26) adds its four after
    // Mix a Dilution from Measured Volumes's. The temperature and time pack (2026-11-26) adds its gas collection part
    // and the hand warmer's three parts last. The fidelity review of S00-S20 (2026-11-27) adds Keep a Portion of an
    // Equilibrium Mixture's after Stress an Equilibrium Mixture's. S24-parts-1 (2026-12-14) adds Calculate from Earlier
    // Results', Standardize a Titrant against a Weighed Solid's and Collect a Gas and Read its Volume's last, and
    // S24-parts-2 (2026-12-14) Heat a Solid to Constant Mass's and Cool an Equilibrium Mixture's after them; the answers of
    // 2026-12-15 Measure Out a Prepared Stock's last, and the answers of 2026-12-24 Mix Two Solutions in a Calorimeter's
    // default and its preset after it, then item 2 of those answers, Screen a Solution with pH Paper's default.
    expect(twins.map((twin) => twin.id)).toEqual(["transfer-3d","hard-water-precipitation-3d", "filtration-3d", "drying-3d",
      "thermal-decomposition-mass-loss-3d", "paper-chromatography-water-3d", "paper-chromatography-propanol-3d", "hard-water-calculation-3d",
      "measuring-volume-3d", "weighing-3d", "making-solution-3d", "dilution-3d", "dissolving-3d", "measured-dilution-3d",
      "measured-dilution-molar-3d", "measured-portion-3d", "quantitative-transfer-3d", "dissolving-in-acid-3d",
      "photometer-blank-3d", "photometer-reading-3d", "photometer-transmittance-3d", "timed-reaction-3d", "timed-reading-3d",
      "burette-preparation-3d", "permanganate-standardization-3d", "peroxide-sample-3d",
      "peroxide-sample-standardized-3d", "standardization-mean-3d", "standardization-mean-of-trials-3d", "sample-mean-3d",
      "sample-mean-of-trials-3d", "indicator-titration-3d", "ph-curve-titration-3d", "drop-count-practice-3d",
      "formal-ph-curve-3d", "vacuum-filtration-3d", "constant-mass-drying-3d", "water-test-3d", "solvent-test-3d", "dry-test-3d",
      "property-test-3d", "liquid-extraction-3d", "solvent-recovery-3d", "equilibrium-mixture-3d", "solid-equilibrium-mixture-3d", "equilibrium-addition-3d", "equilibrium-trial-3d",
      "equilibrium-portion-3d", "heat-trial-3d", "syringe-pressure-3d", "colour-display-3d", "gas-collection-3d", "calorimeter-calibration-3d",
      "temperature-change-practice", "temperature-change-3d", "result-calculation-3d", "weighed-standard-titration-3d", "gas-volume-3d",
      "heat-to-constant-mass-3d", "cool-trial-3d", "prepared-stock-3d", "solution-mixing-practice", "solution-mixing-3d",
      "ph-paper-screen-3d", "ph-paper-screen-titrant-3d", "equivalence-volume-3d"]);
    for (const twin of twins) {
      const raw = readRepoJson(`public/techniques-3d/${twin.file}`) as TechniqueDefinition;
      expect(validateTechniqueDefinition(raw).errors ?? []).toEqual([]);
      expect(raw.composition?.catalogDisposition).toBe("composable");
      await expect(assessBundledTechniqueCatalogPolicy("public-bundle", `public/techniques-3d/${twin.file}`, raw)).resolves.toBeDefined();
      // Never offered on its own: not a practice version, not in the 2D catalogue.
      expect(practiceIndex.some((entry) => entry.id === twin.id)).toBe(false);
      expect(catalogue.some((entry) => entry.id === twin.id)).toBe(false);
      // Measure Liquid Volume has no practice version: its twin is the part's default, built on the Pack 1 original.
      // The weighing and solutions pack's practice versions stay out of the practice list, where their Pack 1
      // originals already play in 3D (S19): their twins are presets, built on the original too.
      const practised = practiceIndex.some((entry) => entry.id === twin.part.techniqueId);
      if (twin.preset && !OUT_OF_PRACTICE_LIST.includes(twin.part.id)) expect(practised, twin.id).toBe(true);
      else expect([practised, catalogue.some((entry) => entry.id === twin.part.basedOn)], twin.id).toEqual([false, true]);
    }
    const measuring = twins.find((twin) => twin.id === "measuring-volume-3d")!;
    expect({ file: measuring.file, preset: measuring.preset, basedOn: measuring.part.basedOn })
      .toEqual({ file: "measuring-volume-3d.json", preset: undefined, basedOn: "measuring-volume" });
  });

  it("atomizes Measure Liquid Volume: pour to below the line, fill a dropping pipette, drops to the line, read", () => {
    const twin = readRepoJson("public/techniques-3d/measuring-volume-3d.json") as TechniqueDefinition;
    const steps = twin.process.nodes.map((node) => twin.actions.find((action) => action.id === node.actionId)!);
    expect(steps.map((action) => action.atomId ?? action.verb)).toEqual([
      "atom.place.variable-volume-device", "atom.transfer.fill-below-graduation", "atom.transfer.draw-into-transfer-pipette",
      "atom.transfer.dropwise-to-graduation", "record"]);
    // The pipette draws from the small beaker, never from the bottle.
    expect(steps[2].parameters.sourceInstanceId).toBe("sample-portion-1");
    // An overshoot is drawn back up into the pipette, in the 25 mL cylinder its tip reaches (you, 2026-10-10).
    expect(steps[3].parameters).toMatchObject({ markDispense: "target", markToleranceMl: 0.2, dropVolumeMl: 0.05, markDrawBack: true,
      targetDefinitionId: "graduated-cylinder-25ml" });
    // The reading is the student's, typed and never checked against the level.
    expect(steps[4].parameters).toMatchObject({ inputRole: "studentResponse", studentValueRequired: true, inputStep: 0.1 });
    expect(steps[4].parameters.copyExistingMeasurementOnly).toBeUndefined();
  });

  it("drops the values the lab's own bench carries, and keeps the balance reading", () => {
    const slots = (id: string) => (readRepoJson(`public/techniques-3d/${id}.json`) as TechniqueDefinition).composition!.configurationSlots.map((slot) => slot.id);
    expect(slots("hard-water-precipitation-3d")).not.toContain("sampleVolumeMl");
    expect(slots("hard-water-precipitation-3d")).not.toContain("reagentStockVolumeMl");
    expect(slots("filtration-3d")).not.toContain("mixtureVolumeMl");
    expect(slots("filtration-3d")).not.toContain("precipitateMassG");
    expect(slots("filtration-3d")).toContain("paperMassG");
    // Transfer pours all the cylinder holds, so the line's tolerance carries through to the flask; its twin pours
    // from the 25 mL cylinder the sample was measured in, and the practice version keeps the 100 mL one.
    expect(slots("transfer-3d")).not.toContain("transferVolumeMl");
    const cylinders = (file: string) => (readRepoJson(file) as TechniqueDefinition).initialState!.equipment
      .filter((item) => item.definitionId.startsWith("graduated-cylinder")).map((item) => item.definitionId);
    expect(cylinders("public/techniques-3d/transfer-3d.json")).toEqual(["graduated-cylinder-25ml"]);
    expect(cylinders("public/techniques-3d/transfer-practice.json")).toEqual(["graduated-cylinder"]);
    expect(slots("measuring-volume-3d")).toEqual(["targetVolumeMl", "pourVolumeMl"]);
  });

  it("makes a twin from its part in the parts library and takes anything else from the bundled catalogue", async () => {
    expect((await labs3d.resolve3DTechnique("filtration-3d")).id).toBe("filtration-3d");
    expect((await labs3d.resolve3DTechnique("measuring-volume")).id).toBe("measuring-volume");
    // The twin is Filtration's preset, made from the part's default (stage S05); its own file is not read.
    expect(fetched).toContain("techniques-3d/catalogue.json");
    expect(fetched).toContain("techniques-3d/filtration-practice.json");
    expect(fetched).not.toContain("techniques-3d/filtration-3d.json");
    expect(fetched.some((path) => path.startsWith("techniques/") && path.includes("measuring-volume"))).toBe(true);
    expect(fetched.some((path) => path.startsWith("labs/"))).toBe(false);
  });
});

describe("D8 3D lab: Precipitate and Filter Calcium Carbonate", () => {
  it("is listed with its four parts under short titles, and its 2D fallback exists", () => {
    // The first four, in their order; the experiments the growth plan ships (S21, 2026-12-14) follow them.
    expect(labIndex.slice(0, 4).map((entry) => entry.id)).toEqual(["intro-filtration-demo", "hard-water-demo", "paper-chromatography", "determine-sulfate-in-water"]);
    expect(demo.parts.map((part) => part.techniqueId)).toEqual(["measuring-volume-3d", "transfer-3d", "hard-water-precipitation-3d", "filtration-3d"]);
    expect(demo.parts.map((part) => part.title)).toEqual(["Measure the sample", "Transfer the sample", "Precipitate the calcium", "Filter the precipitate"]);
    expect(demo.parts.map((part) => part.techniqueTitle)).toEqual(["Measure Liquid Volume", "Transfer Liquid", "Precipitate in Portions and Test for Completeness", "Filter a Precipitate"]);
    expect(readRepoJson("public/labs/index.json").some((entry: { id: string }) => entry.id === demo.id)).toBe(true);
  });

  it("offers the 2D version only for an experiment with a 2D lab of its own id (S21, 2026-12-14)", async () => {
    const twoD = new Set((readRepoJson("public/labs/index.json") as Array<{ id: string }>).map((entry) => entry.id));
    for (const entry of labIndex) expect(await labs3d.has2DLab(entry.id), entry.id).toBe(twoD.has(entry.id));
    expect(await labs3d.has2DLab("intro-filtration-demo")).toBe(true);
    expect(await labs3d.has2DLab("determine-sulfate-in-water")).toBe(false);
  });

  it("compiles with the defaults through the policy seam, every step labelled with its part", async () => {
    const loaded = await labs3d.loadLab3D(demo, defaults);
    expect(loaded.lab.compositionManifest?.status).toBeDefined();
    expect(loaded.lab.process.nodes).toHaveLength(33);
    expect(loaded.lab.initialState?.equipment).toHaveLength(15);
    expect(equipment3dReadiness(loaded.lab.initialState!.equipment.map((item) => item.definitionId)).ready).toBe(true);
    // The sample is measured in the smallest cylinder that holds it (you, 2026-10-10).
    expect(loaded.lab.initialState!.equipment.find((item) => item.id === "graduated-cylinder-1"))
      .toMatchObject({ definitionId: "graduated-cylinder-25ml", label: "25 mL graduated cylinder" });
    const counts = demo.parts.map((_, index) => loaded.lab.process.nodes.filter((node) => loaded.parts.get(node.id)?.index === index + 1).length);
    expect(counts).toEqual([5, 4, 11, 13]);
    expect(loaded.parts.get(loaded.lab.process.nodes[5].id)).toEqual({ index: 2, count: 4, title: "Transfer the sample" });
    // The pour stops 1 mL below the line the teacher set (a setup offset).
    const action = (id: string) => loaded.lab.actions.find((entry) => entry.id === id)!;
    expect(action("measuring-volume--pour-below-line").parameters.volumeMl).toBe(19);
    expect(action("measuring-volume--drops-to-line").parameters.markVolumeMl).toBe(20);
    // The step text carries each part's values: the compiler leaves `{{config.*}}` in node text, the loader fills it.
    expect(loaded.lab.process.nodes[1].description).toBe("Pour the hard-water sample from its bottle into the cylinder until the level is just below the 20 mL line.");
    expect(loaded.lab.process.nodes.find((node) => node.id === "hard-water-precipitation--add-reagent-portion-1-node")?.description)
      .toMatch(/^Pour a third of the 20 mL of sodium carbonate solution/);
    expect(loaded.lab.process.nodes.filter((node) => `${node.title} ${node.description ?? ""}`.includes("{{"))).toEqual([]);
    expect(fetched.some((path) => path.startsWith("labs/"))).toBe(false);
  });

  it("plays all 33 steps with the defaults", async () => {
    const { lab } = await labs3d.loadLab3D(demo, defaults);
    const state = completes(lab);
    expect(state.completedNodes).toHaveLength(33);
    expect(state.measurements.find((m) => m.id === "measuring-volume--sample-volume")?.value).toBe(20);
    expect(contents(state, "sample-portion-1")?.volumeMl).toBeCloseTo(7, 6);
    // The reading is taken at the cylinder, so the auto view puts the eye level with it; the balance's mass is not.
    const action = (id: string) => lab.actions.find((entry) => entry.id === id);
    expect(readingVesselId(action("measuring-volume--read-volume"), state.measurements)).toBe("graduated-cylinder-1");
    expect(readingVesselId(action("filtration--record-paper-mass"), state.measurements)).toBeUndefined();
    expect(contents(state, "filter-paper-1")?.precipitate?.massG).toBeCloseTo(0.0075, 6);
    // 20 mL sample + 20 mL reagent + the cylinder's 9 mL and 5 mL rinses + the 18 mL of rod and beaker washes + the 5 mL
    // that wets the paper (C2), less nothing.
    expect(contents(state, "erlenmeyer-flask-250ml-1")?.volumeMl).toBeCloseTo(77.05, 6);
    expect(contents(state, "reagent-beaker-1")?.volumeMl).toBeCloseTo(29, 6);
  });

  it("carries the teacher's values into the run", async () => {
    const values = { ...defaults, sampleVolumeMl: "24", workingPortionMl: "40", reagentVolumeMl: "30", paperMassG: "0.912" };
    const { lab } = await labs3d.loadLab3D(demo, values);
    expect(lab.initialState?.equipment.find((item) => item.id === "reagent-beaker-1")?.contents?.volumeMl).toBe(40);
    expect(lab.actions.find((action) => action.id === "measuring-volume--pour-below-line")?.parameters.volumeMl).toBe(23);
    expect(lab.process.nodes[1].description).toMatch(/just below the 24 mL line\.$/);
    expect(lab.process.nodes.find((node) => node.id === "hard-water-precipitation--add-reagent-portion-1-node")?.description).toMatch(/a third of the 30 mL/);
    const state = completes(lab);
    expect(state.completedNodes).toHaveLength(33);
    expect(contents(state, "reagent-beaker-1")?.volumeMl).toBeCloseTo(9, 6);
    expect(contents(state, "erlenmeyer-flask-250ml-1")?.volumeMl).toBeCloseTo(91.05, 6);
  });

  it("draws a level past the line back up into the pipette, then judges it at the line", async () => {
    const { lab } = await labs3d.loadLab3D(demo, defaults);
    // Ten drops over (0.5 mL) is past the line until it is drawn back; what was drawn back is in the pipette again.
    expect(stopReason(lab, { extraDrops: 10 })).toMatch(/past the line/);
    const back = completes(lab, {}, { extraDrops: 10, drawnBackDrops: 10 });
    expect(back.completedNodes).toHaveLength(33);
    expect(contents(back, "erlenmeyer-flask-250ml-1")?.volumeMl).toBeCloseTo(77.05, 6);
    const plain = completes(lab);
    expect(contents(back, "sample-pipette-1")?.volumeMl).toBeCloseTo(contents(plain, "sample-pipette-1")?.volumeMl ?? NaN, 6);
    // Drawn back to 0.2 mL under the line is on it; 0.25 over, or 0.3 under, is not.
    expect(contents(completes(lab, {}, { extraDrops: 10, drawnBackDrops: 14 }), "erlenmeyer-flask-250ml-1")?.volumeMl).toBeCloseTo(76.85, 6);
    expect(stopReason(lab, { extraDrops: 10, drawnBackDrops: 5 })).toMatch(/past the line/);
    expect(stopReason(lab, { extraDrops: 10, drawnBackDrops: 16 })).toMatch(/not reached the line/);
  });

  it("judges the level within the line's tolerance, and records the reading as typed", async () => {
    const { lab } = await labs3d.loadLab3D(demo, defaults);
    // Three drops over (0.15 mL) is still on the line; the flask takes what the cylinder held. The reading is typed.
    const over = completes(lab, { "measuring-volume--read-volume": "20.1" }, { extraDrops: 3 });
    expect(over.completedNodes).toHaveLength(33);
    expect(contents(over, "erlenmeyer-flask-250ml-1")?.volumeMl).toBeCloseTo(77.2, 6);
    // The reading is the student's: 20.1 mL is recorded although the line is 20 mL.
    expect(over.measurements.find((m) => m.id === "measuring-volume--sample-volume")).toMatchObject({ value: 20.1, unit: "mL" });
    expect(over.notebook.find((e) => e.tags.includes("measuring-volume--sample-volume"))?.value).toBe("20.1 mL");
    // Five over (0.25 mL) or five short is not on the line.
    expect(stopReason(lab, { extraDrops: 5 })).toMatch(/past the line/);
    expect(stopReason(lab, { extraDrops: -5 })).toMatch(/not reached the line/);
  });

  it("refuses setup values out of bounds or that break a rule, naming the problem", () => {
    expect(() => parseLab3DValues(demo, defaults)).not.toThrow();
    expect(() => parseLab3DValues(demo, { ...defaults, paperMassG: "" })).toThrow(/Enter dry filter paper's mass/);
    expect(() => parseLab3DValues(demo, { ...defaults, sampleVolumeMl: "two" })).toThrow(/must be a number/);
    // The 25 mL cylinder holds the sample (you, 2026-10-10).
    expect(() => parseLab3DValues(demo, { ...defaults, sampleVolumeMl: "26" })).toThrow(/at most 25 mL/);
    expect(() => parseLab3DValues(demo, { ...defaults, sampleVolumeMl: "4" })).toThrow(/at least 5 mL/);
    // At the bounds, everything fits in the receiving flask; the rule stays as a guard, and still names the problem.
    const most = { ...defaults, sampleVolumeMl: "25", reagentVolumeMl: "140", workingPortionMl: "150" };
    expect(() => parseLab3DValues(demo, most)).not.toThrow();
    const smallerFlask = { ...demo, rules: demo.rules.map((rule, i) => (i === 0 ? { ...rule, atMost: 150 } : rule)) };
    expect(() => parseLab3DValues(smallerFlask, most)).toThrow(/250 mL receiving flask/);
    expect(() => parseLab3DValues(demo, { ...defaults, reagentVolumeMl: "50" })).toThrow(/working portion/);
  });

  it("marks the teacher's values as teacher settings through the authored view", async () => {
    const { lab, authored } = await labs3d.loadLab3D(demo, defaults);
    const node = (actionId: string) => lab.process.nodes.find((entry) => entry.actionId === actionId)!.id;
    const entry = (nodeId: string): NotebookEntry => ({ id: "e-1", timestamp: "", nodeId, type: "observation", label: "", value: "", tags: [] });
    expect(notebookProvenance(lab, authored, entry(node("hard-water-precipitation--observe-precipitate")))).toBe("teacher");
    // Compiled, the binding is gone: without the authored view the chip falls back to the bench.
    expect(notebookProvenance(lab, undefined, entry(node("hard-water-precipitation--observe-precipitate")))).toBe("bench");
    // The level step records the line, the teacher's setting, until the student's reading replaces it.
    const level = node("measuring-volume--drops-to-line");
    const reading = node("measuring-volume--read-volume");
    expect(measurementProvenance(lab, authored, "measuring-volume--sample-volume", level)).toBe("teacher");
    expect(measurementProvenance(lab, authored, "measuring-volume--sample-volume", reading)).toBe("entry");
    expect(notebookProvenance(lab, authored, { ...entry(reading), type: "measurement" })).toBe("entry");
    // The paper's mass is read off the balance by the student, not shown as a teacher's value.
    const weigh = lab.actions.find((action) => action.id === "filtration--weigh-paper")!;
    expect(measurementProvenance(lab, authored, String(weigh.parameters.measurementId))).not.toBe("teacher");
    const recordMass = node("filtration--record-paper-mass");
    expect(notebookProvenance(lab, authored, { ...entry(recordMass), type: "measurement" })).toBe("entry");
  });
});

describe("Pack 3a 3D lab: Determine Water Hardness", () => {
  const hardWater = labIndex.find((entry) => entry.id === "hard-water-demo")!;
  const hardWaterDefaults = Object.fromEntries(hardWater.setup.map((field) => [field.id, String(field.defaultValue)]));
  // The player reads the cylinder and the three balance weighings, sets the oven within its range, works out the
  // hardness, and brings the watch glass, the tongs and the scoop itself.
  const hardnessOf = (state: RuntimeState) => state.calculations.find((entry) => entry.id === "hard-water-calculation--hardness-mg-l");

  it("composes the 2D lab's six parts in its order, as twins under its instance ids", () => {
    expect(hardWater.parts.map((part) => part.instanceId)).toEqual(["measuring-volume", "transfer", "hard-water-precipitation", "filtration",
      "drying", "hard-water-calculation"]);
    expect(hardWater.parts.map((part) => part.techniqueId)).toEqual(["measuring-volume-3d", "transfer-3d", "hard-water-precipitation-3d",
      "filtration-3d", "drying-3d", "hard-water-calculation-3d"]);
    expect(hardWaterDefaults).toMatchObject({ paperMassG: "0.553", watchGlassMassG: "30" });
    // Since the answers of 2026-12-15 the precipitate's mass is fixed in the experiment, off the setup page (N2), and
    // since those of 2026-12-24 (item 1) the sample volume too, so the fixed mass always gives the same hardness.
    expect(hardWaterDefaults).not.toHaveProperty("precipitateMassG");
    expect(hardWaterDefaults).not.toHaveProperty("sampleVolumeMl");
    expect(readRepoJson("public/labs/index.json").some((entry: { id: string }) => entry.id === hardWater.id)).toBe(true);
  });

  it("drops Dry and Weigh's noted paper mass, and keeps the hardness step alone", () => {
    const drying = readRepoJson("public/techniques-3d/drying-3d.json") as TechniqueDefinition;
    expect(drying.actions.some((action) => action.id === "note-paper-mass")).toBe(false);
    expect(drying.composition!.configurationSlots.map((slot) => slot.id)).toEqual(["paperMassG", "watchGlassMassG", "firstDryingMinutes",
      "filterPaperMassMeasurementId"]);
    const hardness = readRepoJson("public/techniques-3d/hard-water-calculation-3d.json") as TechniqueDefinition;
    expect(hardness.process.nodes.map((node) => node.actionId)).toEqual(["calculate-hardness"]);
    expect(hardness.composition!.configurationSlots.map((slot) => slot.id)).toEqual(["sampleVolumeMeasurementId", "precipitateMassCalculationId",
      "calculationTolerance"]);
  });

  it("compiles with the defaults, the ids meeting across parts", async () => {
    const { lab, parts } = await labs3d.loadLab3D(hardWater, hardWaterDefaults);
    expect(lab.process.nodes).toHaveLength(59);
    expect(lab.initialState?.equipment).toHaveLength(21);
    expect(equipment3dReadiness(lab.initialState!.equipment.map((item) => item.definitionId)).ready).toBe(true);
    const counts = hardWater.parts.map((_, index) => lab.process.nodes.filter((node) => parts.get(node.id)?.index === index + 1).length);
    expect(counts).toEqual([5, 4, 11, 13, 25, 1]);
    const action = (id: string) => lab.actions.find((entry) => entry.id === id)!;
    expect(action("drying--precipitate-by-difference").parameters.filterPaperMassMeasurementId).toBe("filtration--filter-paper-mass");
    expect(action("hard-water-calculation--calculate-hardness").parameters).toMatchObject({
      calculationId: "hard-water-calculation--hardness-mg-l", sampleVolumeMeasurementId: "measuring-volume--sample-volume",
      precipitateMassCalculationId: "drying--precipitate-mass", tolerance: 0.5, requireStudentValue: true });
    expect(lab.process.nodes.at(-1)!.validation[0]).toMatchObject({ calculationId: "hard-water-calculation--hardness-mg-l" });
    // The balance reads to 0.0001 g from its first weighing, Filtration's paper (decision 9).
    expect(lab.actions.filter((entry) => entry.verb === "weigh").map((entry) => entry.parameters.inputStep)).toEqual([0.0001, 0.0001, 0.0001]);
  });

  it("plays all 59 steps to 375 mg/L with the defaults", async () => {
    const { lab } = await labs3d.loadLab3D(hardWater, hardWaterDefaults);
    const state = completes(lab);
    expect(state.completedNodes).toHaveLength(59);
    expect(state.calculations.find((entry) => entry.id === "drying--precipitate-mass")?.value).toBeCloseTo(0.0075, 6);
    expect(hardnessOf(state)).toMatchObject({ value: 375, passed: true });
    expect(hardnessOf(state)?.expected).toBeCloseTo(375, 6);
  });

  it("refuses a wrong hardness until it is corrected", async () => {
    const { lab } = await labs3d.loadLab3D(hardWater, hardWaterDefaults);
    const last = lab.process.nodes.at(-1)!;
    const hardness = String(last.actionId);
    // 400 mg/L is what the 0.001 g balance gave (30.561 g): it fails, and the step stays open, try after try.
    expect(playLab(lab, { [hardness]: "400" }).stop).toMatchObject({ kind: "loop-limit", nodeId: "hard-water-calculation--calculate-hardness-node" });
    const before = playTo(lab, { nodeId: last.id }, { observe: shelfObserver(lab, lab.id) });
    const submit = (state: RuntimeState, value: string) => {
      const result = attemptStep(lab, state, { answers: { [hardness]: value } });
      expect(result.refusal).toBeUndefined();
      return result.state;
    };
    const wrong = submit(before, "400");
    expect(hardnessOf(wrong)?.passed).toBe(false);
    expect(wrong.completedNodes).not.toContain(last.id);
    const corrected = submit(wrong, "375");
    expect(hardnessOf(corrected)?.passed).toBe(true);
    expect(corrected.completedNodes).toContain(last.id);
    expect(corrected.completedNodes).toHaveLength(59);
  });

  it("carries the teacher's paper and watch glass through to the same hardness", async () => {
    // The precipitate's fixed 0.0075 g in the fixed 20 mL is 375 mg/L, with the paper and the watch glass as the
    // teacher set them (the precipitate's mass is no longer a classroom value since the answers of 2026-12-15, and
    // the sample volume since those of 2026-12-24).
    const values = { ...hardWaterDefaults, paperMassG: "0.912", watchGlassMassG: "31.2" };
    const { lab } = await labs3d.loadLab3D(hardWater, values);
    const state = completes(lab);
    expect(state.completedNodes).toHaveLength(59);
    expect(hardnessOf(state)?.expected).toBeCloseTo(375, 6);
  });
});

describe("Pack 3a 3D lab: Paper Chromatography", () => {
  const chrom = labIndex.find((entry) => entry.id === "paper-chromatography")!;
  const chromDefaults = Object.fromEntries(chrom.setup.map((field) => [field.id, String(field.defaultValue)]));
  /** What the student writes and chooses; the player reads each strip's front and bands off the ruler itself. */
  const written = modelAnswers["paper-chromatography"];
  const rf = (state: RuntimeState, id: string) => state.calculations.find((entry) => entry.id === id);

  it("runs the lab steps around the two trials, water then 2-propanol, with shared tools", () => {
    expect(chrom.parts.map((part) => part.instanceId)).toEqual(["prelab", "plan", "trial-water", "trial-propanol", "analysis", "conclusion"]);
    expect(chrom.parts.map((part) => part.techniqueId)).toEqual([undefined, undefined, "paper-chromatography-water-3d",
      "paper-chromatography-propanol-3d", undefined, undefined]);
    expect(chrom.parts.flatMap((part) => part.nodeIds ?? [])).toHaveLength(17);
    // The 2D lab's fifteen steps keep their ids; Prelab Part I adds two (revision 3).
    const twoD = (readRepoJson("public/labs/paper-chromatography.json") as LabDefinition).actions.map((action) => `${action.id}-node`);
    expect(twoD.filter((id) => !chrom.parts.some((part) => part.nodeIds?.includes(id)))).toEqual([]);
    const source = readRepoJson("public/labs-3d/paper-chromatography.json") as { initialState: { equipment: Array<{ id: string }> };
      techniqueInstances: Array<{ instanceId: string; bindings: { equipment: Record<string, { sourceInstances: Array<{ instanceId: string }> }> } }> };
    const bound = (part: string, role: string) => source.techniqueInstances.find((entry) => entry.instanceId === part)!
      .bindings.equipment[role].sourceInstances.map((entry) => entry.instanceId);
    for (const role of ["spotting-tool", "sample-source", "distance-measuring-instrument", "variable-volume-measuring-device"]) {
      expect(bound("trial-water", role)).toEqual(bound("trial-propanol", role));
    }
    expect(bound("trial-water", "developing-chamber")).toEqual(["water-chamber"]);
    expect(bound("trial-propanol", "developing-chamber")).toEqual(["propanol-chamber"]);
    expect(source.initialState.equipment).toHaveLength(13);
  });

  it("compiles with the defaults: 81 steps, each labelled with its part, the prepared strip on the setup page", async () => {
    const { lab, parts } = await labs3d.loadLab3D(chrom, chromDefaults);
    expect(lab.process.nodes).toHaveLength(81);
    expect(equipment3dReadiness(lab.initialState!.equipment.map((item) => item.definitionId)).ready).toBe(true);
    const counts = chrom.parts.map((_, index) => lab.process.nodes.filter((node) => parts.get(node.id)?.index === index + 1).length);
    expect(counts).toEqual([3, 6, 31, 33, 5, 3]);
    expect(chrom.setup.map((field) => field.id)).not.toContain("solventDepthMm");
    expect(chromDefaults).toMatchObject({ frontMm: "80", waterPurpleOverlapMm: "59", propanolBlueMm: "28" });
    const action = (id: string) => lab.actions.find((entry) => entry.id === id)!;
    // The ruler is laid along each trial's own strip.
    expect(action("trial-water--place-ruler").parameters.alignWithInstanceId).toBe("water-strip");
    expect(action("trial-propanol--place-ruler").parameters.alignWithInstanceId).toBe("propanol-strip");
    // The depth is the one 4 mL gives in the chamber, below the 15 mm baseline.
    expect(action("trial-water--develop").parameters.solventDepthMm).toBe(action("trial-propanol--develop").parameters.solventDepthMm);
    expect(Number(action("trial-water--develop").parameters.solventDepthMm)).toBeGreaterThan(0);
    expect(Number(action("trial-water--develop").parameters.solventDepthMm)).toBeLessThan(15);
    expect(lab.process.nodes.filter((node) => `${node.title} ${node.description ?? ""}`.includes("{{"))).toEqual([]);
    expect(fetched.some((path) => path.startsWith("labs/"))).toBe(false);
  });

  it("plays all 81 steps with the defaults, each Rf from the student's readings", async () => {
    const { lab } = await labs3d.loadLab3D(chrom, chromDefaults);
    const state = completes(lab, written);
    expect(state.completedNodes).toHaveLength(81);
    // Without the written answers the player stops at the first one, as a student would: the step card does not
    // record a required answer left empty, although the runtime would take it and write the prompt in its place.
    const unwritten = playLab(lab);
    expect(unwritten.stop).toMatchObject({ kind: "needs-answer", nodeId: "prelab-questions-node", actionId: "prelab-questions" });
    expect(unwritten.state.notebook.some((entry) => entry.tags.includes("prelab-questions-recorded"))).toBe(false);
    expect(rf(state, "trial-water--water-rf-purple-overlap")).toMatchObject({ passed: true });
    expect(rf(state, "trial-water--water-rf-purple-overlap")?.value).toBeCloseTo(0.7375, 4);
    expect(rf(state, "trial-propanol--propanol-rf-red")?.value).toBeCloseTo(0.6125, 4);
    expect(contents(state, "sink-waste-1")?.volumeMl).toBeGreaterThan(0);
    expect(contents(state, "organic-waste-1")?.volumeMl).toBeGreaterThan(0);
  });

  it("carries the teacher's prepared strip into the run: the stop distance, the bands, each Rf", async () => {
    const values = { ...chromDefaults, frontMm: "70", waterPurpleOverlapMm: "50", waterYellowMm: "61", propanolBlueMm: "21",
      propanolRedMm: "42", propanolYellowMm: "63", solventVolumeMl: "5" };
    const { lab } = await labs3d.loadLab3D(chrom, values);
    expect(lab.actions.filter((action) => action.verb === "developChromatogram").map((action) => action.parameters.stopCondition))
      .toEqual(["front-mm:70", "front-mm:70"]);
    expect(lab.chromatographyModels?.find((model) => model.id === "water-food-dyes-paper")?.bands.map((band) => band.expectedRf))
      .toEqual([0.7143, 0.8714]);
    // The practice's 80 mm no longer passes; the teacher's 70, which the player reads off the ruler, does.
    expect(playLab(lab, { ...written, "trial-water--read-front": "80" }).stop?.kind).toBe("refused");
    const state = completes(lab, written);
    expect(state.completedNodes).toHaveLength(81);
    expect(rf(state, "trial-propanol--propanol-rf-blue")?.value).toBeCloseTo(0.3, 4);
    // 5 mL stands higher up the strip than 4 mL.
    const { lab: four } = await labs3d.loadLab3D(chrom, chromDefaults);
    const depth = (definition: LabDefinition) => Number(definition.actions.find((action) => action.id === "trial-water--develop")!.parameters.solventDepthMm);
    expect(depth(lab)).toBeGreaterThan(depth(four));
  });

  it("names each trial's own strip and chamber, which the beacon and the framing follow (2026-10-11)", async () => {
    const { lab } = await labs3d.loadLab3D(chrom, chromDefaults);
    const state = createRuntimeState(lab);
    const flowOf = (id: string) => {
      const action = lab.actions.find((entry) => entry.id === id)!;
      return stepFlow({ state, node: lab.process.nodes.find((node) => node.actionId === id)!, action,
        interaction: resolveActionInteraction(action), inputValue: "", showGuidance: true });
    };
    expect(flowOf("trial-propanol--draw-baseline").source).toMatchObject({ definitionId: "chromatography-paper", instanceId: "propanol-strip" });
    expect(flowOf("trial-propanol--spot-1").target).toMatchObject({ definitionId: "chromatography-paper", instanceId: "propanol-strip" });
    expect(flowOf("trial-propanol--hang-strip")).toMatchObject({ source: { instanceId: "propanol-strip" }, target: { instanceId: "propanol-chamber" } });
    expect(flowOf("trial-propanol--remove-strip").source.instanceId).toBe("propanol-strip");
    expect(flowOf("trial-propanol--read-front").source.instanceId).toBe("propanol-strip");
    expect(flowOf("trial-water--close-chamber").target.instanceId).toBe("water-chamber");
    expect(flowOf("trial-propanol--close-chamber").target.instanceId).toBe("propanol-chamber");
    // The student's own choice wins.
    expect(stepFlow({ state, node: lab.process.nodes[0], action: lab.actions.find((entry) => entry.id === "trial-propanol--spot-1"),
      interaction: resolveActionInteraction(lab.actions.find((entry) => entry.id === "trial-propanol--spot-1")!), inputValue: "",
      selectedTarget: "water-strip", showGuidance: true }).target.instanceId).toBe("water-strip");
  });

  it("refuses a band at or past the front, a front too near the strip's top, and more dye than the capillary holds", () => {
    expect(() => parseLab3DValues(chrom, { ...chromDefaults, propanolYellowMm: "80" })).toThrow(/below the solvent front/);
    expect(() => parseLab3DValues(chrom, { ...chromDefaults, frontMm: "85", baselineHeightMm: "20" })).toThrow(/top of the 110 mm strip/);
    expect(() => parseLab3DValues(chrom, { ...chromDefaults, spotVolumeMl: "0.02", spotterLoadVolumeMl: "0.03" })).toThrow(/three touches/);
    // The 1 mm tube holds 0.059 mL.
    expect(() => parseLab3DValues(chrom, { ...chromDefaults, spotterLoadVolumeMl: "0.06" })).toThrow();
    expect(parseLab3DValues(chrom, { ...chromDefaults, spotterLoadVolumeMl: "0.05" }).spotterLoadVolumeMl).toBe(0.05);
  });
});
