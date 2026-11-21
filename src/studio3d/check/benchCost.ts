import type { RuntimeState } from "../../domain/types";
import { createRuntimeState, type RuntimeDefinition } from "../../runtime/createRuntime";
import { runtimeToScene, type SceneContents, type SceneDefinition, type SceneItem, type SceneTrayItem } from "../adapters/runtimeToScene";
import modelCostsJson from "../equipment3d/modelCosts.json";
import { hiddenParts } from "../equipment3d/switchedParts";
import type { Equipment3DEntry } from "../equipment3d/types";
import { kindName } from "../experiment/words";

/**
 * How heavy an experiment's starting bench is to draw (stage S18 of the composable 3D plan, 2026-11-21): arithmetic on
 * files, never a measurement. Each item drawn at the start, on the bench or on the shelf, counts its model's
 * triangles and draws (`equipment3d/modelCosts.json`, generated from the GLB files by `npm run c3d:costs`), the
 * scenery drawn with it (a test tube's rack, a strip's white tile), and an allowance for what the bench code draws
 * beside the model (`ALLOWANCE`). A part the model switches off at the start is left out, because the bench hides it
 * (`equipment3d/switchedParts.ts`): a burner's flames while it is off, a chamber's two other cap positions, a filter
 * paper's other shapes.
 *
 * Copies of one model share its geometry and materials (`ModelLibrary.instance` clones them), so a second beaker
 * costs no more memory or download. It is still drawn on its own: three.js makes one draw call per part per copy,
 * and the bench does not batch copies together. So each copy is counted in full, which is what the frame really draws.
 *
 * Not counted, because every bench has the same: the room, the reagent shelf and the spines beyond it, the lights,
 * and the extra passes (shadows, reflections) that redraw what is counted here. The warning lines
 * (`benchBudget.ts`) are multiples of the shipped benches counted the same way, so those cancel out.
 */

export interface DrawCost {
  triangles: number;
  draws: number;
}

/** One model's line in `modelCosts.json`. */
export interface ModelCost extends DrawCost {
  id: string;
  file: string;
  vertices: number;
  materials: number;
  textures: number;
  bytes: number;
  /** Each part the model's registry entry switches on and off, and what it costs (absent when it switches none). */
  switched?: Record<string, DrawCost>;
}

/** One kind of equipment on the starting bench: every copy, with what is drawn with it. */
export interface KindCost extends DrawCost {
  definitionId: string;
  /** The kind in a teacher's words: "250 mL beaker". */
  name: string;
  copies: number;
}

export interface BenchCost extends DrawCost {
  /** Items drawn at the start, on the bench and on the shelf. */
  items: number;
  /** Every kind drawn at the start, heaviest first (by triangles, then draws, then id). */
  heaviest: KindCost[];
  /** Model files drawn at the start with no line in `modelCosts.json` (a model newer than the file): counted as nothing. */
  uncounted: string[];
}

const MODEL_COSTS: ReadonlyMap<string, ModelCost> = new Map(
  (modelCostsJson.models as ModelCost[]).map((model) => [model.file, model]),
);

/** A model's cost by its registry entry (its GLB file), or undefined when the file has no line yet. */
export const modelCost = (entry: Pick<Equipment3DEntry, "model">): ModelCost | undefined => MODEL_COSTS.get(entry.model);

/**
 * What the bench code draws beside the models, per item (`bench/scene/*.ts`). Each is a small mesh of its own, so one
 * draw; the triangles are what its geometry makes. Where the exact figure depends on the moment (how far a liquid
 * reaches up a profile), the allowance is the most it can be.
 */
export const ALLOWANCE = {
  /**
   * A liquid in a round vessel (`buildLiquid`): its body is the fill profile below the surface turned at 64 segments,
   * two triangles per segment per profile step, with at most the profile's points plus three (the surface, the
   * meniscus climb and the axis); its meniscus is a ring of 48 segments.
   */
  liquidSegments: 64,
  meniscusRing: { triangles: 96, draws: 1 },
  /** A liquid in a box-shaped cavity (a cuvette): one box. */
  boxLiquid: { triangles: 12, draws: 1 },
  /** A solid heap, or the sediment under a liquid (`buildSolid`): a cone of 40 segments with its base. */
  heap: { triangles: 80, draws: 1 },
  /** An item on a shelf tier: its paper tag, and a pale liner under a slender item (`ShelfTags`); counted as both. */
  tierTag: { triangles: 4, draws: 2 },
  /** An item at the side station: its folded card. */
  stationCard: { triangles: 2, draws: 1 },
  /** An instrument's display face, each (`buildDisplayFace`). */
  display: { triangles: 2, draws: 1 },
  /** A chromatography strip's marks layer (`buildStripLayer`). */
  stripMarks: { triangles: 2, draws: 1 },
  /** A developing chamber's label tape (`buildTapeLayer`): an open cylinder strip of 24 segments. */
  tape: { triangles: 48, draws: 1 },
} as const;

const add = (total: DrawCost, cost: DrawCost, times = 1): void => {
  total.triangles += cost.triangles * times;
  total.draws += cost.draws * times;
};

/** What a vessel's contents add (`bench/scene/contents.ts`). */
const contentsCost = (model: Equipment3DEntry, contents: SceneContents): DrawCost => {
  const cost = { triangles: 0, draws: 0 };
  if (contents.kind === "solid") add(cost, ALLOWANCE.heap);
  if (contents.kind !== "liquid" || !model.fill) return cost;
  if (contents.sediment) add(cost, ALLOWANCE.heap);
  if (model.fill.innerBoxMm) {
    add(cost, ALLOWANCE.boxLiquid);
  } else if ((model.fill.innerProfileMm?.length ?? 0) >= 2) {
    const steps = model.fill.innerProfileMm!.length + 2;
    add(cost, { triangles: 2 * ALLOWANCE.liquidSegments * steps, draws: 1 });
    add(cost, ALLOWANCE.meniscusRing);
  }
  return cost;
};

/** One item as the bench draws it: its model less the parts it hides, its scenery, its contents and its labels. */
const itemCost = (item: SceneItem, uncounted: Set<string>): DrawCost => {
  const cost = { triangles: 0, draws: 0 };
  const model = (entry: Equipment3DEntry, hidden: readonly string[] = []) => {
    const counted = modelCost(entry);
    if (!counted) {
      uncounted.add(entry.model);
      return;
    }
    add(cost, counted);
    for (const name of hidden) {
      const part = counted.switched?.[name];
      if (part) add(cost, part, -1);
    }
  };
  if (!item.model) return cost;
  model(item.model, hiddenParts(item.model, item.apparatus, item.form));
  if (item.scenery) model(item.scenery.model);
  if (item.benchScenery) model(item.benchScenery.model);
  add(cost, contentsCost(item.model, item.contents));
  if (item.display) add(cost, ALLOWANCE.display, item.model.displays.length);
  if (item.model.stripFace) add(cost, ALLOWANCE.stripMarks);
  if (item.tapeLabel !== undefined) add(cost, ALLOWANCE.tape);
  const spot = (item as Partial<SceneTrayItem>).spot;
  if (spot) add(cost, spot.place === "tier" ? ALLOWANCE.tierTag : ALLOWANCE.stationCard);
  return cost;
};

/**
 * The cost of drawing an experiment's starting bench: every item the runtime starts on the bench or the shelf, as the
 * 3D player draws it. An item in storage or an empty oven is not drawn, and a kind with no 3D model draws nothing
 * (the "no-model" finding reports it).
 */
export const benchCost = (lab: RuntimeDefinition & SceneDefinition, state: RuntimeState = createRuntimeState(lab)): BenchCost => {
  const scene = runtimeToScene(state, lab);
  const uncounted = new Set<string>();
  const total = { triangles: 0, draws: 0 };
  const kinds = new Map<string, KindCost>();
  const items = [...scene.bench, ...scene.tray];
  for (const item of items) {
    const cost = itemCost(item, uncounted);
    add(total, cost);
    const kind = kinds.get(item.definitionId)
      ?? { definitionId: item.definitionId, name: kindName(item.definitionId), copies: 0, triangles: 0, draws: 0 };
    kind.copies += 1;
    add(kind, cost);
    kinds.set(item.definitionId, kind);
  }
  const heaviest = [...kinds.values()].sort((a, b) => b.triangles - a.triangles || b.draws - a.draws
    || (a.definitionId < b.definitionId ? -1 : a.definitionId > b.definitionId ? 1 : 0));
  return { ...total, items: items.length, heaviest, uncounted: [...uncounted].sort() };
};
