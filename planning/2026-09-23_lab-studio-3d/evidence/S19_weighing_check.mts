// S19 weighing and solutions pack: builds an experiment document from this folder as the Studio's check does (the
// parts library as shipped, the teacher's authority, the automatic player with the document's model answers), prints
// the verdict, then plays it once more and prints what the chemistry came to: each measurement and calculation, and
// what each volumetric flask, weighing boat, 250 mL beaker and test tube holds at the end (the absorbance pack added
// the test tubes). Nothing is written. Run from the repo root:
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs <this> <document.json>
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const repo = pathToFileURL(`${process.cwd()}/`);
const at = (path: string) => new URL(path, repo).href;
const { loadCatalogue, resolvePart } = await import(at("src/studio3d/experiment/catalogue.ts"));
const { declaredIn } = await import(at("src/studio3d/experiment/connections.ts"));
const { buildFromDocument } = await import(at("src/studio3d/experiment/build.ts"));
const { checkExperiment, formatVerdict } = await import(at("src/studio3d/check/checkExperiment.ts"));
const { autoPlay } = await import(at("src/studio3d/check/autoPlay.ts"));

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
const answers = document.modelAnswers ?? {};
const verdict = checkExperiment(result.built, { answers });
console.log(formatVerdict(`${document.title} (${document.id})`, verdict).join("\n"));

type Record = { id: string; value: number; unit: string; expected?: number; passed?: boolean };
type Instance = { id: string; label: string; definitionId: string; contents: { kind: string; label: string; volumeMl?: number; massG?: number;
  solutes: Array<{ id: string; label: string; amount?: number; unit?: string }> } };
const played = autoPlay(result.built.lab, { answers });
console.log(`played: ${played.completes ? "completes" : "stops"} after ${played.completedNodeIds.length} steps`);
for (const record of played.state.measurements as Record[]) console.log(`measurement ${record.id}: ${record.value} ${record.unit}`);
for (const record of played.state.calculations as Record[]) {
  console.log(`calculation ${record.id}: ${record.value} ${record.unit} (expected ${record.expected ?? "-"}, ${record.passed === false ? "not passed" : "passed"})`);
}
for (const instance of played.state.equipmentInstances as Instance[]) {
  if (!["volumetric-flask", "weigh-boat", "beaker-250ml", "test-tube"].includes(instance.definitionId)) continue;
  const { kind, label, volumeMl, massG, solutes } = instance.contents;
  const held = solutes.map((solute) => `${solute.label}${solute.amount === undefined ? "" : ` ${solute.amount} ${solute.unit}`}`).join(", ");
  console.log(`${instance.label}: ${kind} "${label}"${volumeMl === undefined ? "" : `, ${volumeMl} mL`}${massG ? `, ${massG} g solid` : ""}${held ? `; holds ${held}` : ""}`);
}
process.exitCode = verdict.findings.some((finding: { severity: string }) => finding.severity === "error") || !played.completes ? 1 : 0;
