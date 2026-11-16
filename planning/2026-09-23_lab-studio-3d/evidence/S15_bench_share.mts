// S15 bench look: the shipped "Precipitate and Filter Calcium Carbonate" document with the three new sizes added to its
// shelf, packed as a share link the 3D player opens (`#/3d/open/...`). Nothing is written in the repository.
// Run from the repo root: node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs <this> <out.txt>
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const repo = pathToFileURL(`${process.cwd()}/`);
const at = (path: string) => new URL(path, repo).href;
const { packShared, encodeShareLink } = await import(at("src/studio3d/experiment/share.ts"));
const document = JSON.parse(await readFile(new URL("scripts/practice3d/experiments/intro-filtration-demo.json", repo), "utf8"));
const catalogue = JSON.parse(await readFile(new URL("public/techniques-3d/catalogue.json", repo), "utf8"));
const empty = { kind: "empty", label: "empty", solutes: [], contamination: [], wetState: "dry", visualState: "empty" };
// Each new size does a real job, as a bench item no part uses is refused: a second, smaller measurement of the same
// sample (8 mL in the 10 mL cylinder, its dropper portion in the 100 mL beaker) poured into the 125 mL flask.
const portion = document.bench.find((item: { id: string }) => item.id === "sample-portion-1");
for (const [id, definitionId, label, contents] of [
  ["beaker-100ml-1", "beaker-100ml", "Small sample for the dropper", structuredClone(portion.contents)],
  ["graduated-cylinder-10ml-1", "graduated-cylinder-10ml", "10 mL graduated cylinder", structuredClone(empty)],
  ["erlenmeyer-flask-125ml-1", "erlenmeyer-flask-125ml", "Small sample flask", structuredClone(empty)],
]) document.bench.push({ id, definitionId, label, location: "shelf", contents });
document.parts.push(
  { instanceId: "measuring-small", title: "Measure a small portion", part: "measuring-volume-3d",
    items: { "graduated-cylinder-1": "graduated-cylinder-10ml-1", "sample-bottle-1": "sample-bottle-1", "sample-portion-1": "beaker-100ml-1", "beral-pipette-1": "sample-pipette-1" },
    values: { targetVolumeMl: 8, pourVolumeMl: 7 } },
  { instanceId: "transfer-small", title: "Transfer the small portion", part: "transfer-3d",
    items: { "graduated-cylinder-1": "graduated-cylinder-10ml-1", "beaker-250ml-1": "erlenmeyer-flask-125ml-1", "wash-bottle-1": "wash-bottle-1" },
    values: { transferObservation: { setup: "transferObservation" } } },
);
const link = await encodeShareLink(packShared(document, catalogue), "http://127.0.0.1:5182/");
await writeFile(process.argv[2], link);
console.log(`link ${link.length} characters`);
// What the player would say on opening it.
const { openShared } = await import(at("src/studio3d/experiment/share.ts"));
const { loadCatalogue } = await import(at("src/studio3d/experiment/catalogue.ts"));
const loaded = await loadCatalogue(async (folder: string, file: string) => JSON.parse(await readFile(new URL(`public/${folder}/${file}`, repo), "utf8")));
const opened = await openShared(packShared(document, catalogue), loaded);
console.log(opened.ok ? "opens" : `refused: ${opened.message} ${JSON.stringify(opened.details)}`);
