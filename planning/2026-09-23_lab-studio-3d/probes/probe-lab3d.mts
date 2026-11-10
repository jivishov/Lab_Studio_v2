// Probe for one shipped 3D experiment: built the way `#/3d/play/<labId>` builds it (buildExperiment, the Studio's one
// route, src/studio3d/experiment/build.ts), then played by the automatic player (src/studio3d/check/autoPlay.ts).
// Successor of probe-d8-twins.mts. Rewritten in S02 (2026-11-10): it has no playing loop of its own. Not a test run.
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
//     planning/2026-09-23_lab-studio-3d/probes/probe-lab3d.mts [labId] ['{"field":"value"}']
// The player reads the instruments, works out the calculations and makes the free moves itself; the free text it
// is given comes from the model answers (src/studio3d/__tests__/support/modelAnswers.ts).
// Env, by compiled action id (filtration--weigh-paper):
//   PROBE_INPUTS  answers that override what the player would type, e.g. '{"filtration--weigh-paper":"0.6"}'
//   PROBE_MOVES   a bench item to move before a step, in place of the player's own moves
//   PROBE_TITLES=1 prints the step titles.
//   PROBE_DROPS_OFF plays every drop-to-the-line step that many drops past the line (negative: short of it);
//   PROBE_DRAW_BACK then draws that many drops back up before saying "at the line".
import { readFile } from "node:fs/promises";
const root = "file:///C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d/";
const { buildExperiment } = await import(root + "src/studio3d/experiment/build.ts");
const { autoPlay } = await import(root + "src/studio3d/check/autoPlay.ts");
const { modelAnswers } = await import(root + "src/studio3d/__tests__/support/modelAnswers.ts");
const read = async (path: string) => JSON.parse(await readFile(new URL(root + path), "utf8"));
const fromEnv = (name: string) => (process.env[name] === undefined ? undefined : Number(process.env[name]));

const [labId = "intro-filtration-demo", valuesJson = "{}"] = process.argv.slice(2);
const summaries: any[] = await read("public/labs-3d/index.json");
const summary = summaries.find((lab) => lab.id === labId);
if (!summary) {
  console.log(`No experiment "${labId}" in public/labs-3d/index.json. There are: ${summaries.map((lab) => lab.id).join(", ")}`);
  process.exit(1);
}
// The parts library replaced twins.json (stage S05); a technique it names is read from its shipped file.
const { catalogueTechnique } = await import(root + "src/studio3d/experiment/catalogue.ts");
const library = await read("public/techniques-3d/catalogue.json");
const resolveTechnique = async (id: string) => {
  const named = catalogueTechnique(library, id);
  return read(named ? `public/techniques-3d/${named.file}` : `public/techniques/${id}.json`);
};
const values = { ...Object.fromEntries(summary.setup.map((field: any) => [field.id, String(field.defaultValue)])), ...JSON.parse(valuesJson) };
const built = await buildExperiment({ source: await read(`public/labs-3d/${summary.file}`), summary, values, resolveTechnique,
  authority: "bundled", artifact: `public/labs-3d/${summary.file}` });
if (!built.ok) {
  console.log("REFUSED:");
  for (const d of built.diagnostics) console.log(`  ${d.severity}: ${d.message}${d.instanceId ? ` (part ${d.instanceId})` : ""}${d.nodeId ? ` (step ${d.nodeId})` : ""}`);
  process.exit(1);
}

const { lab } = built.built;
console.log("built: steps", lab.process.nodes.length, "bench", lab.initialState?.equipment.length ?? 0);
const parts = new Map<string, number>();
for (const origin of lab.compositionManifest?.origins ?? []) parts.set(origin.instanceId, (parts.get(origin.instanceId) ?? 0) + 1);
console.log("steps per part:", JSON.stringify([...parts]));
const unfilled = lab.process.nodes.filter((n: any) => /\{\{/.test(`${n.title} ${n.description ?? ""}`)).map((n: any) => `${n.id}: ${n.description}`);
console.log("{{config}} left in step text:", unfilled.length ? "\n  " + unfilled.join("\n  ") : "none");
if (process.env.PROBE_TITLES) console.log("titles:\n" + lab.process.nodes.map((n: any, i: number) => `${i + 1}. ${n.title}`).join("\n"));

const played = autoPlay(lab, {
  answers: { ...modelAnswers[labId], ...JSON.parse(process.env.PROBE_INPUTS ?? "{}") },
  moves: JSON.parse(process.env.PROBE_MOVES ?? "{}"),
  mistakes: { extraDrops: fromEnv("PROBE_DROPS_OFF"), drawnBackDrops: fromEnv("PROBE_DRAW_BACK") },
  observe: (_state: any, node: any) => { if (node) console.log(`${node.actionId}: done`); },
});
if (played.stop) console.log(`STOPPED (${played.stop.kind}) at ${played.stop.nodeId}: ${played.stop.reason}`);
const describe = (c: any) => `${c.label}${c.volumeMl ? ` ${c.volumeMl} mL` : ""}${c.massG ? ` ${c.massG} g` : ""}${c.precipitate ? " ppt " + JSON.stringify(c.precipitate) : ""}`;
for (const item of played.state.equipmentInstances) {
  if (item.contents.kind !== "empty") console.log(`  ${item.id}: ${describe(item.contents)}`);
}
console.log("measurements", JSON.stringify(played.state.measurements.map((m: any) => [m.id, m.value, m.unit])));
console.log("complete " + played.state.completedNodes.length + "/" + lab.process.nodes.length);
