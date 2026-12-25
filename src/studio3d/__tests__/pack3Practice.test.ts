import { afterEach, describe, expect, it } from "vitest";
import { assessBundledTechniqueCatalogPolicy } from "../../data/bundledCatalogPolicyBoundary";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import { resolveActionInteraction } from "../../domain/interactions";
import type { RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { equipmentById } from "../../equipment/catalog";
import { resolveLiquidStyle } from "../../equipment/liquidRendering";
import { runtimeToScene, type SceneItem } from "../adapters/runtimeToScene";
import { attemptStep, autoPlay } from "../check/autoPlay";
import { stepFlow } from "../player/stepRules";
import { solventDepthAboveStripMm, withDerived3D } from "../prepared3d";
import { EXPERIMENT_IN_PLACE_REASON, HELD_FROM_3D, PLAYED_AS_EXPERIMENT_3D, STANDS_IN_3D } from "../standIns";
import { describeTechnique } from "../studio/techniqueCatalog";
import { shelfObserver } from "./shelfLayout";
import { releaseBundledFiles, useBundledFiles } from "./support/bundledFiles";
import { readRepoJson } from "./support/publicFiles";

/**
 * Pack 3's 3D practice versions (decided 2026-10-10, PACK3_ATOMIZATION.md), on `pack2Practice.test.ts`'s pattern: each
 * is listed only in the 3D practice list with `pack: 3`, validates and passes the catalogue policy, and plays to
 * completion through the process control.
 */
const listed = readRepoJson("public/techniques-3d/index.json") as Array<{ id: string; file: string; basedOn: string; pack: number }>;
const practiceIndex = listed.filter((entry) => entry.pack === 3);
const catalogue = readRepoJson("public/techniques/index.json") as Array<{ id: string }>;

/**
 * Each practice version's setup, and the student's written answers. The automatic player reads the ruler off the
 * developed strip and works out the hardness itself (S02). The water trial's bands overlap, so its quality is given
 * as the student would record it; the player's first choice would be "Resolved", which the step does not grade.
 * Beer's Law Calibration (Emil's answers of 2026-12-15, item 3) plays on its own defaults, and the student notes how
 * each cuvette is held.
 */
const PLAYS: Record<string, { config: Record<string, string>; answers?: Record<string, string> }> = {
  "paper-chromatography-practice": {
    config: {},
    answers: { "identify-bands": "Purple overlap, then yellow", "record-quality": "Overlapping" },
  },
  "hard-water-calculation-practice": {
    config: { sampleVolumeMl: "20", watchGlassMassG: "30", paperMassG: "0.553", combinedMassG: "30.5605", calculationTolerance: "0.5" },
  },
  "beers-law-calibration-practice": {
    config: {},
    answers: {
      "blank-optical-faces": "Held by the frosted faces; the clear faces wiped and kept in the light path.",
      "standard-optical-faces": "Held by the frosted faces; the clear faces wiped and kept in the light path.",
    },
  },
};

type Play = (typeof PLAYS)[string];

/** A practice version, or a twin by its id (Paper Chromatography's 2-propanol trial has no practice version). */
const load = (id: string, play: Play = PLAYS[id]): TechniqueDefinition =>
  applyTechniqueConfiguration(readRepoJson(`public/techniques-3d/${practiceIndex.find((entry) => entry.id === id)?.file ?? `${id}.json`}`) as TechniqueDefinition,
    play.config);

/** Plays the technique up to (not including) the step of `stopBefore`, or to its end, checking the 3D shelf at every step. */
const playTo = (id: string, stopBefore?: string, play: Play = PLAYS[id]): { technique: TechniqueDefinition; state: RuntimeState } => {
  const technique = load(id, play);
  const result = autoPlay(technique, { answers: play.answers, untilActionId: stopBefore, observe: shelfObserver(technique, id) });
  expect(result.stop, id).toBeUndefined();
  return { technique, state: result.state };
};

describe("Pack 3 3D practice versions", () => {
  it("lists Pack 3's practice versions after Pack 2's, none of them in the 2D catalogue", () => {
    expect(practiceIndex.map((entry) => entry.id)).toEqual(Object.keys(PLAYS));
    expect(listed.findIndex((entry) => entry.pack === 3)).toBeGreaterThan(listed.map((entry) => entry.pack).lastIndexOf(2));
    for (const entry of practiceIndex) {
      expect(catalogue.some((technique) => technique.id === entry.id)).toBe(false);
      expect(catalogue.some((technique) => technique.id === entry.basedOn)).toBe(true);
    }
  });

  it.each(Object.keys(PLAYS))("%s validates and passes the catalogue policy", async (id) => {
    const raw = readRepoJson(`public/techniques-3d/${id}.json`);
    expect(validateTechniqueDefinition(raw).errors ?? []).toEqual([]);
    await expect(assessBundledTechniqueCatalogPolicy("public-bundle", `public/techniques-3d/${id}.json`, raw)).resolves.toBeDefined();
    expect(validateTechniqueDefinition(load(id)).ok).toBe(true);
  });

  it.each(Object.keys(PLAYS))("%s plays to completion", (id) => {
    const { technique, state } = playTo(id);
    expect(state.completedNodes).toHaveLength(technique.process.nodes.length);
  });
});

describe("Beer's Law Calibration, the 3D version standing in for the 2D technique", () => {
  const id = "beers-law-calibration-practice";

  it("stands in for the 2D technique the stand-in table names, which the Studio marks not in 3D, as it does the one played as an experiment", () => {
    for (const [original, standIn] of Object.entries(STANDS_IN_3D)) {
      expect(listed.find((entry) => entry.id === standIn)?.basedOn).toBe(original);
    }
    // Titration Curve Analysis plays as a 3D experiment of its own since 2026-12-25; none is held back now.
    const experiments = readRepoJson("public/labs-3d/index.json") as Array<{ id: string }>;
    expect(PLAYED_AS_EXPERIMENT_3D).toEqual({ "titration-curve-analysis": "titration-curve-analysis-3d" });
    for (const experiment of Object.values(PLAYED_AS_EXPERIMENT_3D)) expect(experiments.map((entry) => entry.id)).toContain(experiment);
    expect(HELD_FROM_3D).toEqual({});
    for (const original of [...Object.keys(STANDS_IN_3D), ...Object.keys(PLAYED_AS_EXPERIMENT_3D), ...Object.keys(HELD_FROM_3D)]) {
      const technique = readRepoJson(`public/techniques/${original}.json`) as TechniqueDefinition;
      expect(describeTechnique(technique)).toMatchObject({ status: "no3d", notIn3D: expect.any(String) });
    }
    expect(describeTechnique(readRepoJson("public/techniques/titration-curve-analysis.json") as TechniqueDefinition).notIn3D).toBe(EXPERIMENT_IN_PLACE_REASON);
    expect(describeTechnique(load(id)).status).toBe("ready");
  });

  describe("on the 3D route", () => {
    afterEach(releaseBundledFiles);

    it("opens the 3D version for the 2D id, and refuses the technique played as an experiment, without reading either 2D file", async () => {
      const { fetched } = await useBundledFiles();
      const practice = await import("../practice");
      expect((await practice.load3DTechnique("beers-law-calibration")).id).toBe(id);
      expect(await practice.practiceSummary("beers-law-calibration")).toMatchObject({ id, pack: 3, basedOn: "beers-law-calibration" });
      expect(await practice.fallback2DTechniqueId("beers-law-calibration")).toBe("beers-law-calibration");
      await expect(practice.load3DTechnique("titration-curve-analysis")).rejects.toThrow("#/3d/play/titration-curve-analysis-3d");
      expect(fetched.filter((path) => !path.startsWith("techniques-3d/"))).toEqual([]);
    });
  });

  it("dilutes 4 mL of stock to 10 mL, reads the teacher's 77 %T at 630 nm, and works out the absorbance", () => {
    const { state } = playTo(id);
    expect(Object.fromEntries(state.measurements.map((entry) => [entry.id, entry.value]))).toMatchObject({
      "stock-volume": 4, "water-volume": 6, "final-volume": 10, wavelength: 630, "percent-transmittance": 77 });
    // A = -log10(T) = -log10(0.77) = 0.1135.
    expect(state.calculations.find((entry) => entry.id === "absorbance")).toMatchObject({ passed: true });
    expect(state.calculations.find((entry) => entry.id === "absorbance")?.value).toBeCloseTo(0.1135, 4);
  });
});

describe("Calculate Hardness", () => {
  const id = "hard-water-calculation-practice";

  it("is six steps: four noted values, the mass by difference, and the student's hardness", () => {
    const technique = load(id);
    expect(technique.process.nodes.map((node) => node.actionId)).toEqual(["note-sample-volume", "note-watch-glass-mass", "note-paper-mass",
      "note-combined-mass", "precipitate-by-difference", "calculate-hardness"]);
    const hardness = technique.actions.find((action) => action.id === "calculate-hardness")!;
    expect(hardness.parameters).toMatchObject({ calculationId: "hardness-mg-l", template: "hardnessMgLAsCaCO3", requireStudentValue: true,
      sampleVolumeMeasurementId: "sample-volume", precipitateMassCalculationId: "precipitate-mass", tolerance: 0.5 });
    expect(technique.successCriteria).toEqual([expect.objectContaining({ type: "calculationWithinTolerance", calculationId: "hardness-mg-l" })]);
  });

  it("asks the teacher only for the classroom values, never the record names", () => {
    const raw = readRepoJson(`public/techniques-3d/${id}.json`) as TechniqueDefinition;
    const technique = applyTechniqueConfiguration(raw, {});
    expect(technique.actions.find((action) => action.id === "calculate-hardness")!.parameters.precipitateMassCalculationId).toBe("precipitate-mass");
  });

  it("works out 375 mg/L from 0.0075 g in 20 mL", () => {
    const { state } = playTo(id);
    expect(state.calculations.find((entry) => entry.id === "precipitate-mass")?.value).toBeCloseTo(0.0075, 6);
    expect(state.calculations.find((entry) => entry.id === "hardness-mg-l")).toMatchObject({ value: 375, passed: true, unit: "mg/L as CaCO3" });
  });

  it("requires the student's hardness, refuses one off by more than 0.5 mg/L, and takes the corrected one", () => {
    const played = playTo(id, "calculate-hardness");
    expect(attemptStep(played.technique, played.state, { answers: { "calculate-hardness": "" } }).refusal).toBeDefined();
    const wrong = attemptStep(played.technique, played.state, { answers: { "calculate-hardness": "375.6" } }).state;
    expect(wrong.calculations.find((entry) => entry.id === "hardness-mg-l")?.passed).toBe(false);
    expect(wrong.completedNodes).toHaveLength(5);
    const corrected = attemptStep(played.technique, wrong, { answers: { "calculate-hardness": "375.4" } }).state;
    expect(corrected.calculations.find((entry) => entry.id === "hardness-mg-l")?.passed).toBe(true);
    expect(corrected.completedNodes).toHaveLength(6);
  });

  it("follows the teacher's values: 0.0150 g in 25 mL is 600 mg/L", () => {
    const play = { config: { ...PLAYS[id].config, sampleVolumeMl: "25", combinedMassG: "30.5680" } };
    const { state } = playTo(id, undefined, play);
    expect(state.calculations.find((entry) => entry.id === "hardness-mg-l")?.expected).toBeCloseTo(600, 6);
  });
});

describe("Paper Chromatography", () => {
  const id = "paper-chromatography-practice";
  // The player reads the ruler and picks the first quality, "Resolved", which is what the propanol bands are.
  const propanol: Play = { config: {}, answers: { "identify-bands": "Blue, red, yellow" } };
  const steps = (technique: TechniqueDefinition) => technique.process.nodes.map((node) => node.actionId);
  const shared = ["place-chamber", "label-chamber", "measure-solvent", "charge-chamber", "place-paper", "draw-baseline", "load-capillary",
    "spot-1", "dry-spot-1", "spot-2", "dry-spot-2", "spot-3", "dry-spot-3", "hang-strip", "close-chamber", "develop", "open-chamber",
    "remove-strip", "mark-front", "dry-strip", "identify-bands", "place-ruler", "read-front", "record-front"];

  it("is 31 steps for water and 33 for 2-propanol: place then label, spotting as six, the lid and the hook as two", () => {
    expect(steps(load(id))).toEqual([...shared, "read-purple-overlap", "record-purple-overlap", "read-yellow", "record-yellow",
      "calculate-rf", "record-quality", "dispose-solvent"]);
    expect(steps(load("paper-chromatography-propanol-3d", propanol))).toEqual([...shared, "read-blue", "record-blue", "read-red", "record-red",
      "read-yellow", "record-yellow", "calculate-rf", "record-quality", "dispose-solvent"]);
    expect(steps(load("paper-chromatography-water-3d", PLAYS[id]))).toEqual(steps(load(id)));
  });

  it("adds no bench operation, and the new tape-label atom is used by no 2D technique", () => {
    for (const technique of [load(id), load("paper-chromatography-propanol-3d", propanol)]) {
      expect(technique.actions.filter((action) => action.parameters.benchOperation !== undefined)).toEqual([]);
      expect(technique.actions.find((action) => action.id === "label-chamber")!.atomId).toBe("atom.observe.label-developing-chamber");
    }
    for (const entry of catalogue) {
      expect(JSON.stringify(readRepoJson(`public/techniques/${entry.id}.json`))).not.toContain("atom.observe.label-developing-chamber");
    }
  });

  it("works each Rf from the student's recorded readings", () => {
    const { state } = playTo(id);
    expect(state.calculations.find((entry) => entry.id === "water-rf-purple-overlap")).toMatchObject({ passed: true });
    expect(state.calculations.find((entry) => entry.id === "water-rf-purple-overlap")?.value).toBeCloseTo(0.7375, 4);
    expect(state.calculations.find((entry) => entry.id === "water-rf-yellow")?.value).toBeCloseTo(0.825, 4);
  });

  it("plays the 2-propanol trial to completion, three bands into the organic waste", () => {
    const { technique, state } = playTo("paper-chromatography-propanol-3d", undefined, propanol);
    expect(state.completedNodes).toHaveLength(33);
    expect(state.calculations.find((entry) => entry.id === "propanol-rf-blue")?.value).toBeCloseTo(0.35, 4);
    expect(technique.actions.find((action) => action.id === "dispose-solvent")!.parameters).toMatchObject({ targetInstanceId: "organic-waste-1",
      wasteStream: "organic" });
  });

  it("asks for the student's reading and does not pass one more than half a millimetre off", () => {
    const played = playTo(id, "read-front");
    expect(attemptStep(played.technique, played.state, { answers: { "read-front": "" } }).refusal).toBeDefined();
    const off = attemptStep(played.technique, played.state, { answers: { "read-front": "82" } }).state;
    expect(off.completedNodes).not.toContain("read-front-node");
    const right = attemptStep(played.technique, played.state, { answers: { "read-front": "80" } }).state;
    expect(right.completedNodes).toContain("read-front-node");
  });

  it("lets the step card perform each pencil, drying, lid and development step", () => {
    const technique = load(id);
    const actionOf = (node: { actionId?: string }) => technique.actions.find((candidate) => candidate.id === node.actionId)!;
    const typed = (action: (typeof technique.actions)[number]) =>
      action.parameters.chromatographyOperation ?? action.parameters.chamberOperation ?? (action.verb === "developChromatogram" ? "develop" : undefined);
    // Each typed step is checked as the player reaches it, before its first try.
    const checked: string[] = [];
    const played = autoPlay(technique, {
      answers: PLAYS[id].answers,
      observe: (state) => {
        const node = technique.process.nodes.find((candidate) => candidate.id === state.currentNodeId);
        if (!node || state.completedNodes.includes(node.id) || !typed(actionOf(node))) return;
        const flow = stepFlow({ state, node, action: actionOf(node), interaction: resolveActionInteraction(actionOf(node)), inputValue: "", showGuidance: false });
        expect(flow.canRecordObservation || flow.canRecord, node.id).toBe(true);
        checked.push(node.id);
      },
    });
    expect(played.stop).toBeUndefined();
    expect(checked).toEqual(technique.process.nodes.filter((node) => typed(actionOf(node))).map((node) => node.id));
    expect(played.state.completedNodes).toHaveLength(31);
  });

  it("lays the ruler beside the flat strip, its zero level with the baseline", () => {
    const { technique, state } = playTo(id, "read-front");
    const bench = runtimeToScene(state, technique).bench;
    const point = (instanceId: string) => {
      const placement = bench.find((item) => item.instanceId === instanceId)!.placement;
      if (placement.kind !== "bench") throw new Error(`${instanceId} is not on the bench`);
      return placement.point;
    };
    const paper = point("paper-1");
    const ruler = point("ruler-1");
    // The strip's lower edge is 55 mm before its centre; the ruler's zero is 76 mm before, and 14 mm left of, its own.
    expect(ruler.yMm - 76).toBeCloseTo(paper.yMm - 55 + 15, 6);
    expect(ruler.xMm - 14).toBeCloseTo(paper.xMm + 7.5 + 0.6, 6);
  });

  it("lays the strip on a white tile (scenery), left where the strip lay while it hangs in the chamber (2026-10-11)", () => {
    const scene = (stop: string) => {
      const { technique, state } = playTo(id, stop);
      return runtimeToScene(state, technique).bench;
    };
    const item = (bench: SceneItem[], instanceId: string) => bench.find((candidate) => candidate.instanceId === instanceId);
    const benchPoint = (found: SceneItem | undefined) => {
      if (found?.placement.kind !== "bench") throw new Error("the strip is not lying on the bench");
      return found.placement.point;
    };
    // In the tray, no tile.
    expect(item(scene("place-paper"), "paper-1")).toBeUndefined();
    const flat = item(scene("draw-baseline"), "paper-1");
    const lay = benchPoint(flat);
    expect(flat?.benchScenery).toMatchObject({ sceneryId: "white-tile", point: lay });
    expect(flat?.restOnMm).toBe(6);
    // Hung in the chamber, the strip is off the tile; the tile stays.
    const hung = item(scene("close-chamber"), "paper-1");
    expect(hung?.placement.kind).toBe("seated");
    expect(hung?.benchScenery?.point).toEqual(lay);
    expect(hung?.restOnMm).toBeUndefined();
    // Back on the bench, it lies on the same tile, and the ruler laid beside it lies on the tile too.
    const back = scene("read-front");
    expect(benchPoint(item(back, "paper-1"))).toEqual(lay);
    expect(item(back, "paper-1")?.benchScenery?.point).toEqual(lay);
    expect(item(back, "ruler-1")?.restOnMm).toBe(6);
    expect(item(back, "ruler-1")?.benchScenery).toBeUndefined();
  });

  it("draws the spot in the dye mixture's own colour, from the one liquid palette (G-9)", () => {
    const { technique, state } = playTo(id, "dry-spot-1");
    const strip = runtimeToScene(state, technique).bench.find((item) => item.instanceId === "paper-1")!.strip!;
    const vial = state.equipmentInstances.find((instance) => instance.id === "dye-vial-1")!;
    expect(strip.spots).toBe(1);
    expect(strip.spotColor).toBe(resolveLiquidStyle(vial.contents, equipmentById.get(vial.definitionId)).fill);
  });

  it("works the solvent's depth out from its volume, and refuses values the strip or the capillary cannot take", () => {
    const technique = readRepoJson("public/techniques-3d/paper-chromatography-practice.json") as TechniqueDefinition;
    const values = { solventVolumeMl: "4", baselineHeightMm: "15", spotterLoadVolumeMl: "0.03", spotVolumeMl: "0.005" };
    const depth = Number(withDerived3D(technique, values).solventDepthMm);
    expect(depth).toBe(solventDepthAboveStripMm(4, "chromatography-chamber"));
    expect(depth).toBeGreaterThan(0);
    expect(depth).toBeLessThan(15);
    expect(() => withDerived3D(technique, { ...values, solventVolumeMl: "20" })).toThrow(/over its 15 mm baseline/);
    // Three touches of 0.02 mL need more than the 0.03 mL drawn up; 0.07 mL is more than the tube holds.
    expect(() => withDerived3D(technique, { ...values, spotVolumeMl: "0.02" })).toThrow(/3 touches of 0.02 mL need 0.06 mL/);
    expect(() => withDerived3D(technique, { ...values, spotterLoadVolumeMl: "0.07" })).toThrow(/holds 0.059 mL/);
  });
});
