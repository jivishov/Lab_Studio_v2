/**
 * Writes the Pack 2 3D practice techniques and their list (decided 2026-10-05,
 * `planning/2026-09-23_lab-studio-3d/proposals/PACK2_ATOMIZATION.md`, decision 1A):
 *
 *   node scripts/practice3d/build.mjs [--check]
 *
 * Output: `public/techniques-3d/<id>.json` and `public/techniques-3d/index.json`, LF line endings, and the parts
 * library, `public/techniques-3d/catalogue.json`: every generic part's sheet, what each job may be, its presets, and
 * the parts not yet generic with their shipped files (stages S04 and S05, `proposals/C3D_GENERIC_PARTS_DESIGN.md`).
 * `--check` writes nothing and fails when a file differs from what the modules describe.
 * The lab-bound originals in `public/techniques/` and the 2D catalogue are not written.
 *
 * D8 (decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0 design") adds, from the same modules:
 * - each composed practice version's twin, `public/techniques-3d/<original>-3d.json`, a preset in the catalogue
 *   (never in the practice list, so the switcher never offers one), and the twins with no practice version
 *   (`TWINS`);
 * - the 3D experiments, `public/labs-3d/<labId>.json` (composition sources) and `public/labs-3d/index.json`
 *   (their parts and setup fields), composed from the experiment documents (`experiments/<labId>.json`, stage S07)
 *   by `src/studio3d/experiment/compose.ts`, each part resolved through the parts library this build has just
 *   written, and each document as it ships, `public/labs-3d/documents/<labId>.json`. The 2D labs and techniques
 *   are not read.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogueVersion, cataloguePart, fixedCataloguePart, loadCatalogue, resolvePart } from "../../src/studio3d/experiment/catalogue.ts";
import { checkDocument, resolveDocumentParts } from "../../src/studio3d/experiment/compose.ts";
import { declaredIn } from "../../src/studio3d/experiment/connections.ts";
import { PLAYED_AS_EXPERIMENT_3D, STANDS_IN_3D } from "../../src/studio3d/standIns.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * The practice list, in the order the 3D switcher shows Packs 2 and 3. `basedOn` names the lab-bound original. A
 * part not yet generic (no sheet) gives its catalogue id, family and description here.
 */
const PRACTICE = [
  { module: "./parts/transfer.mjs", basedOn: "transfer", pack: 2 },
  { module: "./parts/precipitation.mjs", basedOn: "hard-water-precipitation", pack: 2 },
  { module: "./parts/filtration.mjs", basedOn: "filtration", pack: 2 },
  { module: "./parts/drying.mjs", basedOn: "drying", pack: 2 },
  { module: "./parts/thermalDecomposition.mjs", basedOn: "thermal-decomposition-mass-loss", pack: 2 },
  // Pack 3a (decided 2026-10-10, `proposals/PACK3_ATOMIZATION.md`).
  { module: "./paperChromatographyPractice.mjs", basedOn: "paper-chromatography", pack: 3, part: "paper-chromatography", family: "chromatography",
    description: "Separate a food-dye mixture on paper with water, mark the front, and measure each band's Rf." },
  { module: "./parts/calculation.mjs", basedOn: "hard-water-calculation", pack: 3 },
];

/**
 * Parts with no entry in the practice list, composed by the 3D labs only: Measure Liquid Volume, a twin itself (you,
 * 2026-10-10), and the weighing and solutions pack (S19, 2026-11-22), whose Pack 1 originals already play in 3D from
 * `public/techniques/`; Dissolve a Solid is the dissolving Hard-Water Practice Preparation does twice. Mix a Dilution
 * from Measured Volumes is one standard of the Micromolar Crystal Violet Dilution Series (the colour and absorbance pack). Prepare a
 * Burette is the shipped titrations' burette preparation (the titration pack, 2026-11-23), and Standardize the Permanganate and Titrate a
 * Hydrogen Peroxide Sample one trial each of the redox titration, and its two averages of trials; Titrate an Acid to an
 * Indicator Endpoint is one trial of the acid-base titration, and Titrate an Acid and Record its pH Curve one beverage
 * trial of the fruit juice titration, its Count Drops to an Indicator Endpoint the beverage practice; Record an
 * Indicator-Free pH Curve is the formal trial of the titration curves experiment. A module may write presets (`twins`),
 * which must be its sheet's.
 */
const TWINS = [
  { module: "./parts/measuringVolume.mjs", basedOn: "measuring-volume" },
  { module: "./parts/weighing.mjs", basedOn: "weighing" },
  { module: "./parts/makingSolution.mjs", basedOn: "making-solution" },
  { module: "./parts/dilution.mjs", basedOn: "dilution" },
  { module: "./parts/dissolving.mjs", basedOn: "hard-water-practice-preparation" },
  { module: "./parts/measuredDilution.mjs", basedOn: "crystal-violet-micromolar-dilution-series" },
  { module: "./parts/measuredDilutionMolar.mjs", basedOn: "brass-spectrophotometry" },
  { module: "./parts/measuredPortion.mjs", basedOn: "brass-spectrophotometry" },
  { module: "./parts/quantitativeTransfer.mjs", basedOn: "brass-spectrophotometry" },
  { module: "./parts/dissolvingInAcid.mjs", basedOn: "brass-spectrophotometry" },
  { module: "./parts/photometerBlank.mjs", basedOn: "crystal-violet-spectrophotometer-calibration" },
  { module: "./parts/photometerReading.mjs", basedOn: "crystal-violet-spectrophotometer-calibration" },
  { module: "./parts/photometerTransmittance.mjs", basedOn: "blue1-percent-transmittance" },
  { module: "./parts/timedReaction.mjs", basedOn: "crystal-violet-kinetics" },
  { module: "./parts/timedReading.mjs", basedOn: "crystal-violet-kinetics" },
  { module: "./parts/burettePreparation.mjs", basedOn: "redox-titration" },
  { module: "./parts/permanganateStandardization.mjs", basedOn: "redox-titration" },
  { module: "./parts/peroxideSample.mjs", basedOn: "redox-titration" },
  { module: "./parts/standardizationMean.mjs", basedOn: "redox-titration" },
  { module: "./parts/sampleMean.mjs", basedOn: "redox-titration" },
  { module: "./parts/indicatorTitration.mjs", basedOn: "titration-endpoint" },
  { module: "./parts/phCurveTitration.mjs", basedOn: "beverage-ph-volume-titration" },
  { module: "./parts/dropCountPractice.mjs", basedOn: "beverage-ph-volume-titration" },
  { module: "./parts/formalPhCurve.mjs", basedOn: "ph-volume-formal-titration-trial" },
  { module: "./parts/vacuumFiltration.mjs", basedOn: "gravimetric-vacuum-filtration" },
  { module: "./parts/constantMassDrying.mjs", basedOn: "two-stage-precipitate-drying" },
  { module: "./parts/waterTest.mjs", basedOn: "bonding-solids-tests" },
  { module: "./parts/solventTest.mjs", basedOn: "bonding-solids-tests" },
  { module: "./parts/dryTest.mjs", basedOn: "bonding-solids-tests" },
  { module: "./parts/propertyTest.mjs", basedOn: "quick-ache-property-evidence" },
  { module: "./parts/liquidExtraction.mjs", basedOn: "quick-ache-extraction-recovery" },
  { module: "./parts/solventRecovery.mjs", basedOn: "quick-ache-extraction-recovery" },
  { module: "./parts/equilibriumMixture.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/solidMixture.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/equilibriumAddition.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/equilibriumTrial.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/equilibriumPortion.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/heatTrial.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/syringePressure.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/colourDisplay.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  { module: "./parts/gasCollection.mjs", basedOn: "marble-gas-syringe-kinetics" },
  { module: "./parts/calorimeterCalibration.mjs", basedOn: "hand-warmer-calorimetry" },
  { module: "./parts/temperatureChange.mjs", basedOn: "hand-warmer-calorimetry" },
  // S24-parts-1 (2026-12-14): Calculate from Earlier Results, Calculate made general (gap G1 of the first design batch).
  { module: "./parts/resultCalculation.mjs", basedOn: "hard-water-calculation" },
  // S24-parts-1 (2026-12-14): Standardize a Titrant against a Weighed Solid (gap G3 of the first design batch).
  { module: "./parts/weighedStandardTitration.mjs", basedOn: "titration-endpoint" },
  // S24-parts-1 (2026-12-14): Collect a Gas and Read its Volume (gap G2 of the first design batch).
  { module: "./parts/gasVolume.mjs", basedOn: "marble-gas-syringe-kinetics" },
  // S24-parts-2 (2026-12-14): Heat a Solid to Constant Mass (gap G6 of the second design batch).
  { module: "./parts/heatToConstantMass.mjs", basedOn: "thermal-decomposition-mass-loss" },
  // S24-parts-2 (2026-12-14): Cool an Equilibrium Mixture (gap G8 of the second design batch).
  { module: "./parts/coolTrial.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  // The answers of 2026-12-15: Measure Out a Prepared Stock, the teacher's cobalt-chloride stock poured out.
  { module: "./parts/preparedStock.mjs", basedOn: "equilibrium-rainbow-inquiry" },
  // The answers of 2026-12-24, item 3: Mix Two Solutions in a Calorimeter (gap G4 of the first design batch).
  { module: "./parts/solutionMixing.mjs", basedOn: "hand-warmer-calorimetry" },
  // The answers of 2026-12-24, item 2: Screen a Solution with pH Paper, on the pH paper atom (plan/designs/gap-ph-paper-atom.md),
  // the pH paper screen Titration Curve Analysis makes before its curve run.
  { module: "./parts/phPaperScreen.mjs", basedOn: "titration-curve-analysis" },
  // The verifiers' S3 and C2 of 2026-12-25: Screen the Titrant with pH Paper, the same steps read from the model's
  // titrant, with the beaker starting with it.
  { module: "./parts/phPaperScreenTitrant.mjs", basedOn: "titration-curve-analysis" },
  // Emil, 2026-12-25 (Titration Curve Analysis in 3D, plan/designs/gap-titration-curve-analysis.md): Read the Equivalence
  // Volume off a pH Curve, its "Record equivalence volume" as a measurement a later calculation reads.
  { module: "./parts/equivalenceVolume.mjs", basedOn: "titration-curve-analysis" },
];

/**
 * Practice versions that stand in for a 2D technique which plays alone (Emil's answers of 2026-12-15, item 3: "Make it
 * independent from 2d."), listed after the others. The 2D technique each stands in for, its `basedOn`, is the one
 * `src/studio3d/standIns.ts` names for it, so the 3D route opens it for that technique and never reads the 2D file.
 * `pack` is the 2D technique's (catalogue order, in fives). None is a part: the parts library already holds its steps
 * as generic parts.
 */
const STANDS_IN = [
  { module: "./beersLawCalibrationPractice.mjs", pack: 3 },
];

/** The 3D experiments, in the order the switcher's Experiments group shows them: each a document, `experiments/<id>.json`. */
const EXPERIMENTS = ["intro-filtration-demo", "hard-water-demo", "paper-chromatography", "determine-sulfate-in-water",
  // S21-titration (2026-12-14): saved during S19, shipped by the growth plan.
  "acid-base-endpoint-titration", "beverage-acidity-titration", "hydrogen-peroxide-titration", "acid-base-titration-curves",
  // S21-colour (2026-12-14).
  "blue1-calibration", "crystal-violet-calibration", "crystal-violet-standards", "crystal-violet-fading", "brass-colorimetry-3d",
  // S21-inquiry (2026-12-14).
  "hard-water-analysis-3d", "bonding-unknown-solids-3d", "equilibrium-rainbow-display-3d", "quick-ache-relief-3d",
  // S21-other (2026-12-14).
  "heat-carbonate-replicates", "weigh-dissolve-sodium-carbonate", "weigh-make-dilute-sodium-carbonate", "marble-statue-3d", "hand-warmer-3d",
  // S24-build-1 (2026-12-14): design batch 1 (plan/designs/).
  "limiting-reactant-calcium-carbonate", "acetic-acid-in-vinegar",
  // S24-build-2 (2026-12-14): design batches 1 and 2, with the parts S24-parts-1 built.
  "standardize-naoh-with-khp", "molar-volume-of-hydrogen", "le-chatelier-cobalt-chloride",
  // S24-build-3 (2026-12-14): design batch 2, with the parts S24-parts-2 built.
  "percent-water-in-a-hydrate", "heating-sodium-hydrogen-carbonate",
  // Emil's answers of 2026-12-24, item 3: design batch 1, with Mix Two Solutions in a Calorimeter (gap G4).
  "enthalpy-of-neutralization",
  // Emil, 2026-12-25 (option A of plan/designs/gap-titration-curve-analysis.md): Titration Curve Analysis in 3D, which
  // the 3D routes play in place of the 2D technique (src/studio3d/standIns.ts, PLAYED_AS_EXPERIMENT_3D).
  "titration-curve-analysis-3d"];

// A 2D technique the 3D routes play as an experiment (src/studio3d/standIns.ts) must name one this build ships.
for (const [original, experiment] of Object.entries(PLAYED_AS_EXPERIMENT_3D)) {
  if (!EXPERIMENTS.includes(experiment)) throw new Error(`"${original}" plays as the experiment "${experiment}", which this build does not ship.`);
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const check = process.argv.includes("--check");
const files = new Map();
const index = [];
const parts = [];
for (const entry of PRACTICE) {
  const module = await import(entry.module);
  const definition = module.default;
  files.set(`techniques-3d/${definition.id}.json`, json(definition));
  // A generic part's description is its sheet's.
  index.push({ id: definition.id, title: definition.title, description: module.sheet?.description ?? entry.description, file: `${definition.id}.json`,
    pack: entry.pack, basedOn: entry.basedOn, tags: definition.metadata.tags });
  // A module writes one twin (`twin`) or several (`twins`): Paper Chromatography's water and 2-propanol trials.
  const presets = module.twins ?? (module.twin ? [module.twin] : []);
  for (const twin of presets) {
    files.set(`techniques-3d/${twin.id}.json`, json(twin));
  }
  // A generic part (stages S04 and S05, `parts/`) enters the catalogue with its sheet, and its twins are its presets.
  if (module.sheet) {
    const named = module.sheet.presets.map((preset) => preset.id).join(", ");
    if (presets.map((twin) => twin.id).join(", ") !== named) throw new Error(`"${definition.id}" writes twins that are not its sheet's presets (${named}).`);
    parts.push(cataloguePart(definition, module.sheet, entry.basedOn));
  } else {
    parts.push(fixedCataloguePart(definition, { id: entry.part, description: entry.description, family: entry.family, basedOn: entry.basedOn }, presets));
  }
}
for (const entry of TWINS) {
  const { default: definition, sheet, twins = [] } = await import(entry.module);
  files.set(`techniques-3d/${definition.id}.json`, json(definition));
  const named = sheet.presets.map((preset) => preset.id).join(", ");
  if (twins.map((twin) => twin.id).join(", ") !== named) throw new Error(`"${definition.id}" writes twins that are not its sheet's presets (${named}).`);
  for (const twin of twins) files.set(`techniques-3d/${twin.id}.json`, json(twin));
  parts.push(cataloguePart(definition, sheet, entry.basedOn));
}
for (const entry of STANDS_IN) {
  const { default: definition } = await import(entry.module);
  const basedOn = Object.keys(STANDS_IN_3D).find((id) => STANDS_IN_3D[id] === definition.id);
  if (!basedOn) throw new Error(`"${definition.id}" stands in for no 2D technique in src/studio3d/standIns.ts.`);
  files.set(`techniques-3d/${definition.id}.json`, json(definition));
  index.push({ id: definition.id, title: definition.title, description: definition.learningGoal, file: `${definition.id}.json`,
    pack: entry.pack, basedOn, tags: definition.metadata.tags });
}
files.set("techniques-3d/index.json", json(index));
const written = Object.fromEntries([...files].map(([name, text]) => [name.replace(/^techniques-3d\//, ""), text]));
files.set("techniques-3d/catalogue.json", json({ schemaVersion: 1, version: catalogueVersion(parts, written), parts }));

// The parts library as this build wrote it, read from memory: an experiment composes only what ships.
const catalogue = await loadCatalogue(async (folder, file) => {
  const text = files.get(`${folder}/${file}`);
  if (text === undefined) throw new Error(`This build writes no public/${folder}/${file}.`);
  return JSON.parse(text);
});
const labIndex = [];
for (const id of EXPERIMENTS) {
  const document = JSON.parse(readFileSync(join(root, "scripts", "practice3d", "experiments", `${id}.json`), "utf8"));
  if (document.id !== id) throw new Error(`experiments/${id}.json holds the experiment "${document.id}".`);
  const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(catalogue, part, choices));
  // A shipped experiment composes with no problem at all, a warning included: no result named by hand (S08).
  const { diagnostics, composed } = checkDocument(document, (instanceId) => techniques.get(instanceId), refusals, declaredIn(catalogue));
  if (!composed || diagnostics.length) throw new Error(`experiments/${id}.json: ${diagnostics.map((entry) => entry.message).join(" ")}`);
  const { source, summary } = composed;
  files.set(`labs-3d/${summary.file}`, json(source));
  files.set(`labs-3d/documents/${id}.json`, json(document));
  labIndex.push(summary);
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
