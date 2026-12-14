// Composes experiment documents against the parts library on disk, as the build does, and prints every
// problem the build would report. Read-only: it writes nothing. Use it on a draft experiment before
// adding it to the build, and on saved experiments after the parts library changes.
//
// Run from the repository folder (the TypeScript loader is needed because it imports product code):
//
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
//     planning/2026-09-23_lab-studio-3d/plan/tools/compose-check.mjs <file or folder> [<file or folder> ...]
//
// A folder means every *.json file in it. Exit 0 when every document composes with no problem at all
// (the build refuses warnings too), 1 otherwise.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const root = process.cwd();
const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error("Usage: compose-check.mjs <experiment document or folder> [...]");
  process.exit(2);
}
const files = targets.flatMap((target) => {
  const path = resolve(root, target);
  return statSync(path).isDirectory()
    ? readdirSync(path).filter((name) => name.endsWith(".json")).sort().map((name) => join(path, name))
    : [path];
});

const { loadCatalogue, resolvePart } = await import(join(root, "src/studio3d/experiment/catalogue.ts"));
const { checkDocument, resolveDocumentParts } = await import(join(root, "src/studio3d/experiment/compose.ts"));
const { declaredIn } = await import(join(root, "src/studio3d/experiment/connections.ts"));
const catalogue = await loadCatalogue(async (folder, file) => JSON.parse(readFileSync(join(root, "public", folder, file), "utf8")));

let clean = true;
for (const file of files) {
  const name = file.slice(root.length + 1);
  let document;
  try {
    document = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    console.log(`${name}: not JSON (${String(error)})`);
    clean = false;
    continue;
  }
  try {
    const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(catalogue, part, choices));
    const { diagnostics } = checkDocument(document, (id) => techniques.get(id), refusals, declaredIn(catalogue));
    console.log(`${name}: id ${document.id}, ${document.parts?.length ?? 0} parts, ${document.bench?.length ?? 0} bench items, ${diagnostics.length} problems`);
    for (const diagnostic of diagnostics) {
      console.log(`  ${diagnostic.severity}: ${diagnostic.message}${diagnostic.instanceId ? ` (${diagnostic.instanceId})` : ""}`);
    }
    if (diagnostics.length > 0) clean = false;
  } catch (error) {
    console.log(`${name}: could not compose (${String(error)})`);
    clean = false;
  }
}
process.exit(clean ? 0 : 1);
