import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { emptyContents, type ContentState, type EquipmentInstance, type LabDefinition, type RuntimeState } from "../../domain/types";
import { getInteractionZone, v1InteractionZones } from "../../domain/interactionZones";
import { createEquipmentInstance, equipmentById } from "../../equipment/catalog";
import { resolveLiquidStyle } from "../../equipment/liquidRendering";
import { liquidStyleKeys } from "../../equipment/liquidRendering/styles";
import { formatContentLabel } from "../../player/contentDisplay";
import { createRuntimeState } from "../../runtime";
import { createStudioIdAllocator } from "../../studio/studioTransactions";
import { BENCH_MM, fromBench, runtimeBenchPointsMm } from "../adapters/benchCoordinates";
import { runtimeToScene, type SceneDescription } from "../adapters/runtimeToScene";
import { nextPlacementPoint } from "../adapters/twoDPlacement";
import type { BenchEngine } from "../bench/BenchEngine";
import { BenchView } from "../bench/BenchView";
import { equipment3dEntry } from "../equipment3d/readiness";
import { catalogueSpecs } from "../player/panels";
import { slotLabel } from "../copy/slotLabels";
import { Icon } from "../ui/Icon";
import { CommitField, Section } from "./Inspector";
import { Thumbnail } from "./LibraryPanel";
import { LIBRARY_DRAG_TYPE, readLibraryDrag } from "./libraryDrag";
import { readStudioUi, updateStudioUi } from "./studioUi";
import type { Studio3DController } from "./useStudio3DDraft";

/**
 * Stage: Starting bench (handoff §4.5, decision U3): the Photoreal Bench's arranging model on the
 * real 3D bench. What is drawn is the runtime's own starting state (`createRuntimeState`), so the
 * bench shows what the learner will start with; positions are stored in the 2D player's units
 * through `benchCoordinates`.
 *
 * The drawing (`StartingBench`), the item inspector and the list of items are shared by the
 * technique draft and the experiment (stage S09): each reads a `StartingBenchSource`, which says
 * what to draw and where a change goes. The technique's (`techniqueBench`) commits
 * `upsertInitialEquipment` and `removeInitialEquipment` through `studio.commit`; the experiment's
 * (`experiment/experimentBench.tsx`) writes the document's bench through `edit`.
 */
const INSTANCE_DRAG_TYPE = "application/x-studio3d-instance";
const LIFT_MM = 16;
const SNAP_RADIUS_MM = 45;

type Toast = (text: string, action?: { label: string; run: () => void }) => void;

/** What the starting bench draws, and where a change to it goes. */
export interface StartingBenchSource {
  /** The definition the learner starts from; none while there is nothing that can be drawn. */
  lab: LabDefinition | undefined;
  readOnly: boolean;
  selectedId: string | undefined;
  select: (id: string) => void;
  /** An item as it is written; none for an item the runtime adds because the draft requires it. */
  authored: (id: string) => EquipmentInstance | undefined;
  /** Writes one starting item as one labelled change, and says whether it was taken. */
  write: (label: string, instance: EquipmentInstance, options?: { select?: boolean }) => boolean;
  /** Takes an item off the starting bench; absent where an item stays while something uses it. */
  remove?: (id: string) => void;
  /** A new starting item of a kind dropped from the library; absent where the library adds no equipment. */
  newItem?: (definitionId: string) => EquipmentInstance;
  /** Where a starting value is set before class, when it is not typed here. */
  setBefore: (instance: EquipmentInstance, key: "volumeMl" | "massG") => ReactNode | undefined;
  /**
   * Puts the item's starting volume on the "Before you start" page, or takes it off, keeping the volume it has;
   * absent where there is no such page (a technique draft).
   */
  volumeBeforeClass?: (instance: EquipmentInstance, on: boolean) => void;
  /** Why there is nothing to draw. */
  cannotDraw: string;
  /** A note under the item inspector and the list of items. */
  footnote?: ReactNode;
}

/** The learner's starting state for this draft; the runtime adds any required item not placed. */
export const startingState = (draft: LabDefinition): RuntimeState => createRuntimeState(draft, "guided");

export const startingScene = (draft: LabDefinition): { state: RuntimeState; scene: SceneDescription } => {
  const state = startingState(draft);
  return { state, scene: runtimeToScene(state, draft) };
};

const startingStateOf = (lab: LabDefinition | undefined): RuntimeState | undefined => {
  if (!lab) return undefined;
  try { return startingState(lab); } catch { return undefined; }
};

const authoredInstance = (draft: LabDefinition, id: string): EquipmentInstance | undefined =>
  draft.initialState?.equipment.find((instance) => instance.id === id);

/**
 * A zone the carried item could start seated in: its owner must be on the bench exactly once,
 * since the runtime seats a starting item on the first instance of the zone's owner
 * (`deriveLegacyAttachments`), and the zone must accept the item (`v1InteractionZones`).
 */
export const seatingZonesFor = (state: RuntimeState, childDefinitionId: string) =>
  v1InteractionZones.filter((zone) => zone.accepts.includes(childDefinitionId)).flatMap((zone) => {
    const owners = state.equipmentInstances.filter((i) => i.definitionId === zone.ownerDefinitionId);
    const anchor = equipment3dEntry(zone.ownerDefinitionId)?.anchors[zone.id];
    return owners.length === 1 && owners[0].location === "workbench" && anchor ? [{ zone, owner: owners[0], anchor }] : [];
  });

/**
 * A starting instance for `definitionId`: the runtime's implicit one (a required item it would add
 * to the shelf) when there is one, else a new id from the Studio's allocator.
 */
const newStartingInstance = (draft: LabDefinition, state: RuntimeState, definitionId: string): EquipmentInstance => {
  const implicit = state.equipmentInstances.find((i) => i.definitionId === definitionId && !authoredInstance(draft, i.id));
  if (implicit) return { ...implicit };
  return { ...createEquipmentInstance(definitionId, "1"), id: createStudioIdAllocator(draft).next(definitionId) };
};

/** Click or Enter on a library card (§4.3): the next free spot, as the 2D `placeEquipment` gives it. */
export const addStartingItem = (studio: Studio3DController, definitionId: string): void => {
  if (studio.readOnly) return;
  const state = startingState(studio.draft);
  const instance = newStartingInstance(studio.draft, state, definitionId);
  const point = nextPlacementPoint(state.equipmentInstances.filter((i) => i.location === "workbench"), definitionId);
  studio.commit(`Add ${instance.label} to the starting bench`, [{ type: "upsertInitialEquipment", instance: { ...instance, location: "workbench", x: point.x, y: point.y } }],
    { selection: { kind: "equipment", id: instance.id } });
};

/** The setup slot a starting value names (`{{config.<slot>}}`), if it is a teacher setting. */
const setupSlotOf = (value: unknown): string | undefined =>
  typeof value === "string" ? value.match(/^\{\{config\.([A-Za-z0-9_-]+)\}\}$/)?.[1] : undefined;

const POSITIONS_NOTE = <div className="s3d-note"><b>Positions note.</b> Positions are stored in the units the 2D player uses, so this draft still plays there.</div>;

/** The technique draft's starting bench: `initialState.equipment`, changed through `studio.commit`. */
export const techniqueBench = (studio: Studio3DController, onToast: Toast): StartingBenchSource => ({
  lab: studio.draft,
  readOnly: Boolean(studio.readOnly),
  selectedId: studio.selection?.kind === "equipment" ? studio.selection.id : undefined,
  select: (id) => studio.setSelection({ kind: "equipment", id }),
  authored: (id) => authoredInstance(studio.draft, id),
  write: (label, instance, options) => studio.commit(label, [{ type: "upsertInitialEquipment", instance }],
    options?.select ? { selection: { kind: "equipment", id: instance.id } } : {}).ok,
  remove: (id) => {
    const instance = authoredInstance(studio.draft, id);
    if (!instance) { onToast("This item is added by the runtime because the draft requires it. Remove it from Required equipment in Setup."); return; }
    const result = studio.commit(`Remove ${instance.label} from the starting setup`, [{ type: "removeInitialEquipment", instanceId: id }], { selection: undefined });
    if (result.ok) onToast(`Removed ${instance.label}.`, { label: "Undo", run: studio.undo });
  },
  newItem: (definitionId) => newStartingInstance(studio.draft, startingState(studio.draft), definitionId),
  setBefore: (instance, key) => {
    const slotId = setupSlotOf(instance.contents?.[key]);
    return slotId ? <>Set in Setup: {slotLabel(slotId).label} <span className="s3d-mono">{slotId}</span></> : undefined;
  },
  cannotDraw: "The starting setup cannot be drawn until the draft's equipment is valid. See Checks.",
  footnote: POSITIONS_NOTE,
});

// ------------------------------------------------------------ changes from the inspector

/** An item as it is written, else as the runtime adds it. */
const startingItem = (source: StartingBenchSource, state: RuntimeState | undefined, id: string): EquipmentInstance | undefined =>
  source.authored(id) ?? state?.equipmentInstances.find((i) => i.id === id);

/** Moves a starting item from the inspector's nudge pad, in bench millimetres. */
const nudgeItem = (source: StartingBenchSource, instanceId: string, dxMm: number, dyMm: number) => {
  const state = startingStateOf(source.lab);
  const instance = startingItem(source, state, instanceId);
  const at = state ? runtimeBenchPointsMm(state).get(instanceId) : undefined;
  if (!instance || !at) return;
  const point = fromBench(instance.definitionId, at.xMm + dxMm, at.yMm + dyMm);
  source.write(`Move ${instance.label}`, { ...instance, location: "workbench", x: point.x, y: point.y });
};

/**
 * Takes away an item's own place on the bench, so the bench's plan stands it in a free spot (`stableBench.ts`), as
 * it does an item no one has placed. A part's own bench can give an item a place (the drying part's oven, pad and
 * sink); an experiment that leaves them to the plan needs a way back (S11).
 */
const itemToBenchPlan = (source: StartingBenchSource, instance: EquipmentInstance) => {
  const next: EquipmentInstance = { ...instance };
  delete next.x; delete next.y;
  return source.write(`Let the bench place ${instance.label}`, next);
};

/**
 * Puts a shelf item on the bench with no place of its own, so the bench's plan stands it in a free spot. Until S11's
 * friction 11 the only way was to switch to the Starting bench view, drag its shelf card onto the bench, and then let
 * the bench place it.
 */
export const shelfItemToBench = (instance: EquipmentInstance): EquipmentInstance => {
  const next: EquipmentInstance = { ...instance, location: "workbench" };
  delete next.x; delete next.y; delete next.snapZoneId;
  return next;
};

const itemToShelf = (source: StartingBenchSource, instance: EquipmentInstance) => {
  const next: EquipmentInstance = { ...instance, location: "shelf" };
  delete next.x; delete next.y; delete next.snapZoneId;
  return source.write(`Return ${instance.label} to the shelf`, next);
};

// ------------------------------------------------------------ the drawing

export const StartingBench = ({ source, onInspect }: {
  source: StartingBenchSource;
  /** Double-click or Enter on an item. */
  onInspect: (instanceId: string) => void;
}) => {
  const { lab, readOnly, selectedId } = source;
  // The pointer handlers are added once per bench state; they read the source as it is now.
  const sourceRef = useRef(source);
  sourceRef.current = source;
  const [engine, setEngine] = useState<BenchEngine>();
  const [snapZones, setSnapZones] = useState(() => readStudioUi().bench.snapZones);
  const [labels, setLabels] = useState(() => readStudioUi().bench.labels);
  const [, bump] = useState(0);
  const [overShelf, setOverShelf] = useState(false);
  const [callout, setCallout] = useState<{ x: number; y: number; text: string; kind: "valid" | "free" | "detach" }>();
  const shelfRef = useRef<HTMLDivElement>(null);
  const carryRef = useRef<{ id: string; definitionId: string; startX: number; startY: number; active: boolean; point?: { xMm: number; yMm: number }; zone?: string } | undefined>(undefined);
  const { state, scene } = useMemo(() => {
    if (!lab) return { state: undefined, scene: undefined };
    try { return startingScene(lab); } catch { return { state: undefined, scene: undefined }; }
  }, [lab]);
  const shelf = state?.equipmentInstances.filter((i) => i.location === "shelf") ?? [];
  const onBench = scene?.bench.length ?? 0;
  const options = useMemo(() => ({ quality: "high" as const, reducedMotion: typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) }), []);

  useEffect(() => {
    if (!engine) return undefined;
    engine.onChange = () => bump((v) => v + 1);
    // The stage is narrower than the player's window: start on the whole bench (§4.5 "Reset").
    let active = true;
    void engine.settled().then(() => { if (active) engine.frameBench(); });
    return () => { active = false; engine.onChange = undefined; };
  }, [engine]);
  useEffect(() => { engine?.setSelected(selectedId ?? null); }, [engine, selectedId, scene]);
  useEffect(() => { updateStudioUi({ bench: { snapZones, labels } }); }, [snapZones, labels]);

  const instanceFor = (id: string): EquipmentInstance | undefined => startingItem(sourceRef.current, state, id);
  const place = (instance: EquipmentInstance, xMm: number, yMm: number, verb: string) => {
    const point = fromBench(instance.definitionId, xMm, yMm);
    const next: EquipmentInstance = { ...instance, location: "workbench", x: point.x, y: point.y };
    delete next.snapZoneId;
    return sourceRef.current.write(`${verb} ${instance.label}`, next, { select: true });
  };
  const seat = (instance: EquipmentInstance, zoneId: string, ownerLabel: string) =>
    sourceRef.current.write(`Seat ${instance.label} on ${ownerLabel}`, { ...instance, location: "snapZone", snapZoneId: zoneId }, { select: true });

  // ------------------------------------------------------------ carrying on the canvas
  const nearestZone = (definitionId: string, xMm: number, yMm: number) => {
    if (!state || !snapZones) return undefined;
    const points = runtimeBenchPointsMm(state);
    let best: { zoneId: string; ownerId: string; ownerLabel: string; d: number } | undefined;
    for (const { zone, owner, anchor } of seatingZonesFor(state, definitionId)) {
      const at = points.get(owner.id);
      if (!at) continue;
      const d = Math.hypot(at.xMm + anchor.positionMm[0] - xMm, at.yMm + anchor.positionMm[1] - yMm);
      if (d < SNAP_RADIUS_MM && (!best || d < best.d)) best = { zoneId: zone.id, ownerId: owner.id, ownerLabel: owner.label, d };
    }
    return best;
  };

  useEffect(() => {
    if (!engine) return undefined;
    const canvas = engine.canvasElement;
    const rectOf = () => canvas.getBoundingClientRect();
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || readOnly) return;
      const id = engine.pick(event.clientX, event.clientY);
      const item = id ? scene?.bench.find((i) => i.instanceId === id) : undefined;
      if (!item) return;
      carryRef.current = { id: item.instanceId, definitionId: item.definitionId, startX: event.clientX, startY: event.clientY, active: false };
      canvas.setPointerCapture(event.pointerId);
      engine.holdCameraInput(true);
    };
    const move = (event: PointerEvent) => {
      const carry = carryRef.current;
      if (!carry) return;
      if (!carry.active && Math.hypot(event.clientX - carry.startX, event.clientY - carry.startY) < 4) return;
      carry.active = true;
      const point = engine.benchPointAt(event.clientX, event.clientY);
      if (!point) return;
      carry.point = point;
      const over = shelfRef.current?.getBoundingClientRect();
      const shelfHit = Boolean(over && event.clientX >= over.left && event.clientX <= over.right && event.clientY >= over.top && event.clientY <= over.bottom);
      setOverShelf(shelfHit);
      const zone = event.altKey || shelfHit ? undefined : nearestZone(carry.definitionId, point.xMm, point.yMm);
      carry.zone = zone?.zoneId;
      engine.previewCarry(carry.id, point.xMm, point.yMm, LIFT_MM);
      const zoneAnchor = zone ? equipment3dEntry(state!.equipmentInstances.find((i) => i.id === zone.ownerId)!.definitionId)?.anchors[zone.zoneId]?.positionMm : undefined;
      engine.setTargetRing(zone?.ownerId ?? null, "valid", zoneAnchor);
      const r = rectOf();
      const seated = instanceFor(carry.id)?.location === "snapZone";
      setCallout(shelfHit ? undefined : {
        x: event.clientX - r.left, y: event.clientY - r.top - 44,
        text: zone ? `Release to seat it on ${zone.ownerLabel}` : seated ? "Moving detaches this item." : "Release to set down",
        kind: zone ? "valid" : seated ? "detach" : "free",
      });
    };
    const up = (event: PointerEvent) => {
      const carry = carryRef.current;
      carryRef.current = undefined;
      engine.holdCameraInput(false);
      setCallout(undefined);
      setOverShelf(false);
      if (!carry) return;
      engine.endCarryPreview();
      if (!carry.active) { sourceRef.current.select(carry.id); return; }
      const instance = instanceFor(carry.id);
      const over = shelfRef.current?.getBoundingClientRect();
      const shelfHit = Boolean(over && event.clientX >= over.left && event.clientX <= over.right && event.clientY >= over.top && event.clientY <= over.bottom);
      let ok = false;
      if (instance && shelfHit) ok = itemToShelf(sourceRef.current, instance);
      else if (instance && carry.zone) {
        const owner = seatingZonesFor(state!, instance.definitionId).find((z) => z.zone.id === carry.zone);
        ok = owner ? seat(instance, carry.zone, owner.owner.label) : false;
      } else if (instance && carry.point) ok = place(instance, carry.point.xMm, carry.point.yMm, "Move");
      if (!ok && scene) void engine.sync(scene);
    };
    const dbl = (event: MouseEvent) => {
      const id = engine.pick(event.clientX, event.clientY);
      if (id) onInspect(id);
    };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    canvas.addEventListener("dblclick", dbl);
    // Esc cancels a carry (§4.9): the preview is dropped and the bench shows the draft again.
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !carryRef.current) return;
      carryRef.current = undefined;
      engine.holdCameraInput(false);
      engine.endCarryPreview();
      setCallout(undefined);
      setOverShelf(false);
      if (scene) void engine.sync(scene);
    };
    window.addEventListener("keydown", key);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", key);
      canvas.removeEventListener("dblclick", dbl);
      engine.holdCameraInput(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, scene, state, readOnly, snapZones]);

  // Library equipment and shelf items dropped onto the bench (HTML drag and drop).
  const onDragOver = (event: DragEvent) => {
    if (readOnly) return;
    const fromLibrary = Boolean(source.newItem) && event.dataTransfer.types.includes(`${LIBRARY_DRAG_TYPE}+equipment`);
    if (fromLibrary || event.dataTransfer.types.includes(INSTANCE_DRAG_TYPE)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = event.dataTransfer.types.includes(INSTANCE_DRAG_TYPE) ? "move" : "copy";
    }
  };
  const onDrop = (event: DragEvent) => {
    if (!engine || readOnly) return;
    const point = engine.benchPointAt(event.clientX, event.clientY);
    if (!point) return;
    const x = Math.max(BENCH_MM.left, Math.min(BENCH_MM.right, point.xMm));
    const shelfId = event.dataTransfer.getData(INSTANCE_DRAG_TYPE);
    if (shelfId) {
      event.preventDefault();
      const instance = instanceFor(shelfId);
      if (instance) place(instance, x, point.yMm, "Place");
      return;
    }
    const item = readLibraryDrag(event.dataTransfer);
    if (item?.kind !== "equipment" || !source.newItem) return;
    event.preventDefault();
    place(source.newItem(item.id), x, point.yMm, "Add");
  };

  // Keyboard map (§4.9), only while the bench has focus.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!engine) return;
    const instance = selectedId ? instanceFor(selectedId) : undefined;
    if (event.key === "Home") { event.preventDefault(); engine.frameBench(); return; }
    if ((event.key === "f" || event.key === "F") && selectedId) { event.preventDefault(); engine.frameItems([selectedId], 2.2); return; }
    if (!instance || readOnly) return;
    if ((event.key === "Delete" || event.key === "Backspace") && source.remove) { event.preventDefault(); source.remove(instance.id); return; }
    if (event.key === "Enter") { event.preventDefault(); onInspect(instance.id); return; }
    if (event.key.startsWith("Arrow") && instance.location === "workbench" && state) {
      event.preventDefault();
      const at = runtimeBenchPointsMm(state).get(instance.id);
      if (!at) return;
      const step = event.shiftKey ? 50 : 10;
      const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
      const dy = event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0;
      place(instance, at.xMm + dx, at.yMm + dy, "Move");
    }
  };

  if (!state || !scene) {
    return <div className="s3d-stage-empty"><div className="s3d-glass-card"><p>{source.cannotDraw}</p></div></div>;
  }

  const labelItems = labels && engine ? scene.bench.map((item) => ({ item, at: engine.screenPoint(item.instanceId, 0) })) : [];
  return (
    <div className="s3d-benchsetup" onKeyDown={onKeyDown} onDragOver={onDragOver} onDrop={onDrop}>
      <BenchView scene={scene} options={options} onEngine={setEngine}
        label="Starting bench. Every item is also listed in the inspector when nothing is selected."
        fallback={<div className="s3d-fallback"><p>This browser cannot draw the 3D bench. The starting equipment is listed in the inspector.</p></div>}>
        {labelItems.map(({ item, at }) => (at?.visible ? (
          <div key={item.instanceId} className={`s3d-label s3d-label--quiet${item.instanceId === selectedId ? " is-selected" : ""}`} style={{ left: at.x, top: at.y + 10 }}>{item.label}</div>
        ) : null))}
        {callout ? (
          <div className={`s3d-callout s3d-callout--docked s3d-callout--${callout.kind === "valid" ? "valid" : callout.kind === "detach" ? "invalid" : "free"}`}>
            <Icon name={callout.kind === "valid" ? "seat" : callout.kind === "detach" ? "warn" : "move"} size={14} />{callout.text}
          </div>
        ) : null}
      </BenchView>
      <div ref={shelfRef} className={`s3d-shelf-strip${overShelf ? " is-over" : ""}`} aria-label="Starting shelf">
        <span className="s3d-shelf-strip__label">Shelf</span>
        <div className="s3d-shelf-strip__items">
          {shelf.length === 0 ? <span className="s3d-small">Nothing starts on the shelf.</span> : shelf.map((instance) => (
            <div key={instance.id} className={`s3d-shelf-item${instance.id === selectedId ? " is-selected" : ""}`} draggable={!readOnly}
              onDragStart={(e) => { e.dataTransfer.setData(INSTANCE_DRAG_TYPE, instance.id); e.dataTransfer.effectAllowed = "move"; }}
              onClick={() => source.select(instance.id)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter") source.select(instance.id); }}
              title={source.authored(instance.id) ? instance.label : `${instance.label} (added by the runtime: the draft requires it)`}>
              <Thumbnail definitionId={instance.definitionId} size={44} />
              <span>{instance.label}</span>
            </div>
          ))}
        </div>
        <span className="s3d-small s3d-shelf-strip__note">Drag between the bench and this shelf. The learner finds shelf items on the reagent shelf, and large ones at the side station.</span>
      </div>
      <div className="s3d-tbar s3d-tbar--stage" role="toolbar" aria-label="Bench tools">
        <button type="button" className="is-on" aria-pressed="true"><Icon name="move" />Arrange</button>
        <i />
        <button type="button" className={snapZones ? "is-on" : ""} aria-pressed={snapZones} onClick={() => setSnapZones((v) => !v)} title="Alt bypasses snapping"><Icon name="seat" />Snap to zones</button>
        <button type="button" className={labels ? "is-on" : ""} aria-pressed={labels} onClick={() => setLabels((v) => !v)}>Labels</button>
        <i />
        <button type="button" onClick={() => engine?.frameBench()}>Front</button>
        <button type="button" onClick={() => engine?.overhead()}>Top</button>
        <button type="button" onClick={() => engine?.frameBench()}><Icon name="reset" />Reset</button>
      </div>
      <span className="s3d-sr" aria-live="polite">{onBench} on bench, {shelf.length} on shelf</span>
    </div>
  );
};

// ------------------------------------------------------------ the inspector's Equipment views

/** The original Studio's content kinds and wet states (TeacherStudio `contentKinds`), in its order. */
const CONTENT_KINDS: ContentState["kind"][] = ["empty", "liquid", "solid", "solution", "mixture", "precipitate"];
const WET_STATES: ContentState["wetState"][] = ["dry", "wet", "rinsed"];

const optionalNumber = (value: string): number | undefined => {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/**
 * TeacherStudio's `updateContents`, as written: a patch over the contents, solutes and contamination kept; the look
 * (`visualState`) can be patched too since S11, which the original Studio set only in the raw JSON.
 */
const updateContents = (
  contents: ContentState,
  patch: Partial<Pick<ContentState, "kind" | "label" | "volumeMl" | "massG" | "temperatureC" | "wetState" | "visualState">>,
): ContentState => ({
  ...contents,
  ...patch,
  label: patch.label ?? contents.label,
  solutes: contents.solutes ?? [],
  contamination: contents.contamination ?? [],
});

/** A starting value the teacher sets before class: named where it is set, not edited here. */
const SetBefore = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="s3d-field">
    <span>{label}</span>
    <p className="s3d-small">{children}</p>
  </div>
);

/**
 * Starting contents (handoff §4.5, decision recorded 2026-09-24): the original Studio's inspector
 * fields for a starting item's contents — kind, label, volume, mass, temperature and wet state —
 * and its advanced raw JSON, each written as TeacherStudio commits them. The bench keeps showing
 * the read-only summary; colours still come only from the liquid palette. A runtime-added item
 * joins the starting setup when its contents are edited.
 */
const ContentsEditor = ({ source, instance }: { source: StartingBenchSource; instance: EquipmentInstance }) => {
  const disabled = source.readOnly;
  const contents = instance.contents ?? emptyContents();
  const commitContents = (patch: Parameters<typeof updateContents>[1], what: string) =>
    source.write(`Change ${what} of ${instance.label}`, { ...instance, contents: updateContents(contents, patch) });
  const [json, setJson] = useState(() => JSON.stringify(instance, null, 2));
  const [jsonError, setJsonError] = useState<string>();
  useEffect(() => { setJson(JSON.stringify(instance, null, 2)); setJsonError(undefined); }, [instance]);
  const applyJson = () => {
    try {
      const parsed = JSON.parse(json) as EquipmentInstance;
      // TeacherStudio's merge rule for the raw JSON, unchanged.
      source.write(`Edit ${instance.label} as JSON`, {
        ...instance,
        ...parsed,
        id: parsed.id || instance.id,
        definitionId: parsed.definitionId || instance.definitionId,
        label: parsed.label || instance.label,
        location: parsed.location || instance.location,
        contents: parsed.contents ?? instance.contents ?? emptyContents(),
      });
      setJsonError(undefined);
    } catch {
      setJsonError("Starting equipment JSON must parse before it can be committed.");
    }
  };
  const volumeSet = source.setBefore(instance, "volumeMl");
  const massSet = source.setBefore(instance, "massG");
  // The looks the liquid palette draws; a look it does not know (an older file) stays listed, and contents with no
  // look say so, so the list never lies. Without that entry the list showed the palette's first look for contents
  // that had none, and choosing that look changed nothing (found in S11's fidelity review).
  const looks = useMemo(() => [...liquidStyleKeys()], []);
  const look = contents.visualState ?? "";
  return (
    <Section title="Starting contents" defaultOpen={false}>
      <label className="s3d-field"><span>Contents</span>
        <select disabled={disabled} value={contents.kind} onChange={(e) => commitContents({ kind: e.target.value as ContentState["kind"] }, "contents kind")}>
          {CONTENT_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
        </select>
      </label>
      <CommitField label="Contents label" disabled={disabled} value={contents.label} onCommit={(label) => commitContents({ label }, "contents label")} />
      <label className="s3d-field"><span>Look</span>
        <select disabled={disabled} value={look} onChange={(e) => commitContents({ visualState: e.target.value }, "look")}>
          {look ? null : <option value="">No look set</option>}
          {look && !looks.includes(look) ? <option value={look}>{look.replace(/[-_]+/g, " ")}</option> : null}
          {looks.map((key) => <option key={key} value={key}>{key.replace(/[-_]+/g, " ")}</option>)}
        </select>
      </label>
      {volumeSet ? <SetBefore label="Volume mL">{volumeSet}</SetBefore> : (
        <CommitField label="Volume mL" mono disabled={disabled} value={contents.volumeMl === undefined ? "" : String(contents.volumeMl)}
          onCommit={(v) => commitContents({ volumeMl: optionalNumber(v) }, "volume")} />
      )}
      {source.volumeBeforeClass ? (
        <label className="s3d-xcheck" title={!volumeSet && contents.volumeMl === undefined ? "Give it a volume first." : undefined}>
          <input type="checkbox" checked={Boolean(volumeSet)} disabled={disabled || (!volumeSet && contents.volumeMl === undefined)}
            onChange={(e) => source.volumeBeforeClass!(instance, e.target.checked)} />
          <span>The teacher can change this before class</span>
        </label>
      ) : null}
      {massSet ? <SetBefore label="Mass g">{massSet}</SetBefore> : (
        <CommitField label="Mass g" mono disabled={disabled} value={contents.massG === undefined ? "" : String(contents.massG)}
          onCommit={(v) => commitContents({ massG: optionalNumber(v) }, "mass")} />
      )}
      <CommitField label="Temperature C" mono disabled={disabled} value={contents.temperatureC === undefined ? "" : String(contents.temperatureC)}
        onCommit={(v) => commitContents({ temperatureC: optionalNumber(v) }, "temperature")} />
      <label className="s3d-field"><span>Wet state</span>
        <select disabled={disabled} value={contents.wetState} onChange={(e) => commitContents({ wetState: e.target.value as ContentState["wetState"] }, "wet state")}>
          {WET_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
        </select>
      </label>
      <details className="s3d-raw-json">
        <summary>Advanced raw equipment JSON</summary>
        <textarea className="s3d-mono" rows={10} disabled={disabled} value={json} onChange={(e) => setJson(e.target.value)} onBlur={() => { if (json !== JSON.stringify(instance, null, 2)) applyJson(); }} />
        {jsonError ? <p className="s3d-field__error" role="alert">{jsonError}</p> : null}
      </details>
    </Section>
  );
};

export const StartingItemInspector = ({ source, instanceId, about }: {
  source: StartingBenchSource;
  instanceId: string;
  /** What the item is for, where the mode has more to say than its kind. */
  about?: ReactNode;
}) => {
  const state = useMemo(() => startingStateOf(source.lab), [source.lab]);
  // An empty name is not taken: the field shows the name again (a new key resets what was typed).
  const [refused, setRefused] = useState(0);
  const instance = state?.equipmentInstances.find((i) => i.id === instanceId);
  if (!instance) return <p className="s3d-small">This item is no longer in the starting setup.</p>;
  const definition = equipmentById.get(instance.definitionId);
  const zones = v1InteractionZones.filter((z) => z.ownerDefinitionId === instance.definitionId).map((z) => z.id);
  const holder = instance.location === "snapZone" ? getInteractionZone(instance.snapZoneId)?.ownerDefinitionId : undefined;
  const style = definition ? resolveLiquidStyle(instance.contents, definition) : undefined;
  const authored = source.authored(instanceId);
  const disabled = source.readOnly;
  const rename = (typed: string) => {
    const label = typed.trim();
    if (!label) { setRefused((count) => count + 1); return; }
    source.write(`Rename ${instance.label} to ${label}`, { ...(authored ?? instance), label });
  };
  const placedByHand = Boolean(authored && (authored.x !== undefined || authored.y !== undefined));
  const pad = (icon: string, dx: number, dy: number, text: string, flip = false) => (
    <button type="button" className="s3d-button s3d-button--icon" aria-label={text} disabled={disabled || instance.location !== "workbench"} onClick={() => nudgeItem(source, instanceId, dx, dy)}
      style={flip ? { transform: "scaleX(-1)" } : undefined}><Icon name={icon} /></button>
  );
  return (
    <>
      <div className="s3d-eyebrow">Starting equipment</div>
      <div className="s3d-eq-preview"><Thumbnail definitionId={instance.definitionId} size={110} /></div>
      <div className="s3d-ins-title">{instance.label}</div>
      <CommitField key={`${instanceId}:${refused}`} label="Name" disabled={disabled} value={(authored ?? instance).label} onCommit={rename} />
      <dl className="s3d-kv">
        <dt>Instance</dt><dd className="s3d-mono">{instance.id}</dd>
        <dt>Location</dt><dd>{instance.location === "snapZone" ? `seated on ${holder ? equipmentById.get(holder)?.label ?? holder : "its holder"}` : instance.location}</dd>
        {catalogueSpecs(instance.definitionId).map((spec) => { const [k, ...v] = spec.split(" "); return [<dt key={`${k}-t`}>{k}</dt>, <dd key={`${k}-d`}>{v.join(" ")}</dd>]; })}
        <dt>Owned zones</dt><dd className="s3d-mono">{zones.join(", ") || "none"}</dd>
        <dt>Contents</dt>
        <dd>{style && instance.contents.kind !== "empty" ? <span className="s3d-swatch" style={{ background: style.fill }} aria-hidden="true" /> : null}{formatContentLabel(instance.contents)}</dd>
      </dl>
      {about}
      {!authored ? <div className="s3d-note">Added by the runtime because the draft requires it. Placing it or editing its contents adds it to the starting setup.</div> : null}
      <ContentsEditor source={source} instance={authored ?? instance} />
      <section className="s3d-ins-sec">
        <div className="s3d-ins-sec__head is-static">Placement</div>
        <div className="s3d-nudge">
          <div className="s3d-nudge__pad">
            <span />{pad("up", 0, 10, "Move 10 mm back")}<span />
            {pad("arrow", -10, 0, "Move 10 mm left", true)}<span className="s3d-nudge__centre"><Icon name="move" /></span>{pad("arrow", 10, 0, "Move 10 mm right")}
            <span />{pad("chev", 0, -10, "Move 10 mm forward")}<span />
          </div>
          <span className="s3d-small">Arrows move 10 mm; Shift moves 50 mm.</span>
        </div>
        {instance.location === "workbench" ? (
          <p className="s3d-small">{placedByHand ? "It stands where it was put." : "The bench's plan places it, in a free spot."}</p>
        ) : null}
      </section>
      <div className="s3d-row">
        <button type="button" className="s3d-button" disabled={disabled || instance.location !== "workbench" || !placedByHand} onClick={() => itemToBenchPlan(source, authored!)}>
          <Icon name="reset" />Let the bench place it
        </button>
        {instance.location === "shelf" ? (
          <button type="button" className="s3d-button" disabled={disabled}
            onClick={() => source.write(`Put ${instance.label} on the bench`, shelfItemToBench(authored ?? instance))}><Icon name="move" />Put on the bench</button>
        ) : <button type="button" className="s3d-button" disabled={disabled} onClick={() => itemToShelf(source, authored ?? instance)}><Icon name="tray" />Return to shelf</button>}
        {source.remove ? <button type="button" className="s3d-button s3d-button--danger-quiet" disabled={disabled} onClick={() => source.remove!(instanceId)}>Remove</button> : null}
      </div>
      {source.footnote}
    </>
  );
};

/** Every starting item, on the bench and on the shelf, for the inspector when nothing is selected. */
export const StartingInventory = ({ source }: { source: StartingBenchSource }) => {
  const state = useMemo(() => startingStateOf(source.lab), [source.lab]);
  if (!state) return <p className="s3d-small">The starting setup cannot be read yet.</p>;
  const group = (title: string, items: EquipmentInstance[]) => (
    <>
      <div className="s3d-eyebrow">{title} · {items.length}</div>
      <ul className="s3d-eq-list">
        {items.map((i) => (
          <li key={i.id}><button type="button" className="s3d-eq-list__button" onClick={() => source.select(i.id)}>
            <Thumbnail definitionId={i.definitionId} size={28} /><span>{i.label}</span><span className="s3d-mono s3d-small">{i.id}</span>
          </button></li>
        ))}
      </ul>
    </>
  );
  return (
    <>
      {group("On the bench", state.equipmentInstances.filter((i) => i.location === "workbench" || i.location === "snapZone"))}
      {group("On the shelf", state.equipmentInstances.filter((i) => i.location === "shelf"))}
      {source.footnote}
    </>
  );
};
