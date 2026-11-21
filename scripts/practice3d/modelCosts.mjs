/**
 * What each 3D model costs to draw (stage S18 of the composable 3D plan, 2026-11-21):
 *
 *   node scripts/practice3d/modelCosts.mjs [--check]
 *
 * Reads the JSON header of every `.glb` in `public/assets/equipment-3d/v1/` (no 3D library: a GLB is a 12-byte
 * header, a JSON chunk, then the binary data, and the JSON says how many indices each part has) and writes
 * `src/studio3d/equipment3d/modelCosts.json`, sorted by id, LF line endings. For each model:
 *
 * - `triangles`: indices divided by three, summed over every part the scene draws (a mesh two nodes use counts twice);
 * - `draws`: the parts the scene draws, one draw each (three.js makes one mesh, so one draw call, per glTF primitive);
 * - `vertices`: the vertices those parts send;
 * - `materials` and `textures`: how many distinct materials the drawn parts use, and how many textures the file holds;
 * - `bytes`: the file's size, which also makes the check fail whenever a model is rebuilt;
 * - `switched`, only for a model whose registry entry switches parts on and off (`stateObjects` and `forms` in
 *   `src/studio3d/equipment3d/registry.json`: a burner's flames, a chamber's cap positions, a filter paper's shapes):
 *   each such part's triangles and draws, so the bench's cost can leave out the ones a state hides. The script stops
 *   when a switched part is missing from the model or sits inside another switched part, which would count it twice.
 *
 * Counts are arithmetic on files, not a measurement: the bench (`src/studio3d/check/benchCost.ts`) adds them up for an
 * experiment and the Studio warns when a bench is much heavier than the ones that ship. `--check` writes nothing and
 * exits 1 when the file on disk differs from what the models and the registry give. The Blender generator and its
 * registry are not touched; this is a second generated file beside the registry.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const MODELS_FOLDER = join(root, "public", "assets", "equipment-3d", "v1");
export const OUTPUT = join(root, "src", "studio3d", "equipment3d", "modelCosts.json");
export const REGISTRY = join(root, "src", "studio3d", "equipment3d", "registry.json");
const OUTPUT_NAME = "src/studio3d/equipment3d/modelCosts.json";

const GLB_MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"
// glTF primitive modes: 0 points, 1 lines, 2 line loop, 3 line strip, 4 triangles, 5 triangle strip, 6 triangle fan.
const TRIANGLES = 4;
const STRIP = 5;
const FAN = 6;

/** The JSON chunk of a GLB file. */
export const glbHeader = (bytes) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC) throw new Error("not a GLB file");
  const length = view.getUint32(12, true);
  if (view.getUint32(16, true) !== JSON_CHUNK) throw new Error("the first GLB chunk is not JSON");
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
};

/** Triangles in one primitive: from its indices when it has them, else from its vertices. */
const primitiveTriangles = (gltf, primitive) => {
  const mode = primitive.mode ?? TRIANGLES;
  const count = primitive.indices !== undefined
    ? gltf.accessors[primitive.indices].count
    : gltf.accessors[primitive.attributes.POSITION].count;
  if (mode === TRIANGLES) return Math.floor(count / 3);
  if (mode === STRIP || mode === FAN) return Math.max(0, count - 2);
  return 0;
};

/**
 * One model's cost, from its GLB's JSON header: every node of the default scene, depth first, and each part of each
 * mesh a node draws. `parts` lists each drawn part with its node's name (for working out what makes a model heavy) and
 * `within`, the names of its node and every node above it (for a switched part's cost).
 */
export const glbCost = (bytes) => {
  const gltf = glbHeader(bytes);
  const scene = gltf.scenes?.[gltf.scene ?? 0];
  if (!scene) throw new Error("the GLB has no scene");
  const materials = new Set();
  const parts = [];
  let triangles = 0;
  let draws = 0;
  let vertices = 0;
  const visit = (index, above) => {
    const node = gltf.nodes[index];
    const name = node.name ?? `node ${index}`;
    const within = [...above, name];
    if (node.mesh !== undefined) {
      gltf.meshes[node.mesh].primitives.forEach((primitive, k) => {
        const partTriangles = primitiveTriangles(gltf, primitive);
        triangles += partTriangles;
        draws += 1;
        vertices += gltf.accessors[primitive.attributes.POSITION].count;
        materials.add(primitive.material ?? "default");
        const material = primitive.material !== undefined ? gltf.materials?.[primitive.material]?.name : undefined;
        parts.push({ node: name, part: k, material: material ?? "default", triangles: partTriangles, within });
      });
    }
    for (const child of node.children ?? []) visit(child, within);
  };
  for (const index of scene.nodes ?? []) visit(index, []);
  return {
    triangles,
    draws,
    vertices,
    materials: materials.size,
    textures: gltf.textures?.length ?? 0,
    bytes: bytes.byteLength,
    parts,
  };
};

/** The parts each model file's registry entry switches on and off (`stateObjects` and `forms`), sorted by name. */
export const switchedNames = (registry = JSON.parse(readFileSync(REGISTRY, "utf8"))) => {
  const byFile = new Map();
  for (const entry of registry.entries) {
    const names = new Set(byFile.get(entry.model) ?? []);
    for (const group of entry.stateObjects ?? []) for (const parts of Object.values(group.objects)) parts.forEach((name) => names.add(name));
    for (const parts of Object.values(entry.forms ?? {})) parts.forEach((name) => names.add(name));
    if (names.size) byFile.set(entry.model, [...names].sort());
  }
  return byFile;
};

/** What each switched part costs: every drawn part at or below its node. */
export const switchedCost = (parts, names, file) => {
  const costs = {};
  for (const part of parts) {
    const inside = part.within.filter((name) => names.includes(name));
    if (inside.length > 1) throw new Error(`${file}: switched part "${inside[1]}" sits inside "${inside[0]}", so its cost would count twice`);
  }
  for (const name of names) {
    const own = parts.filter((part) => part.within.includes(name));
    if (!own.length) throw new Error(`${file}: the registry switches "${name}", which the model does not draw`);
    costs[name] = { triangles: own.reduce((sum, part) => sum + part.triangles, 0), draws: own.length };
  }
  return costs;
};

/** Every model in the folder, sorted by id, as the generated file holds them. */
export const modelCosts = (folder = MODELS_FOLDER, switched = switchedNames()) =>
  readdirSync(folder)
    .filter((name) => name.endsWith(".glb"))
    .map((file) => {
      const { parts, ...cost } = glbCost(readFileSync(join(folder, file)));
      const names = switched.get(file);
      return { id: file.slice(0, -".glb".length), file, ...cost, ...(names ? { switched: switchedCost(parts, names, file) } : {}) };
    })
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export const modelCostsText = (models = modelCosts()) => `${JSON.stringify({
  schema: "lab-studio-3d/model-costs@1",
  generatedBy: "scripts/practice3d/modelCosts.mjs",
  about: "What each 3D model costs to draw, read from its GLB's JSON header: triangles (indices / 3) and draws (one per part) summed over the parts its scene draws, the vertices they send, the distinct materials they use, the textures the file holds, and the file's size in bytes. For a model whose registry entry switches parts on and off, switched gives each such part's triangles and draws. Generated; run npm run c3d:costs after a model or its registry entry changes.",
  models,
}, null, 2)}\n`;

const differences = (onDisk, text) => {
  let before;
  try {
    before = new Map(JSON.parse(onDisk).models.map((model) => [model.id, model]));
  } catch {
    return ["the file on disk is not readable JSON"];
  }
  const after = new Map(JSON.parse(text).models.map((model) => [model.id, model]));
  const lines = [];
  for (const [id, model] of after) {
    const old = before.get(id);
    if (!old) { lines.push(`${id}: new model`); continue; }
    const printed = (value) => (typeof value === "object" ? JSON.stringify(value) : String(value));
    const changed = [...new Set([...Object.keys(old), ...Object.keys(model)])]
      .filter((key) => printed(old[key]) !== printed(model[key]))
      .map((key) => `${key} ${printed(old[key])} -> ${printed(model[key])}`);
    if (changed.length) lines.push(`${id}: ${changed.join(", ")}`);
  }
  for (const id of before.keys()) if (!after.has(id)) lines.push(`${id}: model gone`);
  return lines.length ? lines : ["the layout differs"];
};

const main = () => {
  const check = process.argv.includes("--check");
  const text = modelCostsText();
  const onDisk = existsSync(OUTPUT) ? readFileSync(OUTPUT, "utf8") : undefined;
  if (onDisk === text) {
    console.log(`current: ${OUTPUT_NAME}`);
    return;
  }
  if (check) {
    console.log(`stale: ${OUTPUT_NAME}`);
    for (const line of onDisk === undefined ? ["missing"] : differences(onDisk, text)) console.log(`  ${line}`);
    console.log("The model costs are generated from the GLB files and the registry; run npm run c3d:costs after a model or its registry entry changes.");
    process.exit(1);
  }
  writeFileSync(OUTPUT, text);
  console.log(`wrote: ${OUTPUT_NAME}`);
};

/** True when this file is the script node was asked to run, false when another module imports it. */
const runAsScript = () => {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = resolve(process.argv[1]);
  return process.platform === "win32" ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
};

if (runAsScript()) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
