import { describe, expect, it } from "vitest";
import { applyTechniqueConfiguration } from "../../data/techniqueConfiguration";
import { solutionTechnique } from "../../domain/fixtures";
import type { ActionDefinition, EquipmentInstance, RuntimeState } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { resolveLiquidStyle } from "../../equipment/liquidRendering";
import { createRuntimeState, performRuntimeAction } from "../../runtime";
import { makeAttachmentRelation, withResolvedAttachments } from "../../runtime/attachments";
import { resolveInteractionIntent, type RuntimeInteractionIntent } from "../../runtime/interactionIntents";
import { BENCH_MM, fromBench, RUNTIME_BENCH_PX, runtimeBenchPointsMm, toBench, benchPositionWords } from "../adapters/benchCoordinates";
import { instrumentDisplay } from "../adapters/instrumentDisplay";
import { fillLevelMm, runtimeToScene } from "../adapters/runtimeToScene";
import { equipment3dEntry } from "../equipment3d/readiness";
import { fallbackWorkbenchSize } from "../../player/workbenchViewTransform";
import { readTechnique } from "./support/publicFiles";

const PACK_1 = ["weighing", "measuring-volume", "making-solution", "dilution", "transmittance-dilution"];

describe("benchCoordinates", () => {
  it("uses the 2D player's minimum logical workbench", () => {
    expect(RUNTIME_BENCH_PX).toEqual(fallbackWorkbenchSize);
  });

  it("round-trips runtime bench units through bench millimetres", () => {
    for (const point of [{ x: 34, y: 86 }, { x: 330, y: 246 }, { x: 626, y: 86 }]) {
      const bench = toBench("wash-bottle", point);
      const back = fromBench("wash-bottle", bench.xMm, bench.yMm);
      expect(back.x).toBeCloseTo(point.x, 0);
      expect(back.y).toBeCloseTo(point.y, 0);
    }
  });

  it("gives items no turn of their own, as the 2D workbench draws none, and clamps to the bench surface", () => {
    expect(toBench("wash-bottle", { x: 34, y: 86 }).yawDeg).toBe(0);
    const far = toBench("wash-bottle", { x: 100_000, y: 100_000 });
    expect(Math.abs(far.xMm)).toBeLessThanOrEqual(BENCH_MM.width / 2);
    expect(Math.abs(far.yMm)).toBeLessThanOrEqual(BENCH_MM.depth / 2);
    const clamped = fromBench("wash-bottle", 10_000, -10_000);
    expect(clamped.x).toBeGreaterThan(0);
    expect(clamped.y).toBeGreaterThanOrEqual(0);
  });

  it("describes positions in words for the Bench list", () => {
    expect(benchPositionWords(0, 0)).toBe("middle centre");
    expect(benchPositionWords(-500, 250)).toBe("back left");
  });
});

describe("runtimeToScene: Pack 1 initial states", () => {
  it.each(PACK_1)("%s starts with everything in the tray and a model for every definition", (id) => {
    const technique = readTechnique(id);
    const state = createRuntimeState(technique);
    const scene = runtimeToScene(state, technique);
    expect(scene.missingModels).toEqual([]);
    const shelved = state.equipmentInstances.filter((instance) => instance.location === "shelf").map((i) => i.id);
    expect(scene.tray.map((item) => item.instanceId).sort()).toEqual([...shelved].sort());
    const onBench = new Set(scene.bench.map((item) => item.instanceId));
    expect(shelved.filter((instanceId) => onBench.has(instanceId))).toEqual([]);
  });
});

describe("runtimeToScene: contents and scenery", () => {
  const instance = (patch: Partial<EquipmentInstance>): EquipmentInstance => ({
    id: "x-1",
    definitionId: "graduated-cylinder",
    label: "Graduated cylinder",
    location: "workbench",
    x: 200,
    y: 100,
    contents: { kind: "empty", label: "empty", solutes: [], contamination: [], wetState: "dry", visualState: "empty" },
    ...patch,
  });
  const stateWith = (instances: EquipmentInstance[]): RuntimeState => {
    const base = createRuntimeState(readTechnique("measuring-volume"));
    return { ...base, equipmentInstances: instances, attachments: [] };
  };

  it("draws a liquid at the fill-profile level, coloured by the one palette", () => {
    const contents = { kind: "liquid" as const, label: "Water sample", volumeMl: 50, solutes: [], contamination: [], wetState: "wet" as const, visualState: "clear-liquid" };
    const scene = runtimeToScene(stateWith([instance({ contents })]), { actions: [] });
    const item = scene.bench[0];
    expect(item.contents.kind).toBe("liquid");
    const fill = equipment3dEntry("graduated-cylinder")!.fill!;
    const bore = fill.innerProfileMm![3][0];
    const floor = fill.innerProfileMm![0][1];
    if (item.contents.kind === "liquid") {
      expect(item.contents.levelMm).toBeCloseTo(fillLevelMm(fill, 50).levelMm, 6);
      expect(item.contents.levelMm).toBeGreaterThan(floor + (50_000 / (Math.PI * bore * bore)) - 1);
      expect(item.contents.style).toEqual(resolveLiquidStyle(contents, equipmentById.get("graduated-cylinder")));
    }
    expect(item.contentsText).toBe("50 mL water sample");
  });

  it("names each part of a mix once, where it first came, and leaves the runtime's name alone (F3, 2026-12-13)", () => {
    const label = "Fruit juice sample + Phenolphthalein indicator + 0.10 M NaOH + 0.10 M NaOH + 0.10 M NaOH";
    const contents = { kind: "solution" as const, label, volumeMl: 30, solutes: [], contamination: [], wetState: "wet" as const, visualState: "clear-liquid" };
    const state = stateWith([instance({ contents })]);
    expect(runtimeToScene(state, { actions: [] }).bench[0].contentsText).toBe("30 mL fruit juice sample + Phenolphthalein indicator + 0.10 M NaOH");
    expect(state.equipmentInstances[0].contents.label).toBe(label);
    const once = { ...contents, label: "Water sample + Buffer" };
    expect(runtimeToScene(stateWith([instance({ contents: once })]), { actions: [] }).bench[0].contentsText).toBe("30 mL water sample + Buffer");
  });

  it("draws nothing for empty contents", () => {
    expect(runtimeToScene(stateWith([instance({})]), { actions: [] }).bench[0].contents).toEqual({ kind: "none" });
  });

  it("stands a bench test tube in visual-only rack scenery that is never an instance", () => {
    const scene = runtimeToScene(stateWith([instance({ id: "tube-1", definitionId: "test-tube", label: "Tube" })]), { actions: [] });
    expect(scene.bench).toHaveLength(1);
    expect(scene.bench[0].scenery?.sceneryId).toBe("test-tube-rack");
    expect(scene.bench.map((item) => item.definitionId)).not.toContain("test-tube-rack");
  });

  it("keeps a strip in its own chamber with two chambers on the bench (2026-10-11)", () => {
    // Each action merges in a relation derived from the strip's zone, naming the first chamber; with two, the
    // 2-propanol strip was drawn in the water chamber while its own was closed and opened. Since C61 (2026-11-26)
    // the runtime keeps the strip's own relation only.
    const closed = { ...instance({}).contents, developingChamberClosed: true };
    const state = withResolvedAttachments({
      ...stateWith([
        instance({ id: "chamber-1", definitionId: "chromatography-chamber", label: "Water", x: 100, contents: closed }),
        instance({ id: "chamber-2", definitionId: "chromatography-chamber", label: "2-Propanol", x: 400, contents: closed }),
        instance({ id: "strip-2", definitionId: "chromatography-paper", label: "Strip", location: "snapZone", snapZoneId: "chromatography-chamber-paper-slot" }),
      ]),
      attachments: [makeAttachmentRelation("chamber-2", "strip-2", "chromatography-chamber-paper-slot")!],
    });
    expect(state.attachments.map((relation) => relation.parentInstanceId)).toEqual(["chamber-2"]);
    const scene = runtimeToScene(state, { actions: [] });
    const at = (id: string) => scene.bench.find((item) => item.instanceId === id)!;
    expect(at("strip-2").placement).toMatchObject({ kind: "seated", parentInstanceId: "chamber-2" });
    expect(at("chamber-2").apparatus).toMatchObject({ lid: "closed", strip: "hung" });
    expect(at("chamber-1").apparatus).toMatchObject({ lid: "closed", strip: "" });
  });

  it("hides storage and oven items, as the 2D player does", () => {
    const scene = runtimeToScene(stateWith([instance({ location: "storage" }), instance({ id: "x-2", location: "oven" })]), { actions: [] });
    expect(scene.hidden).toEqual(["x-1", "x-2"]);
    expect(scene.bench).toEqual([]);
    expect(scene.tray).toEqual([]);
  });
});

describe("weighing through the real runtime: the balance shows the teacher-prepared mass", () => {
  // The teacher's setup (decided 2026-09-25): 2.037 g to weigh; the glass's 30 g and the bottle's
  // 10 g are the approved defaults.
  const weighing = applyTechniqueConfiguration(readTechnique("weighing"), { solidMassG: "2.037" });
  const act = (state: RuntimeState, intent: RuntimeInteractionIntent): RuntimeState => {
    const result = resolveInteractionIntent(weighing, state, intent);
    expect(result.ok, result.ok ? "" : result.feedback.message).toBe(true);
    return result.ok ? performRuntimeAction(weighing, state, result.request) : state;
  };
  const moveToBench = (state: RuntimeState, definitionId: string, x: number, y: number): RuntimeState =>
    performRuntimeAction(weighing, state, {
      verb: "place", equipmentDefinitionId: definitionId, location: "workbench", parameters: { benchMove: true, x, y, zIndex: 1 },
    });
  const balanceLines = (state: RuntimeState) =>
    runtimeToScene(state, weighing).bench.find((item) => item.definitionId === "analytical-balance")?.display?.lines;
  const reading = (text: string) => [{ key: "readout", text, source: "teacher" }];

  it("reads 0.000 g empty, the glass's mass on the pan, zero after zeroing, then the prepared amount", () => {
    let state = createRuntimeState(weighing);
    state = moveToBench(state, "analytical-balance", 420, 60);
    state = moveToBench(state, "reagent-bottle", 200, 120);
    expect(balanceLines(state)).toEqual(reading("0.000\u2009g"));
    // 1. Weighing's placement seats the watch glass on the balance pan.
    state = act(state, {
      type: "snapIntent",
      sourceInstanceId: "watch-glass-1",
      targetInstanceId: "analytical-balance-1",
      sourceDefinitionId: "watch-glass",
      targetDefinitionId: "analytical-balance",
      snapZoneId: "analytical-balance-pan",
      x: 420,
      y: 60,
    });
    expect(state.attachments).toEqual(expect.arrayContaining([
      expect.objectContaining({ parentInstanceId: "analytical-balance-1", childInstanceId: "watch-glass-1", zoneId: "analytical-balance-pan" }),
    ]));
    expect(balanceLines(state)).toEqual(reading("30.000\u2009g"));
    // 2. Zero the balance (a notebook step; the display reads against it).
    state = act(state, { type: "notebookRecordIntent" });
    expect(balanceLines(state)).toEqual(reading("0.000\u2009g"));
    // 3. The teacher's amount goes from the bottle onto the glass.
    state = act(state, { type: "pourIntent", sourceInstanceId: "reagent-bottle-1", targetInstanceId: "watch-glass-1" });
    expect(state.equipmentInstances.find((i) => i.id === "watch-glass-1")?.contents.massG).toBeCloseTo(2.037, 9);
    expect(state.equipmentInstances.find((i) => i.id === "reagent-bottle-1")?.contents.massG).toBeCloseTo(7.963, 9);
    expect(balanceLines(state)).toEqual(reading("2.037\u2009g"));
    // 4. The student reads it; their entry is recorded as typed, even when it differs.
    state = act(state, {
      type: "instrumentReadIntent",
      sourceInstanceId: "watch-glass-1",
      targetInstanceId: "analytical-balance-1",
      value: 2.07,
    });
    expect(state.measurements.find((m) => m.id === "standalone-mass-measurement-id")?.value).toBe(2.07);
    expect(balanceLines(state)).toEqual(reading("2.037\u2009g"));
    // 5. Record.
    state = act(state, { type: "notebookRecordIntent" });
    const final = runtimeToScene(state, weighing);
    expect(final.missingModels).toEqual([]);
    expect(final.bench.find((item) => item.definitionId === "watch-glass")?.placement).toMatchObject({
      kind: "seated", parentInstanceId: "analytical-balance-1", zoneId: "analytical-balance-pan",
    });
  });
});

describe("bench positions: the runtime's own, else the 3D bench's stable slot (G-3; decided 2026-10-11)", () => {
  // The fixture keeps Make a Solution's first step from before its atomization (decided 2026-10-04): a
  // pour from the wash bottle on the shelf into the flask on the shelf, the case this is about.
  const making = solutionTechnique;

  it("stands an item the runtime moved onto the bench without coordinates at its own slot", () => {
    // Step 1 by the accessible flow's Confirm: the runtime resolves the source and target itself,
    // and its transfer takes the flask off the shelf with no x or y.
    const start = createRuntimeState(making);
    const result = resolveInteractionIntent(making, start, { type: "pourIntent", origin: "keyboard" });
    expect(result.ok, result.ok ? "" : result.feedback.message).toBe(true);
    const state = result.ok ? performRuntimeAction(making, start, result.request) : start;
    const flask = state.equipmentInstances.find((instance) => instance.definitionId === "volumetric-flask")!;
    expect(flask.location).toBe("workbench");
    expect(flask.x).toBeUndefined();
    // The flask is the run's first item, so it owns the first slot, x 34, y 86 (where 2D, too, draws the
    // first bench item); stableBench.test.ts covers items that 2D would shift.
    const expected = toBench("volumetric-flask", { x: 34, y: 86 });
    expect(runtimeBenchPointsMm(state).get(flask.id)).toEqual(expected);
    const item = runtimeToScene(state, making).bench.find((i) => i.instanceId === flask.id)!;
    expect(item.placement).toEqual({ kind: "bench", point: expected });
    expect(item.contents.kind).toBe("liquid");
  });

  it("keeps the coordinates the runtime has for a placed item", () => {
    const state = performRuntimeAction(making, createRuntimeState(making), {
      verb: "place", equipmentDefinitionId: "volumetric-flask", location: "workbench", parameters: { benchMove: true, x: 330, y: 246, zIndex: 1 },
    });
    const flask = state.equipmentInstances.find((instance) => instance.definitionId === "volumetric-flask")!;
    expect(runtimeBenchPointsMm(state).get(flask.id)).toEqual(toBench("volumetric-flask", { x: 330, y: 246 }));
  });
});

describe("instrumentDisplay: the photometer shows settings, zero status and the learner's entry only", () => {
  const action = (id: string, parameters: ActionDefinition["parameters"]): ActionDefinition => ({
    id, verb: "observe", label: id, parameters, prerequisites: [], stateChanges: [],
  } as unknown as ActionDefinition);
  const definition = {
    actions: [
      action("configure", { photometerInstanceId: "p-1", measurementId: "wl", inputMode: "numeric", inputRole: "teacherConfiguration", unit: "nm" }),
      action("zero", { photometerInstanceId: "p-1", photometerOperation: "zero", tag: "generic-photometer-blanked" }),
      action("read", { photometerInstanceId: "p-1", photometerOperation: "read", photometricQuantity: "percentTransmittance",
        measurementId: "percent-transmittance", inputMode: "numeric", inputRole: "studentResponse", unit: "%T" }),
    ],
    process: { nodes: [{ id: "n-configure", actionId: "configure" }, { id: "n-zero", actionId: "zero" }, { id: "n-read", actionId: "read" }] },
  };
  const photometer = { id: "p-1", definitionId: "spectrophotometer", label: "Spectrophotometer", location: "workbench",
    contents: { kind: "empty", label: "empty", solutes: [], contamination: [], wetState: "dry", visualState: "empty" } } as EquipmentInstance;
  const base = createRuntimeState(readTechnique("measuring-volume"));
  const policy = "photometer-settings-status-and-entry";
  const measurement = (id: string, value: number, unit: string) => ({ id, label: id, value, unit, nodeId: "n" });

  it("is blank with no runtime evidence", () => {
    expect(instrumentDisplay(policy, definition, base, photometer).lines).toEqual([]);
  });

  it("adds each line only when its runtime record exists", () => {
    const configured = { ...base, measurements: [measurement("wl", 630, "nm")] };
    expect(instrumentDisplay(policy, definition, configured, photometer).lines.map((l) => [l.key, l.source]))
      .toEqual([["wavelength", "teacher"]]);
    const applied = { ...configured, completedNodes: ["n-configure"] };
    expect(instrumentDisplay(policy, definition, applied, photometer).lines.map((l) => l.key)).toEqual(["wavelength", "mode"]);
    const zeroed = { ...applied, notebook: [{ id: "e", timestamp: "", nodeId: "n-zero", type: "observation" as const,
      label: "", value: "", tags: ["generic-photometer-blanked", "wavelength:630nm"] }] };
    expect(instrumentDisplay(policy, definition, zeroed, photometer).lines.map((l) => l.text))
      .toEqual(["630 nm", "%T", "Zeroed on blank"]);
    const read = { ...zeroed, measurements: [...zeroed.measurements, measurement("percent-transmittance", 41.2, "%T")] };
    expect(instrumentDisplay(policy, definition, read, photometer).lines.at(-1)).toEqual({
      key: "entry:percent-transmittance", text: "41.2 %T", source: "entry",
    });
  });

  it("does not count a zero at another wavelength", () => {
    const state = { ...base, measurements: [measurement("wl", 630, "nm")], notebook: [{ id: "e", timestamp: "", nodeId: "n-zero",
      type: "observation" as const, label: "", value: "", tags: ["generic-photometer-blanked", "wavelength:450nm"] }] };
    expect(instrumentDisplay(policy, definition, state, photometer).lines.map((l) => l.key)).not.toContain("blank");
  });

  it("shows nothing for an unknown policy", () => {
    expect(instrumentDisplay("invented-policy", definition, base, photometer).lines).toEqual([]);
  });
});
