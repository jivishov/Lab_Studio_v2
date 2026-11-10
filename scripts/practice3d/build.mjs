/**
 * Writes the Pack 2 3D practice techniques and their list (decided 2026-10-05,
 * `planning/2026-09-23_lab-studio-3d/proposals/PACK2_ATOMIZATION.md`, decision 1A):
 *
 *   node scripts/practice3d/build.mjs [--check]
 *
 * Output: `public/techniques-3d/<id>.json` and `public/techniques-3d/index.json`, LF line endings, and each generic
 * part's sheet, `public/techniques-3d/sheets/<part>.json` (stage S04, `proposals/C3D_GENERIC_PARTS_DESIGN.md`).
 * `--check` writes nothing and fails when a file differs from what the modules describe.
 * The lab-bound originals in `public/techniques/` and the 2D catalogue are not written.
 *
 * D8 (decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0 design") adds, from the same modules:
 * - each composed practice version's twin, `public/techniques-3d/<original>-3d.json`, listed in
 *   `public/techniques-3d/twins.json` (never in the practice list, so the switcher never offers one), and the
 *   twins with no practice version (`TWINS`);
 * - the 3D labs, `public/labs-3d/<labId>.json` (composition sources) and `public/labs-3d/index.json`
 *   (their parts and setup fields), from `labs/*.mjs`. A Pack 1 original a lab composes as it is
 *   (`original(id)`) is read from `public/techniques/`; the 2D labs are not read.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { composeLab } from "./composeLab.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The practice list, in the order the 3D switcher shows Packs 2 and 3. `basedOn` names the lab-bound original. */
const PRACTICE = [
  { module: "./parts/transfer.mjs", basedOn: "transfer", pack: 2,
    description: "Pour a measured sample into a beaker, let the cylinder drain, and rinse it in." },
  { module: "./parts/precipitation.mjs", basedOn: "hard-water-precipitation", pack: 2,
    description: "Add sodium carbonate in portions while stirring, then test that precipitation is complete." },
  { module: "./parts/filtration.mjs", basedOn: "filtration", pack: 2,
    description: "Weigh and fold the paper, then filter by gravity: decant, pour down a rod, rinse and wash." },
  { module: "./parts/drying.mjs", basedOn: "drying", pack: 2,
    description: "Dry the precipitate in two oven stages, handle it hot with tongs, and weigh it by difference." },
  { module: "./heatReweighPractice.mjs", basedOn: "thermal-decomposition-mass-loss", pack: 2,
    description: "Heat a carbonate mixture over a blue flame, lid askew, then cool and reweigh it to constant mass." },
  // Pack 3a (decided 2026-10-10, `proposals/PACK3_ATOMIZATION.md`).
  { module: "./paperChromatographyPractice.mjs", basedOn: "paper-chromatography", pack: 3,
    description: "Separate a food-dye mixture on paper with water, mark the front, and measure each band's Rf." },
  { module: "./parts/calculation.mjs", basedOn: "hard-water-calculation", pack: 3,
    description: "Work out the precipitate's mass by difference, then calculate the water's hardness in mg/L as CaCO3." },
];

/** Twins with no practice version of their own, composed by the 3D labs only (you, 2026-10-10). */
const TWINS = [{ module: "./parts/measuringVolume.mjs", basedOn: "measuring-volume" }];

/** The 3D labs, in the order the switcher's Experiments group shows them. */
const LABS = ["./labs/introFiltrationDemo.mjs", "./labs/hardWaterDemo.mjs", "./labs/paperChromatography.mjs"];

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const check = process.argv.includes("--check");
const files = new Map();
const index = [];
const twins = [];
const twinsById = new Map();
for (const entry of PRACTICE) {
  const module = await import(entry.module);
  const definition = module.default;
  files.set(`techniques-3d/${definition.id}.json`, json(definition));
  index.push({ id: definition.id, title: definition.title, description: entry.description, file: `${definition.id}.json`,
    pack: entry.pack, basedOn: entry.basedOn, tags: definition.metadata.tags });
  // A module writes one twin (`twin`) or several (`twins`): Paper Chromatography's water and 2-propanol trials.
  // A generic part (stage S04, `parts/`) also writes its sheet, which the browser specialises the part with.
  if (module.sheet) {
    if (module.sheet.techniqueId !== definition.id) throw new Error(`The sheet "${module.sheet.id}" describes "${module.sheet.techniqueId}", not "${definition.id}".`);
    files.set(`techniques-3d/sheets/${module.sheet.id}.json`, json(module.sheet));
  }
  for (const twin of module.twins ?? (module.twin ? [module.twin] : [])) {
    files.set(`techniques-3d/${twin.id}.json`, json(twin));
    twins.push({ id: twin.id, file: `${twin.id}.json`, practiceId: definition.id, basedOn: entry.basedOn });
    twinsById.set(twin.id, twin);
  }
}
for (const entry of TWINS) {
  const { twin, sheet } = await import(entry.module);
  files.set(`techniques-3d/${twin.id}.json`, json(twin));
  if (sheet) files.set(`techniques-3d/sheets/${sheet.id}.json`, json(sheet));
  twins.push({ id: twin.id, file: `${twin.id}.json`, basedOn: entry.basedOn });
  twinsById.set(twin.id, twin);
}
files.set("techniques-3d/index.json", json(index));
files.set("techniques-3d/twins.json", json(twins));

const labIndex = [];
for (const path of LABS) {
  const { source, entry } = composeLab((await import(path)).default, (part) => {
    if (part.technique.original) return JSON.parse(readFileSync(join(root, "public", "techniques", `${part.technique.original}.json`), "utf8"));
    if (!twinsById.has(part.technique.id)) throw new Error(`Lab part "${part.instanceId}" composes "${part.technique.id}", which is not a written twin.`);
    return part.technique;
  });
  files.set(`labs-3d/${entry.file}`, json(source));
  labIndex.push(entry);
}
files.set("labs-3d/index.json", json(labIndex));

let stale = 0;
for (const [name, text] of files) {
  const path = join(root, "public", ...name.split("/"));
  const current = existsSync(path) ? readFileSync(path, "utf8") : undefined;
  if (current === text) continue;
  if (check) { stale += 1; console.log(`stale: public/${name}`); continue; }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote public/${name}`);
}
if (check && stale) process.exit(1);
