// Counts equipment catalogue names written directly into the 3D code (outside tests).
// Read-only. Run from anywhere:
//   node hardcoded-ids.mjs "C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d"
// Every hit is a place where the code knows one particular piece of equipment by name.
// A part that lets the teacher pick the equipment cannot depend on such a place.
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
if (!root) {
  console.error("Give the 3D worktree's folder as the first argument.");
  process.exit(2);
}

const registry = JSON.parse(fs.readFileSync(path.join(root, "src/studio3d/equipment3d/registry.json"), "utf8"));
const entries = Array.isArray(registry) ? registry : (registry.entries ?? registry.equipment ?? Object.values(registry));
const ids = entries.map((entry) => entry?.definitionId).filter((id) => typeof id === "string");

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === "__tests__" ? [] : walk(full);
  return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
});

const quoted = (id) => [`"${id}"`, `'${id}'`, "`" + id + "`"];
const folders = process.argv.slice(3).length ? process.argv.slice(3) : ["src/studio3d"];
let total = 0;
const rows = [];
for (const folder of folders) {
  for (const file of walk(path.join(root, folder))) {
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    const hits = [];
    lines.forEach((line, index) => {
      for (const id of ids) {
        if (quoted(id).some((text) => line.includes(text))) hits.push(`${index + 1}:${id}`);
      }
    });
    if (hits.length) {
      total += hits.length;
      rows.push(`${path.relative(root, file).replaceAll("\\", "/")}  (${hits.length})  ${hits.slice(0, 8).join("  ")}${hits.length > 8 ? "  ..." : ""}`);
    }
  }
}
console.log(`equipment names known to the model registry: ${ids.length}`);
console.log(`places where one is written into code: ${total}, in ${rows.length} files`);
for (const row of rows) console.log("  " + row);
