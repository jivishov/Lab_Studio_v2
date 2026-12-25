import { describe, expect, it } from "vitest";
import { resolveActionInteraction } from "../../domain/interactions";
import type { ContentState, RuntimeState } from "../../domain/types";
import { checkExperiment, FINDING_KINDS, formatVerdict } from "../check/checkExperiment";
import { checkPart, STAND_IN_ANSWER, standInAnswers } from "../check/checkPart";
import { isDeclaredChange, KNOWN_GAPS, knownGap, ledgerChanges, ledgerOf } from "../check/conservation";
import { buildShippedExperiment, judgeExperiments, judgeParts, report, type JudgedSubject } from "../check/shipped";
import { hasAbility } from "../equipment3d/modelAbilities";
import { loadCatalogue, resolvePart } from "../experiment/catalogue";
import { resolveDocumentParts } from "../experiment/compose";
import type { ExperimentDocument } from "../experiment/document";
import { kindNoun } from "../experiment/specialise";
import type { Lab3DSummary } from "../labs3dSetup";
import { modelAnswers } from "./support/modelAnswers";
import { readPublic } from "./support/publicFiles";

/**
 * The acceptance checks of stage S03 (composable 3D plan, 2026-11-10) on the shipped content: what
 * `npm run c3d:check` and `npm run c3d:check -- --parts` print. Every finding today's content raises is listed
 * below by subject, severity, kind and step, with the stage that removes it. A new finding, or one of these
 * going away, fails the test: change this list only with the change that causes it. Since S05 the parts are the
 * parts library's, each judged from its own defaults and with every kind each job allows.
 */

const listed = (subject: JudgedSubject): string[] =>
  subject.verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? "-"}`);

// The chromatography parts' "Fill the capillary": the dye vial is written as a "mixture", which the runtime's
// transfer copies whole instead of sharing out, so the vial's 1 mg of dye appears again in the capillary. Its
// "Spot 1 to 3": the runtime's spot takes 0.005 mL from the capillary and records no amount on the paper. Both are
// the runtime's own known gaps since M14 of the fidelity review of S00-S20 (2026-11-27, `KNOWN_GAPS`), so they stay
// warnings that say why; any other material that appears or vanishes is an error. The fix is in the shared runtime.
const chromatographyMaterial = (instanceId: string) => [
  `warning appears ${instanceId}--load-capillary-node`,
  `warning vanishes ${instanceId}--spot-1-node`,
  `warning vanishes ${instanceId}--spot-2-node`,
  `warning vanishes ${instanceId}--spot-3-node`,
];

// The experiments the growth plan ships (S21, 2026-12-14), saved during S19. Their only findings are branches the
// automatic player did not take (a trial restarted, a tip refilled), which it cannot check by playing straight through:
// these are pinned by kind and number, and any other kind, or a different number, fails the test.
const unchecked = (count: number) => Array.from({ length: count }, () => "warning unchecked-path");

const EXPERIMENTS: Record<string, { line: string; findings: string[] }> = {
  "intro-filtration-demo": {
    line: "ok   Precipitate and Filter Calcium Carbonate (intro-filtration-demo): completes in 33 steps",
    findings: [],
  },
  "hard-water-demo": {
    line: "ok   Determine Water Hardness (hard-water-demo): completes in 59 steps",
    findings: [],
  },
  "paper-chromatography": {
    line: "ok   Paper Chromatography (paper-chromatography): completes in 81 steps; 8 warnings",
    findings: [...chromatographyMaterial("trial-water"), ...chromatographyMaterial("trial-propanol")],
  },
  // Built in the Studio at stage S12 and shipped on Emil's yes (decision C5); its filtration part is hard water's.
  // Its closing step puts the barium waste away (M12 of the fidelity review of S00-S20, 2026-11-27).
  "determine-sulfate-in-water": {
    line: "ok   Determine Sulfate in Water (determine-sulfate-in-water): completes in 60 steps",
    findings: [],
  },
  // S21-titration.
  "acid-base-endpoint-titration": {
    line: "ok   Acid-Base Titration (acid-base-endpoint-titration): completes in 210 steps; 6 warnings",
    findings: unchecked(6),
  },
  "beverage-acidity-titration": {
    line: "ok   How Much Acid Is in Fruit Juice and Soft Drinks? (beverage-acidity-titration): completes in 1548 steps; 38 warnings",
    findings: unchecked(38),
  },
  "hydrogen-peroxide-titration": {
    line: "ok   Determine Hydrogen Peroxide by Redox Titration (hydrogen-peroxide-titration): completes in 1226 steps; 42 warnings",
    findings: unchecked(42),
  },
  "acid-base-titration-curves": {
    line: "ok   Exploring Acid-Base Titration Curves (acid-base-titration-curves): completes in 187 steps; 6 warnings",
    findings: unchecked(6),
  },
  // S21-colour.
  "blue1-calibration": { line: "ok   Blue #1 Calibration (blue1-calibration): completes in 107 steps", findings: [] },
  "crystal-violet-calibration": { line: "ok   Crystal Violet Calibration (crystal-violet-calibration): completes in 66 steps", findings: [] },
  "crystal-violet-standards": { line: "ok   Four Crystal Violet Standards (crystal-violet-standards): completes in 36 steps", findings: [] },
  "crystal-violet-fading": { line: "ok   Crystal Violet Fading (crystal-violet-fading): completes in 108 steps", findings: [] },
  "brass-colorimetry-3d": { line: "ok   Copper in Brass by Colorimetry (brass-colorimetry-3d): completes in 120 steps", findings: [] },
  // S21-inquiry. "appears" and "vanishes" are the shared runtime's known accounting gaps (M14, `KNOWN_GAPS`), as in
  // paper chromatography: a transfer that copies instead of sharing out, and a pour into a holding container that
  // drops the pour's solid. "heavy-bench" is S18's provisional line, a warning that waits for the device measurement.
  "hard-water-analysis-3d": {
    line: "ok   What Makes Hard Water Hard? (hard-water-analysis-3d): completes in 240 steps; 1 warning",
    findings: ["warning appears precipitate-practice--fill-dropping-pipette-node"],
  },
  "bonding-unknown-solids-3d": {
    line: "ok   What's in That Bottle? Bonding in Unknown Solids (bonding-unknown-solids-3d): completes in 117 steps; 14 warnings",
    findings: ["k2", "k3", "k4", "u1", "u2", "u3", "u4"].flatMap((sample) =>
      [`warning vanishes water-${sample}--dispose-node`, `warning vanishes hexanes-${sample}--dispose-node`]),
  },
  // Since the answers of 2026-12-15 the cobalt-chloride stock is the teacher's, poured out of its bottle (Measure Out a
  // Prepared Stock, two steps where Dissolve a Solid took four). It holds no undissolved solid, so the portions no
  // longer carry the known "appears" gap (M14) the solid stock gave each of them.
  "equilibrium-rainbow-display-3d": {
    line: "ok   Equilibrium Rainbow Display (equilibrium-rainbow-display-3d): completes in 85 steps; 1 warning",
    findings: ["warning heavy-bench -"],
  },
  "quick-ache-relief-3d": {
    line: "ok   Separating the Components of Quick Ache Relief (quick-ache-relief-3d): completes in 122 steps; 1 warning",
    findings: ["warning heavy-bench -"],
  },
  // S21-other.
  "heat-carbonate-replicates": { line: "ok   Heat a Carbonate Mixture in Replicate (heat-carbonate-replicates): completes in 74 steps", findings: [] },
  "weigh-dissolve-sodium-carbonate": { line: "ok   Weigh and Dissolve Sodium Carbonate (weigh-dissolve-sodium-carbonate): completes in 15 steps", findings: [] },
  "weigh-make-dilute-sodium-carbonate": { line: "ok   Make and Dilute a Sodium Carbonate Solution (weigh-make-dilute-sodium-carbonate): completes in 33 steps", findings: [] },
  "marble-statue-3d": { line: "ok   How Long Will That Marble Statue Last? (marble-statue-3d): completes in 54 steps", findings: [] },
  "hand-warmer-3d": { line: "ok   Designing an Effective Hand Warmer (hand-warmer-3d): completes in 128 steps", findings: [] },
  // S24-build-1, design batch 1. The limiting reactant's precipitation is hard water's practice half, with its
  // known "appears" gap (M14) at the same step; the vinegar's are the titration part's untaken branches. Since
  // S24-build-2 the limiting reactant's percent yield is marked by Calculate from Earlier Results: one step more.
  "limiting-reactant-calcium-carbonate": {
    line: "ok   Limiting Reactant: Calcium Chloride and Sodium Carbonate (limiting-reactant-calcium-carbonate): completes in 97 steps; 1 warning",
    findings: ["warning appears precipitate--fill-dropping-pipette-node"],
  },
  // Since the fidelity review of 2026-12-14 (F11) the vinegar's grams per 100 mL are marked by Calculate from Earlier
  // Results, as its design's draft has them: one step more.
  "acetic-acid-in-vinegar": {
    line: "ok   Acetic Acid in Vinegar (acetic-acid-in-vinegar): completes in 825 steps; 18 warnings",
    findings: unchecked(18),
  },
  // S24-build-2, design batches 1 and 2. The KHP trials' findings are the titration trial's untaken branches.
  "standardize-naoh-with-khp": {
    line: "ok   Standardize Sodium Hydroxide with KHP (standardize-naoh-with-khp): completes in 634 steps; 18 warnings",
    findings: unchecked(18),
  },
  "molar-volume-of-hydrogen": { line: "ok   Molar Volume of Hydrogen (molar-volume-of-hydrogen): completes in 21 steps", findings: [] },
  // The rainbow display's cobalt parts; the cold trial (G8) added by S24-build-3. Since the answers of 2026-12-15 the
  // stock is the teacher's, poured out of its bottle, as in the rainbow display: two steps fewer, and no "appears"
  // gap (M14) at the portions, since the stock holds no undissolved solid.
  "le-chatelier-cobalt-chloride": {
    line: "ok   Le Chatelier's Principle with Cobalt Chloride (le-chatelier-cobalt-chloride): completes in 21 steps",
    findings: [],
  },
  // S24-build-3, design batch 2, with Heat a Solid to Constant Mass (G6) and Calculate from Earlier Results (G1).
  "percent-water-in-a-hydrate": { line: "ok   Percent Water in a Hydrate (percent-water-in-a-hydrate): completes in 41 steps", findings: [] },
  "heating-sodium-hydrogen-carbonate": {
    line: "ok   Which Equation Describes Heating Sodium Hydrogen Carbonate? (heating-sodium-hydrogen-carbonate): completes in 41 steps",
    findings: [],
  },
  // Emil's answers of 2026-12-24, item 3: design batch 1, with Mix Two Solutions in a Calorimeter (G4) and Calculate
  // from Earlier Results (G1).
  "enthalpy-of-neutralization": { line: "ok   Enthalpy of Neutralization (enthalpy-of-neutralization): completes in 39 steps", findings: [] },
  // Emil, 2026-12-25 (option A of plan/designs/gap-titration-curve-analysis.md): Titration Curve Analysis in 3D. Its
  // findings are the titration curves experiment's: the formal trial's branches the automatic player does not take.
  "titration-curve-analysis-3d": {
    line: "ok   Titration Curve Analysis (titration-curve-analysis-3d): completes in 191 steps; 6 warnings",
    findings: unchecked(6),
  },
};

/** A shipped experiment's findings as listed, shortened to severity and kind where it is pinned by `unchecked`. */
const listedFor = (subject: JudgedSubject, expected: string[]): string[] =>
  expected.length > 0 && expected.every((entry) => entry === "warning unchecked-path")
    ? subject.verdict.findings.map((finding) => `${finding.severity} ${finding.kind}`)
    : listed(subject);

interface ExpectedPart {
  line: string;
  findings: string[];
  /** Whether two copies complete when the part completes alone. */
  twoCopies: boolean;
}

/** A kind that plays a part differently from the part's own kind: its choice, verdict and findings (S15). */
interface OtherKind {
  choice: string;
  status: "ok" | "FAIL";
  result: string;
  findings: string[];
}

/**
 * A generic part as it is (`techniqueId`) and with each listed other kind ("beaker-250ml-1 as beaker-150ml"), one
 * job at a time, from the part's own defaults (S05). A choice listed as a plain string gives the part's own result;
 * one listed with its own result plays differently from the defaults.
 */
const eachKind = (
  status: "ok" | "FAIL", title: string, techniqueId: string, kinds: Array<string | OtherKind>, result: string, findings: string[], twoCopies = true,
): Record<string, ExpectedPart> =>
  Object.fromEntries([undefined, ...kinds].map((kind) => {
    const other = typeof kind === "object" ? kind : undefined;
    const choice = kind === undefined ? "" : `, ${other ? other.choice : kind}`;
    return [`${techniqueId}${choice}`, {
      line: `${(other?.status ?? status) === "ok" ? "ok  " : "FAIL"} ${title} (${techniqueId}${choice}): ${other?.result ?? result}`,
      findings: other?.findings ?? findings,
      twoCopies,
    }];
  }));

// The 10 mL graduated cylinder, made for the 3D player only (S15, 2026-11-16), cannot hold these parts' own 20 mL.
// With 8 mL each part completes with it, as two copies too. The amount is a setting, so the cylinder is offered, and
// in the Studio both parts warn that the amount does not fit it (Transfer Liquid since the fidelity review of
// S00-S20, H3). A kind too small for an amount an item starts with that no setting changes is not offered: the
// parts library's build refuses to offer it (`offersOnlyWhatFits` in `experiment/catalogue.ts`).
const TEN_ML_CYLINDER = "graduated-cylinder-1 as graduated-cylinder-10ml";

// A bottle with a contents name written on its model ("Distilled water") is offered only for the liquid it names
// (`experiment/printedLabels.ts`, 2026-12-25): the 500 mL distilled water bottle is no longer offered where the item
// holds another liquid by default, so it left the pins of the second liquid of Make an Equilibrium Mixture, the liquid
// of Dissolve a Solid for an Equilibrium Mixture, the test liquid of Test a Solid in a Liquid, the reagents of Add a
// Reagent to and Stress an Equilibrium Mixture, and the "Rinse water" wash bottles of Titrate an Acid to an Indicator
// Endpoint and Standardize a Titrant against a Weighed Solid (rinse water is not known to be distilled water).
const PARTS: Record<string, ExpectedPart> = {
  ...eachKind("ok", "Transfer Liquid", "transfer-practice", [
    { choice: TEN_ML_CYLINDER, status: "FAIL", result: "completes in 4 steps; 1 error", findings: ["error overfull -"] },
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    // The 100 mL beaker is made for the 3D player only (S15, 2026-11-16).
    "beaker-250ml-1 as beaker-100ml",
    "beaker-250ml-1 as beaker-150ml",
    // The 125 mL flask is made for the 3D player only too (S15, 2026-11-16).
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 4 steps", []),
  ...eachKind("ok", "Precipitate in Portions and Test for Completeness", "hard-water-precipitation-practice", [
    "reagent-beaker-1 as beaker-100ml",
    "reagent-beaker-1 as beaker-250ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 11 steps", []),
  ...eachKind("ok", "Filter a Precipitate", "filtration-practice", [
    "beaker-250ml-1 as beaker-100ml",
    "beaker-250ml-1 as beaker-150ml",
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "erlenmeyer-flask-250ml-1 as erlenmeyer-flask-125ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 13 steps", []),
  // Alone, its stand-in step notes the filter paper's mass, which the filtration part records in an experiment.
  ...eachKind("ok", "Dry and Weigh a Precipitate", "drying-practice", [
    "erlenmeyer-flask-250ml-1 as beaker-250ml",
    "erlenmeyer-flask-250ml-1 as erlenmeyer-flask-125ml",
    // The waste container the filtrate may go into instead of the sink (S12, 2026-11-15, DECISIONS_FOR_EMIL C4).
    "lab-sink-1 as waste-beaker",
    // Breaks up the solid by its blade's end, which its model marks (S14, Emil 2026-11-16: "Mark its blade end").
    "scoopula-1 as spatula",
  ], "completes in 26 steps", []),
  // Generic since S19 (2026-11-22). "Heat the mixture" gives off water and carbon dioxide as gas and names the
  // residue sodium carbonate: since M14 of the fidelity review of S00-S20 (2026-11-27) the heat step declares that
  // change, so the ledger no longer warns of the solid vanishing and the carbonate appearing.
  ...eachKind("ok", "Heat and Reweigh a Carbonate Mixture", "thermal-decomposition-mass-loss-practice", [
    "working-sample-portion-1 as reagent-bottle",
    "working-sample-portion-1 as sample-bottle",
    "unused-sample-recovery-1 as erlenmeyer-flask-125ml",
    "unused-sample-recovery-1 as erlenmeyer-flask-250ml",
    "heated-product-recovery-1 as erlenmeyer-flask-125ml",
    "heated-product-recovery-1 as erlenmeyer-flask-250ml",
  ], "completes in 36 steps", []),
  // Not generic yet (S05 converts only the hard-water chain): each preset experiments compose, from its own file.
  // Both complete alone and as two copies, each copy with its own readings, since the 3D build gives each copy its
  // own `measurementPrefix` (B3 item 5, decided 2026-11-10). Before that, each stopped at "Calculate each band's Rf"
  // and two copies shared the prefix.
  "paper-chromatography-water-3d": {
    line: "ok   Paper Chromatography (paper-chromatography-water-3d): completes in 31 steps; 4 warnings",
    findings: chromatographyMaterial("part"),
    twoCopies: true,
  },
  "paper-chromatography-propanol-3d": {
    line: "ok   Paper Chromatography (2-propanol) (paper-chromatography-propanol-3d): completes in 33 steps; 4 warnings",
    findings: chromatographyMaterial("part"),
    twoCopies: true,
  },
  // Alone, its stand-in steps note the sample volume and work out the precipitate's mass, which other parts
  // record in an experiment. Its three items each allow one kind.
  ...eachKind("ok", "Calculate from a Precipitate's Mass", "hard-water-calculation-practice", [], "completes in 6 steps", []),
  ...eachKind("ok", "Measure Liquid Volume", "measuring-volume-3d", [
    { choice: TEN_ML_CYLINDER, status: "FAIL", result: "stops after 1 steps; 2 errors",
      findings: ["error stops part--pour-below-line-node", "error overfull -"] },
    "sample-bottle-1 as naoh-bottle",
    "sample-bottle-1 as reagent-bottle",
    "sample-bottle-1 as sample-bottle-1l",
    "sample-bottle-1 as wash-bottle",
    "sample-portion-1 as beaker-100ml",
    "sample-portion-1 as beaker-250ml",
  ], "completes in 5 steps", []),
  // The weighing and solutions pack (S19, 2026-11-22). Make a Solution's swirl dissolves the solid, a change its
  // step declares. Dilute's wash bottle allows no bottle too small for its 500 mL of water. Since C19 (2026-11-22) a
  // volumetric flask is a liquid source, so Dilute's stock may be one; Dissolve a Solid's stir dissolves the solid.
  ...eachKind("ok", "Weigh a Solid", "weighing-practice", [
    "reagent-bottle-1 as sample-bottle",
    "reagent-bottle-1 as small-vial",
    "spatula-1 as scoopula",
  ], "completes in 6 steps", []),
  ...eachKind("ok", "Make a Solution", "making-solution-practice", [
    "wash-bottle-1 as distilled-water-bottle",
    "water-beaker-1 as beaker-100ml",
    "water-beaker-1 as beaker-250ml",
  ], "completes in 14 steps", []),
  ...eachKind("ok", "Dilute a Stock Solution", "dilution-practice", [
    "stock-bottle-1 as naoh-bottle",
    "stock-bottle-1 as reagent-bottle",
    "stock-bottle-1 as sample-bottle-1l",
    "stock-bottle-1 as volumetric-flask",
    "stock-bottle-1 as wash-bottle",
    "stock-beaker-1 as beaker-100ml",
    "stock-beaker-1 as beaker-250ml",
    "wash-bottle-1 as distilled-water-bottle",
    "wash-bottle-1 as distilled-water-bottle-2l",
    "wash-bottle-1 as sample-bottle-1l",
    "water-beaker-1 as beaker-100ml",
    "water-beaker-1 as beaker-250ml",
  ], "completes in 12 steps", []),
  ...eachKind("ok", "Dissolve a Solid", "dissolving-practice", [
    "water-bottle-1 as distilled-water-bottle-2l",
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as reagent-bottle",
    "water-bottle-1 as sample-bottle",
    "water-bottle-1 as sample-bottle-1l",
    "water-bottle-1 as volumetric-flask",
    "water-bottle-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 9 steps", []),
  // The colour and absorbance pack (S19, 2026-11-22): one standard of a dilution series, in a test tube. Its
  // cylinder may be any of the three, its stock may come in any liquid source but the two labelled bottles.
  ...eachKind("ok", "Mix a Dilution from Measured Volumes", "measured-dilution-practice", [
    "graduated-cylinder-1 as graduated-cylinder",
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "stock-bottle-1 as naoh-bottle",
    "stock-bottle-1 as reagent-bottle",
    "stock-bottle-1 as sample-bottle-1l",
    "stock-bottle-1 as volumetric-flask",
    "stock-bottle-1 as wash-bottle",
    "wash-bottle-1 as distilled-water-bottle",
    "wash-bottle-1 as distilled-water-bottle-2l",
    "wash-bottle-1 as sample-bottle-1l",
  ], "completes in 9 steps", []),
  // The brass pack (S19 pack 8, 2026-11-26): the same dilution worked out in mol/L, a measured portion poured into a
  // tube without water, and a solution rinsed whole into a volumetric flask. The flask, funnel, pipette and stopper of
  // the rinse have one kind each; the solution may come in any beaker or flask that pours.
  ...eachKind("ok", "Mix a Dilution from Measured Volumes (mol/L)", "measured-dilution-molar-practice", [
    "graduated-cylinder-1 as graduated-cylinder",
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "stock-bottle-1 as naoh-bottle",
    "stock-bottle-1 as reagent-bottle",
    "stock-bottle-1 as sample-bottle-1l",
    "stock-bottle-1 as volumetric-flask",
    "stock-bottle-1 as wash-bottle",
    "wash-bottle-1 as distilled-water-bottle",
    "wash-bottle-1 as distilled-water-bottle-2l",
    "wash-bottle-1 as sample-bottle-1l",
  ], "completes in 9 steps", []),
  ...eachKind("ok", "Pour a Measured Portion into a Test Tube", "measured-portion-practice", [
    "graduated-cylinder-1 as graduated-cylinder",
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "stock-bottle-1 as naoh-bottle",
    "stock-bottle-1 as reagent-bottle",
    "stock-bottle-1 as sample-bottle-1l",
    "stock-bottle-1 as volumetric-flask",
    "stock-bottle-1 as wash-bottle",
  ], "completes in 4 steps", []),
  ...eachKind("ok", "Rinse a Solution into a Volumetric Flask", "quantitative-transfer-practice", [
    "beaker-250ml-1 as beaker-100ml",
    "beaker-250ml-1 as beaker-150ml",
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "wash-bottle-1 as distilled-water-bottle",
    "water-beaker-1 as beaker-100ml",
    "water-beaker-1 as beaker-250ml",
  ], "completes in 12 steps", []),
  // Dissolve a Solid with brass and nitric acid: the acid's bottle may be any but the two printed with water or
  // 2-propanol, and about 6 mL fits the 10 mL cylinder too.
  ...eachKind("ok", "Dissolve a Metal in Acid", "dissolving-in-acid-practice", [
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as sample-bottle",
    "water-bottle-1 as sample-bottle-1l",
    "water-bottle-1 as volumetric-flask",
    "water-bottle-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "graduated-cylinder-1 as graduated-cylinder-10ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 9 steps", []),
  // The spectrophotometer zeroed on its blank, and one sample's absorbance read (the absorbance pack, 2026-11-22). Each
  // job has one kind: the reading pours from a test tube, which a bottle, standing on the bench, cannot stand in for.
  ...eachKind("ok", "Blank the Spectrophotometer", "photometer-blank-practice", [], "completes in 5 steps", []),
  ...eachKind("ok", "Read a Sample's Absorbance", "photometer-reading-practice", [], "completes in 10 steps", []),
  // The same reading in percent transmittance, Blue #1's (2026-11-23, C22): its jobs have one kind each too.
  ...eachKind("ok", "Read a Sample's Percent Transmittance", "photometer-transmittance-practice", [], "completes in 10 steps", []),
  // The crystal violet fading started, and one reading at a set time (the absorbance pack, 2026-11-22). The two
  // solutions may come in any liquid source but the two labelled bottles, and each cylinder may be any of the three.
  ...eachKind("ok", "Start a Timed Reaction", "timed-reaction-practice", [
    "first-solution-bottle-1 as naoh-bottle",
    "first-solution-bottle-1 as reagent-bottle",
    "first-solution-bottle-1 as sample-bottle-1l",
    "first-solution-bottle-1 as volumetric-flask",
    "first-solution-bottle-1 as wash-bottle",
    "second-solution-bottle-1 as naoh-bottle",
    "second-solution-bottle-1 as sample-bottle",
    "second-solution-bottle-1 as sample-bottle-1l",
    "second-solution-bottle-1 as volumetric-flask",
    "second-solution-bottle-1 as wash-bottle",
    "first-cylinder-1 as graduated-cylinder",
    "first-cylinder-1 as graduated-cylinder-25ml",
    "second-cylinder-1 as graduated-cylinder",
    "second-cylinder-1 as graduated-cylinder-25ml",
  ], "completes in 12 steps", []),
  ...eachKind("ok", "Read Absorbance at a Set Time", "timed-reading-practice", [], "completes in 9 steps", []),
  // The titration pack (S19, 2026-11-23): Prepare a Burette has no practice version, so it is judged as its composable part.
  ...eachKind("ok", "Prepare a Burette", "burette-preparation-3d", [
    "titration-flask-1 as erlenmeyer-flask-125ml",
    "titrant-bottle-1 as naoh-bottle",
  ], "completes in 7 steps", []),
  // In this and the titration parts below, the bottles of acid, standard and sample may be any bottle but the two
  // printed "Distilled water" and "2-Propanol", which would name what they do not hold (the fidelity review of
  // S00-S20, after H3). The wash bottle may still be the distilled-water bottle: it holds water.
  // Standardize the Permanganate (2026-11-24): the automatic player adds titrant in large portions, then small ones, so
  // one trial takes 136 steps. It never sees bubbles in the tip and never rejects a trial, so the tip check's and the
  // decision's other ways and the rejected trial's four steps go unchecked here; the hydrogen peroxide experiment's
  // test plays them.
  ...eachKind("ok", "Standardize the Permanganate", "permanganate-standardization-3d", [
    "titration-flask-1 as erlenmeyer-flask-125ml",
    "titrant-bottle-1 as naoh-bottle",
    ...["naoh-bottle", "sample-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    ...["naoh-bottle", "sample-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `acid-bottle-1 as ${kind}`),
    "graduated-cylinder-1 as graduated-cylinder-10ml",
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 136 steps; 6 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // Titrate a Hydrogen Peroxide Sample (2026-11-24): the same trial with 1 mL of Sample A, which takes 17 mL of the
  // permanganate, after the two steps that stand in for the standardization; the same ways go unchecked.
  ...eachKind("ok", "Titrate a Hydrogen Peroxide Sample", "peroxide-sample-3d", [
    "titration-flask-1 as erlenmeyer-flask-125ml",
    "titrant-bottle-1 as naoh-bottle",
    ...["dropper-bottle", "naoh-bottle", "reagent-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    ...["naoh-bottle", "sample-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `acid-bottle-1 as ${kind}`),
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 170 steps; 6 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // The two averages (2026-11-24): played alone, each trial's result is noted and taken, then averaged. Nothing on the
  // bench is handled, so no job has another kind.
  ...eachKind("ok", "Average the Standardizations", "standardization-mean-3d", [], "completes in 7 steps", []),
  ...eachKind("ok", "Average a Sample's Trials", "sample-mean-3d", [], "completes in 5 steps", []),
  // Titrate an Acid to an Indicator Endpoint (2026-11-24): the acid-base trial, 25 mL of the acid to the first lasting
  // pink with 0.100 M NaOH, then the pH at the endpoint; the same ways go unchecked. Two sizes are too small for the
  // acid-base titration's own amounts. The 100 mL volumetric flask cannot hold the 120 mL of acid the lab starts with,
  // a fixed amount, so it is not offered (the fidelity review of S00-S20, H3). The 10 mL cylinder cannot measure the
  // 25 mL of acid, a setting the teacher can lower, so it is offered and the Studio warns of it.
  ...eachKind("ok", "Titrate an Acid to an Indicator Endpoint", "indicator-titration-3d", [
    "titrant-bottle-1 as naoh-bottle",
    ...["naoh-bottle", "reagent-bottle", "sample-bottle-1l", "unknown-acid-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    "analyte-bottle-1 as wash-bottle",
    { choice: TEN_ML_CYLINDER, status: "FAIL", result: "stops after 7 steps; 2 errors, 2 warnings", findings: [
      "error stops part--measure-aliquot-node",
      "warning unchecked-path part--check-tip-node",
      "warning unchecked-path part--deliver-decide-node",
      "error overfull -",
    ] },
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "indicator-dropper-1 as dropper-bottle",
  ], "completes in 203 steps; 6 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // Titrate an Acid and Record its pH Curve (2026-11-24): the fruit juice titration's trial, 10 mL of the acid with the
  // pH read after each addition, to the first lasting pink and on past it, then the equivalence volume and the
  // concentration; the same ways go unchecked, and so does "continue the curve". Its two written answers are the
  // check's stand-ins. Every bottle the acid can come from holds the lab's 100 mL.
  ...eachKind("ok", "Titrate an Acid and Record its pH Curve", "ph-curve-titration-3d", [
    "titrant-bottle-1 as naoh-bottle",
    ...["naoh-bottle", "reagent-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    "indicator-dropper-1 as dropper-bottle",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 178 steps; 7 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--finish-curve-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // Count Drops to an Indicator Endpoint (2026-11-24): the fruit juice titration's drop-count practice, 5.0 mL of
  // 0.10 M HCl in a test tube and the base dropped in from its bottle, counted to the first pink (about 100 drops);
  // the way that throws a practice out and starts again goes unchecked. Every bottle the acid can come from holds the
  // lab's 50 mL.
  ...eachKind("ok", "Count Drops to an Indicator Endpoint", "drop-count-practice-3d", [
    ...["naoh-bottle", "sample-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    "indicator-dropper-1 as dropper-bottle",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 413 steps; 5 warnings", [
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--retry-dispose-node",
    "warning unchecked-path part--retry-dispose-rinse-node",
    "warning unchecked-path part--retry-dispose-discard-rinse-node",
    "warning unchecked-path part--retry-reset-node",
  ]),
  // Record an Indicator-Free pH Curve (2026-11-24): the titration curves experiment's formal trial, 25 mL of 0.1 M HCl
  // titrated with 0.1 M NaOH and no indicator, the pH read after each addition until the runtime's stability review
  // lets the curve finish; the same ways go unchecked as in the other trials. Its two sizes too small are the
  // acid-base titration's: the 100 mL volumetric flask cannot hold the 125 mL of sample the lab starts with, so it is
  // not offered, and the 10 mL cylinder cannot measure the 25 mL aliquot, which the Studio warns of.
  ...eachKind("ok", "Record an Indicator-Free pH Curve", "formal-ph-curve-3d", [
    "titrant-bottle-1 as naoh-bottle",
    ...["naoh-bottle", "reagent-bottle", "sample-bottle-1l"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    "analyte-bottle-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    { choice: TEN_ML_CYLINDER, status: "FAIL", result: "stops after 7 steps; 2 errors, 2 warnings", findings: [
      "error stops part--measure-aliquot-node",
      "warning unchecked-path part--check-tip-node",
      "warning unchecked-path part--deliver-decide-node",
      "error overfull -",
    ] },
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 176 steps; 6 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // Filter by Suction (S19 pack 5, 2026-11-24): the Büchner funnel on its side-arm flask, the pump switched on before
  // the slurry goes in and the vacuum released before the pump stops. Wetting the paper drains into the side-arm
  // flask, as the gravity filter's drains into its flask (C2); the Büchner itself has no stand-ins, so only the
  // beakers and the wash bottle vary.
  ...eachKind("ok", "Filter by Suction", "vacuum-filtration-practice", [
    "beaker-250ml-1 as beaker-100ml",
    "beaker-250ml-1 as beaker-150ml",
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 14 steps", []),
  // Dry to Constant Mass (S19 pack 5): Dry and Weigh a Precipitate with a second heating and weighing, judged against
  // the first. Two copies, each with its own oven, complete since C62 (each step uses its own oven).
  ...eachKind("ok", "Dry to Constant Mass", "constant-mass-drying-practice", [
    "lab-sink-1 as waste-beaker",
    "scoopula-1 as spatula",
  ], "completes in 36 steps", []),
  // The qualitative tests pack (S19, 2026-11-25): a solid's tests in water, in a liquid, dry and with a reagent,
  // then the equilibrium rainbow's stocks, stresses, heat and pressure trials and colour display. A sample vial may be
  // any bottle but the one labelled water; a bottle too small for what its item starts with is left out.
  ...eachKind("ok", "Test a Solid in Water: Solubility, Conductivity and pH", "water-test-3d", [
    "sample-vial-1 as reagent-bottle",
    "sample-vial-1 as sample-bottle",
    "sample-vial-1 as sample-bottle-1l",
    "spatula-1 as scoopula",
    "test-liquid-1 as naoh-bottle",
    "test-liquid-1 as reagent-bottle",
    "test-liquid-1 as reagent-bottle-1l",
  ], "completes in 6 steps", []),
  ...eachKind("ok", "Test a Solid in a Liquid", "solvent-test-3d", [
    "sample-vial-1 as reagent-bottle",
    "sample-vial-1 as sample-bottle",
    "sample-vial-1 as sample-bottle-1l",
    "spatula-1 as scoopula",
    "test-liquid-1 as naoh-bottle",
    "test-liquid-1 as reagent-bottle-1l",
  ], "completes in 4 steps", []),
  ...eachKind("ok", "Test a Dry Solid: Magnetism and Melting", "dry-test-3d", [
    "sample-vial-1 as reagent-bottle",
    "sample-vial-1 as sample-bottle",
    "sample-vial-1 as sample-bottle-1l",
    "spatula-1 as scoopula",
  ], "completes in 3 steps", []),
  ...eachKind("ok", "Test a Solid with a Reagent", "property-test-3d", [
    "sample-vial-1 as reagent-bottle",
    "sample-vial-1 as sample-bottle",
    "sample-vial-1 as sample-bottle-1l",
    "spatula-1 as scoopula",
  ], "completes in 3 steps", []),
  // The extraction and recovery pack (S19 pack 7, 2026-11-26): the separatory funnel's wash and drains, and a solid
  // recovered by drying the organic layer and evaporating its solvent. Each drained layer takes the components it
  // holds; the evaporated solvent leaves the dissolved solid as the residue, a solid line the ledger is told of.
  ...eachKind("ok", "Separate Two Layers in a Separatory Funnel", "liquid-extraction-practice", [
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "beaker-250ml-1 as graduated-cylinder",
    "beaker-250ml-1 as graduated-cylinder-25ml",
    "beaker-250ml-1 as reagent-bottle",
    "reagent-bottle-1 as beaker-250ml",
    "reagent-bottle-1 as erlenmeyer-flask-250ml",
    "beaker-250ml-2 as erlenmeyer-flask-125ml",
    "beaker-250ml-2 as erlenmeyer-flask-250ml",
    "beaker-250ml-2 as side-arm-filter-flask",
    "erlenmeyer-flask-250ml-1 as beaker-250ml",
    "erlenmeyer-flask-250ml-1 as erlenmeyer-flask-125ml",
    "erlenmeyer-flask-250ml-1 as side-arm-filter-flask",
  ], "completes in 10 steps", []),
  ...eachKind("ok", "Recover a Solid by Evaporating its Solvent", "solvent-recovery-practice", [
    "erlenmeyer-flask-250ml-1 as beaker-250ml",
    "erlenmeyer-flask-250ml-1 as erlenmeyer-flask-125ml",
    "erlenmeyer-flask-250ml-1 as side-arm-filter-flask",
    "reagent-bottle-1 as small-vial",
    "spatula-1 as scoopula",
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "beaker-250ml-1 as side-arm-filter-flask",
    "beaker-250ml-1 as waste-beaker",
  ], "completes in 16 steps", []),
  ...eachKind("ok", "Make an Equilibrium Mixture", "equilibrium-mixture-3d", [
    "first-liquid-1 as distilled-water-bottle-2l",
    "first-liquid-1 as naoh-bottle",
    "first-liquid-1 as reagent-bottle",
    "first-liquid-1 as sample-bottle",
    "first-liquid-1 as sample-bottle-1l",
    "first-liquid-1 as volumetric-flask",
    "first-liquid-1 as wash-bottle",
    "second-liquid-1 as naoh-bottle",
    "second-liquid-1 as reagent-bottle",
    "second-liquid-1 as sample-bottle",
    "second-liquid-1 as sample-bottle-1l",
    "second-liquid-1 as volumetric-flask",
    "second-liquid-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "stock-beaker-1 as beaker-100ml",
    "stock-beaker-1 as beaker-150ml",
    "stock-beaker-1 as erlenmeyer-flask-125ml",
    "stock-beaker-1 as erlenmeyer-flask-250ml",
    // The foam cup calorimeter can be a receiving vessel since the temperature and time pack (S19, 2026-11-26).
    "stock-beaker-1 as foam-cup-calorimeter",
    "stock-beaker-1 as side-arm-filter-flask",
    "stock-beaker-1 as volumetric-flask",
  ], "completes in 5 steps", []),
  ...eachKind("ok", "Dissolve a Solid for an Equilibrium Mixture", "solid-equilibrium-mixture-3d", [
    "first-liquid-1 as naoh-bottle",
    "first-liquid-1 as sample-bottle",
    "first-liquid-1 as sample-bottle-1l",
    "first-liquid-1 as volumetric-flask",
    "first-liquid-1 as wash-bottle",
    "solid-reagent-1 as reagent-bottle",
    "solid-reagent-1 as sample-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "stock-beaker-1 as beaker-100ml",
    "stock-beaker-1 as beaker-150ml",
    "stock-beaker-1 as erlenmeyer-flask-125ml",
    "stock-beaker-1 as erlenmeyer-flask-250ml",
    // The foam cup calorimeter can be a receiving vessel since the temperature and time pack (S19, 2026-11-26).
    "stock-beaker-1 as foam-cup-calorimeter",
    "stock-beaker-1 as side-arm-filter-flask",
    "stock-beaker-1 as volumetric-flask",
  ], "completes in 4 steps", []),
  ...eachKind("ok", "Add a Reagent to an Equilibrium Mixture", "equilibrium-addition-3d", [
    "stress-reagent-1 as naoh-bottle",
    "stress-reagent-1 as reagent-bottle",
    "stress-reagent-1 as small-vial",
  ], "completes in 1 steps", []),
  ...eachKind("ok", "Stress an Equilibrium Mixture", "equilibrium-trial-3d", [
    "stress-reagent-1 as naoh-bottle",
    "stress-reagent-1 as reagent-bottle",
    "stress-reagent-1 as small-vial",
  ], "completes in 2 steps", []),
  // Keep a Portion of an Equilibrium Mixture: the Rainbow's violet, the cobalt stock's own, since its chloride trial
  // uses 12 M hydrochloric acid and turns blue (the fidelity review of S00-S20, M13, 2026-11-27).
  ...eachKind("ok", "Keep a Portion of an Equilibrium Mixture", "equilibrium-portion-3d", [], "completes in 1 steps", []),
  ...eachKind("ok", "Heat an Equilibrium Mixture", "heat-trial-3d", [], "completes in 3 steps", []),
  ...eachKind("ok", "Lower the Pressure on a Gas Equilibrium", "syringe-pressure-3d", [], "completes in 10 steps", []),
  ...eachKind("ok", "Set Out an Equilibrium Colour Display", "colour-display-3d", [], "completes in 7 steps", []),
  // The temperature and time pack (S19 pack 9, 2026-11-26): a gas collected in a syringe, a calorimeter's heat
  // capacity, and a temperature change on dissolving. The water bottle starts with a fixed 250 mL, so the bottles that
  // hold less are not offered, nor the bottle printed "2-Propanol" (the fidelity review of S00-S20, H3). The 100 mL of
  // water each portion measures is a setting: the 10 and 25 mL cylinders are offered, fail at 100 mL, and the Studio
  // warns of them, as of the 10 mL cylinder above (C57, C58).
  ...eachKind("ok", "Collect a Gas in a Syringe", "gas-collection-3d", [
    "acid-bottle-1 as naoh-bottle",
    "acid-bottle-1 as sample-bottle",
    "acid-bottle-1 as sample-bottle-1l",
    "acid-bottle-1 as volumetric-flask",
    "acid-bottle-1 as wash-bottle",
    "weigh-boat-1 as reagent-bottle",
    "weigh-boat-1 as sample-bottle",
    "weigh-boat-1 as small-vial",
  ], "completes in 11 steps", []),
  ...eachKind("ok", "Find a Calorimeter's Heat Capacity", "calorimeter-calibration-3d", [
    { choice: "graduated-cylinder-1 as graduated-cylinder-10ml", status: "FAIL", result: "stops after 0 steps; 2 errors",
      findings: ["error stops part--measure-cool-water-node", "error overfull -"] },
    { choice: "graduated-cylinder-1 as graduated-cylinder-25ml", status: "FAIL", result: "stops after 0 steps; 2 errors",
      findings: ["error stops part--measure-cool-water-node", "error overfull -"] },
    "water-bottle-1 as distilled-water-bottle-2l",
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as reagent-bottle",
    "water-bottle-1 as sample-bottle-1l",
    "water-bottle-1 as wash-bottle",
  ], "completes in 20 steps", []),
  ...eachKind("ok", "Measure a Temperature Change on Dissolving", "temperature-change-practice", [
    { choice: "graduated-cylinder-1 as graduated-cylinder-10ml", status: "FAIL", result: "stops after 3 steps; 2 errors",
      findings: ["error stops part--measure-water-node", "error overfull -"] },
    { choice: "graduated-cylinder-1 as graduated-cylinder-25ml", status: "FAIL", result: "stops after 3 steps; 2 errors",
      findings: ["error stops part--measure-water-node", "error overfull -"] },
    "water-bottle-1 as distilled-water-bottle-2l",
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as reagent-bottle",
    "water-bottle-1 as sample-bottle-1l",
    "water-bottle-1 as wash-bottle",
    "weigh-boat-1 as reagent-bottle",
    "weigh-boat-1 as sample-bottle",
    "weigh-boat-1 as small-vial",
  ], "completes in 17 steps", []),
  // S24-parts-1 (2026-12-14): Calculate from Earlier Results, played alone as a KHP standardization's mean. It has
  // no bench items, so no other kinds.
  ...eachKind("ok", "Calculate from Earlier Results", "result-calculation-practice", [], "completes in 7 steps", []),
  // S24-parts-1 (2026-12-14): Standardize a Titrant against a Weighed Solid, one KHP trial: weighed, dissolved in the
  // flask and titrated to the first lasting pink. The ways a titration trial does not take go unchecked, as in
  // Titrate an Acid to an Indicator Endpoint. The 10 and 25 mL cylinders are left out, since 50 mL of water is measured.
  // The 2 L water bottle of S23-models-1 is offered for the water; the rubbing-alcohol and unknown-acid bottles, whose
  // printed labels are false here, are not (fidelity review 2026-12-14, F5).
  ...eachKind("ok", "Standardize a Titrant against a Weighed Solid", "weighed-standard-titration-3d", [
    "titrant-bottle-1 as naoh-bottle",
    "reagent-bottle-1 as sample-bottle",
    "reagent-bottle-1 as small-vial",
    "spatula-1 as scoopula",
    ...["distilled-water-bottle-2l", "naoh-bottle", "reagent-bottle", "sample-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `water-bottle-1 as ${kind}`),
    "indicator-dropper-1 as dropper-bottle",
  ], "completes in 207 steps; 6 warnings", [
    "warning unchecked-path part--check-tip-node",
    "warning unchecked-path part--deliver-decide-node",
    "warning unchecked-path part--deliver-retry-dispose-node",
    "warning unchecked-path part--deliver-retry-dispose-rinse-node",
    "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
    "warning unchecked-path part--deliver-retry-reset-node",
  ]),
  // S24-parts-1 (2026-12-14): Collect a Gas and Read its Volume, Collect a Gas in a Syringe's run with the last gas
  // volume read from the table in place of the rate; the same bottles and boats, read the same.
  ...eachKind("ok", "Collect a Gas and Read its Volume", "gas-volume-3d", [
    "acid-bottle-1 as naoh-bottle",
    "acid-bottle-1 as sample-bottle",
    "acid-bottle-1 as sample-bottle-1l",
    "acid-bottle-1 as volumetric-flask",
    "acid-bottle-1 as wash-bottle",
    "weigh-boat-1 as reagent-bottle",
    "weigh-boat-1 as sample-bottle",
    "weigh-boat-1 as small-vial",
  ], "completes in 11 steps", []),
  // S24-parts-2 (2026-12-14): Heat a Solid to Constant Mass, Heat and Reweigh a Carbonate Mixture's run for any solid,
  // with no calculation of its own (one step fewer); the same containers, played the same.
  ...eachKind("ok", "Heat a Solid to Constant Mass", "heat-to-constant-mass-practice", [
    "working-sample-portion-1 as reagent-bottle",
    "working-sample-portion-1 as sample-bottle",
    "unused-sample-recovery-1 as erlenmeyer-flask-125ml",
    "unused-sample-recovery-1 as erlenmeyer-flask-250ml",
    "heated-product-recovery-1 as erlenmeyer-flask-125ml",
    "heated-product-recovery-1 as erlenmeyer-flask-250ml",
  ], "completes in 35 steps", []),
  // S24-parts-2 (2026-12-14): Cool an Equilibrium Mixture, Heat an Equilibrium Mixture's trial in an ice-water bath.
  ...eachKind("ok", "Cool an Equilibrium Mixture", "cool-trial-3d", [], "completes in 3 steps", []),
  // The answers of 2026-12-15: Measure Out a Prepared Stock, Dissolve a Solid's measure and pour with no solid, and
  // its offers.
  ...eachKind("ok", "Measure Out a Prepared Stock", "prepared-stock-3d", [
    "stock-bottle-1 as naoh-bottle",
    "stock-bottle-1 as sample-bottle",
    "stock-bottle-1 as sample-bottle-1l",
    "stock-bottle-1 as volumetric-flask",
    "stock-bottle-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "stock-beaker-1 as beaker-100ml",
    "stock-beaker-1 as beaker-150ml",
    "stock-beaker-1 as erlenmeyer-flask-125ml",
    "stock-beaker-1 as erlenmeyer-flask-250ml",
    "stock-beaker-1 as foam-cup-calorimeter",
    "stock-beaker-1 as side-arm-filter-flask",
    "stock-beaker-1 as volumetric-flask",
  ], "completes in 2 steps", []),
  // The answers of 2026-12-24, item 3: Mix Two Solutions in a Calorimeter, Measure a Temperature Change on Dissolving's
  // trial with a second measured solution poured in to react (gap G4). The 10 and 25 mL cylinders are left out, since
  // 50 mL of each solution is measured; each solution's bottle is offered as the water's bottle is, less the bottles
  // printed with another liquid's name.
  ...eachKind("ok", "Mix Two Solutions in a Calorimeter", "solution-mixing-practice",
    ["first-bottle-1", "second-bottle-1"].flatMap((bottle) => ["naoh-bottle", "sample-bottle-1l", "wash-bottle"].map((kind) => `${bottle} as ${kind}`)),
    "completes in 18 steps", []),
  // The answers of 2026-12-24, item 2: Screen a Solution with pH Paper, the pH paper atom (dip a strip, read its
  // colour as a whole pH). Its vessel is offered as each beaker or Erlenmeyer flask that holds the 25 mL portion; the
  // test tube is not offered, since it cannot hold 25 mL.
  ...eachKind("ok", "Screen a Solution with pH Paper", "ph-paper-screen-3d", [
    "screen-beaker-1 as beaker-150ml",
    "screen-beaker-1 as beaker-250ml",
    "screen-beaker-1 as erlenmeyer-flask-125ml",
    "screen-beaker-1 as erlenmeyer-flask-250ml",
  ], "completes in 2 steps", []),
  // The verifiers' S3 and C2 of 2026-12-25: Screen the Titrant with pH Paper, the same steps with the strip read from
  // the model's titrant and the beaker starting with it, offered the same vessels.
  ...eachKind("ok", "Screen the Titrant with pH Paper", "ph-paper-screen-titrant-3d", [
    "screen-beaker-1 as beaker-150ml",
    "screen-beaker-1 as beaker-250ml",
    "screen-beaker-1 as erlenmeyer-flask-125ml",
    "screen-beaker-1 as erlenmeyer-flask-250ml",
  ], "completes in 2 steps", []),
  // Titration Curve Analysis in 3D (2026-12-25): Read the Equivalence Volume off a pH Curve, one record step with no
  // bench item. Played alone it takes Titration Curve Analysis's model answer.
  ...eachKind("ok", "Read the Equivalence Volume off a pH Curve", "equivalence-volume-3d", [], "completes in 1 steps", []),
};

const idOf = (subject: JudgedSubject): string => /\(([^()]+)\)$/.exec(subject.name)![1];

describe("S03 acceptance checks on the shipped 3D content", () => {
  it("judges each shipped experiment as the command prints it, with only the known findings", async () => {
    const subjects = await judgeExperiments(readPublic, modelAnswers);
    expect(subjects.map(idOf)).toEqual(Object.keys(EXPERIMENTS));
    for (const subject of subjects) {
      const expected = EXPERIMENTS[idOf(subject)];
      expect(formatVerdict(subject.name, subject.verdict)[0], subject.name).toBe(expected.line);
      expect(listedFor(subject, expected.findings), subject.name).toEqual(expected.findings);
    }
    const printed = report(subjects);
    expect(printed.failed).toBe(false);
    expect(printed.lines.filter((line) => !line.startsWith(" "))).toEqual(Object.values(EXPERIMENTS).map((entry) => entry.line));
  }, 120_000);

  it("judges each part in the library as the command prints it, with every kind each job allows", async () => {
    const subjects = await judgeParts(readPublic, modelAnswers);
    expect(subjects.map(idOf)).toEqual(Object.keys(PARTS));
    for (const subject of subjects) {
      const expected = PARTS[idOf(subject)];
      expect(formatVerdict(subject.name, subject.verdict)[0], subject.name).toBe(expected.line);
      expect(listed(subject), subject.name).toEqual(expected.findings);
      // A part that completes alone was also played as two copies; they completed with their own results unless listed.
      if (subject.verdict.completes) expect(subject.verdict.twoCopies?.completes, subject.name).toBe(expected.twoCopies);
      // No part borrows a bench or values any more (S05): every one builds from its own defaults.
      expect(listed(subject).some((finding) => finding.includes("no-defaults")), subject.name).toBe(false);
    }
    expect(report(subjects).failed).toBe(true);
  }, 120_000);
});

/**
 * Names a step may give a bench item that are neither its bench label, its contents nor its kind, each true of what
 * it names. Any other name a part brings with it, such as its default reagent, is a name the bench does not have.
 */
const TRUE_NAMES: Record<string, string> = {
  "Approved rinse water": "the wash bottle's water, by its use",
  "Instructor-designated waste container": "the waste beaker, by its use",
  "Hot water bath": "the beaker of hot water the teacher set up",
  "Teacher-approved blank": "the blank cuvette, by its use",
  "Cobalt(II) chloride hexahydrate": "the vial of solid CoCl2·6H2O, by its name",
  "Soda water and methyl red": "what the soda-water mixing beaker holds by then",
};

describe("step texts of the shipped experiments (the fidelity review of 2026-12-14, F1)", () => {
  // A part names its items by its own labels unless the experiment chooses otherwise; a part's default reagent or
  // stock left in place made "Add the 0.10 M HCl" of a trial that adds sodium hydroxide. Each item a step names must
  // be the bench item's label or inside it, what that item holds, a name of its kind, a material the experiment
  // chose for the part, or one of `TRUE_NAMES`.
  it("name only what is on the experiment's bench", async () => {
    const catalogue = await loadCatalogue(readPublic);
    const summaries = (await readPublic("labs-3d", "index.json")) as Lab3DSummary[];
    const wrong: string[] = [];
    for (const { id } of summaries) {
      const document = (await readPublic("labs-3d/documents", `${id}.json`)) as ExperimentDocument;
      const bench = new Map(document.bench.map((entry) => [entry.id, entry]));
      const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(catalogue, part, choices));
      expect([...refusals.values()], id).toEqual([]);
      for (const part of document.parts) {
        const technique = techniques.get(part.instanceId)!;
        const text = technique.process.nodes.map((node) => `${node.title}\n${node.description}`).join("\n").toLowerCase();
        const chosen = new Set(Object.values(part.materials ?? {}).map((material) => String((material as { label?: unknown }).label ?? "").toLowerCase()));
        for (const item of technique.initialState?.equipment ?? []) {
          const onBench = bench.get(part.items[item.id]);
          const name = item.label.trim().toLowerCase();
          if (!onBench || !name || !text.includes(name)) continue;
          const named = onBench.label.toLowerCase().includes(name)
            || name === onBench.contents.label.trim().toLowerCase()
            || new RegExp(`\\b${kindNoun(onBench.definitionId)}\\b`).test(name)
            || chosen.has(name)
            || TRUE_NAMES[item.label] !== undefined;
          if (!named) wrong.push(`${id}, ${part.instanceId}: "${item.label}" names ${onBench.label}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

describe("S03 checks on made-up cases", () => {
  const contents = (fields: Partial<ContentState>): ContentState =>
    ({ kind: "empty", label: "", solutes: [], contamination: [], wetState: "dry", visualState: "", ...fields }) as ContentState;
  const stateOf = (...items: Array<[string, ContentState]>): RuntimeState =>
    ({ equipmentInstances: items.map(([id, held]) => ({ id, definitionId: "beaker-250ml", label: id, location: "workbench", contents: held })) }) as unknown as RuntimeState;

  it("counts a precipitate once, a waste container by its packets, and reports material from nowhere", () => {
    const precipitate = { substance: "Calcium carbonate", massG: 0.0075, rinsed: false, dryness: "wet" as const };
    const before = ledgerOf(stateOf(
      ["beaker", contents({ kind: "mixture", volumeMl: 54, precipitate, solutes: [{ id: "calcium-carbonate", label: "Calcium carbonate", amount: 0.0075, unit: "g" }] })],
      ["waste", contents({ kind: "mixture", volumeMl: 10, wasteContents: [contents({ kind: "liquid", volumeMl: 10 })] })],
    ));
    expect(before.get("liquid")?.total).toBe(64);
    expect(before.get("precipitate:Calcium carbonate")?.total).toBe(0.0075);
    expect(before.has("dissolved:calcium-carbonate:g")).toBe(false);

    const after = ledgerOf(stateOf(
      ["beaker", contents({ kind: "mixture", volumeMl: 54, precipitate: { ...precipitate, massG: 0.01 } })],
      ["waste", contents({ kind: "mixture", volumeMl: 10, wasteContents: [contents({ kind: "liquid", volumeMl: 10 })] })],
    ));
    const [change] = ledgerChanges(before, after);
    expect(change).toMatchObject({ key: "precipitate:Calcium carbonate", gainedBy: ["beaker"], lostBy: [] });
    expect(change.amount).toBeCloseTo(0.0025, 9);
    expect(isDeclaredChange({ verb: "precipitate", parameters: {} } as never, change)).toBe(true);
    expect(isDeclaredChange({ verb: "transfer", parameters: {} } as never, change)).toBe(false);
  });

  it("lets a dissolve step turn a solid into a solution, its substance still counted (S19)", () => {
    const solute = { id: "sodium-carbonate", label: "Sodium carbonate", amount: 1.06, unit: "g" as const };
    const before = ledgerOf(stateOf(["flask", contents({ kind: "mixture", volumeMl: 50, massG: 1.06, solutes: [solute] })]));
    const after = ledgerOf(stateOf(["flask", contents({ kind: "solution", volumeMl: 50, solutes: [solute] })]));
    const [change, ...others] = ledgerChanges(before, after);
    expect(others).toEqual([]);
    expect(change).toMatchObject({ key: "solid", amount: -1.06, lostBy: ["flask"], gainedBy: [] });
    expect(isDeclaredChange({ verb: "dissolve", parameters: {} } as never, change)).toBe(true);
    expect(isDeclaredChange({ verb: "transfer", parameters: {} } as never, change)).toBe(false);
    // Liquid lost at a dissolve step is still reported.
    expect(isDeclaredChange({ verb: "dissolve", parameters: {} } as never, { ...change, key: "liquid", unit: "mL" })).toBe(false);
  });

  it("lets a heat step that sets a residue lose the gas and name the carbonate (M14)", () => {
    const before = ledgerOf(stateOf(["crucible", contents({ kind: "solid", massG: 2 })]));
    const after = ledgerOf(stateOf(["crucible", contents({ kind: "solid", massG: 1.557,
      solutes: [{ id: "sodium-carbonate", label: "Sodium carbonate", amount: 1.557, unit: "g" }] })]));
    const changes = ledgerChanges(before, after);
    expect(changes.map((change) => [change.key, Math.sign(change.amount)])).toEqual([["solid", -1], ["dissolved:sodium-carbonate:g", 1]]);
    const heat = { verb: "observe", parameters: { benchOperation: "heat-crucible", residueMassG: 1.557 } } as never;
    expect(changes.every((change) => isDeclaredChange(heat, change))).toBe(true);
    // A heating that sets no residue declares nothing: its mass must not change.
    const again = { verb: "observe", parameters: { benchOperation: "heat-crucible" } } as never;
    expect(changes.some((change) => isDeclaredChange(again, change))).toBe(false);
  });

  it("names the runtime's known gaps narrowly, so any other leak is an error (M14)", () => {
    const transfer = (parameters: Record<string, unknown>) => ({ verb: "transfer", parameters: { sourceInstanceId: "vial", targetInstanceId: "tube", ...parameters } }) as never;
    const dye = { id: "dye", label: "Dye", amount: 1, unit: "mg" as const };
    // A transfer that copies the source's 1 mg into the receiver, the source keeping it: copied whole.
    const before = ledgerOf(stateOf(["vial", contents({ kind: "mixture", volumeMl: 5, solutes: [dye] })], ["tube", contents({})]));
    const copied = ledgerOf(stateOf(["vial", contents({ kind: "mixture", volumeMl: 4.99, solutes: [dye] })],
      ["tube", contents({ kind: "mixture", volumeMl: 0.01, solutes: [dye] })]));
    const [copy] = ledgerChanges(before, copied);
    expect(copy).toMatchObject({ key: "dissolved:dye:mg", amount: 1, lostBy: [], gainedBy: ["tube"] });
    expect(knownGap(transfer({}), copy, before)).toBe(KNOWN_GAPS["copied-whole"]);
    // More than the source held, a receiver the action does not name, or another verb is not that gap.
    expect(knownGap(transfer({}), { ...copy, amount: 2 }, before)).toBeUndefined();
    expect(knownGap(transfer({ targetInstanceId: "flask" }), copy, before)).toBeUndefined();
    expect(knownGap({ verb: "dissolve", parameters: { sourceInstanceId: "vial", targetInstanceId: "tube" } } as never, copy, before)).toBeUndefined();
    expect(knownGap(undefined, copy, before)).toBeUndefined();

    // A spot's liquid that leaves the capillary and reaches nothing.
    const capillary = ledgerOf(stateOf(["capillary", contents({ kind: "mixture", volumeMl: 0.01 })], ["paper", contents({})]));
    const spotted = ledgerOf(stateOf(["capillary", contents({ kind: "mixture", volumeMl: 0.005 })], ["paper", contents({})]));
    const [spot] = ledgerChanges(capillary, spotted);
    const spotAction = { verb: "spotSample", parameters: { sourceInstanceId: "capillary", targetInstanceId: "paper" } } as never;
    expect(knownGap(spotAction, spot, capillary)).toBe(KNOWN_GAPS["spot-unrecorded"]);
    expect(knownGap(spotAction, { ...spot, amount: 0.005, lostBy: [], gainedBy: ["capillary"] }, capillary)).toBeUndefined();

    // A pour's 0.1 g of solid that a waste beaker already holding something drops.
    const pour = ledgerOf(stateOf(["tube", contents({ kind: "mixture", volumeMl: 5, massG: 0.1 })],
      ["waste", contents({ kind: "mixture", volumeMl: 5, massG: 0.1 })]));
    const poured = ledgerOf(stateOf(["tube", contents({})], ["waste", contents({ kind: "mixture", volumeMl: 10, massG: 0.1 })]));
    const dropped = ledgerChanges(pour, poured).find((change) => change.key === "solid")!;
    expect(dropped).toMatchObject({ amount: -0.1, lostBy: ["tube"], gainedBy: [] });
    const dispose = { verb: "transfer", parameters: { sourceInstanceId: "tube", targetInstanceId: "waste" } } as never;
    expect(knownGap(dispose, dropped, pour)).toBe(KNOWN_GAPS["waste-drops-solid"]);
    // Into an empty receiver the same loss is no known gap.
    const intoEmpty = ledgerOf(stateOf(["tube", contents({ kind: "mixture", volumeMl: 5, massG: 0.1 })], ["waste", contents({})]));
    expect(knownGap(dispose, dropped, intoEmpty)).toBeUndefined();
    // Every gap's sentence says it is the runtime's, not the step's.
    expect(Object.values(KNOWN_GAPS).every((gap) => gap.explanation.includes("known gap in the shared runtime's accounting"))).toBe(true);
  });

  it("reports a placeholder left in a step's text and a branch the player did not take", async () => {
    const result = await buildShippedExperiment(readPublic, "intro-filtration-demo");
    if (!result.ok) throw new Error(result.diagnostics[0]?.message);
    const lab = structuredClone(result.built.lab);
    const [first, second, , fourth] = lab.process.nodes;
    first.title = "Measure {{config.sampleVolumeMl}} mL";
    lab.process.edges.push({ ...lab.process.edges.find((edge) => edge.from === second.id)!, to: fourth.id });
    const verdict = checkExperiment({ lab, parts: result.built.parts }, {});
    expect(verdict.findings.filter((finding) => finding.kind === "placeholder").map((finding) => finding.nodeId)).toEqual([first.id]);
    expect(verdict.findings.filter((finding) => finding.kind === "unchecked-path" && finding.nodeId === second.id)).toHaveLength(1);
  }, 60_000);

  it("says which step a model cannot show, naming the item and what its model lacks (S14)", async () => {
    const result = await buildShippedExperiment(readPublic, "intro-filtration-demo");
    if (!result.ok) throw new Error(result.diagnostics[0]?.message);
    const lab = structuredClone(result.built.lab);
    const rinse = lab.actions.find((action) => resolveActionInteraction(action)?.type === "rinseTarget")!;
    const node = lab.process.nodes.find((candidate) => candidate.actionId === rinse.id)!;
    // Something on the bench with no lip to pour from: the step now rinses with it.
    const item = lab.initialState!.equipment.find((candidate) => hasAbility(candidate.definitionId, "carry") && !hasAbility(candidate.definitionId, "pour-from"))!;
    rinse.parameters = { ...rinse.parameters, sourceInstanceId: item.id };
    const shown = checkExperiment({ lab, parts: result.built.parts }, {}).findings.filter((finding) => finding.kind === "cannot-show");
    expect(shown.map((finding) => finding.nodeId)).toEqual([node.id]);
    expect(shown[0].message).toContain(`${item.label} (${item.definitionId}, the step's source) must pour, but its 3D model cannot`);
  }, 60_000);

  it("refuses a part that is not a technique, and one with a slot that has no default", async () => {
    expect((await checkPart({ id: "nothing" })).findings.map((finding) => finding.kind)).toEqual(["invalid"]);
    const transfer = await readPublic("techniques-3d", "transfer-3d.json");
    const verdict = await checkPart(transfer);
    expect(verdict.completes).toBe(false);
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind}`)).toEqual(["error no-defaults"]);
  });

  it("types a stand-in only where the student writes in their own words, and a given answer wins (S19)", async () => {
    const curve = await readPublic("techniques-3d", "ph-curve-titration-3d.json");
    // The two written answers; not the teacher's readiness choice, the approval, the equivalence volume or the calculation.
    expect(standInAnswers(curve as never)).toEqual({ "justify-equivalence": STAND_IN_ANSWER, "equivalence-analysis": STAND_IN_ANSWER });
    expect(standInAnswers((await readPublic("techniques-3d", "indicator-titration-3d.json")) as never)).toEqual({});
    // An answer given for the step is the one played: a blank one is not sent, so the part stops there.
    const verdict = await checkPart(curve, { answers: { "justify-equivalence": " " } });
    expect(verdict.completes).toBe(false);
    expect(verdict.findings.filter((finding) => finding.severity === "error").map((finding) => `${finding.kind} ${finding.nodeId}`))
      .toEqual(["stops part--justify-equivalence-node"]);
  }, 120_000);

  it("keeps every kind of finding in one list", () => {
    expect(new Set(FINDING_KINDS).size).toBe(FINDING_KINDS.length);
  });
});
