// S18 measuring benches: the shipped "Determine Sulfate in Water" with its wet work done `copies` times side by side,
// each copy with its own bench items, packed as a share link the 3D player opens (`#/3d/open/...`). Twice the experiment draws what the
// provisional warning line allows, four times what the "probably slow" line allows. Nothing is written in the repository.
// Run from the repo root:
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs <this> <copies> <out.txt> [base]
// `base` is the address the device opens, by default the dev server on this computer (http://127.0.0.1:5182/).
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const repo = pathToFileURL(`${process.cwd()}/`);
const at = (path: string) => new URL(path, repo).href;
const { packShared, encodeShareLink, openShared } = await import(at("src/studio3d/experiment/share.ts"));
const { loadCatalogue } = await import(at("src/studio3d/experiment/catalogue.ts"));
const { benchCost } = await import(at("src/studio3d/check/benchCost.ts"));
const { HEAVY_BENCH, SLOW_BENCH } = await import(at("src/studio3d/check/benchBudget.ts"));
const [copies, out, base = "http://127.0.0.1:5182/"] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
if (!(copies >= 1) || !out) throw new Error("give the number of copies and a file to write the link to");

const shipped = JSON.parse(await readFile(new URL("scripts/practice3d/experiments/determine-sulfate-in-water.json", repo), "utf8"));
const document = structuredClone(shipped);
document.title = `${shipped.title}, ${copies} times side by side (S18 measuring bench)`;
const itemIds = new Set<string>(shipped.bench.map((item: { id: string }) => item.id));
const partIds = new Set<string>(shipped.parts.map((part: { instanceId: string }) => part.instanceId));
// Copy k renames every bench item and part it refers to; setup fields and rules stay shared, so one "Before you start"
// page sets every copy. Only values are renamed, never keys: a part's item map is keyed by the part's own roles.
const renamed = (value: unknown, k: number): unknown => {
  if (typeof value === "string") return itemIds.has(value) || partIds.has(value) ? `${value}-copy${k}` : value;
  if (Array.isArray(value)) return value.map((entry) => renamed(entry, k));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, renamed(entry, k)]));
  return value;
};
// A copy repeats the wet work only (measure, transfer, precipitate, filter), with just the items those parts use, on the
// workbench: the shelf has a fixed number of spots, and the oven and balance are shared, so drying twice would find
// the oven already shut.
const repeated = shipped.parts.filter((part: { part: string }) => !["drying-3d", "hard-water-calculation-3d"].includes(part.part));
const used = new Set<string>(repeated.flatMap((part: { items: Record<string, string> }) => Object.values(part.items)));
for (let k = 2; k <= copies; k += 1) {
  for (const item of shipped.bench.filter((entry: { id: string }) => used.has(entry.id))) {
    document.bench.push({ ...(renamed(item, k) as object), label: `${item.label} (${k})`, location: "workbench" });
  }
  for (const part of repeated) document.parts.push({ ...(renamed(part, k) as object), title: `${part.title} (${k})` });
}

const catalogue = JSON.parse(await readFile(new URL("public/techniques-3d/catalogue.json", repo), "utf8"));
const shared = packShared(document, catalogue);
const link = await encodeShareLink(shared, base);
await writeFile(out, link);
// What the player says on opening it, and what its starting bench costs to draw.
const loaded = await loadCatalogue(async (folder: string, file: string) => JSON.parse(await readFile(new URL(`public/${folder}/${file}`, repo), "utf8")));
const opened = await openShared(shared, loaded);
if (!opened.ok) throw new Error(`refused: ${opened.message} ${JSON.stringify(opened.details)}`);
const cost = benchCost(opened.built.lab);
const versus = (count: number, line: number) => `${(count / line).toFixed(2)} of`;
console.log(`${copies} copies: opens, completes in ${opened.verdict.steps} steps; link ${link.length} characters`);
console.log(`starting bench: ${cost.items} items, ${cost.triangles} triangles (${versus(cost.triangles, HEAVY_BENCH.triangles)} the warning line, ${versus(cost.triangles, SLOW_BENCH.triangles)} the slow line), ${cost.draws} draws (${versus(cost.draws, HEAVY_BENCH.draws)} / ${versus(cost.draws, SLOW_BENCH.draws)})`);
console.log(`findings: ${opened.verdict.findings.map((finding: { kind: string }) => finding.kind).join(", ") || "none"}`);
const heavy = opened.verdict.findings.find((finding: { kind: string }) => finding.kind === "heavy-bench");
if (heavy) console.log(`the Studio says: ${heavy.message}`);
