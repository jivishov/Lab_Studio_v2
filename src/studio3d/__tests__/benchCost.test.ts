import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { EquipmentInstance, LabDefinition } from "../../domain/types";
import { createRuntimeState } from "../../runtime/createRuntime";
import { glbCost, modelCosts, modelCostsText, OUTPUT, switchedCost } from "../../../scripts/practice3d/modelCosts.mjs";
import { HEAVY_BENCH, SHIPPED_HEAVIEST, SLOW_BENCH } from "../check/benchBudget";
import { ALLOWANCE, benchCost, modelCost, type BenchCost } from "../check/benchCost";
import { checkExperiment, heavyBenchFinding } from "../check/checkExperiment";
import { buildShippedExperiment } from "../check/shipped";
import type { BuiltExperiment } from "../experiment/build";
import type { ExperimentDocument } from "../experiment/document";
import { equipment3dEntry, equipment3dRegistry } from "../equipment3d/readiness";
import { hiddenParts } from "../equipment3d/switchedParts";
import { checkItems, runCards, runVerdict } from "../studio/experiment/experimentFlowModel";
import { modelAnswers } from "./support/modelAnswers";

/**
 * Stage S18 of the composable 3D plan (2026-11-21): what each model costs to draw, what a starting bench adds up to,
 * the provisional lines, and the "heavy-bench" warning. Counts are arithmetic on files; nothing here measures time.
 */
const read = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const built = async (id: string): Promise<BuiltExperiment> => {
  const result = await buildShippedExperiment(read, id);
  if (!result.ok) throw new Error(`${id} did not build`);
  return result.built;
};

/** A GLB with the given JSON chunk and no binary data: enough for the header reader. */
const glb = (json: object): Uint8Array => {
  let text = JSON.stringify(json);
  while (text.length % 4) text += " ";
  const body = new TextEncoder().encode(text);
  const bytes = new Uint8Array(20 + body.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, bytes.length, true);
  view.setUint32(12, body.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.set(body, 20);
  return bytes;
};

/** The starting bench's counts today, per shipped experiment. Changes only when a model or a starting bench does. */
const SHIPPED: Record<string, { triangles: number; draws: number; items: number }> = {
  "intro-filtration-demo": { triangles: 113_896, draws: 94, items: 14 },
  "hard-water-demo": { triangles: 138_722, draws: 150, items: 20 },
  "paper-chromatography": { triangles: 103_767, draws: 81, items: 13 },
  "determine-sulfate-in-water": { triangles: 147_960, draws: 146, items: 20 },
};

/** `count` copies of an instance on the bench, each with its own id. */
const copies = (instance: EquipmentInstance, count: number): EquipmentInstance[] =>
  Array.from({ length: count }, (_, k) => ({ ...structuredClone(instance), id: `${instance.id}-copy-${k + 1}`, label: `${instance.label} ${k + 1}`, location: "workbench" }));

/** The lab with extra items on its starting bench. */
const withExtra = (lab: LabDefinition, extra: EquipmentInstance[]): LabDefinition => ({
  ...lab,
  initialState: { ...lab.initialState!, equipment: [...lab.initialState!.equipment, ...extra] },
});

const cost = (over: Partial<BenchCost>): BenchCost => ({
  triangles: 100_000,
  draws: 100,
  items: 12,
  heaviest: [
    { definitionId: "distilled-water-bottle", name: "distilled water bottle", copies: 12, triangles: 240_000, draws: 120 },
    { definitionId: "analytical-balance", name: "analytical balance", copies: 1, triangles: 8_681, draws: 30 },
    { definitionId: "drying-oven", name: "drying oven", copies: 1, triangles: 6_512, draws: 33 },
    { definitionId: "stirring-rod", name: "stirring rod", copies: 1, triangles: 868, draws: 3 },
  ],
  uncounted: [],
  ...over,
});

describe("What each 3D model costs to draw", () => {
  it("has a line for every model the registry names, and the generated file is current", () => {
    for (const entry of equipment3dRegistry.entries) {
      expect(modelCost(entry), entry.definitionId).toBeDefined();
      // Every part the entry switches on and off has its own cost, so the bench can leave out the hidden ones.
      const switched = new Set([...(entry.stateObjects ?? []).flatMap((group) => Object.values(group.objects).flat()), ...Object.values(entry.forms ?? {}).flat()]);
      expect(Object.keys(modelCost(entry)?.switched ?? {}).sort(), entry.definitionId).toEqual([...switched].sort());
    }
    expect(readFileSync(OUTPUT, "utf8")).toBe(modelCostsText());
  });

  it("reads the triangles Blender counted, except where compression trims a few", () => {
    const trimmed: string[] = [];
    for (const model of modelCosts()) {
      const meta = JSON.parse(readFileSync(join(process.cwd(), "public", "assets", "equipment-3d", "v1", `${model.id}.meta.json`), "utf8"));
      if (model.triangles === meta.build.triangles) continue;
      trimmed.push(model.id);
      expect(model.triangles).toBeLessThan(meta.build.triangles);
      expect(model.triangles / meta.build.triangles).toBeGreaterThan(0.97);
    }
    // gltfpack, which compresses each model after Blender, drops triangles its rounding makes flat.
    expect(trimmed).toEqual(["scoopula", "spectrophotometer"]);
  });

  it("counts each part each node draws, so a mesh two nodes use counts twice, and costs a switched part", () => {
    const counted = glbCost(glb({
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: "Holder", children: [1, 2] }, { name: "Left", mesh: 0 }, { name: "Right", mesh: 0 }],
      meshes: [{ primitives: [
        { attributes: { POSITION: 0 }, indices: 1, material: 0 },
        { attributes: { POSITION: 2 }, mode: 5, material: 1 },
      ] }],
      accessors: [{ count: 20 }, { count: 30 }, { count: 10 }],
      materials: [{ name: "Glass" }, { name: "Print" }],
      textures: [{ source: 0 }],
    }));
    // Each node: 30 indices make 10 triangles; a strip of 10 vertices makes 8.
    expect(counted).toMatchObject({ triangles: 36, draws: 4, vertices: 60, materials: 2, textures: 1 });
    expect(counted.parts.map((part) => `${part.node} ${part.material}`))
      .toEqual(["Left Glass", "Left Print", "Right Glass", "Right Print"]);
    expect(counted.parts.map((part) => part.within.join(" > "))).toEqual(["Holder > Left", "Holder > Left", "Holder > Right", "Holder > Right"]);
    // A switched part costs what is drawn at or below it; one inside another, or one the model lacks, stops the script.
    expect(switchedCost(counted.parts, ["Left", "Right"], "holder.glb"))
      .toEqual({ Left: { triangles: 18, draws: 2 }, Right: { triangles: 18, draws: 2 } });
    expect(() => switchedCost(counted.parts, ["Holder", "Left"], "holder.glb")).toThrow(/"Left" sits inside "Holder"/);
    expect(() => switchedCost(counted.parts, ["Lid"], "holder.glb")).toThrow(/switches "Lid", which the model does not draw/);
  });
});

describe("A starting bench's cost", () => {
  it("counts the shipped experiments as they start, every model known, all under the warning line", async () => {
    for (const [id, expected] of Object.entries(SHIPPED)) {
      const counted = benchCost((await built(id)).lab);
      expect({ triangles: counted.triangles, draws: counted.draws, items: counted.items }, id).toEqual(expected);
      expect(counted.uncounted, id).toEqual([]);
      expect(counted.triangles, id).toBeLessThanOrEqual(HEAVY_BENCH.triangles);
      expect(counted.draws, id).toBeLessThanOrEqual(HEAVY_BENCH.draws);
    }
  }, 120_000);

  it("keeps the yardstick in benchBudget.ts true: the heaviest shipped bench by each count", () => {
    const by = (key: "triangles" | "draws") => Object.entries(SHIPPED).sort(([, a], [, b]) => b[key] - a[key])[0];
    const [triangleId, triangles] = by("triangles");
    const [drawId, draws] = by("draws");
    expect(SHIPPED_HEAVIEST).toEqual({
      triangles: { experiment: triangleId, count: triangles.triangles },
      draws: { experiment: drawId, count: draws.draws },
    });
    expect(HEAVY_BENCH).toEqual({ multiple: 2, triangles: 2 * triangles.triangles, draws: 2 * draws.draws });
    expect(SLOW_BENCH).toEqual({ multiple: 4, triangles: 4 * triangles.triangles, draws: 4 * draws.draws });
  });

  it("counts every copy in full, and a liquid by its allowance", async () => {
    const { lab } = await built("determine-sulfate-in-water");
    const before = benchCost(lab);
    const beaker = lab.initialState!.equipment.find((instance) => instance.definitionId === "beaker-250ml")!;
    const empty = { ...structuredClone(beaker), contents: { ...structuredClone(beaker.contents), kind: "empty" as const, volumeMl: 0, label: "empty" } };
    const model = modelCost(equipment3dEntry("beaker-250ml")!)!;

    const three = benchCost(withExtra(lab, copies(empty, 3)));
    expect(three.triangles - before.triangles).toBe(3 * model.triangles);
    expect(three.draws - before.draws).toBe(3 * model.draws);
    expect(three.items).toBe(before.items + 3);
    expect(three.heaviest.find((kind) => kind.definitionId === "beaker-250ml")?.copies).toBe(4);

    const full = { ...structuredClone(empty), contents: { ...structuredClone(beaker.contents), kind: "liquid" as const, label: "Water", volumeMl: 100, visualState: "clear-liquid" as const } };
    const wet = benchCost(withExtra(lab, copies(full, 1)));
    const dry = benchCost(withExtra(lab, copies(empty, 1)));
    const steps = equipment3dEntry("beaker-250ml")!.fill!.innerProfileMm!.length + 2;
    expect(wet.triangles - dry.triangles).toBe(2 * ALLOWANCE.liquidSegments * steps + ALLOWANCE.meniscusRing.triangles);
    expect(wet.draws - dry.draws).toBe(1 + ALLOWANCE.meniscusRing.draws);
  }, 120_000);

  it("starts from the state it is given, and a state with nothing drawn costs nothing", async () => {
    const { lab } = await built("paper-chromatography");
    const state = createRuntimeState(lab);
    expect(benchCost(lab, state)).toEqual(benchCost(lab));
    const stored = { ...state, equipmentInstances: state.equipmentInstances.map((instance) => ({ ...instance, location: "storage" as const })) };
    expect(benchCost(lab, stored)).toMatchObject({ triangles: 0, draws: 0, items: 0, heaviest: [] });
  }, 120_000);
});

describe("Parts a model switches on and off", () => {
  it("hides each part a state or a form names but does not show, with the bench's fallbacks", () => {
    const burner = equipment3dEntry("bunsen-burner")!;
    const ports = ["Burner_collar_port_0", "Burner_collar_port_1"];
    // Off, with its collar nearly closed: both groups' defaults.
    expect(hiddenParts(burner, undefined, undefined))
      .toEqual([...ports, "Flame_blue_inner", "Flame_blue_outer", "Flame_gentle_inner", "Flame_gentle_outer", "Flame_yellow"]);
    expect(hiddenParts(burner, { flame: "blue", heat: "gentle", collar: "open" }, undefined))
      .toEqual(["Flame_blue_inner", "Flame_blue_outer", "Flame_yellow"]);
    // "blue/strong" is not listed, so the flame's value alone picks the parts.
    expect(hiddenParts(burner, { flame: "blue", heat: "strong" }, undefined))
      .toEqual([...ports, "Flame_gentle_inner", "Flame_gentle_outer", "Flame_yellow"]);
    expect(hiddenParts(equipment3dEntry("filter-paper")!, undefined, "cone")).toEqual(["Paper_dished", "Paper_flat", "Paper_folded"]);
    expect(hiddenParts(equipment3dEntry("beaker-250ml")!, undefined, undefined)).toEqual([]);
  });

  it("leaves hidden parts out of the bench's cost, as the bench leaves them undrawn", async () => {
    const { lab } = await built("determine-sulfate-in-water");
    const state = createRuntimeState(lab);
    const paper = state.equipmentInstances.find((instance) => instance.definitionId === "filter-paper")!;
    // On the shelf a paper always lies flat; on the bench it takes the form the runtime records.
    const onBench = { ...state, equipmentInstances: state.equipmentInstances.map((instance) => (instance.id === paper.id ? { ...instance, location: "workbench" as const } : instance)) };
    const dished = { ...onBench, apparatusStates: { ...onBench.apparatusStates, [paper.id]: { ...onBench.apparatusStates?.[paper.id], form: "dished" } } };
    const shape = modelCost(equipment3dEntry("filter-paper")!)!.switched!;
    // The paper starts flat on the shelf, its other three shapes hidden; dished, it draws that shape instead.
    const flat = benchCost(lab, state);
    expect(flat.heaviest.find((kind) => kind.definitionId === "filter-paper")!.triangles)
      .toBe(modelCost(equipment3dEntry("filter-paper")!)!.triangles - shape.Paper_dished.triangles - shape.Paper_cone.triangles - shape.Paper_folded.triangles + ALLOWANCE.tierTag.triangles);
    const before = benchCost(lab, onBench);
    const after = benchCost(lab, dished);
    expect(after.triangles - before.triangles).toBe(shape.Paper_dished.triangles - shape.Paper_flat.triangles);
    expect(after.draws).toBe(before.draws);
  }, 120_000);
});

describe("The heavy-bench warning", () => {
  it("says nothing at or under both lines", () => {
    expect(heavyBenchFinding(cost({}))).toBeUndefined();
    expect(heavyBenchFinding(cost({ triangles: HEAVY_BENCH.triangles, draws: HEAVY_BENCH.draws }))).toBeUndefined();
  });

  it("names the counts, the line crossed and the three heaviest kinds, always as a warning", () => {
    expect(heavyBenchFinding(cost({ triangles: 400_000, draws: 200 }))).toEqual({
      severity: "warning",
      kind: "heavy-bench",
      message: "This bench is heavy to draw: at the start it draws 400,000 triangles in 200 draws, past the line of 295,920 triangles (twice the heaviest experiment that ships). The heaviest items are 12 × distilled water bottle (240,000 triangles together), the analytical balance (8,681 triangles) and the drying oven (6,512 triangles).",
    });
    expect(heavyBenchFinding(cost({ draws: 400 }))?.message).toContain("in 400 draws, past the line of 300 draws (twice");
    const slow = heavyBenchFinding(cost({ triangles: 700_000, draws: 700 }));
    expect(slow?.severity).toBe("warning");
    expect(slow?.message).toMatch(/^This bench will probably be slow to draw: at the start it draws 700,000 triangles in 700 draws, past the lines of 591,840 triangles and 600 draws \(four times the heaviest experiment that ships\)\./);
    // Past the slow line on one count only: the slow line is the one named.
    expect(heavyBenchFinding(cost({ triangles: 700_000, draws: 400 }))?.message).toContain("past the line of 591,840 triangles (four times");
  });

  it("is raised by checkExperiment on a bench much heavier than any shipped, and the Studio lists it without blocking", async () => {
    const sulfate = await built("determine-sulfate-in-water");
    const answers = modelAnswers["determine-sulfate-in-water"];
    const plain = checkExperiment(sulfate, { answers });
    expect(plain.findings.some((finding) => finding.kind === "heavy-bench")).toBe(false);

    const bottle = sulfate.lab.initialState!.equipment.find((instance) => instance.definitionId === "wash-bottle")!;
    const heavy = { ...sulfate, lab: withExtra(sulfate.lab, copies(bottle, 9)) };
    const verdict = checkExperiment(heavy, { answers });
    const found = verdict.findings.filter((finding) => finding.kind === "heavy-bench");
    expect(found).toHaveLength(1);
    expect(found[0].severity).toBe("warning");
    expect(found[0].message).toMatch(/^This bench is heavy to draw: at the start it draws 3\d\d,\d{3} triangles in \d+ draws, past the line of 295,920 triangles \(twice the heaviest experiment that ships\)\. The heaviest items are 10 × wash bottle \(/);
    // Nothing else changes: the same run, the same other findings.
    expect(verdict.completes).toBe(plain.completes);
    expect(verdict.findings.filter((finding) => finding.kind !== "heavy-bench")).toEqual(plain.findings);

    // The Studio's checks list (handoff §4.2) shows it as a warning; it never stops students completing the experiment.
    const document = (await read("labs-3d/documents", "determine-sulfate-in-water.json")) as ExperimentDocument;
    const check = { revision: 0, techniques: new Map(), refusals: new Map(), diagnostics: [], built: heavy, verdict };
    expect(checkItems(document, check)).toContainEqual({ severity: "warning", message: found[0].message });
    expect(runVerdict(document, check, runCards(document, undefined, check))).toMatchObject({ tone: "ok", text: expect.stringMatching(/^Students can complete this/) });
  }, 180_000);
});
