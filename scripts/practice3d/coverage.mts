// S19 part one (2026-11-21): how much of each 2D technique the 3D side already covers, and candidate packs of new
// parts, ranked by the shipped experiments they unlock per unit of missing work. Run from the repository root:
//
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
//     scripts/practice3d/coverage.mts [--out <file>] [--entry <technique>.<setting>=<value>]...
//
// It prints the report, and also writes it to <file> when given --out. An --entry is a teacher's value for the
// play-alone check where a technique's setting has no default (weighing's solid mass is one). It reads
// public/techniques/, public/labs/, public/techniques-3d/, public/labs-3d/ and the 3D model registry, and changes
// nothing.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { interactionOperationTypes, resolveActionInteraction } from "../../src/domain/interactions.ts";
import type { ActionDefinition, ActionInteractionSpec, ActionInteractionType, BundledLabSourceDefinition, TechniqueDefinition } from "../../src/domain/types.ts";
import { applyTechniqueConfiguration, configurationSlots, standaloneTechniqueConfigurationBlocker, unresolvedConfigurationSlots } from "../../src/data/techniqueConfiguration.ts";
import { autoPlay } from "../../src/studio3d/check/autoPlay.ts";
import { needWords, stepNeeds, unmetNeeds } from "../../src/studio3d/equipment3d/modelAbilities.ts";
import { equipment3dEntry } from "../../src/studio3d/equipment3d/readiness.ts";
import { catalogueTechniques, type CatalogueFile } from "../../src/studio3d/experiment/catalogue.ts";
import { kindName, listText } from "../../src/studio3d/experiment/words.ts";
import { packNumber } from "../../src/studio3d/packs.ts";
import { interactionRequiresSource, usesAccessibleConfirmation } from "../../src/studio3d/player/stepRules.ts";
import { derivedSlots3D, withDerived3D } from "../../src/studio3d/prepared3d.ts";

const USAGE = "Usage: coverage.mts [--out <file>] [--entry <technique>.<setting>=<value>]...";

/**
 * Candidate packs: families of techniques that share equipment and steps, grouped by hand from this report's own
 * figures (S19 part one). Every listed technique that is not yet a Studio part is in exactly one pack, or the
 * script stops. A note holds what the figures cannot show, with where it was found. A finished pack leaves the
 * list: "heating" did when its technique became the part "thermal-decomposition" (S19, 2026-11-22). A pack part
 * done keeps only what is left until it is finished: "solutions" lost weighing, making-solution and dilution to
 * their parts the same day, and left the list once the practice preparation became the part "dissolving" (C19).
 * "absorbance" lost the crystal violet dilution series to the part "measured-dilution" the same day, the crystal
 * violet calibration and kinetics to the spectrophotometer and timed-reading parts after C21, and Blue #1's
 * percent-transmittance measurement to the part "photometer-transmittance" after C22 (2026-11-23). "titration" lost
 * its four trials to the titration parts (2026-11-24) and keeps only Titration Curve Analysis, which C23 left out.
 * "vacuum-gravimetry" lost the vacuum filtration and the two-stage drying to the parts "vacuum-filtration" and
 * "constant-mass-drying" (2026-11-24). "qualitative" left the list once its three techniques became the bonding tests'
 * parts (water-test, solvent-test, dry-test), property-test and the equilibrium rainbow's seven parts (2026-11-25); the
 * fidelity review of S00-S20 added an eighth, equilibrium-portion (2026-11-27).
 * "extraction" lost Quick Ache's extraction to the parts "liquid-extraction" and "solvent-recovery" (2026-11-26).
 * "metal-colorimetry" left the list once Brass Spectrophotometry became the part "dissolving-in-acid" and its three
 * helpers, "quantitative-transfer", "measured-portion" and "measured-dilution-molar" (2026-11-26).
 * "temperature-time" left the list once its two techniques became parts: the hand warmer "calorimeter-calibration"
 * and "temperature-change", the marble kinetics "gas-collection" (2026-11-26). The fidelity review of S00-S20 found
 * the list still named them, so the script stopped (2026-11-27).
 */
const PACKS: ReadonlyArray<{ id: string; title: string; techniques: readonly string[]; note?: string }> = [
  {
    id: "absorbance",
    title: "Colour and absorbance",
    techniques: [
      "transmittance-dilution", "beers-law-calibration", "blue1-standard-dilutions", "blue1-class-calibration",
      "crystal-violet-integrated-rate-law-comparison", "crystal-violet-waste-treatment",
    ],
    note:
      "The crystal violet calibration and kinetics and Blue #1's percent-transmittance reading are Studio parts. The saved experiment " +
      "`evidence/S19_cv_fading.experiment.json` runs the Integrated Rate-Law Comparison as its own calculation steps, and " +
      "`evidence/S19_blue1_calibration.experiment.json` makes six Blue #1 standards with the measured-dilution part and turns their " +
      "readings into decimal transmittance and absorbance as Blue #1 Class Calibration does, with the stock and readings of Emil's " +
      "Blue #1 app (C22). Left: the crystal violet waste treatment, out of 3D for now by C21; Blue #1's two end standards and the " +
      "sports drink, which need a reading from a bottle and a dilution part without its concentration step; and the class " +
      "calibration's pooling, plots and confirmation, which the shipped technique leaves to the teacher.",
  },
  {
    id: "vacuum-gravimetry",
    title: "Vacuum filtration and drying to constant mass",
    techniques: ["hard-water-gravimetry", "tablet-separation", "hard-water-two-sample-inquiry", "inquiry-plan-approval"],
    note:
      "Gravimetric Vacuum Filtration and Two-Stage Precipitate Drying are Studio parts (Filter by Suction, Dry to Constant Mass), and the " +
      "Büchner funnel, its side-arm flask and the pump are drawn. Saved experiment: `evidence/S19_hard_water_analysis.experiment.json`, " +
      "What Makes Hard Water Hard? in 3D, with the plan, its approval and the two-sample questions as the experiment's own steps and the " +
      "hardness worked out by Calculate Hardness; so the experiment plays in 3D though the inquiry and approval techniques are not parts. " +
      "Left: Hard Water Gravimetry, an older single-sample technique no shipped experiment uses; Tablet Separation, held out of 3D " +
      "because its balance and oven do not fit the side station together and its paper cannot be lifted off the funnel " +
      "(`C3D_S19_VACUUM_EVIDENCE.md`); and the two step-card techniques.",
  },
  {
    id: "titration",
    title: "Titration",
    techniques: ["titration-curve-analysis"],
    note:
      "The four titration trials are Studio parts, with Prepare a Burette, the two averages and the drop-count practice beside them. " +
      "Saved experiments: `evidence/S19_peroxide_titration.experiment.json`, `evidence/S19_acid_base_titration.experiment.json`, " +
      "`evidence/S19_titration_curves.experiment.json` and `evidence/S19_fruit_juice_titration.experiment.json` (its bench shares one " +
      "bottle of base and one practice test tube, by C26). Left: Titration Curve Analysis, an older drop-by-drop technique with a data collection interface " +
      "that no shipped experiment uses, left out by C23.",
  },
  {
    id: "extraction",
    title: "Extraction and recovery",
    techniques: ["quick-ache-design-approval", "quick-ache-analysis-report"],
    note:
      "Quick Ache's extraction is two Studio parts, Separate Two Layers in a Separatory Funnel and Recover a Solid by Evaporating its " +
      "Solvent, and the separatory funnel in its ring stand is drawn. Saved experiment: `evidence/S19_quick_ache_relief.experiment.json`, " +
      "with the property tests, the design and its approval and the analysis as the experiment's own steps, the acidic component " +
      "recovered by the precipitation, suction-filtration and constant-mass parts, and the two percentages worked out by the runtime's " +
      "mass-percent calculation; so the experiment plays in 3D though the design and analysis techniques are not parts. Left: the 2D " +
      "wash repeated three times, the pH reading of the acidified layer and the sucrose evaporated from the filtrate " +
      "(`C3D_S19_EXTRACTION_EVIDENCE.md`); and the two step-card techniques.",
  },
];

/** What the figures cannot show about an experiment, with where it was found. */
const EXPERIMENT_NOTES: Readonly<Record<string, string>> = {
  "bonding-unknown-solids": "Saved in 3D as `evidence/S19_bonding_unknown_solids.experiment.json`: four knowns and four blind unknowns, each tested in water, in hexanes and dry, with the lab's protocol, classifier and identity steps between them; the instruments show the readings the teacher prepared (C38, `C3D_S19_QUALITATIVE_EVIDENCE.md`).",
  "equilibrium-rainbow-display": "Saved in 3D as `evidence/S19_equilibrium_rainbow.experiment.json`: four of its six systems (bromothymol blue, iron-thiocyanate, cobalt chloride and soda water) and the six-tube display; the two copper systems are left out (C39, `C3D_S19_QUALITATIVE_EVIDENCE.md`).",
  "quick-ache-relief-separation": "Saved in 3D as `evidence/S19_quick_ache_relief.experiment.json`: one bicarbonate wash, the acidic component recovered from the water layer and the acetaminophen from the ethyl acetate; the binder is not recovered (`C3D_S19_EXTRACTION_EVIDENCE.md`).",
  "brass-colorimetry": "Saved in 3D as `evidence/S19_brass_colorimetry.experiment.json`: the teacher's diluted digest of the brass made up to 100 mL, the 0.400 M standard and four dilutions a 10 mL cylinder can measure, and all six tubes read at 635 nm into a calibration line that gives 70% copper; the 10 mL cylinder stands in for the pipettes, and the wavelength scan and the visual colour comparison are left out (`C3D_S19_BRASS_EVIDENCE.md`).",
  "marble-statue-kinetics": "Saved in 3D as `evidence/S19_marble_statue.experiment.json`: the 2 M, 4 M and 6 M acid runs, each weighed, collected in the gas syringe and read from the shipped lab's rate model, with initial rates of 2.0, 3.4 and 4.6 mL/s over the first 5 s, read to the syringe's 1 mL marks; the practice run, the stopwatch and the connect step are left out (C55, `C3D_S19_TEMPERATURE_EVIDENCE.md`).",
  "hand-warmer-calorimetry": "Saved in 3D as `evidence/S19_hand_warmer.experiment.json`: one calibration run, then 5.00 g each of magnesium sulfate (twice), calcium chloride, ammonium nitrate and sodium acetate dissolved, with changes of +8.2, +7.9, -3.5 and +2.3 °C; the other calibration runs, the timed reading, the stir bar and the dilution before disposal are left out (C57, `C3D_S19_TEMPERATURE_EVIDENCE.md`).",
  "green-chemistry-mixture-purification": "It plays in its own route (`customPlayerRoutes` in src/App.tsx), with its own model under src/investigations/purifyMixtureGreenChemistry/, so a 3D remake needs more than its part; `C3D_S19_HEATING_EVIDENCE.md` lists what.",
};

/** What a step of each interaction type does, in a teacher's words. */
const TYPE_WORDS: Readonly<Record<ActionInteractionType, string>> = {
  dragToZone: "put an item in a place",
  snapIntoTarget: "seat an item in or on another",
  pourInto: "pour or transfer into a vessel",
  dispenseDrops: "add drops",
  spotOnto: "spot onto a surface",
  rinseTarget: "rinse",
  placeInInstrument: "put an item in an instrument",
  readInstrument: "read an instrument or a scale",
  recordTimeSeries: "record readings over time",
  recordNotebook: "record, or work the bench from the step card",
  submitCalculation: "submit a calculation",
};

/** How the 3D step card (StepCard.tsx) lets a learner perform a step of this type; undefined where it offers nothing. */
const playerControl = (type: ActionInteractionType): string | undefined => {
  const spec = { type } as ActionInteractionSpec;
  if (usesAccessibleConfirmation(spec)) return "Confirm, or the move on the bench";
  if (interactionRequiresSource(spec)) return "the move on the bench";
  return ({ recordNotebook: "the step card's Record button", submitCalculation: "the step card's Submit button",
    recordTimeSeries: "the step card's Record the readings button" } as Partial<Record<ActionInteractionType, string>>)[type];
};

/** Keys every step has; any other key on a step (`volume`, `solidTransfer`, `fractionHandling`...) marks a variant. */
const COMMON_KEYS = new Set(["id", "verb", "label", "parameters", "prerequisites", "stateChanges", "invalidCases", "feedback", "evidence", "atomId", "equipmentRoleBindings", "interaction"]);

/**
 * A step's kind as the 3D bench meets it: its interaction type and verb, the operation its parameters name
 * (`benchOperation`, `titrationOperation`...), a drop-to-the-line delivery, and any extra key it carries. The runtime
 * plays a `practice-` titration operation as the operation itself (src/runtime/titrationProcedure.ts), so the prefix
 * is left out.
 */
const stepKind = (action: ActionDefinition): { type?: ActionInteractionType; key: string } => {
  const type = resolveActionInteraction(action)?.type;
  const marks = [
    ...Object.entries(action.parameters).filter(([key]) => key.endsWith("Operation")).map(([key, value]) => `${key}=${String(value).replace(/^practice-/, "")}`),
    ...(action.parameters.markDispense ? ["markDispense"] : []),
    ...Object.keys(action).filter((key) => !COMMON_KEYS.has(key)).map((key) => `+${key}`),
  ];
  return { type, key: [type ?? "(no type)", action.verb, ...marks].join(" ") };
};

// ---------------------------------------------------------------------------------------------------------------
// Reading.

const args = process.argv.slice(2);
let out: string | undefined;
const teacherValues = new Map<string, Record<string, string>>();
for (let index = 0; index < args.length; index += 2) {
  const [flag, value] = [args[index], args[index + 1]];
  const entry = flag === "--entry" ? /^([^.=]+)\.([^=]+)=(.+)$/.exec(value ?? "") : null;
  if (flag === "--out" && value) out = value;
  else if (entry) teacherValues.set(entry[1], { ...teacherValues.get(entry[1]), [entry[2]]: entry[3] });
  else {
    console.error(USAGE);
    process.exit(2);
  }
}

const read = async <T,>(path: string): Promise<T> => JSON.parse(await readFile(new URL(`../../public/${path}`, import.meta.url), "utf8")) as T;
type Listing = Array<{ id: string; title: string; file: string }>;

const listed = await read<Listing>("techniques/index.json");
const techniques = await Promise.all(listed.map((entry) => read<TechniqueDefinition>(`techniques/${entry.file}`)));
const unlistedFiles = (await readdir(new URL("../../public/techniques/", import.meta.url)))
  .filter((file) => file.endsWith(".json") && file !== "index.json" && !listed.some((entry) => entry.file === file));
const unlisted = await Promise.all(unlistedFiles.map((file) => read<TechniqueDefinition>(`techniques/${file}`)));
const labListing = await read<Listing>("labs/index.json");
const labs = await Promise.all(labListing.map((entry) => read<BundledLabSourceDefinition>(`labs/${entry.file}`)));
const catalogue = await read<CatalogueFile>("techniques-3d/catalogue.json");
const entries3d = catalogueTechniques(catalogue);
const files3d = await Promise.all(entries3d.map((entry) => read<TechniqueDefinition>(`techniques-3d/${entry.file}`)));
const labs3d = await Promise.all((await read<Listing>("labs-3d/index.json")).map((entry) => read<BundledLabSourceDefinition>(`labs-3d/${entry.file}`)));

const ids = listed.map((entry) => entry.id);
const titleOf = new Map([...listed, ...labListing].map((entry) => [entry.id, entry.title]));
const unique = <T,>(items: Iterable<T>): T[] => [...new Set(items)];
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const code = (words: readonly string[]) => listText(words.map((word) => `\`${word}\``));

// What 3D already shows: every step of the catalogue's techniques, of the shipped 3D experiments' own steps, and of
// Pack 1, which the 3D bench plays as the 2D techniques themselves (`loadSimulations3D`, practice.ts).
const proven = new Set<string>();
const provenTypes = new Set<ActionInteractionType>();
const prove = (action: ActionDefinition) => {
  const kind = stepKind(action);
  proven.add(kind.key);
  if (kind.type) provenTypes.add(kind.type);
};
files3d.forEach((file) => file.actions.forEach(prove));
labs3d.forEach((lab) => (lab.actions ?? []).forEach(prove));
techniques.filter((technique) => packNumber(ids, technique.id) === 1).forEach((technique) => technique.actions.forEach(prove));
const partAtoms = new Set(files3d.flatMap((file) => file.actions.flatMap((action) => (action.atomId ? [action.atomId] : []))));
const partRoles = new Set(files3d.flatMap((file) => (file.composition?.equipmentRoles ?? []).map((role) => role.roleId)));
const typeOfKey = new Map<string, ActionInteractionType | undefined>();

// ---------------------------------------------------------------------------------------------------------------
// One technique.

type Status = "part" | "plays" | "none";
interface Coverage {
  id: string;
  title: string;
  status: Status;
  how?: string;
  labs: string[];
  steps: number;
  types: Map<ActionInteractionType, number>;
  newKinds: string[];
  kinds: string[];
  noModel: string[];
  named: Set<string>;
  unmet: string[];
  atoms: string[];
  roles: Array<{ id: string; kinds: readonly string[] }>;
  cardOnly: boolean;
}

const statusOf = (id: string): { status: Status; how?: string } => {
  const based = entries3d.filter((entry) => entry.part.basedOn === id);
  const composable = based.find((entry) => entry.composable);
  if (composable) return { status: "part", how: `the Studio part "${composable.part.title}"` };
  if (based.length) return { status: "plays", how: `the 3D practice "${based[0].part.title}", which experiments cannot compose yet` };
  if (packNumber(ids, id) === 1) return { status: "plays", how: "the 2D technique itself on the 3D bench (Pack 1), not a Studio part" };
  return { status: "none" };
};

const labsUsing = (id: string): string[] => labs.filter((lab) => lab.techniqueInstances?.some((instance) => instance.techniqueId === id)).map((lab) => lab.id);

const coverageOf = (technique: TechniqueDefinition): Coverage => {
  const kindOf = new Map(technique.initialState.equipment.map((item) => [item.id, item.definitionId]));
  const kinds = unique(kindOf.values());
  const named = new Set<string>();
  const unmet = new Set<string>();
  const types = new Map<ActionInteractionType, number>();
  const newKinds = new Set<string>();
  for (const action of technique.actions) {
    const kind = stepKind(action);
    typeOfKey.set(kind.key, kind.type);
    if (kind.type) types.set(kind.type, (types.get(kind.type) ?? 0) + 1);
    if (!proven.has(kind.key)) newKinds.add(kind.key);
    const spec = resolveActionInteraction(action);
    for (const definitionId of [spec?.sourceDefinitionId, spec?.targetDefinitionId]) if (definitionId && kinds.includes(definitionId)) named.add(definitionId);
    for (const value of Object.values(action.parameters)) if (typeof value === "string" && kindOf.has(value)) named.add(kindOf.get(value)!);
    for (const need of stepNeeds(action)) {
      const definitionId = need.definitionId ?? (need.instanceId ? kindOf.get(need.instanceId) : undefined);
      if (!definitionId || !equipment3dEntry(definitionId)) continue;
      for (const missing of unmetNeeds(definitionId, need.needs)) unmet.add(`${kindName(definitionId)} (${needWords(missing)})`);
    }
  }
  const roles = new Map((technique.composition?.equipmentRoles ?? []).map((role) => [role.roleId, role.allowedDefinitionIds ?? []]));
  return {
    id: technique.id,
    title: titleOf.get(technique.id) ?? technique.title,
    ...statusOf(technique.id),
    labs: labsUsing(technique.id),
    steps: technique.actions.length,
    types,
    newKinds: [...newKinds],
    kinds,
    noModel: kinds.filter((definitionId) => !equipment3dEntry(definitionId)),
    named,
    unmet: [...unmet],
    atoms: unique(technique.actions.flatMap((action) => (action.atomId ? [action.atomId] : []))),
    roles: [...roles].map(([id, allowed]) => ({ id, kinds: allowed })),
    cardOnly: named.size === 0 && technique.actions.every((action) => ["recordNotebook", "submitCalculation"].includes(stepKind(action).type ?? "")),
  };
};

const coverage = techniques.map(coverageOf);
const byId = new Map(coverage.map((entry) => [entry.id, entry]));

/** How alike two techniques' steps are: the atoms they share, of all the atoms either uses. */
const likeness = (a: Coverage, b: Coverage): { shared: number; together: number } => {
  const shared = a.atoms.filter((atom) => b.atoms.includes(atom)).length;
  return { shared, together: a.atoms.length + b.atoms.length - shared };
};
/** The other technique most like this one, when they share any atom. */
const closest = (entry: Coverage): { other: Coverage; shared: number; together: number } | undefined =>
  coverage.filter((other) => other !== entry)
    .map((other) => ({ other, ...likeness(entry, other) }))
    .filter((near) => near.shared > 0)
    .sort((a, b) => b.shared / b.together - a.shared / a.together || coverage.indexOf(a.other) - coverage.indexOf(b.other))[0];
/** Named-experiment variants: bench techniques joined wherever two share at least 60 per cent of the atoms they use together. */
const ALIKE = 0.6;
const families = (() => {
  const bench = coverage.filter((entry) => !entry.cardOnly);
  const family = new Map(bench.map((entry) => [entry.id, entry.id]));
  const root = (id: string): string => (family.get(id) === id ? id : root(family.get(id)!));
  for (const a of bench) for (const b of bench) {
    const { shared, together } = likeness(a, b);
    if (a !== b && shared > 0 && shared / together >= ALIKE) family.set(root(a.id), root(b.id));
  }
  return [...Map.groupBy(bench, (entry) => root(entry.id)).values()];
})();

// ---------------------------------------------------------------------------------------------------------------
// Packs, checked and ranked.

const notParts = coverage.filter((entry) => entry.status !== "part").map((entry) => entry.id);
const packed = PACKS.flatMap((pack) => pack.techniques);
const packProblems = [
  ...notParts.filter((id) => packed.filter((packedId) => packedId === id).length !== 1).map((id) => `${id} is in ${packed.filter((packedId) => packedId === id).length} packs, not one.`),
  ...packed.filter((id) => !notParts.includes(id)).map((id) => `${id} is in a pack but is ${byId.has(id) ? "already a Studio part" : "not a listed technique"}.`),
];
if (packProblems.length) {
  console.error(`The packs need correcting:\n${packProblems.join("\n")}`);
  process.exit(1);
}

const shippedIn3D = new Set(labs3d.map((lab) => lab.id));
const labTechniques = (lab: BundledLabSourceDefinition) => unique((lab.techniqueInstances ?? []).map((instance) => instance.techniqueId));
const ownKinds = (lab: BundledLabSourceDefinition) => unique((lab.actions ?? []).map(stepKind).filter((kind) => !proven.has(kind.key)).map((kind) => kind.key));
const ownBlocked = (lab: BundledLabSourceDefinition) => (lab.actions ?? []).some((action) => {
  const type = stepKind(action).type;
  return !type || !playerControl(type);
});
const open = labs.filter((lab) => !shippedIn3D.has(lab.id));

interface Work { models: string[]; abilities: string[]; kinds: string[]; parts: number; total: number }
interface Done { models: Set<string>; abilities: Set<string>; kinds: Set<string> }
const workFor = (pack: (typeof PACKS)[number], done: Done): Work => {
  // A technique that already plays in 3D brings no model or step kind to make; it still has to become a part.
  const building = pack.techniques.map((id) => byId.get(id)!).filter((entry) => entry.status === "none");
  const models = unique(building.flatMap((entry) => entry.noModel)).filter((id) => !done.models.has(id));
  const abilities = unique(building.flatMap((entry) => entry.unmet)).filter((words) => !done.abilities.has(words));
  const kinds = unique(building.flatMap((entry) => entry.newKinds)).filter((key) => !done.kinds.has(key));
  const parts = pack.techniques.length;
  return { models, abilities, kinds, parts, total: models.length + abilities.length + kinds.length + parts };
};

const ranked: Array<{ pack: (typeof PACKS)[number]; work: Work; alone: Work; unlocks: BundledLabSourceDefinition[]; closer: string[] }> = [];
const covered = new Set(coverage.filter((entry) => entry.status === "part").map((entry) => entry.id));
const nothingDone = (): Done => ({ models: new Set(), abilities: new Set(), kinds: new Set() });
const done = nothingDone();
// An experiment every technique of which is already a part needs no pack, so no pack is credited with it.
const unlockedNow = open.filter((lab) => !ownBlocked(lab) && labTechniques(lab).every((id) => covered.has(id)));
const unlocked = new Set(unlockedNow.map((lab) => lab.id));
const remaining = [...PACKS];
while (remaining.length) {
  const scored = remaining.map((pack) => {
    const after = new Set([...covered, ...pack.techniques]);
    const unlocks = open.filter((lab) => !unlocked.has(lab.id) && !ownBlocked(lab) && labTechniques(lab).every((id) => after.has(id)));
    return { pack, work: workFor(pack, done), unlocks };
  });
  scored.sort((a, b) => b.unlocks.length / b.work.total - a.unlocks.length / a.work.total
    || b.pack.techniques.length / b.work.total - a.pack.techniques.length / a.work.total
    || PACKS.indexOf(a.pack) - PACKS.indexOf(b.pack));
  const best = scored[0];
  remaining.splice(remaining.indexOf(best.pack), 1);
  best.pack.techniques.forEach((id) => covered.add(id));
  best.work.models.forEach((id) => done.models.add(id));
  best.work.abilities.forEach((words) => done.abilities.add(words));
  best.work.kinds.forEach((key) => done.kinds.add(key));
  best.unlocks.forEach((lab) => unlocked.add(lab.id));
  const closer = open.filter((lab) => !unlocked.has(lab.id) && labTechniques(lab).some((id) => best.pack.techniques.includes(id)))
    .map((lab) => `${lab.title} (still needing ${listText(labTechniques(lab).filter((id) => !covered.has(id)).map((id) => byId.get(id)?.title ?? id))})`);
  ranked.push({ ...best, alone: workFor(best.pack, nothingDone()), closer });
}

// ---------------------------------------------------------------------------------------------------------------
// Played alone, as the 3D technique page sets it up: authored defaults pre-fill, a value with none comes from --entry.

const playAlone = (technique: TechniqueDefinition): string => {
  const blocker = standaloneTechniqueConfigurationBlocker(technique);
  if (blocker) return `host:${blocker}`;
  const quantities = configurationSlots(technique).filter((slot) => slot.kind === "classroom-quantity" && !derivedSlots3D(technique).includes(slot.id));
  const values = {
    ...Object.fromEntries(quantities.filter((slot) => slot.defaultValue !== undefined).map((slot) => [slot.id, String(slot.defaultValue)])),
    ...teacherValues.get(technique.id),
  };
  const lacking = quantities.filter((slot) => slot.required && values[slot.id] === undefined);
  if (lacking.length) return `values:${listText(lacking.map((slot) => `${slot.label} (\`${slot.id}\`)`))}`;
  try {
    const configured = applyTechniqueConfiguration(technique, withDerived3D(technique, values));
    const still = unresolvedConfigurationSlots(configured);
    if (still.length) return `refused:it still has unresolved settings: ${code(still)}`;
    const run = autoPlay(configured);
    const of = `${run.completedNodeIds.length} of ${technique.process.nodes.length} steps`;
    return run.completes ? `plays:${of}` : `stops:${of}, then ${run.stop?.kind ?? "no way on"} at \`${run.stop?.nodeId}\`${run.stop?.reason ? `: "${run.stop.reason}"` : ""}`;
  } catch (failure) {
    return `refused:${failure instanceof Error ? failure.message : String(failure)}`;
  }
};
const alone = new Map(techniques.map((technique) => [technique.id, playAlone(technique)]));
const aloneAs = (prefix: string) => [...alone].filter(([, result]) => result.startsWith(`${prefix}:`)).map(([id, result]) => ({ id, detail: result.slice(prefix.length + 1) }));

// ---------------------------------------------------------------------------------------------------------------
// The report.

const lines: string[] = [];
const say = (...text: string[]) => lines.push(...text);
const titled = (id: string) => `${titleOf.get(id) ?? id} (\`${id}\`)`;
const kindList = (definitionIds: readonly string[]) => listText(definitionIds.map(kindName));
const byStatus = (status: Status) => coverage.filter((entry) => entry.status === status);

say(
  "# Coverage of the 2D techniques in 3D",
  "",
  `Written by \`scripts/practice3d/coverage.mts\` on ${new Date().toLocaleDateString("en-CA")}${teacherValues.size ? `, with ${listText([...teacherValues].flatMap(([id, values]) => Object.entries(values).map(([slot, value]) => `\`--entry ${id}.${slot}=${value}\``)))}` : ""}. It reads the 2D techniques and experiments, the 3D catalogue, the shipped 3D experiments and the 3D model registry, and changes nothing.`,
  "",
  "## How to read it",
  "",
  "- A **step type** is one of the eleven interaction types a step can have. The 3D player can perform a type when its step card offers a control for it. A type is **shown in 3D** when some step of a 3D technique, a 3D practice, a shipped 3D experiment or Pack 1 has it.",
  "- A **step kind** is finer: the type, the verb, the operation the step names (`benchOperation=stir`, `titrationOperation=deliver`) and any extra key it carries (`+volume`, `+fractionHandling`). Written `type verb operation +key`. A step kind no 3D content has is one the 3D bench has never shown, even where the player could press through it.",
  "- **Experiments** are the shipped 2D experiments in `public/labs/`. One is **unlocked** when every technique it uses is a Studio part and its own steps are ones the player can perform.",
  "- A unit of **work** is one model to make, one model ability to add, one step kind to add, or one technique to make into a part. A technique that already plays in 3D needs only the last.",
  "",
  "## What 3D covers now",
  "",
  `- ${plural(listed.length, "technique")} are listed in the 2D catalogue. ${byStatus("part").length} of them are Studio parts: ${listText(byStatus("part").map((entry) => entry.title))}.`,
  `- ${byStatus("plays").length} more play in 3D but are not parts: ${listText(byStatus("plays").map((entry) => `${entry.title} (as ${entry.how})`))}.`,
  `- The other ${byStatus("none").length} do not play in 3D.`,
  ...unlisted.map((technique) => `- \`public/techniques/\` also holds ${titled(technique.id)}, which the catalogue does not list; ${plural(labsUsing(technique.id).length, "experiment uses", "experiments use")} it. It is left out below.`),
  `- ${plural(labs.length, "experiment")} are shipped in 2D and ${shippedIn3D.size} in 3D; ${plural(labs.filter((lab) => shippedIn3D.has(lab.id)).length, "of the 3D ones is", "of the 3D ones are")} a 2D one remade (${listText(labs.filter((lab) => shippedIn3D.has(lab.id)).map((lab) => lab.title))}), so ${plural(open.length, "experiment")} remain.`,
  "",
  "## The eleven step types",
  "",
);
for (const type of interactionOperationTypes) {
  const users = coverage.filter((entry) => entry.types.has(type));
  const steps = users.reduce((sum, entry) => sum + (entry.types.get(type) ?? 0), 0);
  const control = playerControl(type);
  const shown = provenTypes.has(type) ? "shown in 3D" : "never shown in 3D";
  say(`- \`${type}\` (${TYPE_WORDS[type]}): ${plural(steps, "step")} in ${plural(users.length, "technique")}. ${control ? `The player performs it with ${control}; ${shown}.` : `**The player has no control for it**; ${shown}.`}`);
}

const weighing = alone.get("weighing") ?? "";
say(
  "",
  "## Weighing played alone",
  "",
  weighing.startsWith("plays:")
    ? `The core accepts Weighing set up alone${teacherValues.has("weighing") ? " (with the `--entry` value for the setting that has no default)" : ""}, and the automatic player completes it: ${weighing.slice(6)}. It is not refused.`
    : `Weighing set up alone does not complete. ${weighing.replace(/^[a-z]+:/, "")}.`,
  "",
  "## Each technique played alone",
  "",
  "Set up as the 3D technique page sets it up (authored defaults, and any `--entry` value), then played by the automatic player the checks use.",
  "",
);
const aloneGroup = (heading: string, prefix: string, joiner: string) => {
  const found = aloneAs(prefix);
  say(`- ${heading}:${found.length ? "" : " none."}`, ...found.map(({ id, detail }) => `   - ${titled(id)}${joiner}${detail}.`));
};
aloneGroup("Plays to the end", "plays", ", ");
aloneGroup("Needs a teacher value that has no default", "values", ": ");
aloneGroup("Stops", "stops", ", ");
aloneGroup("Refused by the core", "refused", ": ");
say(
  `- Played only inside its experiment, as the 2D core requires: ${plural(aloneAs("host").length, "technique")}.`,
  "",
  "## Candidate packs, ranked",
  "",
  "Ranked by experiments unlocked per unit of work, each pack counted after the ones above it, so models and step kinds an earlier pack makes are not counted again. Where two packs unlock the same share, the one covering more techniques per unit goes first. A pack that only prepares the way shows no experiment; the pack that completes one names it.",
  "",
  ...(unlockedNow.length ? [
    `${plural(unlockedNow.length, "experiment is", "experiments are")} unlocked already, so no pack is credited with ${unlockedNow.length === 1 ? "it" : "them"}:`,
    ...unlockedNow.map((lab) => `- ${lab.title} (\`${lab.id}\`).${EXPERIMENT_NOTES[lab.id] ? ` ${EXPERIMENT_NOTES[lab.id]}` : ""}`),
    "",
  ] : []),
);
ranked.forEach(({ pack, work, alone: own, unlocks, closer }, index) => {
  const members = pack.techniques.map((id) => byId.get(id)!);
  const noControl = work.kinds.filter((key) => !playerControl(typeOfKey.get(key) as ActionInteractionType));
  say(
    `${index + 1}. **${pack.title}** (\`${pack.id}\`): unlocks ${plural(unlocks.length, "experiment")}${unlocks.length ? ` (${listText(unlocks.map((lab) => lab.title))})` : ""} for ${plural(work.total, "unit")} of work${own.total !== work.total ? ` (${own.total} if it went first)` : ""}.`,
    `   - Techniques: ${listText(members.map((entry) => `${entry.title}${entry.status === "plays" ? " (plays in 3D)" : ""}${entry.cardOnly ? " (step card only)" : ""}`))}.`,
    `   - Models to make: ${work.models.length ? `${work.models.length}, ${kindList(work.models)}` : "none"}. Model abilities to add: ${work.abilities.length ? listText(work.abilities) : "none"}.`,
    `   - Step kinds to add: ${work.kinds.length ? `${work.kinds.length}, ${code(work.kinds)}` : "none"}.${noControl.length ? ` Of these the player has no control at all for ${code(noControl)}.` : ""}`,
    `   - Parts to write: ${work.parts}.${closer.length ? ` Brings closer without completing: ${closer.join("; ")}.` : ""}`,
    ...(pack.note ? [`   - Note: ${pack.note}`] : []),
  );
});
const never = open.filter((lab) => !unlocked.has(lab.id));
say(
  "",
  `With every pack done, ${plural(unlocked.size, "experiment")} of the ${open.length} not yet in 3D would be unlocked${never.length ? `; not ${listText(never.map((lab) => lab.title))}` : ""}.`,
  "",
  "## How many techniques are distinct",
  "",
);
const cardOnly = coverage.filter((entry) => entry.cardOnly);
const joined = families.filter((family) => family.length > 1);
say(
  `- ${plural(cardOnly.length, "technique has", "techniques have")} only step-card steps (records and calculations, no bench item named): ${listText(cardOnly.map((entry) => entry.title))}.`,
  `- Of the other ${coverage.length - cardOnly.length}, techniques sharing at least ${ALIKE * 100} per cent of the atoms they use together are taken as named-experiment variants of one technique. ${plural(joined.length, "group forms", "groups form")}:`,
  ...joined.map((family) => `   - ${listText(family.map((entry) => entry.title))}.`),
  `- That leaves ${families.length} distinct bench techniques, by this measure, and the step-card ones.`,
  "",
  "## The experiments",
  "",
);
for (const lab of labs) {
  const own = lab.actions ?? [];
  const extra = ownKinds(lab);
  say(`- **${lab.title}** (\`${lab.id}\`)${shippedIn3D.has(lab.id) ? ", already shipped in 3D" : ""}: uses ${listText(labTechniques(lab).map((id) => `${byId.get(id)?.title ?? id}${byId.get(id)?.status === "part" ? " (part)" : ""}`))}${own.length ? `; ${plural(own.length, "step")} of its own${extra.length ? `, with step kinds 3D has not shown: ${code(extra)}` : ", all of kinds 3D has shown"}` : ""}.`);
}

say("", "## Each technique", "");
for (const entry of coverage) {
  const near = closest(entry);
  const modelledRoles = entry.roles.filter((role) => role.kinds.length > 0 && role.kinds.every((definitionId) => equipment3dEntry(definitionId)));
  say(
    `### ${entry.title} (\`${entry.id}\`)`,
    "",
    `- In 3D: ${entry.status === "none" ? "not yet" : `yes, as ${entry.how}`}. Used by ${entry.labs.length ? listText(entry.labs.map((id) => titleOf.get(id) ?? id)) : "no shipped experiment"}.`,
    `- ${plural(entry.steps, "step")}: ${listText([...entry.types].map(([type, count]) => `${count} \`${type}\`${playerControl(type) ? "" : " (no control in the 3D player)"}`))}.${entry.cardOnly ? " All are step-card steps." : ""}`,
    `- Step kinds 3D has not shown: ${entry.newKinds.length ? code(entry.newKinds) : "none"}.`,
    `- Equipment: ${plural(entry.kinds.length, "kind")}. ${entry.noModel.length
      ? `No 3D model for ${kindList(entry.noModel)}${entry.noModel.some((id) => !entry.named.has(id)) ? ` (on the bench but named by no step: ${kindList(entry.noModel.filter((id) => !entry.named.has(id)))})` : ""}.`
      : entry.kinds.length ? "Every kind has a 3D model." : ""}${entry.unmet.length ? ` Models that cannot yet do what a step needs: ${listText(entry.unmet)}.` : ""}`.trimEnd(),
    `- Atoms: ${entry.atoms.length}, of which ${entry.atoms.filter((atom) => partAtoms.has(atom)).length} a 3D part already uses. Roles: ${entry.roles.length}, of which ${entry.roles.filter((role) => partRoles.has(role.id)).length} a 3D part already uses and ${modelledRoles.length} have a model for every kind they allow.`,
    ...(near ? [`- Most like ${near.other.title}: they share ${near.shared} of the ${near.together} atoms they use together.`] : []),
    "",
  );
}

const report = `${lines.join("\n").trimEnd()}\n`;
console.log(report);
if (out) await writeFile(out, report, "utf8");
