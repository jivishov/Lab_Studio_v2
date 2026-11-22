// S19 heating pack: builds an experiment document from this folder as the Studio's check does (the parts library as
// shipped, the teacher's authority, the automatic player with the document's model answers) and prints the verdict.
// Nothing is written. Run from the repo root:
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs <this> <document.json>
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const repo = pathToFileURL(`${process.cwd()}/`);
const at = (path: string) => new URL(path, repo).href;
const { loadCatalogue, resolvePart } = await import(at("src/studio3d/experiment/catalogue.ts"));
const { declaredIn } = await import(at("src/studio3d/experiment/connections.ts"));
const { buildFromDocument } = await import(at("src/studio3d/experiment/build.ts"));
const { checkExperiment, formatVerdict } = await import(at("src/studio3d/check/checkExperiment.ts"));

const path = process.argv[2];
if (!path) throw new Error("give the experiment document to check");
const document = JSON.parse(await readFile(path, "utf8"));
const catalogue = await loadCatalogue(async (folder: string, file: string) => JSON.parse(await readFile(new URL(`public/${folder}/${file}`, repo), "utf8")));
const result = await buildFromDocument({
  document,
  resolvePart: (part: string, choices: unknown) => resolvePart(catalogue, part, choices),
  authority: "teacher",
  declared: declaredIn(catalogue),
});
for (const diagnostic of result.diagnostics) console.log(`${diagnostic.severity}: ${diagnostic.message}`);
if (!result.ok) process.exit(1);
const verdict = checkExperiment(result.built, { answers: document.modelAnswers ?? {} });
console.log(formatVerdict(`${document.title} (${document.id})`, verdict).join("\n"));
const records = result.built.lab.actions.filter((action: { verb: string }) => action.verb === "calculate").map((action: { id: string }) => action.id);
console.log(`calculations: ${records.join(", ")}`);
process.exitCode = verdict.findings.some((finding: { severity: string }) => finding.severity === "error") ? 1 : 0;
