import * as THREE from "three";
import type { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { universalIndicatorBand } from "../../domain/universalIndicator";
import { BENCH_CENTRE_X_MM, BENCH_MM } from "../adapters/benchCoordinates";
import { fillLevelMm, type SceneContents, type SceneDescription, type SceneItem, type SceneStrip, type SceneTrayItem } from "../adapters/runtimeToScene";
import { SHELF, SIDE_STATION, type ShelfSpot } from "../adapters/shelfSpots";
import { ModelLibrary } from "../equipment3d/loadModels";
import { hasAbility } from "../equipment3d/modelAbilities";
import { equipment3dRegistry } from "../equipment3d/readiness";
import { formParts, stateParts } from "../equipment3d/switchedParts";
import type { Equipment3DEntry } from "../equipment3d/types";
import {
  applyView, clamp, clampAt, clampManual, copyView, DEFAULT_VIEW, easeInOutCubic, effectiveDistance, FAR, fitBest, fitBestSteady, FOV,
  LEVEL_PITCH, lerpView, MANUAL, NEAR, orbitBy, panBy, PRESETS, safeRects, slideBy, zoomBy, type OrbitView, type Rect,
} from "./camera/benchCamera";
import { AT_BENCH, atBenchView } from "./camera/atBench";
import { homeView } from "./camera/home";
import { makeComposer } from "./look/composer";
import { ContactShadows } from "./look/contactShadows";
import { Cutaway } from "./look/cutaway";
import { labEnvironment } from "./look/environment";
import { applyRoomLighting } from "./look/roomLighting";
import { buildRoom, roomBackground, type Room } from "./look/room";
import { RoomReflections } from "./look/roomReflections";
import { buildSpines, type Spines } from "./look/spines";
import { disposeTextures, makeTextures, type BenchTextures } from "./look/textures";
import { absorbJump, addPose, decayOffset, offsetSettled, ZERO_POSE, type CarryPose } from "./scene/carryEase";
import { carriedOriginLiftMm } from "./scene/carryLift";
import { buildContents, buildTiltingLiquid, disposeObject, liquidOpacity3D, parseCssColour } from "./scene/contents";
import { buildDisplayFace, type DisplayFace } from "./scene/displays";
import { onsetTilt, pourGeometry, pourQuaternion, rootForLip, streamGeometry, surfaceHeight, UP, vesselSlices } from "./scene/pour";
import { seatPoint, setOnPosition } from "./scene/setOn";
import { ShelfTags } from "./scene/shelfTags";
import { buildStripLayer, buildTapeLayer, drawStrip, drawTape, type MarksLayer } from "./scene/stripMarks";
import { Signals, TOKENS, type TargetRingKind } from "./scene/signals";

/**
 * The live 3D bench (plan D3, D5): an imperative three.js engine inside a thin React component,
 * synced from `runtimeToScene`. It renders on demand, and the resting scene always equals the
 * scene description it was last given (G-3). Carry previews move an item's drawing only and are
 * dropped by the next sync; nothing here commits runtime state (G-5).
 *
 * Coordinates: registry and bench millimetres are (x right, y away, z up); three.js is metres
 * (x right, y up, z toward the viewer), so (x, y, z) mm -> (x, z, -y) / 1000.
 */
export type GraphicsQuality = "high" | "balanced" | "low";

export interface BenchEngineOptions {
  quality: GraphicsQuality;
  reducedMotion: boolean;
}

interface ItemView {
  instanceId: string;
  definitionId: string;
  root: THREE.Group;
  model?: THREE.Object3D;
  contents?: THREE.Object3D;
  contentsKey: string;
  display?: DisplayFace;
  scenery?: THREE.Object3D;
  /** Scenery lying flat on the bench (a strip's white tile): in the item layer, so it never moves with the item. */
  benchScenery?: THREE.Object3D;
  entry?: Equipment3DEntry;
  /** Resting per `benchRest`: the origin's offset from the footprint centre on the bench, and its lift. */
  benchShift?: THREE.Vector3;
  benchLift?: number;
  /** The item's yaw on the bench, for carrying a `benchRest` item upright. */
  restYaw?: number;
  /** The form drawn and whether it is drawn wet (Pack 2), so they are applied only when they change. */
  formKey?: string;
  /** The model's own materials, kept while a wet look replaces them. */
  dryMaterials?: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  /** Hinged doors (Pack 2: the drying oven's), each turned about its pivot toward its goal. */
  doors?: Array<{ id: string; pivot: THREE.Object3D; stateKey: string; openRad: number; angle: number; goal: number }>;
  /** The model's own materials of parts that glow (Pack 2: a crucible under strong heat), kept while lit. */
  coolMaterials?: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  /** The model's own materials of a pH paper strip's pad, kept while it shows the indicator's colour. */
  dryPadMaterials?: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  /** Parts that flicker while shown (a flame), with their resting scale. */
  flicker?: Array<{ object: THREE.Object3D; phase: number }>;
  /** What is drawn on a chromatography strip's face and a chamber's label tape (Pack 3a). */
  marks?: MarksLayer;
  tape?: MarksLayer;
  /** On the shelf or the side station (the runtime's `shelf`): its spot, while it is there. */
  shelf?: ShelfSpot;
  /** The enlarged, never-drawn hit box it has while on the shelf. */
  shelfProxy?: THREE.Mesh;
}

/** A committed pour being drawn: advanced by the render loop, cleaned up when it ends or is cut short. */
interface PourRun {
  tick: (dt: number) => boolean;
  cleanup: () => void;
  resolve: () => void;
}

/** A vessel shown on an instrument's seat for a committed reading; `finish` returns it to its rest. */
interface SetOnRun {
  tick: (dt: number) => boolean;
  finish: () => void;
  /** Called before `finish` when the run is cut short, so it leaves its end state undrawn. */
  cancel?: () => void;
}

/**
 * A material cloned for a look (wet paper, a glowing crucible) is disposed once the model's own one, or a
 * fresh clone, replaces it; the model's own materials are shared and never disposed here.
 */
const releaseLookMaterial = (current: THREE.Material | THREE.Material[], own: THREE.Material | THREE.Material[]): void => {
  if (current === own) return;
  const owned = new Set(Array.isArray(own) ? own : [own]);
  for (const material of Array.isArray(current) ? current : [current]) if (!owned.has(material)) material.dispose();
};

/** The chart colour a dipped strip of pH paper shows (`indicatorPad`), from the pH the runtime records on it. */
const indicatorPadHex = (item: SceneItem): string | undefined => {
  const pad = item.model?.indicatorPad;
  const ph = pad ? item.apparatus?.[pad.stateKey] : undefined;
  return typeof ph === "number" ? universalIndicatorBand(ph)?.hex : undefined;
};

const MM = 0.001;
export const toWorld = (xMm: number, yMm: number, zMm = 0): THREE.Vector3 => new THREE.Vector3(xMm * MM, zMm * MM, -yMm * MM);
const DEG = Math.PI / 180;
/** The Studio turntable's turn, rad/s (what OrbitControls' autoRotateSpeed 1.6 gave). */
const TURNTABLE_RAD_PER_S = ((2 * Math.PI) / 60) * 1.6;

/** A camera pose to come back to (Examine): the microarray lab's orbit view. */
export type CameraPose = OrbitView;

/** Show me's timeline (§5.9), seconds: pulse the source, carry the ghost, pulse the target. */
const DEMO = { source: 0.7, travel: 1.2, target: 0.8 };
/**
 * A held pipette dipped to draw a level back up (decided 2026-10-10): its tip goes this far under the surface,
 * over this long each way. The tip stays clear of the vessel's floor.
 */
const DIP = { depthMm: 3, seconds: 0.22, floorMm: 2 };
/**
 * A slender item lying on the bench (a spatula, a stirring rod) is a few pixels tall on screen, so
 * an invisible box over it takes the pick: at least this tall and this wide, in millimetres.
 */
const PICK_PROXY = { belowHeightMm: 10, heightMm: 16, minWidthMm: 24 };
/**
 * On the shelf every item is farther away than on the bench: its hit box is its drawn extent grown to at least this
 * size (mm), and up to `padMm` wider than the item (the shelf in place of the tray, decided 2026-10-11).
 */
const SHELF_PICK = { minWidthMm: 44, minHeightMm: 60, padMm: 10 };
/**
 * Seen from Home a shelf item is a few millimetres a pixel, so a press within this many pixels of its centre takes it
 * too (a 44 px touch target), the nearest when two are that close; the ray and its hit box come first.
 */
const SHELF_REACH_PX = 22;
const PICK_PROXY_MATERIAL = new THREE.MeshBasicMaterial();

/**
 * Graphics tiers. Pixel-ratio cap, MSAA, key shadow map and bloom are the DNA microarray 3D lab's
 * (`3d-v3/renderer.js:114`, adopted 2026-10-03/04); contact shadows and texture sizes are Lab Studio's. The natural
 * room (2026-10-12) adds live ambient occlusion on High and Balanced, and sizes the cube its reflections are captured in.
 */
const QUALITY: Record<GraphicsQuality, { pixelRatio: number; samples: number; shadowMap: number; bloom: boolean; contact: number; textures: "full" | "reduced"; ao: boolean; reflections: number }> = {
  high: { pixelRatio: 1.6, samples: 4, shadowMap: 2048, bloom: true, contact: 1024, textures: "full", ao: true, reflections: 256 },
  balanced: { pixelRatio: 1.25, samples: 4, shadowMap: 2048, bloom: true, contact: 512, textures: "full", ao: true, reflections: 256 },
  low: { pixelRatio: 1, samples: 0, shadowMap: 1024, bloom: false, contact: 256, textures: "reduced", ao: false, reflections: 128 },
};

export const webgl2Available = (): boolean => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};

export class BenchEngine {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, NEAR, FAR);
  private readonly renderer: THREE.WebGLRenderer;
  /** The microarray lab's bench view (camera/benchCamera.ts), decided 2026-10-03/04. */
  private view: OrbitView = DEFAULT_VIEW();
  /** Set while an item is held, so a touch drag carries it instead of moving the camera. */
  private cameraHeld = false;
  private turntable = false;
  private camDrag?: { id: number; button: number; mode: "orbit" | "pan" | "slide"; x: number; y: number; startX: number; startY: number; drag: boolean };
  private readonly touches = new Map<number, { x: number; y: number }>();
  private touchGesture?: { startX: number; startY: number; x: number; y: number; drag: boolean; span?: number; manual: boolean };
  private detachCameraInput?: () => void;
  private composer: EffectComposer;
  private readonly textures: BenchTextures;
  private readonly models: ModelLibrary;
  private readonly contact: ContactShadows;
  private readonly reflections: RoomReflections;
  /** The teaching-lab room and its lights (scenery, G-8). */
  private readonly room: Room;
  /** Scenery in the camera's way fades out (the lab room, 2026-10-16; look/cutaway.ts). */
  private readonly cutaway = new Cutaway();
  private cutawaySeen = false;
  private spines?: Spines;
  private readonly signals = new Signals();
  private readonly items = new Map<string, ItemView>();
  private readonly itemLayer = new THREE.Group();
  /** Items on the runtime's shelf, drawn on their spots: never picked as bench items (`pickShelf`). */
  private readonly shelfLayer = new THREE.Group();
  /** The bench's own furniture, loaded once and tied to no item: the reagent shelf (D9 scenery). */
  private readonly furniture = new THREE.Group();
  private readonly shelfTags = new ShelfTags();
  private readonly furnitureReady: Promise<void>;
  private readonly raycaster = new THREE.Raycaster();
  private readonly benchPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private frame = 0;
  private dirty = true;
  private shadowsDirty = true;
  private lastTime = 0;
  private tween?: { from: OrbitView; to: OrbitView; t: number; duration: number };
  private carried?: { instanceId: string; position: THREE.Vector3; lift: number };
  /**
   * The carried item's glide (scene/carryEase.ts): its aim, what is left of the glide, the pour target it faces, and the
   * one it faced while a pour cue tilts back upright.
   */
  private carryEase?: { instanceId: string; goal: CarryPose; offset: CarryPose; pourToward?: string; easingToward?: string };
  private beaconId: string | null = null;
  private demo?: { sourceId: string; targetId?: string; viaId?: string; t: number; ghost?: THREE.Object3D; material?: THREE.Material;
    from?: THREE.Vector3; via?: THREE.Vector3; to?: THREE.Vector3 };
  private syncGeneration = 0;
  private syncing: Promise<void> = Promise.resolve();
  /** The last scene drawn, and where each item rests in it, for carry previews. */
  private lastScene?: SceneDescription;
  private readonly restPositions = new Map<string, THREE.Vector3>();
  private readonly restQuaternions = new Map<string, THREE.Quaternion>();
  private pour?: PourRun;
  private setOn?: SetOnRun;
  /** A control being pressed: its objects move into the panel and back (presentation only). */
  private controlPress?: { objects: THREE.Object3D[]; rest: THREE.Vector3[]; offset: THREE.Vector3; t: number };
  /** The control the guided cue lights, if any. */
  private controlCue?: { instanceId: string; controlId: string };
  /** A scoop drawn on a carried tool (a spatula dipped into a solid): a carry cue only (G-3). */
  private toolLoad?: { instanceId: string; object: THREE.Object3D };
  /** A committed tool transfer being drawn: the tool tips its scoop onto the target. */
  private toolRun?: SetOnRun;
  /** A pipette held over a vessel while liquid is added a drop at a time (decided 2026-10-02). */
  private held?: { itemId: string; overId: string };
  /**
   * How far the held pipette is lowered into its dip (0 over the vessel, 1 in), where it is going, and who waits
   * for it to get there.
   */
  private heldDip: { at: number; goal: number; depthMm?: number; waiting: Array<{ goal: number; resolve: (arrived: boolean) => void }> } =
    { at: 0, goal: 0, waiting: [] };
  /**
   * A wash bottle held over what it rinses between the squirts of a counted rinse (decided
   * 2026-10-05), with the boat it rinses held tipped over the funnel, and where each goes back to
   * after the last squirt. Like a held pipette, the hold outlasts each sync. `away` keeps every
   * squirt on the same side, so nothing jumps between them.
   */
  private squirtHold?: {
    sourceId: string;
    away: THREE.Vector3;
    source: { pos: THREE.Vector3; quat: THREE.Quaternion };
    sourceRest: { pos: THREE.Vector3; quat: THREE.Quaternion };
    viaId?: string;
    via?: { pos: THREE.Vector3; quat: THREE.Quaternion };
    viaRest?: { pos: THREE.Vector3; quat: THREE.Quaternion };
  };
  /** Drops falling from a held pipette: presentation only. */
  private droplets: Array<{ mesh: THREE.Mesh; from: number; to: number; t: number }> = [];
  /** A stoppered vessel being drawn inverted to mix, after the runtime has counted the inversion. */
  private mixRun?: SetOnRun;
  /** Where a carried item was drawn when it was released, so a pour it starts carries on from there. */
  private releasedCarry?: { instanceId: string; position: THREE.Vector3; quaternion: THREE.Quaternion; at: number };
  private disposed = false;
  /** Called after a sync finishes loading, and when the camera moves, so overlays can re-project. */
  onChange?: () => void;
  onManualCamera?: () => void;
  /** A right click without a drag (the microarray lab cancels the motion in progress with it). */
  onCameraClick?: () => void;
  /** Any mouse press or wheel on the bench: mouse and hand control exclude each other (`app.js:78`). */
  onMouseInput?: () => void;
  /** Whether a left press on empty bench may slide the view: not while an item is carried (a press then sets it down). */
  canSlideBench?: () => boolean;
  /** GLB bytes downloaded of those requested, and how many models are still loading (§5.2). */
  onLoadProgress?: (loadedBytes: number, totalBytes: number, pending: number) => void;
  /** The free rectangles of the canvas around open panels (`safeRects`); framing fits into them. */
  safeAreas?: Rect[];

  constructor(private readonly canvas: HTMLCanvasElement, private options: BenchEngineOptions) {
    const q = QUALITY[options.quality];
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    // Linear HDR into the composer; its last pass tone-maps and encodes (look/composer.ts).
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    // Filtered over the key light's shadow radius (room.ts); three folds its old PCFSoftShadowMap into this.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.localClippingEnabled = true; // a tilting source's liquid is cut level (pour.ts)

    this.textures = makeTextures(q.textures);
    // The room, its lights and its reflections (the natural room, 2026-10-12): the room is captured into the
    // reflection map once built, lit for that first capture by the microarray lab's analytic room (decided 2026-10-03/04),
    // and again once the shelf has loaded. The map gives reflections only; the hemisphere light is the ambient
    // (look/roomLighting.ts). The clear colour shows only from outside the room.
    const firstLight = labEnvironment(this.renderer);
    this.scene.environment = firstLight;
    this.scene.background = roomBackground();
    this.room = buildRoom({ textures: this.textures, shadowMapSize: q.shadowMap, onTextureChange: () => this.requestRender() });
    this.scene.add(this.room.group, this.room.lights);
    applyRoomLighting(this.room.group);
    for (const [name, part] of Object.entries(this.room.cut)) if (part) this.cutaway.add(name as keyof Room["cut"], part);
    this.reflections = new RoomReflections(this.renderer, q.reflections);
    // The captures see the room whole, whatever the cutaway has faded.
    const environment = this.cutaway.whole(() => this.reflections.capture(this.scene, new Set([this.room.group, this.room.lights])));
    this.scene.environment = environment;
    firstLight.dispose();
    this.models = new ModelLibrary(this.textures);
    this.models.environment = environment;
    this.models.onProgress = (loaded, total, pending) => this.onLoadProgress?.(loaded, total, pending);
    this.contact = new ContactShadows({ width: BENCH_MM.width * MM, depth: BENCH_MM.depth * MM, resolution: q.contact, blur: 2.2, opacity: 0.72 });
    // Under the working area, which is not centred on the world origin (it reaches farther left, 2026-11-09).
    this.contact.group.position.x = BENCH_CENTRE_X_MM * MM;
    this.furniture.name = "bench furniture (scenery)";
    this.shelfLayer.name = "shelf items";
    this.scene.add(this.contact.group, this.furniture, this.shelfTags.group, this.itemLayer, this.shelfLayer, this.signals.group);
    this.shelfShown = new Promise((resolve) => {
      this.releaseShelf = () => { window.clearTimeout(this.shelfFallback); resolve(); };
    });
    this.furnitureReady = this.shelfShown.then(() => this.loadFurniture());

    this.detachCameraInput = this.attachCameraInput();
    this.composer = makeComposer(this.renderer, this.scene, this.camera, { samples: q.samples, bloom: q.bloom, ao: q.ao });
    this.resize();
  }

  /** The reagent shelf, once (decision D9 scenery): its model from the registry, never picked. */
  /**
   * The shelf's items load once the bench has been shown (`showShelf`, called by the player when its loader has gone),
   * or 1.5 s after the first sync has drawn the bench, for a host that never calls it. Loaded with the bench, they held the first step back by about a
   * second on transmittance-dilution, whose 13 start on the shelf (SwiftShader, 2026-10-11).
   */
  private readonly shelfShown: Promise<void>;
  private releaseShelf: () => void = () => undefined;
  private shelfFallback?: number;

  showShelf(): void {
    this.releaseShelf();
  }

  private async loadFurniture(): Promise<void> {
    const entry = equipment3dRegistry.entries.find((candidate) => candidate.scenery && candidate.definitionId === SHELF.id);
    if (!entry) return;
    try {
      // Our section and the island spines beyond our station: more of the shelf's sections, with the lattice rods over
      // the neighbouring station (the lab room, 2026-10-16; look/spines.ts). Each is merged by material (the shelf's
      // fittings made it 50 meshes), and each spine is faded by the cutaway on its own.
      const rodsEntry = equipment3dRegistry.entries.find((candidate) => candidate.scenery && candidate.definitionId === "spine-rods");
      const [source, rods] = await Promise.all([this.models.instance(entry), rodsEntry ? this.models.instance(rodsEntry).catch(() => null) : null]);
      if (this.disposed) return;
      this.spines = buildSpines(source, rods);
      const shelf = this.spines.own;
      shelf.name = `scenery:${SHELF.id}`;
      shelf.position.copy(toWorld(SHELF.centre.xMm, SHELF.centre.yMm));
      this.furniture.add(shelf, this.spines.neighbour, this.spines.far);
      this.cutaway.add("neighbourSpine", this.spines.neighbour);
      this.cutaway.add("farIsland", this.spines.far);
      // The room's reflections take the shelf and the spines in too (the same map, so every material keeps it).
      applyRoomLighting(this.furniture);
      this.cutaway.whole(() => this.reflections.capture(this.scene, new Set([this.room.group, this.room.lights, this.furniture])));
      this.shadowsDirty = true;
      this.requestRender();
    } catch {
      // Without its model the items still stand on their spots; the room is unchanged.
    }
  }

  get canvasElement(): HTMLCanvasElement {
    return this.canvas;
  }

  setOptions(options: Partial<BenchEngineOptions>): void {
    this.options = { ...this.options, ...options };
    this.requestRender();
  }

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.updateCamera();
    this.requestRender();
  }

  requestRender(): void {
    this.dirty = true;
    if (!this.frame && !this.disposed) this.frame = requestAnimationFrame((t) => this.renderFrame(t));
  }

  private renderFrame(time: number): void {
    this.frame = 0;
    const dt = this.lastTime ? Math.min(0.1, (time - this.lastTime) / 1000) : 0;
    this.lastTime = time;
    let animating = this.signals.tick(dt, this.options.reducedMotion);
    if (this.cutaway.tick(dt, this.options.reducedMotion)) animating = true;
    if (this.demo) animating = this.tickDemo(dt) || animating;
    if (this.pour) {
      if (this.pour.tick(dt)) animating = true;
      else this.stopPour();
    }
    if (this.setOn) {
      if (this.setOn.tick(dt)) animating = true;
      else this.stopSetOn();
    }
    if (this.toolRun) {
      if (this.toolRun.tick(dt)) animating = true;
      else this.stopToolRun();
    }
    if (this.mixRun) {
      if (this.mixRun.tick(dt)) animating = true;
      else this.stopMixRun();
    }
    if (this.drainRun) {
      if (this.drainRun.tick(dt)) animating = true;
      else this.stopDrainRun();
    }
    if (this.held && this.heldDip.at !== this.heldDip.goal) {
      const dip = this.heldDip;
      const step = dt / DIP.seconds;
      dip.at = dip.goal > dip.at ? Math.min(dip.goal, dip.at + step) : Math.max(dip.goal, dip.at - step);
      this.poseHeld();
      this.settleDip();
      animating = true;
    }
    if (this.tickDoors(dt)) animating = true;
    if (this.tickFlicker(time)) animating = true;
    if (this.droplets.length) {
      for (const drop of this.droplets) {
        drop.t = Math.min(1, drop.t + dt / 0.22);
        drop.mesh.position.y = drop.from + (drop.to - drop.from) * drop.t * drop.t;
      }
      for (const drop of this.droplets.filter((d) => d.t >= 1)) {
        this.scene.remove(drop.mesh);
        drop.mesh.geometry.dispose();
      }
      this.droplets = this.droplets.filter((d) => d.t < 1);
      animating = true;
    }
    if (this.controlPress) {
      const press = this.controlPress;
      press.t += dt;
      // In over 80 ms, back over 80 ms.
      const depth = press.t < 0.08 ? press.t / 0.08 : Math.max(0, 1 - (press.t - 0.08) / 0.08);
      press.objects.forEach((object, i) => object.position.copy(press.rest[i]).addScaledVector(press.offset, depth));
      if (press.t >= 0.16) this.controlPress = undefined;
      animating = true;
    }
    // A carried item gliding across a jump in its aim (scene/carryEase.ts).
    if (this.carryEase && !offsetSettled(this.carryEase.offset)) {
      this.carryEase.offset = decayOffset(this.carryEase.offset, dt);
      this.drawCarryEase();
      if (!offsetSettled(this.carryEase.offset)) animating = true;
    }
    if (this.turntable && !this.options.reducedMotion && !this.tween) {
      this.view.yaw += TURNTABLE_RAD_PER_S * dt;
      this.updateCamera();
      animating = true;
    }
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + (tw.duration > 0 ? dt / tw.duration : 1));
      this.view = lerpView(tw.from, tw.to, easeInOutCubic(tw.t));
      this.updateCamera();
      if (tw.t >= 1) this.tween = undefined;
      else animating = true;
      this.onChange?.();
    }
    // Every material is lit as the microarray lab lights its surfaces (patched once, when first drawn).
    applyRoomLighting(this.scene);
    if (this.shadowsDirty) {
      // Contact shadows are cast by equipment on the bench only, never by the room, the shelf or what stands on it.
      this.room.group.visible = false;
      this.furniture.visible = this.shelfLayer.visible = this.shelfTags.group.visible = false;
      this.contact.update(this.renderer, this.scene);
      this.room.group.visible = true;
      this.furniture.visible = this.shelfLayer.visible = this.shelfTags.group.visible = true;
      this.shadowsDirty = false;
    }
    this.composer.render();
    this.dirty = false;
    if (animating) this.requestRender();
    else this.lastTime = 0;
  }

  // ---------------------------------------------------------------- sync from runtime state

  /** Draw exactly this scene. Models load asynchronously; each item appears when its model is ready. */
  sync(description: SceneDescription): Promise<void> {
    const run = this.runSync(description);
    this.syncing = run;
    return run;
  }

  /** Resolves once the latest sync has drawn every item, so bounds used for framing are real. */
  async settled(): Promise<void> {
    let pending: Promise<void>;
    do {
      pending = this.syncing;
      await pending;
    } while (pending !== this.syncing && !this.disposed);
  }

  private async runSync(description: SceneDescription): Promise<void> {
    const generation = ++this.syncGeneration;
    this.stopPour();
    this.carried = undefined;
    this.carryEase = undefined;
    const tray = description.tray ?? [];
    const wanted = new Set([...description.bench, ...tray].map((item) => item.instanceId));
    for (const [id, view] of this.items) {
      if (!wanted.has(id)) {
        view.root.removeFromParent();
        if (view.benchScenery) this.itemLayer.remove(view.benchScenery);
        if (view.contents) disposeObject(view.contents);
        this.items.delete(id);
      }
    }
    // The shelf's models load after the bench's and are not waited for: the bench is ready, and the step can start, as
    // soon as its own items are drawn; each shelf item appears on its spot as its model arrives (`shelfShown`).
    await Promise.all(description.bench.map((item) => this.ensureItem(item)));
    if (generation !== this.syncGeneration || this.disposed) return;
    const shelfLoading = Promise.all([...tray.map((item) => this.ensureItem(item, item.spot)), this.furnitureReady]);
    const byId = new Map(description.bench.map((item) => [item.instanceId, item]));
    const placed = new Set<string>();
    const place = (item: SceneItem, depth = 0): void => {
      if (placed.has(item.instanceId) || depth > 6) return;
      const view = this.items.get(item.instanceId);
      if (!view) return;
      view.benchShift = undefined;
      view.benchLift = undefined;
      // Scenery lying on the bench (a strip's white tile) lies flat at its own point, under the item or where it lay.
      if (item.benchScenery && view.benchScenery) {
        view.benchScenery.position.copy(toWorld(item.benchScenery.point.xMm, item.benchScenery.point.yMm));
        view.benchScenery.rotation.set(0, item.benchScenery.point.yawDeg * DEG, 0);
      }
      if (item.placement.kind === "bench") {
        const yaw = item.placement.point.yawDeg * DEG;
        view.root.position.copy(toWorld(item.placement.point.xMm, item.placement.point.yMm));
        view.root.rotation.set(0, yaw, 0);
        view.restYaw = yaw;
        // A model authored in its working pose rests as the real object does (a funnel mouth-down,
        // a pipette lying flat): turned, lifted, and moved so its footprint centres on its point. In use (a Buchner
        // funnel over the filter flask seated beneath it), it stands in its working pose.
        const rest = item.inUse ? undefined : item.model?.benchRest;
        if (rest) {
          view.root.rotation.set(rest.rollDeg * DEG, yaw, 0, "YXZ");
          const shift = new THREE.Vector3(rest.shiftMm[0] * MM, 0, -rest.shiftMm[1] * MM).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
          view.root.position.add(shift);
          view.root.position.y = rest.liftMm * MM;
          view.benchShift = shift;
          view.benchLift = rest.liftMm * MM;
        }
        // An item standing in scenery (a tube in its rack) rests on the seat, above the bench.
        const seat = item.scenery?.model.sceneryFor?.seatsMm[item.scenery.seatIndex];
        if (seat) view.root.position.y = seat[2] * MM;
        // An item lying on scenery (a strip, and the ruler beside it, on the white tile) lies on its top.
        if (item.restOnMm) view.root.position.y += item.restOnMm * MM;
      } else {
        const parentItem = byId.get(item.placement.parentInstanceId);
        const parent = this.items.get(item.placement.parentInstanceId);
        if (parentItem) place(parentItem, depth + 1);
        if (parent) {
          // The parent's whole orientation, so a pump on a pipette lying on the bench lies with it.
          this.poseOnParent(view, parent, item.placement.anchorMm, item.placement.yawDeg, item.placement.leanDeg);
        }
      }
      placed.add(item.instanceId);
    };
    description.bench.forEach((item) => place(item));
    // On the shelf: stood on its spot as on the bench, then raised to its tier (or the side station's worktop).
    for (const item of tray) {
      place(item);
      const view = this.items.get(item.instanceId);
      if (view) view.root.position.y += item.spot.zMm * MM;
    }
    // The tags too wait for the bench to be shown (their first frame compiles their material).
    void this.shelfShown.then(() => {
      if (generation !== this.syncGeneration || this.disposed) return;
      this.shelfTags.update(tray);
      this.requestRender();
    });
    if (this.held) this.poseHeld(description);
    if (this.squirtHold) this.poseSquirtHold();
    if (this.toolHeld) this.poseToolHeld();
    for (const item of description.bench) this.updateItem(item);
    for (const item of tray) if (this.items.get(item.instanceId)?.model) this.updateItem(item);
    // World matrices normally refresh at the next render; picking, labels and framing can run
    // before it, so they are brought up to date with the scene now.
    this.itemLayer.updateMatrixWorld(true);
    this.shelfLayer.updateMatrixWorld(true);
    this.lastScene = description;
    this.restPositions.clear();
    this.restQuaternions.clear();
    this.items.forEach((view, id) => {
      this.restPositions.set(id, view.root.position.clone());
      this.restQuaternions.set(id, view.root.quaternion.clone());
    });
    // The beacon follows its item to where this sync put it: an item that has just arrived is
    // placed only now, after the beacon was set for it.
    if (!this.demo) this.placeBeacon(this.beaconId);
    // So does the selection ring: a tool put back after a released carry (the tongs, Pack 2) leaves no ring behind.
    if (this.selectedId) this.setSelected(this.selectedId);
    this.shadowsDirty = true;
    this.requestRender();
    this.onChange?.();
    this.shelfFallback ??= window.setTimeout(() => this.releaseShelf(), 1500);
    void shelfLoading.then(() => {
      if (generation !== this.syncGeneration || this.disposed) return;
      for (const item of tray) this.updateItem(item);
      this.shelfLayer.updateMatrixWorld(true);
      if (!this.demo) this.placeBeacon(this.beaconId);
      this.shadowsDirty = true;
      this.requestRender();
      this.onChange?.();
    });
  }

  private async ensureItem(item: SceneItem, shelf?: ShelfSpot): Promise<void> {
    let view = this.items.get(item.instanceId);
    if (!view) {
      const root = new THREE.Group();
      root.name = `item:${item.instanceId}`;
      root.userData.instanceId = item.instanceId;
      view = { instanceId: item.instanceId, definitionId: item.definitionId, root, contentsKey: "", entry: item.model };
      this.items.set(item.instanceId, view);
    }
    // On the shelf its own layer, else the bench's; an item taken off the shelf (or put back) changes layer.
    const layer = shelf ? this.shelfLayer : this.itemLayer;
    if (view.root.parent !== layer) layer.add(view.root);
    view.shelf = shelf;
    if (!shelf && view.shelfProxy) {
      view.shelfProxy.removeFromParent();
      view.shelfProxy.geometry.dispose();
      view.shelfProxy = undefined;
    }
    // A shelf model waits until the bench has been shown: parsed alongside, the shelf held the first step back.
    if (shelf && item.model && !view.model) await this.shelfShown;
    if (item.model && !view.model) {
      const model = await this.models.instance(item.model);
      if (this.disposed || this.items.get(item.instanceId) !== view) return;
      model.traverse((object) => { object.userData.instanceId = item.instanceId; });
      // An instrument's controls (a TARE key): tagged for picking, each mesh with its own material
      // so a press or a cue on this key never changes another part or another instance.
      for (const control of item.model.controls ?? []) {
        model.traverse((object) => {
          if (!control.objects.includes(object.name)) return;
          object.userData.controlId = control.id;
          const mesh = object as THREE.Mesh;
          if (mesh.isMesh) mesh.material = (mesh.material as THREE.Material).clone();
        });
      }
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      if (!bounds.isEmpty() && size.y < PICK_PROXY.belowHeightMm * MM) {
        // Never drawn (raycasts do not check visibility), and not a shadow caster.
        const proxy = new THREE.Mesh(new THREE.BoxGeometry(Math.max(size.x, PICK_PROXY.minWidthMm * MM), PICK_PROXY.heightMm * MM,
          Math.max(size.z, PICK_PROXY.minWidthMm * MM)), PICK_PROXY_MATERIAL);
        const centre = bounds.getCenter(new THREE.Vector3());
        proxy.position.set(centre.x, bounds.min.y + (PICK_PROXY.heightMm * MM) / 2, centre.z);
        proxy.visible = false;
        proxy.name = "pick-proxy";
        proxy.userData.instanceId = item.instanceId;
        model.add(proxy);
      }
      view.model = model;
      view.root.add(model);
    }
    if (shelf && view.model && !view.shelfProxy) {
      // A shelf item's hit box: its drawn extent, grown so a capillary or a pencil is as easy to take as a bottle.
      view.model.updateWorldMatrix(true, false);
      const bounds = new THREE.Box3().setFromObject(view.model);
      bounds.applyMatrix4(view.model.matrixWorld.clone().invert());
      if (!bounds.isEmpty()) {
        const size = bounds.getSize(new THREE.Vector3());
        const grow = (v: number, min: number) => Math.max(v + SHELF_PICK.padMm * MM, min * MM);
        const proxy = new THREE.Mesh(new THREE.BoxGeometry(grow(size.x, SHELF_PICK.minWidthMm), grow(size.y, SHELF_PICK.minHeightMm),
          grow(size.z, SHELF_PICK.minWidthMm)), PICK_PROXY_MATERIAL);
        const centre = bounds.getCenter(new THREE.Vector3());
        proxy.position.set(centre.x, bounds.min.y + grow(size.y, SHELF_PICK.minHeightMm) / 2, centre.z);
        proxy.visible = false;
        proxy.castShadow = false;
        proxy.name = "shelf-pick-proxy";
        proxy.userData.instanceId = item.instanceId;
        view.model.add(proxy);
        view.shelfProxy = proxy;
      }
    }
    if (item.scenery && !view.scenery) {
      const rack = await this.models.instance(item.scenery.model);
      if (this.disposed || this.items.get(item.instanceId) !== view) return;
      // Scenery is drawn with its item and never picked (decision D9).
      rack.traverse((object) => { (object as THREE.Mesh).raycast = () => undefined; });
      const seat = item.scenery.model.sceneryFor?.seatsMm[item.scenery.seatIndex] ?? [0, 0, 0];
      rack.position.set(-seat[0] * MM, -seat[2] * MM, seat[1] * MM);
      view.scenery = rack;
      view.root.add(rack);
    }
    if (item.benchScenery && !view.benchScenery) {
      const tile = await this.models.instance(item.benchScenery.model);
      if (this.disposed || this.items.get(item.instanceId) !== view) return;
      if (!view.benchScenery) {
        // Never picked (decision D9), and outside the item's root, so a carry or a hang leaves it lying where it is.
        tile.traverse((object) => { (object as THREE.Mesh).raycast = () => undefined; });
        tile.name = `scenery:${item.benchScenery.sceneryId}`;
        view.benchScenery = tile;
        this.itemLayer.add(tile);
      }
    } else if (!item.benchScenery && view.benchScenery) {
      this.itemLayer.remove(view.benchScenery);
      view.benchScenery = undefined;
    }
  }

  /**
   * Show the item's form (a filter paper flat, folded or as a cone) and its wet look (Pack 2, decided
   * 2026-10-05): presentation only, from the scene the runtime state gives (G-3).
   */
  private applyForm(view: ItemView, item: SceneItem): void {
    const model = view.model;
    const doorKey = (item.model?.doors ?? []).map((door) => item.apparatus?.[door.stateKey] ?? "").join(",");
    const shownByState = stateParts(item.model, item.apparatus);
    const glowing = Boolean(item.model?.glow && item.apparatus?.[item.model.glow.stateKey] === true);
    const padHex = indicatorPadHex(item);
    const key = `${item.form ?? ""}|${item.wet ? "wet" : "dry"}|${doorKey}|${shownByState ? [...shownByState.shown].join(",") : ""}|${glowing}|${padHex ?? ""}`;
    if (!model || view.formKey === key) return;
    view.formKey = key;
    this.applyDoors(view, item);
    if (shownByState) {
      model.traverse((object) => { if (shownByState.listed.has(object.name)) object.visible = shownByState.shown.has(object.name); });
    }
    this.applyGlow(view, item, glowing);
    this.applyIndicatorPad(view, item, padHex);
    if (item.model?.flicker?.length && !view.flicker) {
      const flickering = new Set(item.model.flicker);
      view.flicker = [];
      model.traverse((object) => { if (flickering.has(object.name)) view.flicker!.push({ object, phase: view.flicker!.length * 1.7 }); });
    }
    this.requestRender();
    const formed = formParts(item.model, item.form);
    if (formed) {
      model.traverse((object) => { if (formed.listed.has(object.name)) object.visible = formed.shown.has(object.name); });
    }
    if (!item.model?.wetLook) return;
    view.dryMaterials ??= new Map();
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || object.name === "pick-proxy") return;
      if (!view.dryMaterials!.has(mesh)) view.dryMaterials!.set(mesh, mesh.material);
      const dry = view.dryMaterials!.get(mesh)!;
      releaseLookMaterial(mesh.material, dry);
      if (!item.wet) { mesh.material = dry; return; }
      // Wet paper: greyer and translucent, as water fills its pores.
      const wet = (Array.isArray(dry) ? dry[0] : dry).clone() as THREE.MeshStandardMaterial;
      wet.color?.multiplyScalar(0.78);
      wet.roughness = 0.55;
      wet.transparent = true;
      wet.opacity = 0.86;
      mesh.material = wet;
    });
  }

  /** A dull red glow on the parts the model names while the runtime records strong heat (Pack 2). */
  private applyGlow(view: ItemView, item: SceneItem, glowing: boolean): void {
    const glow = item.model?.glow;
    if (!glow || !view.model) return;
    const parts = new Set(glow.objects);
    view.coolMaterials ??= new Map();
    view.model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      // A part with more than one material arrives from glTF as a group of meshes under its name.
      if (!mesh.isMesh || !(parts.has(object.name) || parts.has(object.parent?.name ?? ""))) return;
      if (!view.coolMaterials!.has(mesh)) view.coolMaterials!.set(mesh, mesh.material);
      const cool = view.coolMaterials!.get(mesh)!;
      releaseLookMaterial(mesh.material, cool);
      if (!glowing) { mesh.material = cool; return; }
      const heat = (material: THREE.Material): THREE.Material => {
        const hot = material.clone() as THREE.MeshStandardMaterial;
        // Dull red heat: the glaze darkens toward red and glows, drawn plainly enough to read on the bench.
        hot.color?.lerp(new THREE.Color(0.75, 0.22, 0.1), 0.6);
        if (hot.emissive) { hot.emissive.setRGB(0.7, 0.1, 0.02); hot.emissiveIntensity = 1.4; }
        return hot;
      };
      mesh.material = Array.isArray(cool) ? cool.map(heat) : heat(cool);
    });
  }

  /**
   * A dipped strip of pH paper (the pH paper atom, 2026-12-24): its pad drawn in the chart's colour for the whole pH the
   * runtime records on the strip, matt as wet paper is; the model's own material before it is dipped.
   */
  private applyIndicatorPad(view: ItemView, item: SceneItem, hex: string | undefined): void {
    const pad = item.model?.indicatorPad;
    if (!pad || !view.model) return;
    const parts = new Set(pad.objects);
    view.dryPadMaterials ??= new Map();
    view.model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !(parts.has(object.name) || parts.has(object.parent?.name ?? ""))) return;
      if (!view.dryPadMaterials!.has(mesh)) view.dryPadMaterials!.set(mesh, mesh.material);
      const dry = view.dryPadMaterials!.get(mesh)!;
      releaseLookMaterial(mesh.material, dry);
      if (!hex) { mesh.material = dry; return; }
      const tint = (material: THREE.Material): THREE.Material => {
        const wet = material.clone() as THREE.MeshPhysicalMaterial;
        wet.color?.set(hex);
        wet.roughness = 0.85;
        if ("clearcoat" in wet) wet.clearcoat = 0;
        // The dry paper's pale sheen would wash the colour out at a glancing view; wet paper has none.
        if ("sheen" in wet) wet.sheen = 0;
        wet.normalMap = null;
        return wet;
      };
      mesh.material = Array.isArray(dry) ? dry.map(tint) : tint(dry);
    });
  }

  /** Flames flicker slightly while shown; returns whether any is drawn, so the loop keeps running. */
  private tickFlicker(time: number): boolean {
    if (this.options.reducedMotion) return false;
    let any = false;
    for (const view of this.items.values()) {
      for (const part of view.flicker ?? []) {
        if (!part.object.visible) continue;
        any = true;
        const t = time / 1000 + part.phase;
        const wobble = 1 + 0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 29 + 1.3);
        part.object.scale.set(1 + 0.025 * Math.sin(t * 17), wobble, 1 + 0.025 * Math.sin(t * 19 + 0.7));
      }
    }
    return any;
  }

  /**
   * Hinged doors (Pack 2: the drying oven's): each door's parts are gathered once under a pivot on its
   * hinge, then swung out toward the viewer while the runtime records it open, over 0.45 s (at once under
   * reduced motion). Presentation only (G-3).
   */
  private applyDoors(view: ItemView, item: SceneItem): void {
    const model = view.model;
    const doors = item.model?.doors;
    if (!model || !doors?.length) return;
    if (!view.doors) {
      model.updateMatrixWorld(true);
      view.doors = doors.map((door) => {
        const pivot = new THREE.Group();
        pivot.name = `door-pivot:${door.id}`;
        pivot.position.set(door.hingeMm[0] * MM, 0, -door.hingeMm[1] * MM);
        model.add(pivot);
        pivot.updateMatrixWorld(true);
        const parts: THREE.Object3D[] = [];
        model.traverse((object) => { if (door.objects.includes(object.name)) parts.push(object); });
        for (const part of parts) pivot.attach(part);
        return { id: door.id, pivot, stateKey: door.stateKey, openRad: -door.openDeg * DEG, angle: 0, goal: 0 };
      });
    }
    for (const door of view.doors) {
      door.goal = item.apparatus?.[door.stateKey] === "open" ? door.openRad : 0;
      if (this.options.reducedMotion) { door.angle = door.goal; door.pivot.rotation.y = door.angle; }
    }
    this.requestRender();
  }

  /** Turns doors toward their goals; returns whether any is still moving. */
  private tickDoors(dt: number): boolean {
    let moving = false;
    for (const view of this.items.values()) {
      for (const door of view.doors ?? []) {
        if (door.angle === door.goal) continue;
        const step = (Math.abs(door.openRad) / 0.45) * dt;
        door.angle = Math.abs(door.goal - door.angle) <= step ? door.goal : door.angle + Math.sign(door.goal - door.angle) * step;
        door.pivot.rotation.y = door.angle;
        this.shadowsDirty = true;
        moving = moving || door.angle !== door.goal;
      }
    }
    return moving;
  }

  /**
   * A strip's pencil marks, spot, bands and front, and a chamber's label tape, as the scene has them (Pack 3a). Drawn
   * on layers added to the model once, and redrawn only when what they show changes.
   */
  private applyMarks(view: ItemView, item: SceneItem): void {
    const model = view.model;
    if (!model) return;
    const face = item.model?.stripFace;
    if (face) {
      if (!view.marks) { view.marks = buildStripLayer(face); model.add(view.marks.mesh); }
      drawStrip(view.marks, face, item.strip, Boolean(item.wet));
    }
    if (item.tapeLabel !== undefined || view.tape) {
      if (!view.tape) { view.tape = buildTapeLayer(); model.add(view.tape.mesh); }
      drawTape(view.tape, item.tapeLabel);
    }
    this.requestRender();
  }

  /**
   * A strip developing while the step clock runs (Pack 3a): the solvent front and the bands climb from the baseline
   * to `strip`'s, the strip as the runtime has it, in `seconds`. Presentation only: cut short, the next sync draws
   * the strip as the runtime has it then.
   */
  animateStripDevelop(paperId: string, strip: SceneStrip, seconds: number): Promise<void> {
    this.stopMixRun();
    const view = this.items.get(paperId);
    const face = view?.entry?.stripFace;
    if (!view || !face || !view.marks || this.options.reducedMotion || seconds <= 0) return Promise.resolve();
    const marks = view.marks;
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        marks.key = "";
        const now = this.lastScene?.bench.find((item) => item.instanceId === paperId);
        if (now && this.items.get(paperId) === view) this.applyMarks(view, now);
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(paperId) !== view) return false;
        elapsed += dt;
        drawStrip(marks, face, strip, true, Math.min(1, elapsed / seconds));
        return elapsed < seconds;
      };
      this.mixRun = { tick, finish };
      this.requestRender();
    });
  }

  private updateItem(item: SceneItem): void {
    const view = this.items.get(item.instanceId);
    if (!view || !item.model) return;
    this.applyForm(view, item);
    this.applyMarks(view, item);
    const key = JSON.stringify(item.contents);
    if (key !== view.contentsKey) {
      if (view.contents) {
        view.root.remove(view.contents);
        disposeObject(view.contents);
        view.contents = undefined;
      }
      const contents = buildContents(item.model, item.contents);
      if (contents) {
        view.contents = contents;
        view.root.add(contents);
      }
      view.contentsKey = key;
    }
    const display = item.model.displays[0];
    if (display && item.display) {
      if (!view.display) {
        view.display = buildDisplayFace(display, item.display);
        view.root.add(view.display.mesh);
      } else {
        view.display.update(item.display);
      }
    }
  }

  // ---------------------------------------------------------------- queries for input and overlays

  private ndc(clientX: number, clientY: number): THREE.Vector2 {
    const rect = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  }

  /**
   * The instance under a client point, if any (scenery and signals are never picked). An
   * instrument's enclosure glass is seen through: an item seated inside it, such as a watch glass on
   * a balance's pan behind the draft shield, is picked; the instrument is picked when nothing is.
   */
  pick(clientX: number, clientY: number): string | undefined {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    const hit = this.firstItemHit(this.raycaster.intersectObject(this.itemLayer, true));
    return hit?.object.userData.instanceId as string | undefined;
  }

  /**
   * The item on the shelf or the side station under a client point, if any, and only when no bench item is nearer
   * along the ray (the shelf in place of the tray). Its hit box is enlarged (`SHELF_PICK`); scenery is never picked.
   */
  pickShelf(clientX: number, clientY: number): string | undefined {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    const shelfHit = this.firstItemHit(this.raycaster.intersectObject(this.shelfLayer, true));
    const benchHit = this.firstItemHit(this.raycaster.intersectObject(this.itemLayer, true));
    if (shelfHit) {
      // A bench item's own pick proxy is not a surface in front of the shelf.
      if (benchHit && benchHit.distance < shelfHit.distance && benchHit.object.name !== "pick-proxy") return undefined;
      return shelfHit.object.userData.instanceId as string | undefined;
    }
    if (benchHit) return undefined;
    // Within reach of a shelf item's centre on screen: the nearest (`SHELF_REACH_PX`).
    const rect = this.canvas.getBoundingClientRect();
    let best: { id: string; d: number } | undefined;
    for (const view of this.items.values()) {
      if (!view.shelf) continue;
      const at = this.shelfCentre(view).project(this.camera);
      const dx = ((at.x + 1) / 2) * rect.width + rect.left - clientX;
      const dy = ((1 - at.y) / 2) * rect.height + rect.top - clientY;
      const d = Math.hypot(dx, dy);
      if (d <= SHELF_REACH_PX && (!best || d < best.d)) best = { id: view.instanceId, d };
    }
    return best?.id;
  }

  /** A shelf item's centre in the world: its drawn bounds, or its spot until its model has arrived. */
  private shelfCentre(view: ItemView): THREE.Vector3 {
    if (view.model) {
      const box = new THREE.Box3().setFromObject(view.model);
      if (!box.isEmpty()) return box.getCenter(new THREE.Vector3());
    }
    const spot = view.shelf!;
    return toWorld(spot.centre.xMm, spot.centre.yMm, spot.zMm + spot.heightMm / 2);
  }

  /**
   * Whether a client point is on the shelf or the side station, with no bench item in front: where an item carried
   * from the shelf is put back (the shelf in place of the tray, decided 2026-10-11).
   */
  overShelf(clientX: number, clientY: number): boolean {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    if (this.firstItemHit(this.raycaster.intersectObject(this.itemLayer, true))) return false;
    const half = SHELF.lengthMm / 2, d = SHELF.depthMm / 2;
    const frame = new THREE.Box3(toWorld(SHELF.centre.xMm - half, SHELF.centre.yMm + d, 0),
      toWorld(SHELF.centre.xMm + half, SHELF.centre.yMm - d, SHELF.tierTopsMm[1] + 60));
    if (this.raycaster.ray.intersectsBox(frame)) return true;
    const at = this.benchPointAt(clientX, clientY);
    return Boolean(at && at.xMm >= SIDE_STATION.xMinMm && at.xMm <= SIDE_STATION.xMaxMm && at.yMm >= SIDE_STATION.yMinMm
      && at.yMm <= SIDE_STATION.yMaxMm);
  }

  /** Whether an item is drawn on the shelf or the side station now. */
  onShelf(instanceId: string): boolean {
    return Boolean(this.items.get(instanceId)?.shelf);
  }

  /**
   * The first item surface a ray meets, seeing through an instrument's enclosure glass to an item
   * seated inside it (or to the instrument's own parts behind the pane). `skip` names items the ray
   * passes through, such as the one being carried.
   */
  private firstItemHit(intersections: THREE.Intersection[], skip: ReadonlySet<string> = new Set()): THREE.Intersection | undefined {
    const idOf = (hit: THREE.Intersection) => hit.object.userData.instanceId as string;
    const hits = intersections.filter((h) => h.object.userData.instanceId && !skip.has(idOf(h)));
    const first = hits[0];
    if (!first || !first.object.userData.enclosureGlass) return first;
    const owner = idOf(first);
    return hits.find((h) => !h.object.userData.enclosureGlass && (idOf(h) === owner || this.seatedWithin(idOf(h), owner))) ?? first;
  }

  /** Whether `instanceId` is seated on `holderId`, directly or through other seated items. */
  private seatedWithin(instanceId: string, holderId: string): boolean {
    const seen = new Set<string>();
    let current = this.lastScene?.bench.find((item) => item.instanceId === instanceId);
    while (current && current.placement.kind === "seated" && !seen.has(current.instanceId)) {
      seen.add(current.instanceId);
      const parentId = current.placement.parentInstanceId;
      if (parentId === holderId) return true;
      current = this.lastScene?.bench.find((item) => item.instanceId === parentId);
    }
    return false;
  }

  /**
   * Where a tool's solid rest (a spatula's spoon) lies from the tool's centre, in bench millimetres,
   * as the tool lies now; undefined for an item without one.
   */
  solidRestOffsetMm(instanceId: string): { xMm: number; yMm: number } | undefined {
    const view = this.items.get(instanceId);
    const rest = view?.entry?.solidRest?.centreMm;
    if (!view || !rest) return undefined;
    const offset = new THREE.Vector3(rest[0] * MM, 0, -rest[1] * MM).applyEuler(view.root.rotation);
    return { xMm: offset.x / MM, yMm: -offset.z / MM };
  }

  /** A tool's working end (`tipMm`: tongs' jaws, a scoop's end) from its centre, in bench mm, as it lies now. */
  tipOffsetMm(instanceId: string): { xMm: number; yMm: number } | undefined {
    const view = this.items.get(instanceId);
    const tip = view?.entry?.tipMm;
    if (!view || !tip) return undefined;
    const offset = new THREE.Vector3(tip[0] * MM, 0, -tip[1] * MM).applyEuler(view.root.rotation);
    return { xMm: offset.x / MM, yMm: -offset.z / MM };
  }

  /**
   * An item held in a carried tool's jaws (Pack 2: a hot watch glass in the crucible tongs), or none.
   * While the tool is carried the item hangs from its working end; it goes back where the runtime has it
   * when let go.
   */
  setToolHeld(toolId: string | null, heldId?: string): void {
    const before = this.toolHeld;
    this.toolHeld = toolId && heldId ? { toolId, heldId } : undefined;
    if (before && !this.toolHeld && this.lastScene) void this.sync(this.lastScene);
    this.poseToolHeld();
    this.requestRender();
  }

  private toolHeld?: { toolId: string; heldId: string };

  private poseToolHeld(): void {
    const held = this.toolHeld;
    const tool = held ? this.items.get(held.toolId) : undefined;
    const item = held ? this.items.get(held.heldId) : undefined;
    const tip = tool?.entry?.tipMm;
    if (!held || !tool || !item || !tip) return;
    tool.root.updateMatrixWorld(true);
    const tipWorld = new THREE.Vector3(tip[0] * MM, tip[2] * MM, -tip[1] * MM).applyMatrix4(tool.root.matrixWorld);
    const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(tool.root.quaternion).setY(0).normalize();
    // Gripped at its rim: its centre lies one radius beyond the jaws, a little below them.
    item.root.position.copy(tipWorld).addScaledVector(forward, this.footprintRadius(held.heldId) * 0.85);
    item.root.position.y = Math.max(0, tipWorld.y - 6 * MM);
    item.root.quaternion.copy(this.restQuaternions.get(held.heldId) ?? item.root.quaternion);
    item.benchShift = undefined;
    item.benchLift = undefined;
    this.poseSeatedChildren(held.heldId);
    this.itemLayer.updateMatrixWorld(true);
    this.shadowsDirty = true;
  }

  /** The control (a TARE key) under a client point, if the first item surface there is one. */
  pickControl(clientX: number, clientY: number): { instanceId: string; controlId: string } | undefined {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    const hit = this.firstItemHit(this.raycaster.intersectObject(this.itemLayer, true));
    const controlId = hit?.object.userData.controlId as string | undefined;
    return hit && controlId ? { instanceId: hit.object.userData.instanceId as string, controlId } : undefined;
  }

  /**
   * Hand-control targets in canvas pixels (the microarray lab's screen-space picking, `app.js:23-26`):
   * each item's centre and its footprint's projected radius, and each instrument control (the TARE
   * key) with its own projected size. Items hidden behind the camera are left out.
   */
  screenTargets(): Array<{ instanceId: string; controlId?: string; x: number; y: number; r: number }> {
    const rect = this.canvas.getBoundingClientRect();
    const toScreen = (p: THREE.Vector3) => {
      const q = p.clone().project(this.camera);
      return { x: ((q.x + 1) / 2) * rect.width, y: ((1 - q.y) / 2) * rect.height, z: q.z };
    };
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
    const out: Array<{ instanceId: string; controlId?: string; x: number; y: number; r: number }> = [];
    for (const view of this.items.values()) {
      if (!view.model) continue;
      view.root.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(view.model);
      if (box.isEmpty()) continue;
      const centre = box.getCenter(new THREE.Vector3());
      const c = toScreen(centre);
      if (c.z < -1 || c.z > 1) continue;
      const edge = toScreen(centre.clone().addScaledVector(right, this.footprintRadius(view.instanceId)));
      out.push({ instanceId: view.instanceId, x: c.x, y: c.y, r: Math.hypot(edge.x - c.x, edge.y - c.y) });
      for (const control of view.entry?.controls ?? []) {
        const objects = this.controlObjects(view.instanceId, control.id);
        if (!objects.length) continue;
        const keyBox = new THREE.Box3();
        objects.forEach((object) => keyBox.expandByObject(object));
        const k = toScreen(keyBox.getCenter(new THREE.Vector3()));
        const size = keyBox.getSize(new THREE.Vector3());
        const kEdge = toScreen(keyBox.getCenter(new THREE.Vector3()).addScaledVector(right, Math.max(size.x, size.z) / 2));
        out.push({ instanceId: view.instanceId, controlId: control.id, x: k.x, y: k.y, r: Math.hypot(kEdge.x - k.x, kEdge.y - k.y) });
      }
    }
    return out;
  }

  private controlObjects(instanceId: string, controlId: string): THREE.Object3D[] {
    const found: THREE.Object3D[] = [];
    this.items.get(instanceId)?.model?.traverse((object) => { if (object.userData.controlId === controlId) found.push(object); });
    return found;
  }

  /** Show a control pressed: it moves 1.2 mm into the panel and back. Nothing under reduced motion. */
  pressControl(instanceId: string, controlId: string): void {
    const view = this.items.get(instanceId);
    const control = view?.entry?.controls?.find((candidate) => candidate.id === controlId);
    const objects = this.controlObjects(instanceId, controlId);
    if (!control || objects.length === 0 || this.options.reducedMotion || this.controlPress) return;
    const [nx, ny, nz] = control.normalMm;
    const offset = new THREE.Vector3(nx, nz, -ny).normalize().multiplyScalar(-1.2 * MM);
    this.controlPress = { objects, rest: objects.map((object) => object.position.clone()), offset, t: 0 };
    this.requestRender();
  }

  /** Light one control for the guided cue (G-7), or none; a static tint, so no motion to reduce. */
  setControlCue(cue: { instanceId: string; controlId: string } | null): void {
    const tint = (target: { instanceId: string; controlId: string }, on: boolean) => {
      for (const object of this.controlObjects(target.instanceId, target.controlId)) {
        const material = (object as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!material?.emissive) continue;
        material.emissive.copy(on ? TOKENS.guide : new THREE.Color(0, 0, 0));
        material.emissiveIntensity = on ? 0.55 : 1;
      }
    };
    if (this.controlCue) tint(this.controlCue, false);
    this.controlCue = cue ?? undefined;
    if (cue) tint(cue, true);
    this.requestRender();
  }

  /**
   * Draw a scoop on a carried tool (the solid's own colour, at the tool's `solidRest`), or clear
   * it. A carry cue: the runtime records the transfer only when the tool is released over its
   * target, and the scoop is gone once the carry ends (G-3).
   */
  setToolLoad(instanceId: string | null, contents?: SceneContents): void {
    if (this.toolLoad) {
      this.toolLoad.object.parent?.remove(this.toolLoad.object);
      disposeObject(this.toolLoad.object);
      this.toolLoad = undefined;
    }
    const view = instanceId ? this.items.get(instanceId) : undefined;
    const scoop = view?.entry && contents ? buildContents(view.entry, contents) : undefined;
    if (view && scoop) {
      view.root.add(scoop);
      this.toolLoad = { instanceId: view.instanceId, object: scoop };
    }
    this.requestRender();
  }

  /**
   * Draw a committed tool transfer (decided 2026-09-25): where the carry was released, the tool
   * rolls about its length so the scoop drops onto the target, then returns to where the runtime
   * keeps it. Presentation only; the target already holds the solid, and a target that was empty
   * (`revealIn`) shows it only as the scoop lands. Resolves at once under reduced motion or when
   * the release is not known.
   */
  animateToolDeposit(args: { toolId: string; scoop?: SceneContents; revealIn?: string; motion?: "roll" | "dip" | "draw" }): Promise<void> {
    this.stopToolRun();
    const tool = this.items.get(args.toolId);
    const released = this.releasedCarry?.instanceId === args.toolId && performance.now() - this.releasedCarry.at < 2000
      ? this.releasedCarry : undefined;
    this.releasedCarry = undefined;
    if (this.options.reducedMotion || !tool || !released) return Promise.resolve();
    const start = released.position.clone();
    const startQuaternion = released.quaternion.clone();
    const scoop = args.scoop && tool.entry ? buildContents(tool.entry, args.scoop) : undefined;
    if (scoop) tool.root.add(scoop);
    const TIP = 0.28, HOLD = args.motion === "draw" ? 0.6 : 0.18, BACK = 0.22, ROLL = 1.35;
    // The target's contents may be built by a sync after this starts, so they are hidden each frame.
    const reveal = (shown: boolean) => {
      const target = args.revealIn ? this.items.get(args.revealIn) : undefined;
      if (target?.contents) target.contents.visible = shown;
    };
    const ease = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
    const roll = new THREE.Quaternion();
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        if (scoop) { tool.root.remove(scoop); disposeObject(scoop); }
        reveal(true);
        const rest = this.restPositions.get(args.toolId);
        const restQuaternion = this.restQuaternions.get(args.toolId);
        if (rest) tool.root.position.copy(rest);
        if (restQuaternion) tool.root.quaternion.copy(restQuaternion);
        // What is seated on the tool (a pump on a pipette) goes back with it.
        this.poseSeatedChildren(args.toolId);
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(args.toolId) !== tool) return false;
        elapsed += dt;
        const u = elapsed < TIP ? ease(elapsed / TIP)
          : elapsed < TIP + HOLD ? 1
            : Math.max(0, 1 - ease((elapsed - TIP - HOLD) / BACK));
        tool.root.position.copy(start);
        if (args.motion === "draw") {
          // A pencil (Pack 3a): its point goes down onto the paper or the tape, draws a short stroke across, and lifts.
          tool.root.position.y -= u * 3 * MM;
          const stroke = elapsed < TIP ? 0 : Math.min(1, (elapsed - TIP) / HOLD);
          tool.root.position.x += stroke * 10 * MM;
          tool.root.quaternion.copy(startQuaternion);
        } else if (args.motion === "dip") {
          // A pipette: its tip goes 12 mm down into the liquid (or the cuvette) and back, upright.
          tool.root.position.y -= u * 12 * MM;
          tool.root.quaternion.copy(startQuaternion);
          this.poseSeatedChildren(args.toolId);
        } else {
          tool.root.quaternion.copy(startQuaternion).multiply(roll.setFromAxisAngle(new THREE.Vector3(1, 0, 0), u * ROLL));
        }
        if (scoop && elapsed > TIP * 0.7) scoop.visible = false;
        reveal(elapsed > TIP * 0.7);
        this.shadowsDirty = true;
        return elapsed < TIP + HOLD + BACK;
      };
      this.toolRun = { tick, finish };
      this.requestRender();
    });
  }

  /** Pose an item on its parent's anchor, in the parent's whole orientation. */
  private poseOnParent(view: ItemView, parent: ItemView, anchorMm: number[], yawDeg: number, leanDeg = 0): void {
    const [ax, ay, az] = anchorMm;
    const local = new THREE.Vector3(ax * MM, az * MM, -ay * MM).applyQuaternion(parent.root.quaternion);
    view.root.position.copy(parent.root.position).add(local);
    view.root.quaternion.copy(parent.root.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawDeg * DEG));
    // A lean tips the child's top toward its own +y before the yaw turns it (a rod resting on a rim).
    if (leanDeg) view.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -leanDeg * DEG));
  }

  /** Re-pose what is seated on `parentId` (and on that, in turn) from where the parent is now. */
  private poseSeatedChildren(parentId: string, depth = 0): void {
    const parent = this.items.get(parentId);
    if (!parent || depth > 6) return;
    for (const item of this.lastScene?.bench ?? []) {
      if (item.placement.kind !== "seated" || item.placement.parentInstanceId !== parentId) continue;
      const child = this.items.get(item.instanceId);
      if (!child) continue;
      this.poseOnParent(child, parent, item.placement.anchorMm, item.placement.yawDeg, item.placement.leanDeg);
      this.poseSeatedChildren(item.instanceId, depth + 1);
    }
  }

  /**
   * Hold a pipette upright over a vessel's mouth while liquid is added a drop at a time (decided
   * 2026-10-02), or let it go (null). The hold outlasts each sync, since every drop changes the
   * runtime; the pipette's place on the bench is unchanged, and it returns there when let go.
   */
  holdOver(itemId: string | null, overId?: string): void {
    this.held = itemId && overId ? { itemId, overId } : undefined;
    for (const waiter of this.heldDip.waiting) waiter.resolve(false);
    this.heldDip = { at: 0, goal: 0, waiting: [] };
    if (this.held) {
      this.poseHeld();
      // The pipette in the hand loses its rings; let go, the sync puts them back at its foot.
      if (!this.demo) this.placeBeacon(this.beaconId);
      if (this.selectedId) this.setSelected(this.selectedId);
    } else if (this.lastScene) void this.sync(this.lastScene);
    this.requestRender();
  }

  /** The wash bottle held over what it rinses between squirts, if any (decided 2026-10-05). */
  squirtHolding(): string | undefined {
    return this.squirtHold?.sourceId;
  }

  /** Set a wash bottle held between squirts (and the boat it rinses) back where they rest. */
  releaseSquirtHold(): void {
    if (!this.squirtHold) return;
    this.squirtHold = undefined;
    if (this.lastScene) void this.sync(this.lastScene);
    this.requestRender();
  }

  private poseSquirtHold(): void {
    const hold = this.squirtHold;
    if (!hold) return;
    const pose = (id: string | undefined, at?: { pos: THREE.Vector3; quat: THREE.Quaternion }) => {
      const view = id ? this.items.get(id) : undefined;
      if (!view || !at) return;
      view.root.position.copy(at.pos);
      view.root.quaternion.copy(at.quat);
      view.benchShift = undefined;
      view.benchLift = undefined;
      this.poseSeatedChildren(view.instanceId);
    };
    pose(hold.sourceId, hold.source);
    pose(hold.viaId, hold.via);
    this.itemLayer.updateMatrixWorld(true);
    this.shadowsDirty = true;
  }

  /**
   * Lower the held pipette's tip just under the liquid's surface, where its bulb is eased to draw the level back up
   * (decided 2026-10-10), or raise it back over the vessel. Resolves once it is there, so nothing is drawn up before
   * the tip is in however slowly frames come; false if it was sent the other way or let go first. At once under
   * reduced motion.
   */
  dipHeld(on: boolean, depthMm?: number): Promise<boolean> {
    if (!this.held) return Promise.resolve(false);
    const dip = this.heldDip;
    dip.goal = on ? 1 : 0;
    // How far under the surface the end goes: a pipette's tip just under it, a strip of pH paper's end deeper (2026-12-24).
    if (on) dip.depthMm = depthMm;
    if (this.options.reducedMotion) dip.at = dip.goal;
    const arrived = new Promise<boolean>((resolve) => dip.waiting.push({ goal: dip.goal, resolve }));
    this.poseHeld();
    this.settleDip();
    this.requestRender();
    return arrived;
  }

  /** Once the dip is where it was going, those waiting for that are told it got there, and the rest that it did not. */
  private settleDip(): void {
    const dip = this.heldDip;
    if (dip.at !== dip.goal) return;
    for (const waiter of dip.waiting) waiter.resolve(waiter.goal === dip.goal);
    dip.waiting = [];
  }

  /** The held pipette over its vessel, its tip lowered toward the surface by its dip; the scene being drawn gives the level. */
  private poseHeld(scene = this.lastScene): void {
    const held = this.held;
    const view = held ? this.items.get(held.itemId) : undefined;
    const over = held ? this.items.get(held.overId) : undefined;
    if (!view || !over) return;
    over.root.updateWorldMatrix(true, true);
    const top = new THREE.Box3().setFromObject(over.model ?? over.root).max.y;
    let y = top + 6 * MM;
    if (this.heldDip.at > 0) {
      // The tip follows the surface down as the level is drawn back.
      const contents = scene?.bench.find((item) => item.instanceId === over.instanceId)?.contents;
      const base = over.root.position.y;
      const surface = base + (contents?.kind === "liquid" ? contents.levelMm * MM : 0);
      const dipped = Math.max(base + DIP.floorMm * MM, surface - (this.heldDip.depthMm ?? DIP.depthMm) * MM);
      y += (dipped - y) * easeInOutCubic(this.heldDip.at);
    }
    view.root.position.set(over.root.position.x, y, over.root.position.z);
    view.root.quaternion.setFromEuler(new THREE.Euler(0, view.restYaw ?? 0, 0));
    view.benchShift = undefined;
    view.benchLift = undefined;
    this.poseSeatedChildren(view.instanceId);
    this.itemLayer.updateMatrixWorld(true);
    this.shadowsDirty = true;
  }

  /**
   * One drop falling from the held pipette's tip to the liquid in the vessel below: presentation
   * only, after the runtime has moved the drop. Nothing under reduced motion.
   */
  dropFromHeld(color = "#9cc6e0"): void {
    const held = this.held;
    const view = held ? this.items.get(held.itemId) : undefined;
    const over = held ? this.items.get(held.overId) : undefined;
    if (!view || !over || this.options.reducedMotion) return;
    const contents = this.lastScene?.bench.find((item) => item.instanceId === over.instanceId)?.contents;
    const surface = over.root.position.y + (contents?.kind === "liquid" ? contents.levelMm * MM : 0);
    const material = this.dropMaterial ??= new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.6 * MM, 10, 8), material);
    mesh.position.copy(view.root.position);
    this.scene.add(mesh);
    this.droplets.push({ mesh, from: view.root.position.y - 1.5 * MM, to: Math.min(view.root.position.y - 2 * MM, surface), t: 0 });
    this.requestRender();
  }
  private dropMaterial?: THREE.MeshBasicMaterial;

  /**
   * A stoppered vessel turned over and back once, its stopper with it: presentation only, after
   * the runtime has counted the inversion. Resolves at once under reduced motion.
   */
  animateInversion(vesselId: string): Promise<void> {
    this.stopMixRun();
    const view = this.items.get(vesselId);
    if (!view || this.options.reducedMotion) return Promise.resolve();
    const start = view.root.position.clone();
    const startQuaternion = view.root.quaternion.clone();
    const height = new THREE.Box3().setFromObject(view.model ?? view.root).getSize(new THREE.Vector3()).y;
    // A racked tube leaves its rack on the bench while it is turned over (scenery never moves; D9).
    const rack = this.detachRack(view);
    const LIFT = 0.18, TURN = 0.32, BACK = 0.32, DOWN = 0.18;
    const ease = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        const rest = this.restPositions.get(vesselId);
        const restQuaternion = this.restQuaternions.get(vesselId);
        view.root.position.copy(rest ?? start);
        view.root.quaternion.copy(restQuaternion ?? startQuaternion);
        rack?.();
        this.poseSeatedChildren(vesselId);
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(vesselId) !== view) return false;
        elapsed += dt;
        const lift = elapsed < LIFT ? ease(elapsed / LIFT)
          : elapsed < LIFT + TURN + BACK ? 1 : Math.max(0, 1 - ease((elapsed - LIFT - TURN - BACK) / DOWN));
        const turn = elapsed < LIFT ? 0 : elapsed < LIFT + TURN ? ease((elapsed - LIFT) / TURN)
          : elapsed < LIFT + TURN + BACK ? 1 - ease((elapsed - LIFT - TURN) / BACK) : 0;
        // Turned about its own middle, held well clear of the bench.
        const pivot = start.clone().add(new THREE.Vector3(0, height / 2 + lift * (height / 2 + 30 * MM), 0));
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), turn * Math.PI);
        view.root.quaternion.copy(q).multiply(startQuaternion);
        view.root.position.copy(pivot).add(new THREE.Vector3(0, -height / 2, 0).applyQuaternion(q));
        this.poseSeatedChildren(vesselId);
        this.shadowsDirty = true;
        return elapsed < LIFT + TURN + BACK + DOWN;
      };
      this.mixRun = { tick, finish };
      this.requestRender();
    });
  }

  /**
   * A flask swirled until the solid in it dissolves (decided 2026-10-04): lifted a little and, held by
   * its neck, its bulb moved in small circles three times round, leaning up to 8° about the hand, then
   * set down; presentation only, after the runtime has dissolved the solid. Its contents are drawn as they were until the last turn, then as
   * the runtime has them. Resolves at once under reduced motion.
   */
  animateSwirl(vesselId: string, contents?: { before: SceneContents; after: SceneContents }): Promise<void> {
    this.stopMixRun();
    const view = this.items.get(vesselId);
    if (!view || this.options.reducedMotion) return Promise.resolve();
    const start = view.root.position.clone();
    const startQuaternion = view.root.quaternion.clone();
    const LIFT = 0.2, SWIRL = 1.5, DOWN = 0.2, TURNS = 3, LEAN = 8 * DEG, RAISE = 18 * MM;
    // Held by the neck, about three quarters of the way up: the bulb circles, the neck barely moves.
    const grip = new THREE.Box3().setFromObject(view.model ?? view.root).getSize(new THREE.Vector3()).y * 0.72;
    const ease = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
    const entry = view.entry;
    const rack = this.detachRack(view);
    if (contents && entry) this.replaceContents(view, buildContents(entry, contents.before));
    let swapped = false;
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        if (contents && entry && !swapped && this.items.get(vesselId) === view) this.replaceContents(view, buildContents(entry, contents.after));
        const rest = this.restPositions.get(vesselId);
        const restQuaternion = this.restQuaternions.get(vesselId);
        view.root.position.copy(rest ?? start);
        view.root.quaternion.copy(restQuaternion ?? startQuaternion);
        rack?.();
        this.poseSeatedChildren(vesselId);
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(vesselId) !== view) return false;
        elapsed += dt;
        const lift = elapsed < LIFT ? ease(elapsed / LIFT)
          : elapsed < LIFT + SWIRL ? 1 : Math.max(0, 1 - ease((elapsed - LIFT - SWIRL) / DOWN));
        const u = Math.min(1, Math.max(0, (elapsed - LIFT) / SWIRL));
        // The circles grow and settle, so the liquid is set going and comes to rest.
        const amplitude = Math.sin(Math.PI * u);
        const phase = 2 * Math.PI * TURNS * u;
        const lean = new THREE.Vector3(Math.cos(phase), 0, Math.sin(phase));
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(lean, UP).normalize(), LEAN * amplitude);
        const hand = start.clone().add(new THREE.Vector3(0, grip + lift * RAISE, 0));
        view.root.quaternion.copy(q).multiply(startQuaternion);
        view.root.position.copy(hand).add(new THREE.Vector3(0, -grip, 0).applyQuaternion(q));
        if (contents && entry && !swapped && u > 0.75) {
          swapped = true;
          this.replaceContents(view, buildContents(entry, contents.after));
        }
        this.poseSeatedChildren(vesselId);
        this.shadowsDirty = true;
        return elapsed < LIFT + SWIRL + DOWN;
      };
      this.mixRun = { tick, finish };
      this.requestRender();
    });
  }

  /**
   * A stirring rod standing in a vessel stirs it (Pack 2, decided 2026-10-05; any seated model that declares
   * `stir-with`, S14): its tip sweeps round the
   * floor of the vessel while its top circles near the rim, `turns` times in `seconds`; presentation
   * only, after the runtime has recorded the stir, or while a portion is poured in. Resolves at once
   * under reduced motion or when nothing stands in the vessel to stir with. A solid stirred until it
   * dissolves (C19, decided 2026-11-22) passes `contents`: drawn as they were until the last quarter of
   * the stir, then as the runtime has them, as a swirl draws them.
   */
  animateStir(vesselId: string, seconds: number, turns = Math.max(2, Math.round(seconds * 1.2)),
    contents?: { before: SceneContents; after: SceneContents }): Promise<void> {
    this.stopMixRun();
    const vessel = this.items.get(vesselId);
    const rods = (this.lastScene?.bench ?? []).filter((item) => item.placement.kind === "seated"
      && item.placement.parentInstanceId === vesselId && hasAbility(item.definitionId, "stir-with"));
    const views = rods.map((item) => this.items.get(item.instanceId)).filter((view): view is ItemView => Boolean(view));
    if (!vessel || !views.length || this.options.reducedMotion || seconds <= 0) return Promise.resolve();
    const axis = vessel.root.position.clone();
    const ease = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
    const entry = vessel.entry;
    if (contents && entry) this.replaceContents(vessel, buildContents(entry, contents.before));
    let swapped = false;
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        if (contents && entry && !swapped && this.items.get(vesselId) === vessel) this.replaceContents(vessel, buildContents(entry, contents.after));
        this.poseSeatedChildren(vesselId);
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(vesselId) !== vessel) return false;
        elapsed += dt;
        const u = Math.min(1, elapsed / seconds);
        // Starts and ends where it rests; the sweep eases in and out.
        const angle = 2 * Math.PI * turns * ease(u);
        const turn = new THREE.Quaternion().setFromAxisAngle(UP, angle);
        if (contents && entry && !swapped && u > 0.75) {
          swapped = true;
          this.replaceContents(vessel, buildContents(entry, contents.after));
        }
        this.poseSeatedChildren(vesselId);
        for (const view of views) {
          view.root.position.sub(axis).applyQuaternion(turn).add(axis);
          view.root.quaternion.premultiply(turn);
        }
        this.shadowsDirty = true;
        return elapsed < seconds;
      };
      this.mixRun = { tick, finish };
      this.requestRender();
    });
  }

  /**
   * A filter draining (Pack 2's filtration): the liquid just poured into the paper cone falls as the flask
   * under the funnel fills, over `seconds`. Presentation only: the runtime has already moved it.
   */
  animateDrain(args: { funnelId: string; cone: SceneContents; receiverId: string; receiverBefore: SceneContents; receiverAfter: SceneContents },
    seconds = 2.6): Promise<void> {
    this.stopDrainRun();
    const funnel = this.items.get(args.funnelId);
    const receiver = this.items.get(args.receiverId);
    if (!funnel?.entry?.fill || !receiver?.entry || args.cone.kind !== "liquid" || this.options.reducedMotion) return Promise.resolve();
    const funnelEntry = funnel.entry;
    const funnelFill = funnelEntry.fill!;
    const receiverEntry = receiver.entry;
    const cone = args.cone;
    const startMl = cone.volumeMl;
    const liquidOf = (c: SceneContents) => (c.kind === "liquid" ? c.volumeMl : 0);
    const fromMl = liquidOf(args.receiverBefore);
    const toMl = liquidOf(args.receiverAfter);
    const ease = (u: number): number => 1 - (1 - u) * (1 - u);
    let elapsed = 0;
    let lastKey = "";
    return new Promise((resolve) => {
      const finish = () => {
        funnel.contentsKey = "animating";
        receiver.contentsKey = "animating";
        if (this.lastScene) void this.sync(this.lastScene);
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(args.funnelId) !== funnel) return false;
        elapsed += dt;
        const u = ease(Math.min(1, elapsed / seconds));
        const inCone = Math.round(startMl * (1 - u) * 10) / 10;
        const inFlask = Math.round((fromMl + (toMl - fromMl) * u) * 10) / 10;
        const key = `${inCone}|${inFlask}`;
        if (key !== lastKey) {
          lastKey = key;
          this.replaceContents(funnel, inCone > 0.05 ? buildContents(funnelEntry, { ...cone, volumeMl: inCone, ...fillLevelMm(funnelFill, inCone) }) : undefined);
          if (args.receiverAfter.kind === "liquid" && receiverEntry.fill) {
            this.replaceContents(receiver, inFlask > 0.05
              ? buildContents(receiverEntry, { ...args.receiverAfter, volumeMl: inFlask, ...fillLevelMm(receiverEntry.fill, inFlask) })
              : buildContents(receiverEntry, args.receiverBefore));
          }
          this.shadowsDirty = true;
        }
        return elapsed < seconds;
      };
      this.drainRun = { tick, finish };
      this.requestRender();
    });
  }

  private drainRun?: SetOnRun;

  /**
   * A layer drained through a separatory funnel's stopcock (`pour.style` "stopcock", S19 pack 7, 2026-11-26), or
   * liquid run from a burette in its clamp (2026-12-13): the source stands where it is. The receiver is lifted just
   * clear of where it stands, carried under the tip with its mouth 8 mm below it, held there while the source's level
   * falls and its own rises, and carried back. Its path stays low, so its neck passes under the tip. A receiver
   * already under the tip (a titration's flask on the stand's base, the burette's tip in its neck) is not moved; only
   * the levels change. Whatever stands where the receiver is held (that flask, while the burette drains to waste) is
   * set aside first and put back last (`stopcockOccupants`). Presentation only: the runtime has already moved the
   * volume, and the next sync draws the committed scene.
   */
  private animateStopcockDrain(source: ItemView, target: ItemView, args: Parameters<BenchEngine["animatePour"]>[0]): Promise<void> {
    this.stopDrainRun();
    const sourceEntry = source.entry!;
    const targetEntry = target.entry!;
    this.itemLayer.updateMatrixWorld(true);
    const tip = source.root.localToWorld(pourGeometry(sourceEntry).lip.clone());
    const mouthMm = targetEntry.fill?.innerBoxMm?.topZ ?? targetEntry.fill?.innerProfileMm?.at(-1)?.[1] ?? 0;
    const start = target.root.position.clone();
    const end = new THREE.Vector3(tip.x, Math.max(start.y, tip.y - (mouthMm + 8) * MM), tip.z);
    const low = Math.max(start.y, end.y) + 0.004;
    const liquidOf = (c: SceneContents) => (c.kind === "liquid" ? c.volumeMl : 0);
    const [sFrom, sTo, tFrom, tTo] = [liquidOf(args.sourceBefore), liquidOf(args.sourceAfter), liquidOf(args.targetBefore), liquidOf(args.targetAfter)];
    // Within 2 mm of where it would be held, the receiver stays put, and no time is spent carrying it.
    const carried = start.distanceTo(end) > 0.002;
    const carry = carried ? 1.0 : 0;
    const flow = Math.min(4, Math.max(1.5, 1.2 + Math.abs(tTo - tFrom) / 25));
    const aside = carried ? this.stopcockOccupants(source, target, start, end) : [];
    const shift = aside.length ? 0.8 : 0;
    const ease = (u: number): number => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
    // Up (a fifth of the carry), across (three fifths), down (a fifth); `u` runs from 0 where it stood to 1 under the tip.
    const placeAt = (u: number) => {
      if (!carried) return;
      const up = Math.min(1, u / 0.2);
      const across = ease(Math.min(1, Math.max(0, (u - 0.2) / 0.6)));
      const down = Math.min(1, Math.max(0, (u - 0.8) / 0.2));
      target.root.position.set(start.x + (end.x - start.x) * across,
        down > 0 ? low + (end.y - low) * down : start.y + (low - start.y) * up, start.z + (end.z - start.z) * across);
      this.poseSeatedChildren(target.instanceId);
      this.shadowsDirty = true;
    };
    // What stood there, `u` from 0 where it stood to 1 set aside, lifted a little on the way, with what is seated on it.
    const setAside = (u: number) => {
      const k = ease(Math.min(1, Math.max(0, u)));
      for (const { view, from, to } of aside) {
        view.root.position.lerpVectors(from, to, k).setY(from.y + 0.006 * Math.sin(Math.PI * k));
        this.poseSeatedChildren(view.instanceId);
      }
      this.shadowsDirty = true;
    };
    const levels = (u: number) => {
      const inSource = Math.round((sFrom + (sTo - sFrom) * u) * 10) / 10;
      const inTarget = Math.round((tFrom + (tTo - tFrom) * u) * 10) / 10;
      if (args.sourceBefore.kind === "liquid" && sourceEntry.fill) {
        this.replaceContents(source, inSource > 0.05
          ? buildContents(sourceEntry, { ...args.sourceBefore, volumeMl: inSource, ...fillLevelMm(sourceEntry.fill, inSource) }) : undefined);
      }
      if (args.targetAfter.kind === "liquid" && targetEntry.fill) {
        this.replaceContents(target, inTarget > 0.05
          ? buildContents(targetEntry, { ...args.targetAfter, volumeMl: inTarget, ...fillLevelMm(targetEntry.fill, inTarget) })
          : buildContents(targetEntry, args.targetBefore));
      }
      this.shadowsDirty = true;
    };
    let elapsed = 0;
    let lastKey = "";
    return new Promise((resolve) => {
      const finish = () => {
        target.root.position.copy(start);
        this.poseSeatedChildren(target.instanceId);
        for (const { view, from } of aside) {
          view.root.position.copy(from);
          this.poseSeatedChildren(view.instanceId);
        }
        source.contentsKey = "animating";
        target.contentsKey = "animating";
        if (this.lastScene) void this.sync(this.lastScene);
        resolve();
      };
      const drained = () => {
        if (lastKey === "done") return;
        lastKey = "done";
        levels(1);
      };
      // Set aside (`shift`), carried in (`carry`), drained (`flow`), carried back, put back.
      const tick = (dt: number): boolean => {
        if (this.items.get(target.instanceId) !== target || this.items.get(source.instanceId) !== source
          || aside.some(({ view }) => this.items.get(view.instanceId) !== view)) return false;
        elapsed += dt;
        const t = elapsed;
        if (t < shift) setAside(t / shift);
        else if (t < shift + carry) {
          if (shift) setAside(1);
          placeAt((t - shift) / carry);
        } else if (t < shift + carry + flow) {
          placeAt(1);
          const u = (t - shift - carry) / flow;
          const key = `${Math.round(u * 40)}`;
          if (key !== lastKey) {
            lastKey = key;
            levels(u);
          }
        } else if (t < shift + carry * 2 + flow) {
          drained();
          placeAt(1 - (t - shift - carry - flow) / carry);
        } else {
          drained();
          placeAt(0);
          if (shift) setAside(1 - (t - shift - carry * 2 - flow) / shift);
        }
        return t < shift * 2 + carry * 2 + flow;
      };
      this.drainRun = { tick, finish };
      this.requestRender();
    });
  }

  /**
   * What stands where a stopcock drain holds its receiver (2026-12-13): a titration's flask on the stand's base while
   * the burette drains to waste, as a student lifts the flask away first. Each is set aside beside where it stood, to
   * the left or right as the camera sees it, on the side away from where the receiver comes from, so it neither
   * blocks the receiver's way nor hides the drain. What is seated on it goes with it; what holds the source, and what
   * is seated on the source or the receiver, stays.
   */
  private stopcockOccupants(source: ItemView, target: ItemView, start: THREE.Vector3, end: THREE.Vector3): Array<{ view: ItemView; from: THREE.Vector3; to: THREE.Vector3 }> {
    const bench = this.lastScene?.bench ?? [];
    const parentOf = (id: string) => {
      const item = bench.find((i) => i.instanceId === id);
      return item?.placement.kind === "seated" ? item.placement.parentInstanceId : undefined;
    };
    const holders = new Set<string>();
    for (let id = parentOf(source.instanceId); id && !holders.has(id); id = parentOf(id)) holders.add(id);
    const extent = (view: ItemView) => {
      const box = new THREE.Box3().setFromObject(view.model ?? view.root);
      return { box, radius: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 };
    };
    const held = extent(target);
    const [bottom, top] = [end.y + held.box.min.y - start.y, end.y + held.box.max.y - start.y];
    const found = bench.map((item) => this.items.get(item.instanceId)).filter((view): view is ItemView => {
      if (!view || view === source || view === target || holders.has(view.instanceId)) return false;
      if (this.seatedWithin(view.instanceId, source.instanceId) || this.seatedWithin(view.instanceId, target.instanceId)) return false;
      const { box, radius } = extent(view);
      const centre = box.getCenter(new THREE.Vector3());
      return Math.hypot(centre.x - end.x, centre.z - end.z) < held.radius + radius && box.max.y > bottom && box.min.y < top;
    });
    const side = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).setY(0).normalize();
    if (side.dot(new THREE.Vector3(start.x - end.x, 0, start.z - end.z)) > 0) side.negate();
    return found
      .filter((view) => !found.some((other) => other !== view && this.seatedWithin(view.instanceId, other.instanceId)))
      .map((view) => {
        const from = view.root.position.clone();
        return { view, from, to: from.clone().addScaledVector(side, held.radius + extent(view).radius + 0.02) };
      });
  }

  private stopDrainRun(): void {
    const run = this.drainRun;
    if (!run) return;
    this.drainRun = undefined;
    run.finish();
  }

  /**
   * A vessel's contents changing while time passes on the step clock (a precipitate settling): drawn as
   * they were, then as the runtime has them once `seconds` have passed. Presentation only.
   */
  animateContentsChange(vesselId: string, contents: { before: SceneContents; after: SceneContents }, seconds: number): Promise<void> {
    this.stopMixRun();
    const view = this.items.get(vesselId);
    const entry = view?.entry;
    if (!view || !entry || this.options.reducedMotion || seconds <= 0) return Promise.resolve();
    this.replaceContents(view, buildContents(entry, contents.before));
    let elapsed = 0;
    let cancelled = false;
    return new Promise((resolve) => {
      const finish = () => {
        // Cut short (its clock ran out first, or the bench was restarted), it draws nothing more: the next
        // sync draws the vessel as the runtime has it then.
        if (!cancelled && this.items.get(vesselId) === view) this.replaceContents(view, buildContents(entry, contents.after));
        view.contentsKey = "animating";
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        if (this.items.get(vesselId) !== view) return false;
        elapsed += dt;
        return elapsed < seconds;
      };
      this.mixRun = { tick, finish, cancel: () => { cancelled = true; } };
      this.requestRender();
    });
  }

  /**
   * Cut short a timed stage being drawn (its step clock has run out, or the bench was restarted): a rod
   * stops stirring and is set back in the beaker; a vessel's contents are left for the next sync to draw.
   */
  cancelTimedAnimation(): void {
    this.mixRun?.cancel?.();
    this.stopMixRun();
  }

  /**
   * Leave an item's rack scenery standing on the bench while the item moves (the pour does this
   * too); returns how to put it back on the item.
   */
  private detachRack(view: ItemView): (() => void) | undefined {
    const object = view.scenery;
    if (!object) return undefined;
    const position = object.position.clone();
    const quaternion = object.quaternion.clone();
    this.itemLayer.attach(object);
    return () => {
      view.root.add(object);
      object.position.copy(position);
      object.quaternion.copy(quaternion);
    };
  }

  private stopMixRun(): void {
    const run = this.mixRun;
    if (!run) return;
    this.mixRun = undefined;
    run.finish();
  }

  private stopToolRun(): void {
    const run = this.toolRun;
    if (!run) return;
    this.toolRun = undefined;
    run.finish();
  }

  /** The bench-plane point under a client point, in bench millimetres (at `heightMm` above it). */
  benchPointAt(clientX: number, clientY: number, heightMm = 0): { xMm: number; yMm: number } | undefined {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    this.benchPlane.constant = -heightMm * MM;
    const hit = this.raycaster.ray.intersectPlane(this.benchPlane, new THREE.Vector3());
    return hit ? { xMm: hit.x / MM, yMm: -hit.z / MM } : undefined;
  }

  /**
   * Where a carry is aimed (handoff §5.6: the bench plane, plus a lift for targets above bench
   * height). The pointer's ray first meeting another item gives the point straight below the hit,
   * with the height of the surface it met, so pointing at a raised target such as a balance's pan
   * aims at that target, not at the bench behind it; targets are still resolved by footprints
   * (plan §4.1). Otherwise it is the bench-plane point, at height 0. The carried item and whatever
   * is locked to it are never aimed at. `instanceId` names the item met, if any.
   */
  carryPointAt(clientX: number, clientY: number, carriedId?: string): { xMm: number; yMm: number; surfaceMm: number; instanceId?: string } | undefined {
    this.raycaster.setFromCamera(this.ndc(clientX, clientY), this.camera);
    const skip = new Set(carriedId ? [carriedId, ...this.drawnWithCarried(carriedId)] : []);
    const hit = this.firstItemHit(this.raycaster.intersectObject(this.itemLayer, true), skip);
    if (hit) {
      return { xMm: hit.point.x / MM, yMm: -hit.point.z / MM, surfaceMm: Math.max(0, hit.point.y / MM),
        instanceId: hit.object.userData.instanceId as string };
    }
    const bench = this.benchPointAt(clientX, clientY);
    return bench ? { ...bench, surfaceMm: 0 } : undefined;
  }

  /** Where an item's top (or `fraction` of its height) appears on the canvas, for labels. */
  screenPoint(instanceId: string, fraction = 0): { x: number; y: number; visible: boolean } | undefined {
    const view = this.items.get(instanceId);
    if (!view) return undefined;
    view.root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(view.model ?? view.root);
    if (box.isEmpty()) return undefined;
    const p = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y + (box.max.y - box.min.y) * fraction, (box.min.z + box.max.z) / 2);
    p.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((p.x + 1) / 2) * rect.width, y: ((1 - p.y) / 2) * rect.height, visible: p.z < 1 };
  }

  /**
   * Where an item's hover label goes: centred under the item, below the lowest point on screen of
   * its bottom edge, so the label never covers the item's front (a balance's TARE key).
   */
  labelPoint(instanceId: string): { x: number; y: number; visible: boolean } | undefined {
    const view = this.items.get(instanceId);
    if (!view) return undefined;
    view.root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(view.model ?? view.root);
    if (box.isEmpty()) return undefined;
    const rect = this.canvas.getBoundingClientRect();
    const centre = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2).project(this.camera);
    let bottom = -Infinity;
    for (const x of [box.min.x, box.max.x]) {
      for (const z of [box.min.z, box.max.z]) {
        const p = new THREE.Vector3(x, box.min.y, z).project(this.camera);
        bottom = Math.max(bottom, ((1 - p.y) / 2) * rect.height);
      }
    }
    return { x: ((centre.x + 1) / 2) * rect.width, y: bottom, visible: centre.z < 1 };
  }

  /** Where an item stands: its root, or for a `benchRest` item at rest its footprint centre on the bench. */
  basePosition(instanceId: string): THREE.Vector3 | undefined {
    const view = this.items.get(instanceId);
    if (!view) return undefined;
    const at = view.root.position.clone();
    if (view.benchShift) {
      at.sub(view.benchShift);
      at.y -= view.benchLift ?? 0;
    }
    return at;
  }

  private footprintRadius(instanceId: string): number {
    const fp = this.items.get(instanceId)?.entry?.footprintMm;
    if (!fp) return 0.05;
    return (fp.shape === "circle" ? fp.radius : Math.hypot(fp.width, fp.depth) / 2) * MM;
  }

  // ---------------------------------------------------------------- signals and carry previews

  setBeacon(instanceId: string | null): void {
    this.beaconId = instanceId;
    if (!this.demo) this.placeBeacon(instanceId);
  }

  private placeBeacon(instanceId: string | null): void {
    this.signals.setBeacon(this.ringAt(instanceId), instanceId ? this.footprintRadius(instanceId) : 0.05);
    this.requestRender();
  }

  /**
   * Where a ring marks an item: at its foot, but nowhere for the pipette held over a vessel, which is in the hand.
   * Its footprint is its length on the bench, so its ring would circle the vessel 8 cm out; with the tip dipped to
   * the surface it lay at eye level, a band across the drop view (G1 look, 2026-10-10).
   */
  private ringAt(instanceId: string | null): THREE.Vector3 | null {
    if (!instanceId || this.held?.itemId === instanceId) return null;
    return this.basePosition(instanceId) ?? null;
  }

  /**
   * Show me (handoff §5.9): the source pulses, a translucent copy of it travels to the target along
   * a lifted carry path and fades, then the target pulses. The ghost is decorative and commits
   * nothing; the source itself never moves (G-3). Under reduced motion only the pulses play.
   * With `viaId` (a tool, decided 2026-09-25) the ghost first goes to the top of that item (the
   * solid's source, which pulses), then on to the target.
   */
  showMe(sourceId: string | undefined, targetId: string | undefined, viaId?: string): void {
    this.endDemo();
    const source = sourceId ? this.items.get(sourceId) : undefined;
    const target = targetId ? this.items.get(targetId) : undefined;
    const via = viaId && source ? this.items.get(viaId) : undefined;
    if (!source && !target) return;
    // With no source drawn (none named), only the target pulses; one on the shelf is reached where it stands.
    const demo: NonNullable<BenchEngine["demo"]> = source
      ? { sourceId: source.instanceId, targetId: target?.instanceId, viaId: via?.instanceId, t: 0 }
      : { sourceId: target!.instanceId, t: 0 };
    if (source?.model && target && !this.options.reducedMotion) {
      const material = new THREE.MeshBasicMaterial({ color: "#197b7b", transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
      const ghost = source.model.clone(true);
      ghost.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) mesh.material = material;
        object.raycast = () => undefined;
      });
      ghost.visible = false;
      ghost.rotation.copy(source.root.rotation);
      this.scene.add(ghost);
      const viaTop = via ? via.root.position.clone().setY(new THREE.Box3().setFromObject(via.root).max.y) : undefined;
      Object.assign(demo, { ghost, material, from: source.root.position.clone(), via: viaTop, to: target.root.position.clone() });
    }
    this.demo = demo;
    this.placeBeacon(demo.sourceId);
    this.requestRender();
  }

  private tickDemo(dt: number): boolean {
    const demo = this.demo!;
    demo.t += dt;
    const legs = demo.ghost ? (demo.via ? 2 : 1) : 0;
    const travelEnd = DEMO.source + legs * DEMO.travel;
    if (demo.ghost && demo.from && demo.to) {
      // Leg 0 runs from the source (to the via point, if any), the last leg to the target.
      const s = (demo.t - DEMO.source) / DEMO.travel;
      const leg = Math.min(legs - 1, Math.max(0, Math.floor(s)));
      const u = Math.min(1, Math.max(0, s - leg));
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const from = leg === 1 && demo.via ? demo.via : demo.from;
      const to = leg === 0 && demo.via ? demo.via : demo.to;
      const last = leg === legs - 1;
      demo.ghost.visible = demo.t >= DEMO.source && !(last && u >= 1);
      demo.ghost.position.lerpVectors(from, to, e);
      demo.ghost.position.y += Math.sin(u * Math.PI) * 0.06;
      (demo.material as THREE.MeshBasicMaterial).opacity = 0.32 * (!last || u < 0.8 ? 1 : (1 - u) / 0.2);
    }
    if (demo.viaId && demo.t >= DEMO.source + DEMO.travel && demo.t < travelEnd) this.placeBeacon(demo.viaId);
    if (demo.targetId && demo.t >= travelEnd) this.placeBeacon(demo.targetId);
    if (demo.t < travelEnd + (demo.targetId ? DEMO.target : 0)) return true;
    this.endDemo();
    return false;
  }

  private endDemo(): void {
    const demo = this.demo;
    if (!demo) return;
    this.demo = undefined;
    if (demo.ghost) this.scene.remove(demo.ghost);
    demo.material?.dispose();
    this.placeBeacon(this.beaconId);
  }

  private selectedId: string | null = null;

  setSelected(instanceId: string | null): void {
    this.selectedId = instanceId;
    this.signals.setSelected(this.ringAt(instanceId), instanceId ? this.footprintRadius(instanceId) : 0.05);
    this.requestRender();
  }

  setTargetRing(instanceId: string | null, kind: TargetRingKind = "valid", anchorMm?: number[]): void {
    let at: THREE.Vector3 | null = instanceId ? this.basePosition(instanceId) ?? null : null;
    const view = instanceId ? this.items.get(instanceId) : undefined;
    if (at && anchorMm && view) {
      at = at.add(new THREE.Vector3(anchorMm[0] * MM, anchorMm[2] * MM, -anchorMm[1] * MM).applyEuler(view.root.rotation));
    }
    this.signals.setTarget(at, kind, anchorMm ? 0.02 : instanceId ? this.footprintRadius(instanceId) : 0.05);
    this.requestRender();
  }

  /** Items seated on `instanceId`, locked or not, and theirs in turn. */
  private seatedDescendants(instanceId: string, seen = new Set<string>()): string[] {
    const children = (this.lastScene?.bench ?? []).filter((item) => item.placement.kind === "seated"
      && item.placement.parentInstanceId === instanceId && !seen.has(item.instanceId));
    return children.flatMap((child) => {
      seen.add(child.instanceId);
      return [child.instanceId, ...this.seatedDescendants(child.instanceId, seen)];
    });
  }

  /**
   * Items drawn moving with a carried one (`poseCarried`): those locked to it, or everything seated on a `benchRest`
   * item turned upright, and an item a carried tool grips with what is seated on it (`poseToolHeld`). The carry's aim
   * looks past them: met by the pointer's ray, they pulled the aim onto themselves, moved with it, and pulled it again.
   */
  private drawnWithCarried(carriedId: string): string[] {
    const seated = this.items.get(carriedId)?.entry?.benchRest ? this.seatedDescendants(carriedId) : this.lockedDescendants(carriedId);
    const held = this.toolHeld?.toolId === carriedId ? [this.toolHeld.heldId, ...this.seatedDescendants(this.toolHeld.heldId)] : [];
    return [...seated, ...held];
  }

  /** Items seated on `instanceId` and locked to it, and theirs in turn (the runtime's moveLockedChildren). */
  private lockedDescendants(instanceId: string, seen = new Set<string>()): string[] {
    const children = (this.lastScene?.bench ?? []).filter((item) => item.placement.kind === "seated"
      && item.placement.parentInstanceId === instanceId && item.placement.locked && !seen.has(item.instanceId));
    return children.flatMap((child) => {
      seen.add(child.instanceId);
      return [child.instanceId, ...this.lockedDescendants(child.instanceId, seen)];
    });
  }

  /**
   * Draw a carried item at a bench point, lifted, with whatever is locked to it following along
   * (handoff §5.6); unlocked items stay where the runtime keeps them. The runtime is not touched
   * (G-5): the next sync puts everything back where the runtime has it. `pourTiltDeg` is the cue's
   * tilt (30°), deeper while a hand pour stroke is lowered. A move the pointer makes smoothly is drawn at once; a jump
   * in the aim (onto or off another item's surface, to a seat, or the pick-up itself) glides over about 150 ms, and
   * under reduced motion is drawn at once too (scene/carryEase.ts).
   */
  previewCarry(instanceId: string, xMm: number, yMm: number, liftMm: number, pourToward?: string, pourTiltDeg = 30): void {
    const view = this.items.get(instanceId);
    if (!view) return;
    // Drawn eased across a jump in the aim (scene/carryEase.ts); `carried` and the caller's point stay the aim itself.
    const goal: CarryPose = { xMm, yMm, liftMm, tiltDeg: pourToward ? pourTiltDeg : 0 };
    const ease = this.carryEase?.instanceId === instanceId ? this.carryEase : undefined;
    let offset: CarryPose;
    if (this.options.reducedMotion) offset = ZERO_POSE;
    else if (ease) offset = absorbJump(ease.offset, ease.goal, goal);
    else {
      // Picked up: it glides from where it is drawn now (its rest, its seat, or its spot on the shelf) to the aim.
      const at = view.root.position;
      offset = { xMm: at.x / MM - xMm, yMm: -at.z / MM - yMm, liftMm: at.y / MM - carriedOriginLiftMm(view.entry, 0) - liftMm, tiltDeg: 0 };
    }
    // While a pour cue tilts back upright, the item keeps facing the target it has left.
    this.carryEase = { instanceId, goal, offset, pourToward, easingToward: pourToward ?? ease?.pourToward ?? ease?.easingToward };
    this.carried = { instanceId, position: toWorld(xMm, yMm), lift: liftMm };
    this.drawCarryEase();
  }

  /** Draw the carried item at its aim plus what is left of its glide. */
  private drawCarryEase(): void {
    const ease = this.carryEase;
    if (!ease) return;
    const pose = addPose(ease.goal, ease.offset);
    const toward = ease.pourToward ?? (pose.tiltDeg > 0.5 ? ease.easingToward : undefined);
    this.poseCarried(ease.instanceId, pose.xMm, pose.yMm, pose.liftMm, toward, Math.max(0, pose.tiltDeg));
  }

  /** Pose a carried item at a bench point, lifted, with what is locked to it (`previewCarry`'s drawing). */
  private poseCarried(instanceId: string, xMm: number, yMm: number, liftMm: number, pourToward: string | undefined, pourTiltDeg: number): void {
    const view = this.items.get(instanceId);
    if (!view) return;
    const base = toWorld(xMm, yMm);
    const rest = this.restPositions.get(instanceId);
    // An item resting upright and lifted (the pH meter) is raised by that lift too, so it stands on its case (C25).
    view.root.position.set(base.x, carriedOriginLiftMm(view.entry, liftMm) * MM, base.z);
    // Pour cue (handoff §3.7): over a pour target the source turns its lip to it and tilts about
    // 30° at the lip. No stream; nothing is poured until the runtime accepts the release.
    const towardView = pourToward ? this.items.get(pourToward) : undefined;
    const toward = towardView ? towardView.root.position.clone().sub(view.root.position).setY(0) : undefined;
    if (view.entry && toward && toward.lengthSq() > 1e-8) {
      const geometry = pourGeometry(view.entry);
      const upright = pourQuaternion(geometry, toward.normalize(), 0);
      const tilted = pourQuaternion(geometry, toward, pourTiltDeg * DEG);
      const lip = geometry.lip.clone().applyQuaternion(upright).add(view.root.position);
      view.root.quaternion.copy(tilted);
      view.root.position.copy(rootForLip(geometry, tilted, lip));
    } else if (view.entry?.benchRest) {
      // Carried in its working pose: a funnel upright, a pipette tip-down.
      view.root.quaternion.setFromEuler(new THREE.Euler(0, view.restYaw ?? 0, 0));
    } else {
      view.root.quaternion.copy(this.restQuaternions.get(instanceId) ?? view.root.quaternion);
    }
    if (view.benchShift) {
      view.benchShift = undefined;
      view.benchLift = undefined;
    }
    if (view.entry?.benchRest) {
      // Turned upright from its rest pose, so what is seated on it is re-posed, not just moved.
      this.poseSeatedChildren(instanceId);
    } else if (rest) {
      const delta = view.root.position.clone().sub(rest);
      for (const id of this.lockedDescendants(instanceId)) {
        const child = this.items.get(id);
        const childRest = this.restPositions.get(id);
        if (child && childRest) child.root.position.copy(childRest).add(delta);
      }
    }
    this.itemLayer.updateMatrixWorld(true);
    if (this.toolHeld?.toolId === instanceId) this.poseToolHeld();
    this.signals.setFootprint(base, this.footprintRadius(instanceId));
    this.shadowsDirty = true;
    this.requestRender();
  }

  /**
   * While an item is held, a drag carries it and the camera stays still (handoff §5.9, §5.19): a one-finger touch
   * drag does not move the view, and a left-button slide the same press began is dropped, whichever listener heard
   * the press first. Pointer capture is left to the carry, which set it on the same canvas.
   */
  holdCameraInput(held: boolean): void {
    this.cameraHeld = held;
    if (!held) return;
    this.touchGesture = undefined;
    if (this.camDrag?.button === 0) this.camDrag = undefined;
  }

  /**
   * Drop a preview without committing: the caller re-syncs to the runtime's scene. On a release,
   * `released` keeps where the item was drawn, so a pour the release commits starts from there.
   */
  endCarryPreview(released = false): void {
    const carried = this.carried ? this.items.get(this.carried.instanceId) : undefined;
    this.releasedCarry = released && carried
      ? { instanceId: carried.instanceId, position: carried.root.position.clone(), quaternion: carried.root.quaternion.clone(), at: performance.now() }
      : undefined;
    this.carried = undefined;
    this.carryEase = undefined;
    this.signals.setFootprint(null);
    this.signals.setTarget(null);
    this.requestRender();
  }

  // ---------------------------------------------------------------- committed-action animation

  /**
   * Animate a pour the runtime has already accepted (handoff §5.7; G-3). The source is carried
   * beside the target, turns its lip toward it and tips about the lip until its liquid reaches the
   * lip, just over the target's mouth. It pours for 600–1400 ms scaled by the volume moved (§3.5):
   * a stream in the source's own colour (resolveLiquidStyle), or powder for a solid being dissolved
   * (resolveSolidStyle), falls while the target's level rises and the source's falls between the
   * runtime's before and after volumes, through each fill profile. The source's liquid stays level
   * as it tips. Then it rights itself and is set down where the runtime has it (`returnTo`, the
   * parked spot after a drag). Resolves when done, or at once under reduced motion; the caller then
   * syncs the committed scene, which a new sync also forces early.
   */
  animatePour(args: {
    sourceId: string;
    targetId: string;
    sourceBefore: SceneContents;
    sourceAfter: SceneContents;
    targetBefore: SceneContents;
    targetAfter: SceneContents;
    returnTo?: { xMm: number; yMm: number; yawDeg: number };
    /** An item held tipped over the target's mouth while the source pours into it: a weighing boat being rinsed. */
    via?: string;
    /**
     * A squirt short of a counted rinse's count (decided 2026-10-05): the wash bottle stays held over
     * what it rinses, and the boat over the funnel, for the next squirt; only the last sets them down.
     */
    holdAfter?: boolean;
    /**
     * Seconds a measuring vessel is held tipped over the target once it is empty, so it drains (Pack 2's
     * Transfer Liquid, decided 2026-10-05): the last drops fall from its lip before it is set upright.
     */
    drainS?: number;
    /**
     * A stirring rod held against the source's lip with its lower end in the target, so the pour runs down
     * it (Pack 2's filtration, decision 4); it goes back where it rests when the pour ends.
     */
    guideRodId?: string;
  }): Promise<void> {
    this.stopPour();
    const released = this.releasedCarry?.instanceId === args.sourceId && performance.now() - this.releasedCarry.at < 2000
      ? this.releasedCarry : undefined;
    this.releasedCarry = undefined;
    const source = this.items.get(args.sourceId);
    const target = this.items.get(args.targetId);
    if (this.options.reducedMotion || !source?.entry || !target?.entry || source === target) return Promise.resolve();
    if (source.entry.pour?.style === "stopcock") return this.animateStopcockDrain(source, target, args);
    const run = this.planPour(source, source.entry, target, target.entry, args, released);
    return new Promise((resolve) => {
      this.pour = { ...run, resolve };
      this.requestRender();
    });
  }

  private planPour(
    source: ItemView,
    sourceEntry: Equipment3DEntry,
    target: ItemView,
    targetEntry: Equipment3DEntry,
    args: Parameters<BenchEngine["animatePour"]>[0],
    released?: { position: THREE.Vector3; quaternion: THREE.Quaternion },
  ): Omit<PourRun, "resolve"> {
    this.itemLayer.updateMatrixWorld(true);
    const geometry = pourGeometry(sourceEntry);
    const jet = geometry.style === "squeeze-jet";
    const solid = args.sourceBefore.kind === "solid";
    const liquidOf = (c: SceneContents) => (c.kind === "liquid" ? c.volumeMl : 0);

    // A squirt after the first of a counted rinse starts where the bottle is held and ends, after the
    // last, where it rested before the first.
    const holding = this.squirtHold?.sourceId === args.sourceId ? this.squirtHold : undefined;
    // Where the source starts (the drop point after a drag), rests now, and is set down afterwards.
    const restPos = holding ? holding.sourceRest.pos.clone() : source.root.position.clone();
    const startPos = released?.position.clone() ?? (holding ? source.root.position.clone() : restPos.clone());
    const startQuat = released?.quaternion.clone() ?? source.root.quaternion.clone();
    const endPos = holding ? holding.sourceRest.pos.clone()
      : args.returnTo ? toWorld(args.returnTo.xMm, args.returnTo.yMm).setY(restPos.y) : restPos.clone();
    const endQuat = holding ? holding.sourceRest.quat.clone()
      : args.returnTo ? new THREE.Quaternion().setFromAxisAngle(UP, args.returnTo.yawDeg * DEG) : source.root.quaternion.clone();
    // A source on a shelf tier slides forward off it, just lifted, before it is brought down to the target, and back
    // onto its spot the same way afterwards, as a hand takes a bottle from a shelf: never through the board above or
    // below it (the shelf in place of the tray, decided 2026-10-11).
    const tier = source.shelf?.place === "tier" ? source.shelf : undefined;
    const offTier = (from: THREE.Vector3) => tier
      ? from.clone().add(new THREE.Vector3(0, 0.005, (SHELF.depthMm / 2 + tier.depthMm / 2 + 15) * MM)) : undefined;
    // A counted rinse's later squirts start where the bottle is held; only the last sets it back.
    const outStart = released || holding ? undefined : offTier(startPos);
    const outEnd = args.returnTo || args.holdAfter ? undefined : offTier(endPos);
    /** The share of the carry in (or out) spent sliding off (or onto) the tier. */
    const SLIDE = 0.4;

    // The target's mouth: the top of its fill profile, on its axis; or the rim of a filling funnel
    // seated in it (a zone ending "funnel-seat"), which is where a pour or a rinse goes in (decided 2026-10-04).
    const tFill = targetEntry.fill;
    const box = new THREE.Box3().setFromObject(target.model ?? target.root);
    const targetBase = target.root.getWorldPosition(new THREE.Vector3());
    const funnelItem = this.lastScene?.bench.find((item) => item.placement.kind === "seated"
      && item.placement.parentInstanceId === target.instanceId && /funnel-seat$/.test(item.placement.zoneId));
    const funnel = funnelItem ? this.items.get(funnelItem.instanceId) : undefined;
    const funnelBox = funnel ? new THREE.Box3().setFromObject(funnel.model ?? funnel.root) : undefined;
    const mouthZ = funnelBox ? (funnelBox.max.y - targetBase.y) / MM
      : tFill?.innerBoxMm?.topZ ?? tFill?.innerProfileMm?.at(-1)?.[1] ?? (box.max.y - targetBase.y) / MM;
    const mouthR = funnelBox ? ((funnelBox.max.x - funnelBox.min.x) / 2) * 0.8
      : (tFill?.innerBoxMm ? Math.min(tFill.innerBoxMm.width, tFill.innerBoxMm.depth) / 2 : tFill?.innerProfileMm?.at(-1)?.[0] ?? 10) * MM;
    const mouth = targetBase.clone().add(new THREE.Vector3(0, mouthZ * MM, 0));

    // Pour from the target's left or right as the camera sees it, the side the source is on, so the
    // stream is not hidden behind either vessel.
    const camRight = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).setY(0).normalize();
    const sideOf = [endPos, restPos, startPos].map((p) => p.clone().sub(mouth).setY(0)).find((d) => d.length() > 0.03);
    const away = holding ? holding.away.clone() : camRight.clone().multiplyScalar(sideOf && sideOf.dot(camRight) > 0 ? 1 : -1);
    const toward = away.clone().negate();

    // An item rinsed into the target (decided 2026-10-04): a weighing boat is lifted from where it rests
    // and held tipped toward the funnel, just above its rim. The wash bottle's jet goes into it, and the
    // washings spill from its low rim down into the target.
    const viaView = args.via && args.via !== args.sourceId && args.via !== args.targetId ? this.items.get(args.via) : undefined;
    // A boat already held over the funnel from the last squirt stays there; it rests where it rested before.
    const viaHeld = Boolean(viaView && holding && holding.viaId === args.via && holding.via && holding.viaRest);
    const heldRest = viaHeld ? holding?.viaRest : undefined;
    const viaRest = viaView ? (heldRest ? { pos: heldRest.pos.clone(), quat: heldRest.quat.clone() }
      : { pos: viaView.root.position.clone(), quat: viaView.root.quaternion.clone() }) : undefined;
    let viaHold: { pos: THREE.Vector3; quat: THREE.Quaternion; spill: THREE.Vector3; inside: THREE.Vector3 } | undefined;
    if (viaView && viaRest && viaView.entry?.pour) {
      // Tipped the way it is poured from (its registered lip and tilt, past its walls' slope so the
      // washings run out), with its lip just inside the funnel's rim, where they spill.
      const viaGeometry = pourGeometry(viaView.entry);
      const quat = pourQuaternion(viaGeometry, toward, viaGeometry.tiltMax);
      const spill = mouth.clone().addScaledVector(away, mouthR * 0.4).add(new THREE.Vector3(0, 0.004, 0));
      const pos = rootForLip(viaGeometry, quat, spill);
      viaHold = { pos, quat, spill, inside: pos.clone().add(new THREE.Vector3(0, 0.012, 0).applyQuaternion(quat)) };
    }
    // What a jet is aimed at: inside a held item, or the mouth.
    const aimAt = viaHold ? viaHold.inside : mouth;

    // The lip's pouring point: just over the mouth. A jet's nozzle stands back along its own direction
    // from the point it is aimed at, so the jet goes there.
    const jetDir = jet && geometry.tipDir ? geometry.tipDir.clone().applyQuaternion(pourQuaternion(geometry, toward, geometry.tiltMax)).normalize() : undefined;
    const lipAt = jet
      ? jetDir ? aimAt.clone().addScaledVector(jetDir, -0.06) : aimAt.clone().addScaledVector(away, 0.045).add(new THREE.Vector3(0, 0.055, 0))
      : mouth.clone().addScaledVector(away, mouthR * 0.4).add(new THREE.Vector3(0, 0.004, 0));

    // Tilts: where the liquid first reaches the lip, and where it is when the runtime's volume has
    // left, up to the registry's `pour.tiltDeg` (§5.7), which a source emptied by the pour reaches.
    // Tipping further while liquid remains would show it gone before the runtime says so. Never so
    // upright that the source's body would stand over the target.
    const vessel = vesselSlices(sourceEntry.fill);
    const vBefore = liquidOf(args.sourceBefore);
    const vAfter = liquidOf(args.sourceAfter);
    const minTilt = Math.min(geometry.tiltMax, 55 * DEG);
    let tiltStart = geometry.tiltMax;
    let tiltEnd = geometry.tiltMax;
    if (jet) tiltStart = tiltEnd = geometry.tiltMax;
    else if (solid) tiltStart = Math.max(minTilt, geometry.tiltMax * 0.75);
    else if (vessel && vBefore > 0) {
      tiltStart = Math.max(minTilt, onsetTilt(vessel, geometry, vBefore, geometry.tiltMax));
      tiltEnd = vAfter > 0.05 ? Math.max(tiltStart, onsetTilt(vessel, geometry, vAfter, geometry.tiltMax)) : geometry.tiltMax;
    }
    // Keep the source's base clear of the target when it is short and wide.
    const pourQ = pourQuaternion(geometry, toward, tiltStart);
    const baseEdge = rootForLip(geometry, pourQ, lipAt).add(geometry.lipDir.clone().multiplyScalar(this.footprintRadius(source.instanceId)).applyQuaternion(pourQ));
    const targetR = this.footprintRadius(target.instanceId);
    if (baseEdge.clone().sub(mouth).setY(0).length() < targetR + 0.004 && baseEdge.y < mouth.y + 0.005) lipAt.y += mouth.y + 0.005 - baseEdge.y;

    // Standing beside the target, upright and lifted, before tipping.
    const upright = pourQuaternion(geometry, toward, 0);
    const clear = Math.max(0, targetR + this.footprintRadius(source.instanceId) + 0.01 - geometry.lip.clone().setY(0).length() - lipAt.clone().sub(mouth).setY(0).length());
    const standLip = lipAt.clone().addScaledVector(away, clear);
    standLip.y = Math.max(lipAt.y + 0.015, geometry.lip.y + 0.005);
    const standPos = rootForLip(geometry, upright, standLip);

    // Durations, seconds: the pour itself is 600–1400 ms scaled by the volume moved (§3.5).
    const moved = Math.max(Math.abs(liquidOf(args.targetAfter) - liquidOf(args.targetBefore)), Math.abs(vBefore - vAfter));
    const flow = Math.min(1.4, Math.max(0.6, 0.6 + moved / 125));
    // The carry in and out stays short, so the pour itself keeps most of the time: from a drag's drop
    // point the source is already over the target.
    const drain = Math.max(0, args.drainS ?? 0);
    const T = { approach: holding ? 0.2 : (released ? 0.3 : 0.45) + (viaHold && !viaHeld ? 0.45 : 0) + (outStart ? 0.3 : 0), tilt: 0.35, flow, drain,
      untilt: 0.3, back: 0.45 + (viaHold ? 0.45 : 0) + (outEnd ? 0.3 : 0) };
    // Draining holds the emptied vessel at its last tilt between the pour and the untilt.
    const at = { tilt: T.approach, flow: T.approach + T.tilt, drain: T.approach + T.tilt + flow, untilt: T.approach + T.tilt + flow + drain,
      back: T.approach + T.tilt + flow + drain + T.untilt };
    // A squirt short of the count ends with the bottle upright beside what it rinses, still held.
    const total = args.holdAfter ? at.back : at.back + T.back;

    // What falls: the source's own colour, a liquid or a powder.
    const falling = args.sourceBefore;
    let material: THREE.Material | undefined;
    if (falling.kind === "liquid") {
      const { colour, alpha } = parseCssColour(falling.style.fill);
      material = new THREE.MeshPhysicalMaterial({ name: "Pour stream", color: colour, roughness: 0.05, transparent: true,
        opacity: Math.max(0.6, liquidOpacity3D(alpha, falling.style.opacity)), depthWrite: false, envMapIntensity: 1.3 });
    } else if (falling.kind === "solid") {
      material = new THREE.MeshStandardMaterial({ name: "Pour powder", color: parseCssColour(falling.style.fill).colour, roughness: 0.95,
        transparent: true, opacity: 0.85, depthWrite: false });
    }
    const stream = material ? new THREE.Mesh(new THREE.BufferGeometry(), material) : undefined;
    // With an item held over the mouth, a second stream: its washings running down into the target.
    const runoff = material && viaHold ? new THREE.Mesh(new THREE.BufferGeometry(), material) : undefined;
    // A pour down a stirring rod: its lower end inside the target's mouth, leaning on the source's lip.
    const guideRod = args.guideRodId && args.guideRodId !== args.sourceId ? this.items.get(args.guideRodId) : undefined;
    const rodFoot = mouth.clone().addScaledVector(away, mouthR * 0.35).add(new THREE.Vector3(0, -0.012, 0));
    // Where the rod rests, so it is laid back there once the beaker is upright again.
    const rodRest = guideRod ? { position: guideRod.root.position.clone(), quaternion: guideRod.root.quaternion.clone(),
      benchShift: guideRod.benchShift?.clone(), benchLift: guideRod.benchLift } : undefined;
    const putRodBack = () => {
      if (!guideRod || !rodRest || this.items.get(guideRod.instanceId) !== guideRod) return;
      guideRod.root.position.copy(rodRest.position);
      guideRod.root.quaternion.copy(rodRest.quaternion);
      guideRod.benchShift = rodRest.benchShift?.clone();
      guideRod.benchLift = rodRest.benchLift;
      guideRod.root.updateMatrixWorld(true);
    };
    // While a measuring vessel drains, single drops fall from its lip.
    const drip = material && drain > 0 && !solid ? new THREE.Mesh(new THREE.BufferGeometry(), material) : undefined;
    for (const mesh of [stream, runoff, drip]) {
      if (!mesh) continue;
      mesh.visible = false;
      mesh.renderOrder = 4;
      mesh.raycast = () => undefined;
      this.scene.add(mesh);
    }
    const streamRadius = solid ? 0.0022 : jet ? 0.0011 : Math.min(0.0019, Math.max(0.0008, mouthR * 0.3));

    // The source's liquid, cut level by a world-horizontal plane while it tips.
    const surface = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    if (args.sourceBefore.kind === "liquid" && vessel) {
      const tilting = buildTiltingLiquid(sourceEntry, args.sourceBefore, surface);
      if (tilting) this.replaceContents(source, tilting);
    }
    // A racked tube leaves its rack behind (scenery never moves; D9).
    const rack = source.scenery ? { object: source.scenery, position: source.scenery.position.clone(), quaternion: source.scenery.quaternion.clone() } : undefined;
    if (rack) this.itemLayer.attach(rack.object);

    const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
    const span = (t: number, from: number, length: number) => Math.min(1, Math.max(0, (t - from) / length));
    const targetLevel = (ml: number) => (tFill ? fillLevelMm(tFill, ml).levelMm : 0);
    let t = 0;
    let lastTarget = Number.NaN;
    let solidLanded = false;

    const tick = (dt: number): boolean => {
      t = Math.min(total, t + dt);
      const lip = new THREE.Vector3();
      let q: THREE.Quaternion;
      let pos: THREE.Vector3;
      if (t < at.tilt) {
        const u = ease(span(t, 0, T.approach));
        // Off the tier first, still facing as it stood; then over to the target.
        const w = outStart ? Math.max(0, (u - SLIDE) / (1 - SLIDE)) : u;
        q = startQuat.clone().slerp(upright, w);
        pos = outStart && u < SLIDE ? startPos.clone().lerp(outStart, u / SLIDE) : (outStart ?? startPos).clone().lerp(standPos, w);
        pos.y += Math.sin(w * Math.PI) * 0.03;
      } else if (t < at.untilt + T.untilt) {
        const tipping = t < at.flow;
        const u = tipping ? span(t, at.tilt, T.tilt) : t < at.untilt ? span(t, at.flow, flow) : span(t, at.untilt, T.untilt);
        // The tilt leads the lip's travel on the way in, so the body swings up and away first.
        // Draining tips the emptied vessel on toward upside down (to 150°), so its last drops run to the lip.
        const drained = drain > 0 ? Math.max(tiltEnd, 150 * DEG) : tiltEnd;
        const dU = drain > 0 ? ease(span(t, at.drain, Math.min(0.6, drain))) : 0;
        const held = tiltEnd + (drained - tiltEnd) * dU;
        const tilt = tipping ? tiltStart * (1 - Math.pow(1 - u, 2)) : t < at.drain ? tiltStart + (tiltEnd - tiltStart) * ease(u)
          : t < at.untilt ? held : drained * (1 - ease(u));
        const lipU = tipping ? ease(u) : t < at.untilt ? 1 : 1 - ease(u);
        q = pourQuaternion(geometry, toward, tilt);
        pos = rootForLip(geometry, q, standLip.clone().lerp(lipAt, lipU));
      } else {
        const u = ease(span(t, at.back, T.back));
        // Back in front of its spot, facing as it stood there; then onto the tier.
        const w = outEnd ? Math.min(1, u / (1 - SLIDE)) : u;
        q = upright.clone().slerp(endQuat, w);
        pos = outEnd && u > 1 - SLIDE ? outEnd.clone().lerp(endPos, (u - (1 - SLIDE)) / SLIDE) : standPos.clone().lerp(outEnd ?? endPos, w);
        pos.y += Math.sin(w * Math.PI) * 0.03;
      }
      source.root.position.copy(pos);
      source.root.quaternion.copy(q);
      source.root.updateMatrixWorld(true);
      lip.copy(geometry.lip).applyQuaternion(q).add(pos);
      if (guideRod) {
        // Held from the start of the tilt until the source is upright again.
        const holding = t >= at.tilt && t < at.untilt + T.untilt;
        guideRod.root.visible = true;
        if (holding) {
          const along = lip.clone().add(new THREE.Vector3(0, 0.004, 0)).sub(rodFoot).normalize();
          guideRod.root.position.copy(rodFoot);
          guideRod.root.quaternion.setFromUnitVectors(UP, along);
          guideRod.benchShift = undefined;
          guideRod.benchLift = undefined;
          guideRod.root.updateMatrixWorld(true);
        } else if (t >= at.untilt + T.untilt) putRodBack();
      }
      if (viaView && viaRest && viaHold) {
        // Held over the mouth from the approach until the source is back upright, then set down again:
        // lifted clear of the funnel, carried across, lowered onto its hold, and back the same way.
        const moving = viaHeld && t < at.back ? 1 : t < at.tilt ? span(t, 0, T.approach) : t < at.back ? 1 : 1 - span(t, at.back, T.back);
        const clearY = Math.max(viaRest.pos.y, viaHold.pos.y, mouth.y + 0.05);
        const up = viaRest.pos.clone().setY(clearY), over = viaHold.pos.clone().setY(clearY);
        const leg = (u: number) => ease(Math.min(1, Math.max(0, u)));
        viaView.root.position.copy(moving < 1 / 3 ? viaRest.pos.clone().lerp(up, leg(moving * 3))
          : moving < 2 / 3 ? up.lerp(over, leg(moving * 3 - 1)) : over.lerp(viaHold.pos, leg(moving * 3 - 2)));
        viaView.root.quaternion.copy(viaRest.quat).slerp(viaHold.quat, leg(moving * 1.5));
        viaView.root.updateMatrixWorld(true);
      }

      // Volumes: the source's leaves as the pour runs; the target's follows once the stream lands.
      const flowT = t - at.flow;
      // The pour eases in and out (§3.5), and so do the levels it moves.
      const sourceU = ease(span(flowT, 0, flow));
      const targetU = ease(span(flowT, Math.min(0.12, flow * 0.2), flow - Math.min(0.12, flow * 0.2)));
      const axis = UP.clone().applyQuaternion(q);
      if (vessel && args.sourceBefore.kind === "liquid") {
        const ml = vBefore + (vAfter - vBefore) * sourceU;
        let h = surfaceHeight(vessel, pos, axis, ml);
        if (!jet && flowT > 0 && flowT < flow) h = Math.min(h, lip.y);
        surface.constant = ml > 0.05 ? h : -1;
      }
      if (solid && args.sourceAfter.kind === "none" && sourceU > 0.35 && source.contents) this.replaceContents(source, undefined);
      if (args.targetAfter.kind === "liquid") {
        const ml = Math.round((liquidOf(args.targetBefore) + (args.targetAfter.volumeMl - liquidOf(args.targetBefore)) * targetU) * 10) / 10;
        const style = args.targetBefore.kind === "liquid" && targetU < 0.5 ? args.targetBefore.style : args.targetAfter.style;
        const key = ml + (style === args.targetAfter.style ? 1e6 : 0);
        if (key !== lastTarget) {
          lastTarget = key;
          this.replaceContents(target, ml > 0 ? buildContents(targetEntry, { ...args.targetAfter, style, volumeMl: ml, ...fillLevelMm(tFill!, ml) })
            : buildContents(targetEntry, args.targetBefore));
        }
      } else if (args.targetAfter.kind === "solid" && !solidLanded && targetU > 0.15) {
        // A solid poured in (a weighing boat tipped into a flask) shows in the target as it lands.
        solidLanded = true;
        this.replaceContents(target, buildContents(targetEntry, args.targetAfter));
      }

      // The stream: its leading edge falls from the lip, its trailing edge follows it down. With an item
      // held over the mouth, the jet goes into the item, and the washings spill from its rim a moment later.
      if (stream) {
        const s1 = span(flowT, 0, 0.12);
        const s0 = span(flowT, flow - 0.15, 0.15);
        stream.visible = flowT > 0 && s1 > s0 + 0.01;
        const landMl = liquidOf(args.targetBefore) + (liquidOf(args.targetAfter) - liquidOf(args.targetBefore)) * targetU;
        const land = targetBase.clone().addScaledVector(away, mouthR * 0.15);
        land.y = targetBase.y + Math.max(targetLevel(landMl), tFill?.innerProfileMm?.[0]?.[1] ?? tFill?.innerBoxMm?.floorZ ?? 0) * MM;
        if (stream.visible) {
          stream.geometry.dispose();
          stream.geometry = streamGeometry(lip, viaHold ? aimAt : land, streamRadius, s0, s1,
            jet && geometry.tipDir ? geometry.tipDir.clone().applyQuaternion(q) : undefined, jet && !viaHold ? aimAt : undefined);
        }
        if (drip) {
          const dripT = t - at.drain;
          const phase = (dripT * 1.6) % 1;
          drip.visible = dripT > 0.15 && t < at.untilt - 0.1 && phase < 0.7;
          if (drip.visible) {
            const landMl = liquidOf(args.targetAfter);
            const land = targetBase.clone().addScaledVector(away, mouthR * 0.15);
            land.y = targetBase.y + Math.max(targetLevel(landMl), tFill?.innerProfileMm?.[0]?.[1] ?? tFill?.innerBoxMm?.floorZ ?? 0) * MM;
            const head = Math.min(1, phase / 0.7);
            drip.geometry.dispose();
            drip.geometry = streamGeometry(lip, land, streamRadius * 0.9, Math.max(0, head - 0.06), head);
          }
        }
        if (runoff && viaHold) {
          const r1 = span(flowT, 0.18, 0.12);
          const r0 = span(flowT, flow - 0.02, 0.2);
          runoff.visible = flowT > 0.18 && r1 > r0 + 0.01;
          if (runoff.visible) {
            runoff.geometry.dispose();
            runoff.geometry = streamGeometry(viaHold.spill, land, streamRadius * 1.4, r0, r1);
          }
        }
      }
      this.shadowsDirty = true;
      this.onChange?.();
      return t < total;
    };

    const cleanup = () => {
      if (stream) {
        this.scene.remove(stream);
        stream.geometry.dispose();
        material?.dispose();
      }
      if (runoff) {
        this.scene.remove(runoff);
        runoff.geometry.dispose();
      }
      if (drip) {
        this.scene.remove(drip);
        drip.geometry.dispose();
      }
      // The guide rod goes back where it rests, also when the pour is cut short.
      putRodBack();
      if (rack) {
        source.root.add(rack.object);
        rack.object.position.copy(rack.position);
        rack.object.quaternion.copy(rack.quaternion);
      }
      if (args.holdAfter) {
        // Held for the next squirt: the bottle upright beside what it rinses, the boat over the funnel.
        this.squirtHold = {
          sourceId: args.sourceId, away: away.clone(),
          source: { pos: standPos.clone(), quat: upright.clone() },
          sourceRest: { pos: endPos.clone(), quat: endQuat.clone() },
          ...(viaView && viaRest && viaHold ? {
            viaId: viaView.instanceId,
            via: { pos: viaHold.pos.clone(), quat: viaHold.quat.clone() },
            viaRest: { pos: viaRest.pos.clone(), quat: viaRest.quat.clone() },
          } : {}),
        };
      } else {
        if (holding) this.squirtHold = undefined;
        if (viaView && viaRest) {
          viaView.root.position.copy(viaRest.pos);
          viaView.root.quaternion.copy(viaRest.quat);
        }
      }
      // Contents drawn during the pour are rebuilt by the next sync.
      source.contentsKey = "animating";
      target.contentsKey = "animating";
    };
    return { tick, cleanup };
  }

  /**
   * Show a vessel set on an instrument's seat for a reading the runtime has accepted (handoff §5.7:
   * "The weighing animation may set the vessel on the pan", then return it where the runtime keeps
   * it; plan §2.4). It is lifted from where it stands, or from where a drag released it, carried
   * level onto the seat, rests, and is carried back to its rest position (setOn.ts). The runtime
   * never moves it, so the resting scene is unchanged (G-3). A sync does not cut it short: the
   * sync's new rest position is where it returns. Resolves when done, or at once under reduced
   * motion or when the instrument has no anchor for the zone.
   */
  animateSetOn(args: { sourceId: string; targetId: string; zoneId: string }): Promise<void> {
    this.stopSetOn();
    const released = this.releasedCarry?.instanceId === args.sourceId && performance.now() - this.releasedCarry.at < 2000
      ? this.releasedCarry : undefined;
    this.releasedCarry = undefined;
    const source = this.items.get(args.sourceId);
    const target = this.items.get(args.targetId);
    const anchor = target?.entry?.anchors[args.zoneId]?.positionMm;
    if (this.options.reducedMotion || !source || !target || !anchor || source === target) return Promise.resolve();
    const start = (released?.position ?? source.root.position).clone();
    let elapsed = 0;
    return new Promise((resolve) => {
      const finish = () => {
        const rest = this.restPositions.get(args.sourceId);
        const restQuaternion = this.restQuaternions.get(args.sourceId);
        if (rest) source.root.position.copy(rest);
        if (restQuaternion) source.root.quaternion.copy(restQuaternion);
        this.poseSeatedChildren(args.sourceId);
        this.shadowsDirty = true;
        this.requestRender();
        resolve();
      };
      const tick = (dt: number): boolean => {
        // A sync that took either item off the bench ends it.
        if (this.items.get(args.sourceId) !== source || this.items.get(args.targetId) !== target) return false;
        elapsed += dt;
        const seat = seatPoint(anchor, target.root.position, target.root.rotation);
        const rest = this.restPositions.get(args.sourceId) ?? start;
        const { position, done } = setOnPosition(start, seat, rest, elapsed);
        source.root.position.copy(position);
        const restQuaternion = this.restQuaternions.get(args.sourceId);
        if (restQuaternion) source.root.quaternion.copy(restQuaternion);
        this.shadowsDirty = true;
        return !done;
      };
      this.setOn = { tick, finish };
      this.requestRender();
    });
  }

  /** End a running set-on now (a new one, or disposal): the vessel goes back to its rest. */
  private stopSetOn(): void {
    const run = this.setOn;
    if (!run) return;
    this.setOn = undefined;
    run.finish();
  }

  /** End a running pour now (a new sync, or disposal): nothing it drew is kept. */
  private stopPour(): void {
    const run = this.pour;
    if (!run) return;
    this.pour = undefined;
    run.cleanup();
    run.resolve();
  }

  private replaceContents(view: ItemView, contents: THREE.Object3D | undefined): void {
    if (view.contents) {
      view.root.remove(view.contents);
      disposeObject(view.contents);
      view.contents = undefined;
    }
    if (contents) {
      view.contents = contents;
      view.root.add(contents);
    }
    view.contentsKey = "animating";
  }

  // ---------------------------------------------------------------- camera

  /**
   * The microarray lab's mouse camera (`3d-v3/app.js:111-151`), decided 2026-10-03/04: right-drag
   * moves the view with the pointer, sideways (the bench point under the pointer stays under it) and, since you asked
   * on 2026-10-13, up and down at the same angle, where it tilted before (`panBy`); Shift
   * or Alt + right-drag, or middle-drag, orbits and tilts; the wheel zooms toward the bench point under the
   * pointer. Drags start after 3 px; a right click without a drag calls `onCameraClick`. The left
   * button is the camera's only on empty bench with nothing carried (decided 2026-10-11): a left-drag there slides
   * the bench with the pointer (`slideBy`); a left press on an item or a control is the item's. Touch (choice 5,
   * tablets): one finger on empty bench moves the view
   * like a right-drag (you, 2026-10-13), a pinch zooms and a two-finger drag orbits and tilts; a touch that picks up an
   * item holds the camera (`holdCameraInput`).
   */
  private attachCameraInput(): () => void {
    const canvas = this.canvas;
    const point = (e: { clientX: number; clientY: number }) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") this.onMouseInput?.();
      if (e.pointerType === "touch") {
        const p = point(e);
        this.touches.set(e.pointerId, p);
        // Captured, so a finger that slides over a panel or lifts there still ends its gesture here.
        canvas.setPointerCapture(e.pointerId);
        if (this.cameraHeld) return;
        this.startTouchGesture();
        return;
      }
      if (e.button === 0) {
        const p = point(e);
        // A press on an item on the shelf or at the side station takes it (useBenchCarry), so it never slides the bench:
        // the slide followed the pointer along with the item carried from the shelf.
        if (this.cameraHeld || !(this.canSlideBench?.() ?? false) || this.pick(e.clientX, e.clientY) || this.pickControl(e.clientX, e.clientY)
          || this.pickShelf(e.clientX, e.clientY)) return;
        if (!this.anchor(p.x, p.y)) return;
        this.camDrag = { id: e.pointerId, button: 0, mode: "slide", x: p.x, y: p.y, startX: p.x, startY: p.y, drag: false };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      if (e.button !== 1 && e.button !== 2) return;
      const p = point(e);
      const mode = e.button === 1 || e.shiftKey || e.altKey ? "orbit" : "pan";
      this.camDrag = { id: e.pointerId, button: e.button, mode, x: p.x, y: p.y, startX: p.x, startY: p.y, drag: false };
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        if (!this.touches.has(e.pointerId)) return;
        this.touches.set(e.pointerId, point(e));
        if (!this.cameraHeld) this.moveTouchGesture();
        return;
      }
      const d = this.camDrag;
      if (!d || d.id !== e.pointerId) return;
      const p = point(e);
      if (this.cameraHeld) {
        // An item is carried: the view stays still and only the item moves.
        d.x = p.x;
        d.y = p.y;
        return;
      }
      if (!d.drag && Math.hypot(p.x - d.startX, p.y - d.startY) > MANUAL.dragPx) {
        d.drag = true;
        this.beginManualCamera();
      }
      if (d.drag) {
        if (d.mode === "orbit") this.setView(orbitBy(this.view, p.x - d.x, p.y - d.y));
        // Near level the bench runs off toward the horizon: there a left-drag moves the view as a right-drag does.
        else if (d.mode === "slide" && this.view.pitch >= LEVEL_PITCH) this.setView(slideBy(this.view, this.onBench(d.x, d.y), this.onBench(p.x, p.y)));
        else this.setView(panBy(this.view, this.anchor(d.x, d.y), this.anchor(p.x, d.y), p.y - d.y, this.canvasSize()));
      }
      d.x = p.x;
      d.y = p.y;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        this.touches.delete(e.pointerId);
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        if (!this.cameraHeld && this.touches.size) this.startTouchGesture();
        else if (!this.touches.size) this.touchGesture = undefined;
        return;
      }
      const d = this.camDrag;
      if (!d || d.id !== e.pointerId) return;
      this.camDrag = undefined;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (!d.drag && d.button === 2 && e.type === "pointerup") this.onCameraClick?.();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      this.onMouseInput?.();
      const p = point(e);
      this.beginManualCamera();
      this.zoomAt(p.x, p.y, e.deltaY);
    };
    const noMenu = (e: Event) => e.preventDefault();
    const noMiddle = (e: MouseEvent) => { if (e.button === 1) e.preventDefault(); };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("contextmenu", noMenu);
    canvas.addEventListener("auxclick", noMiddle);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("contextmenu", noMenu);
      canvas.removeEventListener("auxclick", noMiddle);
    };
  }

  /** A new touch baseline: one finger moves the view; two fingers pinch-zoom and orbit about their midpoint. */
  private startTouchGesture(): void {
    const pts = [...this.touches.values()];
    if (!pts.length) return;
    const x = pts.length > 1 ? (pts[0].x + pts[1].x) / 2 : pts[0].x;
    const y = pts.length > 1 ? (pts[0].y + pts[1].y) / 2 : pts[0].y;
    const span = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : undefined;
    this.touchGesture = { startX: x, startY: y, x, y, drag: Boolean(span), span, manual: this.touchGesture?.manual ?? false };
  }

  private moveTouchGesture(): void {
    const g = this.touchGesture;
    const pts = [...this.touches.values()];
    if (!g || !pts.length) return;
    if (pts.length > 1 && g.span !== undefined) {
      const x = (pts[0].x + pts[1].x) / 2, y = (pts[0].y + pts[1].y) / 2;
      const span = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (!g.manual) { g.manual = true; this.beginManualCamera(); }
      if (span > 1 && g.span > 1) this.zoomAt(x, y, Math.log(g.span / span) / MANUAL.zoomPerDelta);
      this.setView(orbitBy(this.view, x - g.x, y - g.y));
      Object.assign(g, { x, y, span });
      return;
    }
    const p = pts[0];
    if (!g.drag && Math.hypot(p.x - g.startX, p.y - g.startY) > MANUAL.dragPx) g.drag = true;
    if (g.drag) {
      if (!g.manual) { g.manual = true; this.beginManualCamera(); }
      this.setView(panBy(this.view, this.anchor(g.x, g.y), this.anchor(p.x, g.y), p.y - g.y, this.canvasSize()));
    }
    g.x = p.x;
    g.y = p.y;
  }

  /**
   * Zoom keeping the point under (x, y) fixed (`app.js:146-151`): the bench point, or near level the point at the
   * look-at point's depth (`anchor`), which can move the look-at point up or down, within the pan's range.
   */
  private zoomAt(x: number, y: number, deltaY: number): void {
    const before = this.anchor(x, y);
    this.view = zoomBy(this.view, deltaY);
    this.updateCamera();
    const after = this.anchor(x, y);
    if (!before || !after) { this.setView(this.view); return; }
    const at = clampAt(this.view.at.clone().add(before.sub(after)));
    at.y = clamp(at.y, Math.min(MANUAL.atYMin, this.view.at.y), Math.max(MANUAL.atYMax, this.view.at.y));
    this.setView({ ...this.view, at });
  }

  /** The bench-plane point under canvas pixel (x, y), or null when the ray misses it (`renderer.js` `onPlane`). */
  private onBench(x: number, y: number): THREE.Vector3 | null {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return null;
    this.raycaster.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), this.camera);
    const ray = this.raycaster.ray;
    if (Math.abs(ray.direction.y) < 0.001) return null;
    const t = -ray.origin.y / ray.direction.y;
    return t > 0 ? ray.at(t, new THREE.Vector3()) : null;
  }

  /**
   * The point drags and the wheel keep under the pointer at (x, y): on the bench plane, as the source's; from a view
   * near level (pitch under `LEVEL_PITCH`, 2026-10-16), where the bench runs off toward the horizon and a pixel spans
   * metres of it, on the plane through the look-at point facing the camera, so the scene at that depth follows the
   * pointer.
   */
  private anchor(x: number, y: number): THREE.Vector3 | null {
    if (this.view.pitch >= LEVEL_PITCH) return this.onBench(x, y);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return null;
    this.raycaster.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), this.camera);
    const facing = new THREE.Plane().setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new THREE.Vector3()), this.view.at);
    return this.raycaster.ray.intersectPlane(facing, new THREE.Vector3());
  }

  /** A manual move cancels any framing tween and suspends auto-framing (`framing.js:84`). */
  private beginManualCamera(): void {
    this.tween = undefined;
    this.onManualCamera?.();
  }

  private setView(view: OrbitView): void {
    this.view = view;
    this.updateCamera();
    this.requestRender();
    this.onChange?.();
  }

  private updateCamera(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    applyView(this.camera, this.view, w > 0 && h > 0 ? w / h : this.camera.aspect || 1);
    // Scenery between the eye and the bench fades out (at once for the first view and under reduced motion).
    const changed = this.cutaway.update(this.camera.position, this.view.at, !this.cutawaySeen || this.options.reducedMotion);
    this.cutawaySeen = true;
    if (changed) this.requestRender();
  }

  private canvasSize(): { w: number; h: number } {
    return { w: Math.max(1, this.canvas.clientWidth), h: Math.max(1, this.canvas.clientHeight) };
  }

  /**
   * Frame a set of items (or every item) into the free area around open panels, with the
   * microarray lab's `fit` (camera/benchCamera.ts), keeping the angle the learner looks from (its
   * yaw, and its pitch within the manual limits; decided 2026-10-05), a 650 ms tween, or a cut under
   * reduced motion. `marginFactor` grows the items' bounds about
   * their centre; `safe` are the free canvas rectangles (default `safeAreas`). "all" also takes in
   * the runtime bench, as the microarray's framing keeps its bench outline in view, so one item
   * alone on the bench is not framed as a close-up. `steady` frames with the steady fit, as Auto view does (you,
   * 2026-10-12): from Home's low pitch the source's fit swings.
   */
  frameItems(instanceIds: string[] | "all", marginFactor = 1.1, safe: Rect[] | undefined = this.safeAreas, steady = false): void {
    this.frameBox(this.boundsOf(instanceIds), marginFactor, safe, steady);
  }

  /**
   * "At the bench", a camera menu view (camera/atBench.ts; you, 2026-10-16): the view of one working at the bench, the
   * eye about 0.5 m over the worktop above its front edge, looking at `instanceIds` (none: a box at the bench's middle),
   * within the free stage `safe` (default `safeAreas`), with a 650 ms tween.
   */
  atBench(instanceIds: string[], safe: Rect[] | undefined = this.safeAreas): void {
    const goal = atBenchView(this.boxPoints(this.boundsOf(instanceIds), AT_BENCH.margin), this.view.yaw, this.canvasSize(), safe);
    if (goal) this.tweenTo(goal);
  }

  /** The bounds of a set of items, or of every item with the runtime bench (world metres); a box at the bench's middle for none. */
  private boundsOf(instanceIds: string[] | "all"): THREE.Box3 {
    const box = new THREE.Box3();
    const views = instanceIds === "all" ? [...this.items.values()] : instanceIds.map((id) => this.items.get(id)).filter(Boolean) as ItemView[];
    // A shelf item whose model has not arrived yet (it loads after the bench is shown) is framed by its spot.
    views.forEach((view) => {
      if (view.model || !view.shelf) { box.expandByObject(view.root); return; }
      const { centre, zMm, widthMm, depthMm, heightMm } = view.shelf;
      box.expandByPoint(toWorld(centre.xMm - widthMm / 2, centre.yMm - depthMm / 2, zMm))
        .expandByPoint(toWorld(centre.xMm + widthMm / 2, centre.yMm + depthMm / 2, zMm + heightMm));
    });
    if (instanceIds === "all") {
      const d = (BENCH_MM.depth * MM) / 2;
      box.expandByPoint(new THREE.Vector3(BENCH_MM.left * MM, 0, -d)).expandByPoint(new THREE.Vector3(BENCH_MM.right * MM, 0, d));
    }
    if (box.isEmpty()) box.set(new THREE.Vector3(-0.5, 0, -0.3), new THREE.Vector3(0.5, 0.25, 0.3));
    return box;
  }

  /** "Whole bench": the microarray lab's preset (`app.js:108`). */
  frameBench(): void {
    this.tweenTo(PRESETS.bench());
  }

  /** "Overhead": the microarray lab's Top preset (`app.js:108`). */
  overhead(): void {
    this.tweenTo(PRESETS.top());
  }

  /** The current camera pose, so Examine can return to it (§5.8). */
  pose(): CameraPose {
    // Mid-tween, the view it is going to: Examine or drop mode returns there, not half-way.
    return copyView(this.tween ? this.tween.to : this.view);
  }

  /** Back to a saved pose. */
  restorePose(pose: CameraPose): void {
    this.tweenTo(copyView(pose));
  }

  /**
   * Examine's Eye level (§5.8): the camera level with the liquid surface, looking straight at it,
   * the correct way to read a meniscus. The level comes from the runtime contents through the fill
   * profile; the item does not move. Level and close, within the manual limits since 2026-10-16, so an orbit, a pan
   * or the wheel adjusts it from where it is. `safe`, the free stage, puts the line where no panel covers it.
   */
  eyeLevel(instanceId: string, levelMm: number, distanceM = 0.32, seeThrough: string[] = [], safe?: Rect[]): void {
    const view = this.items.get(instanceId);
    if (!view) return;
    const target = view.root.position.clone();
    target.y += levelMm * MM;
    const current = new THREE.Vector3(Math.sin(this.view.yaw), 0, Math.cos(this.view.yaw));
    // The first direction, from the current one outward, with nothing else between the eye and the
    // line: another item standing in front (a wash bottle beside the flask) would hide the meniscus.
    const own = new Set([instanceId, ...seeThrough, ...this.lockedDescendants(instanceId)]);
    const blocked = (dir: THREE.Vector3): boolean => {
      this.raycaster.set(target, dir.clone().normalize());
      this.raycaster.far = distanceM;
      const hits = this.raycaster.intersectObject(this.itemLayer, true);
      this.raycaster.far = Infinity;
      return hits.some((hit) => !own.has(hit.object.userData.instanceId as string));
    };
    // Best, the middle of the view is clear too: an item beside the line of sight close to the eye (a
    // parked wash bottle) would fill half the view without hiding the line (found 2026-10-04).
    const fan = (dir: THREE.Vector3): THREE.Vector3[] => {
      const side = new THREE.Vector3().crossVectors(UP, dir).normalize();
      return [[10, 0], [-10, 0], [0, 6], [0, -6]].map(([yawDeg, pitchDeg]) =>
        dir.clone().applyAxisAngle(UP, yawDeg * DEG).applyAxisAngle(side, pitchDeg * DEG));
    };
    const turns = [0, 35, -35, 70, -70, 110, -110, 180].map((deg) => current.clone().applyAxisAngle(UP, deg * DEG));
    const chosen = turns.find((dir) => !blocked(dir) && !fan(dir).some(blocked)) ?? turns.find((dir) => !blocked(dir)) ?? current;
    const yaw = this.view.yaw + Math.atan2(Math.sin(Math.atan2(chosen.x, chosen.z) - this.view.yaw), Math.cos(Math.atan2(chosen.x, chosen.z) - this.view.yaw));
    // The line at the middle of the largest free rectangle of the stage, not under a panel (you, 2026-10-16: the
    // dropping dialog hid the cylinder): the camera moves in its own plane, so the eye stays level with the line.
    const goal: OrbitView = { at: target, yaw, pitch: 0, distance: distanceM };
    const rect = safe?.[0];
    if (rect) {
      const size = this.canvasSize();
      const upp = (2 * effectiveDistance(goal, size.w / size.h) * Math.tan((FOV * Math.PI) / 360)) / size.h;
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      goal.at = target.clone()
        .addScaledVector(right, -((rect.left + rect.right) / 2 - size.w / 2) * upp)
        .addScaledVector(UP, ((rect.top + rect.bottom) / 2 - size.h / 2) * upp);
    }
    this.tweenTo(goal);
  }

  /** A box's corners, grown by `marginFactor` about its centre, none under the worktop. */
  private boxPoints(box: THREE.Box3, marginFactor: number): THREE.Vector3[] {
    const centre = box.getCenter(new THREE.Vector3());
    const half = box.getSize(new THREE.Vector3()).multiplyScalar(marginFactor / 2);
    const points: THREE.Vector3[] = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      points.push(new THREE.Vector3(centre.x + sx * half.x, Math.max(0, centre.y + sy * half.y), centre.z + sz * half.z));
    }
    return points;
  }

  private frameBox(box: THREE.Box3, marginFactor: number, safe: Rect[] | undefined, steady = false): void {
    const points = this.boxPoints(box, marginFactor);
    const size = this.canvasSize();
    const rects = safe?.length ? safe : safeRects(size, []);
    // The angle the learner is looking from is kept (decided 2026-10-05, replacing choice 11's turn
    // back to the front at a fixed pitch): framing moves only the look-at point and the distance.
    const base: OrbitView = { ...copyView(this.view), pitch: clampManual(this.view).pitch };
    const goal = (steady ? fitBestSteady : fitBest)(points, base, size, rects);
    if (goal) this.tweenTo(goal);
  }

  /**
   * The Studio's equipment inspection (handoff §4.8): the camera turns slowly around what it
   * frames, all the way round. Under reduced motion it does not turn; the item can still be
   * orbited by hand.
   */
  setTurntable(on: boolean): void {
    this.turntable = on;
    this.requestRender();
  }

  /**
   * Home: the microarray lab's starting view (`renderer.js:119`), fitted to the screen (2026-10-12, camera/home.ts):
   * from its angle, as close as still shows the working area, the shelf with what stands on it, and the side station
   * when it holds items, within `safe` (the free stage; default the whole canvas). `cut` puts it in place at once.
   */
  resetView(safe?: Rect[], cut = false): void {
    const spots = [...this.items.values()].flatMap((view) => (view.shelf ? [view.shelf] : []));
    const goal = homeView(spots, this.canvasSize(), safe);
    if (!cut) { this.tweenTo(goal); return; }
    this.tween = undefined;
    this.setView(goal);
  }

  private tweenTo(goal: OrbitView): void {
    const duration = this.options.reducedMotion ? 0 : 0.65;
    this.tween = { from: copyView(this.view), to: goal, t: 0, duration };
    this.requestRender();
  }

  dispose(): void {
    this.endDemo();
    this.stopPour();
    this.stopSetOn();
    this.stopToolRun();
    this.stopMixRun();
    this.stopDrainRun();
    this.setToolLoad(null);
    for (const drop of this.droplets) { this.scene.remove(drop.mesh); drop.mesh.geometry.dispose(); }
    this.droplets = [];
    this.dropMaterial?.dispose();
    this.disposed = true;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.detachCameraInput?.();
    this.items.forEach((view) => {
      if (view.contents) disposeObject(view.contents);
      view.shelfProxy?.geometry.dispose();
    });
    this.items.clear();
    this.shelfTags.dispose();
    window.clearTimeout(this.shelfFallback);
    this.contact.dispose();
    this.models.dispose();
    disposeTextures(this.textures);
    this.reflections.dispose();
    this.spines?.dispose();
    this.room.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
