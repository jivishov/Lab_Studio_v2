/**
 * Builds the two shared registries from small source files (stage S16, 2026-11-20):
 *
 *   node scripts/buildRegistries.mjs [--check]
 *
 * Sources, all under `src/domain/registry-src/` (its README says how to add an entry):
 * - `atoms/<family>.json`: the atoms whose `family` is `<family>`, as a JSON list.
 * - `roles/<kind>.json`: the roles whose `kind` is `<kind>`, as a JSON list.
 * - `order.json`: for each registry, every top-level field other than its list of entries, exactly as it ships,
 *   and the order of the entries that existed on 2026-11-20. That order is a record and is never added to.
 *
 * Output: `src/domain/atomRegistry.json` and `src/domain/equipmentRoleRegistry.json`, two-space JSON with one
 * final LF, which is exactly how both were written before they were generated. The entries named in `order.json`
 * come first, in that order. Every other entry is new and follows them, source file by source file in name order,
 * each file's new entries in the order written there. So adding an entry is an edit to one family file.
 *
 * The build fails when an id appears twice, when an id named in `order.json` is in no source file, or when an
 * entry sits in a file whose name is not its own `family` (atoms) or `kind` (roles).
 *
 * `--check` writes nothing and exits 1 when either registry would change, naming the entries that differ.
 * `--split` (one-off, removed once the sources were committed) wrote the sources from the two registries.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = "src/domain/registry-src";
const ORDER_FILE = `${SOURCE_DIR}/order.json`;

/** The two registries, in the order `order.json` lists them. */
export const REGISTRIES = [
  { name: "atomRegistry", output: "src/domain/atomRegistry.json", entries: "atoms", groupBy: "family", folder: "atoms" },
  { name: "equipmentRoleRegistry", output: "src/domain/equipmentRoleRegistry.json", entries: "roles", groupBy: "kind", folder: "roles" },
];

/** How every registry file and every source file is written. */
export const formatJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

const readJson = (absolutePath) => JSON.parse(readFileSync(absolutePath, "utf8"));

/** Reads one registry's family files: `[{ file, group, entries }]` in file-name order. */
export const readSources = (sourceRoot, registry) => {
  const folder = join(sourceRoot, registry.folder);
  if (!existsSync(folder)) throw new Error(`${registry.name}: no source folder ${folder}`);
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => {
      const entries = readJson(join(folder, file));
      if (!Array.isArray(entries)) throw new Error(`${registry.folder}/${file}: must be a JSON list of entries`);
      return { file: `${registry.folder}/${file}`, group: file.slice(0, -".json".length), entries };
    });
};

/**
 * Merges one registry. `record` is its entry in `order.json` (`{ fields, order }`); `sources` comes from
 * `readSources`. Returns the registry as a value, ready for `formatJson`.
 */
export const mergeRegistry = (registry, record, sources) => {
  const problems = [];
  const byId = new Map();
  for (const source of sources) {
    for (const entry of source.entries) {
      const id = entry?.id;
      if (typeof id !== "string" || !id) {
        problems.push(`${source.file}: an entry has no id`);
        continue;
      }
      if (entry[registry.groupBy] !== source.group) {
        problems.push(`${source.file}: ${id} has ${registry.groupBy} "${entry[registry.groupBy]}", so it belongs in ${registry.folder}/${entry[registry.groupBy]}.json`);
      }
      const earlier = byId.get(id);
      if (earlier) problems.push(`${id} appears twice: in ${earlier.file} and in ${source.file}`);
      else byId.set(id, { entry, file: source.file });
    }
  }
  const listed = new Set();
  for (const id of record.order) {
    if (listed.has(id)) problems.push(`order.json lists ${id} twice under ${registry.name}`);
    listed.add(id);
    if (!byId.has(id)) problems.push(`order.json lists ${id} under ${registry.name}, but no file in ${registry.folder}/ holds it`);
  }
  if (registry.entries in record.fields) problems.push(`order.json: ${registry.name}.fields must not hold "${registry.entries}"`);
  if (problems.length) throw new Error(`${registry.name} cannot be built:\n  ${problems.join("\n  ")}`);

  const entries = record.order.map((id) => byId.get(id).entry);
  for (const source of sources) {
    for (const entry of source.entries) if (!listed.has(entry.id)) entries.push(entry);
  }
  return { ...record.fields, [registry.entries]: entries };
};

/** Builds both registries' text from a source folder. Returns `[{ registry, text }]`. */
export const buildRegistries = (sourceRoot = join(root, SOURCE_DIR)) => {
  const order = readJson(join(sourceRoot, "order.json"));
  return REGISTRIES.map((registry) => {
    const record = order[registry.name];
    if (!record || !record.fields || !Array.isArray(record.order)) {
      throw new Error(`order.json has no { fields, order } for ${registry.name}`);
    }
    return { registry, text: formatJson(mergeRegistry(registry, record, readSources(sourceRoot, registry))) };
  });
};

/** Names what differs between the registry on disk and the one the sources describe. */
const describeDifference = (registry, onDisk, built) => {
  const lines = [];
  const before = JSON.parse(onDisk);
  const after = JSON.parse(built);
  const fields = new Set([...Object.keys(before), ...Object.keys(after)]);
  fields.delete(registry.entries);
  for (const field of fields) {
    if (JSON.stringify(before[field]) !== JSON.stringify(after[field])) lines.push(`top-level field ${field} differs`);
  }
  const oldEntries = new Map((before[registry.entries] ?? []).map((entry, index) => [entry.id, { entry, index }]));
  const newEntries = new Map((after[registry.entries] ?? []).map((entry, index) => [entry.id, { entry, index }]));
  for (const [id, { entry, index }] of newEntries) {
    const old = oldEntries.get(id);
    if (!old) lines.push(`${id} is new (entry ${index + 1})`);
    else if (JSON.stringify(old.entry) !== JSON.stringify(entry)) lines.push(`${id} has changed`);
    else if (old.index !== index) lines.push(`${id} has moved from entry ${old.index + 1} to ${index + 1}`);
  }
  for (const id of oldEntries.keys()) if (!newEntries.has(id)) lines.push(`${id} is gone`);
  if (!lines.length) lines.push("same entries; the formatting differs");
  return lines;
};

/** One-off: writes the sources from today's registries. Refuses to overwrite a source file. */
const split = () => {
  const order = {};
  const files = [];
  for (const registry of REGISTRIES) {
    const value = readJson(join(root, registry.output));
    const keys = Object.keys(value);
    if (keys[keys.length - 1] !== registry.entries) throw new Error(`${registry.output}: "${registry.entries}" is not its last field`);
    const { [registry.entries]: entries, ...fields } = value;
    order[registry.name] = { fields, order: entries.map((entry) => entry.id) };
    const groups = new Map();
    for (const entry of entries) {
      const group = entry[registry.groupBy];
      if (typeof group !== "string" || !/^[a-z0-9-]+$/.test(group)) throw new Error(`${entry.id}: unusable ${registry.groupBy} ${group}`);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(entry);
    }
    for (const [group, list] of groups) files.push([`${SOURCE_DIR}/${registry.folder}/${group}.json`, list]);
  }
  files.push([ORDER_FILE, order]);
  for (const [path] of files) if (existsSync(join(root, path))) throw new Error(`${path} exists; --split never overwrites`);
  for (const [path, value] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), formatJson(value));
    console.log(`wrote ${path}`);
  }
};

const main = () => {
  if (process.argv.includes("--split")) return split();
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const { registry, text } of buildRegistries()) {
    const absolute = join(root, registry.output);
    const onDisk = existsSync(absolute) ? readFileSync(absolute, "utf8") : "";
    if (onDisk === text) {
      console.log(`current: ${registry.output}`);
      continue;
    }
    if (check) {
      stale += 1;
      console.log(`stale: ${registry.output}`);
      for (const line of onDisk ? describeDifference(registry, onDisk, text) : ["missing"]) console.log(`  ${line}`);
      continue;
    }
    writeFileSync(absolute, text);
    console.log(`wrote: ${registry.output}`);
  }
  if (stale) {
    console.log("The registries are generated from src/domain/registry-src; edit the family files there and run npm run registries:build.");
    process.exit(1);
  }
};

/** True when this file is the script node was asked to run, false when another script imports it. */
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
