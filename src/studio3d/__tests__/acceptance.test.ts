import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveActionInteraction } from "../../domain/interactions";
import type { ContentState, RuntimeState } from "../../domain/types";
import { checkExperiment, FINDING_KINDS, formatVerdict } from "../check/checkExperiment";
import { checkPart, STAND_IN_ANSWER, standInAnswers } from "../check/checkPart";
import { isDeclaredChange, ledgerChanges, ledgerOf } from "../check/conservation";
import { buildShippedExperiment, judgeExperiments, judgeParts, report, type JudgedSubject } from "../check/shipped";
import { hasAbility } from "../equipment3d/modelAbilities";
import { modelAnswers } from "./support/modelAnswers";

/**
 * The acceptance checks of stage S03 (composable 3D plan, 2026-11-10) on the shipped content: what
 * `npm run c3d:check` and `npm run c3d:check -- --parts` print. Every finding today's content raises is listed
 * below by subject, severity, kind and step, with the stage that removes it. A new finding, or one of these
 * going away, fails the test: change this list only with the change that causes it. Since S05 the parts are the
 * parts library's, each judged from its own defaults and with every kind each job allows.
 */
const read = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const listed = (subject: JudgedSubject): string[] =>
  subject.verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? "-"}`);

// The filtration part's "Wet the paper" rinse names nothing to catch the water, so the runtime drops it (its rinse
// branch keeps washings only where a receiver is named). Removed when the filtration part says where the wetting
// water goes. S05 made filtration generic but left this: naming a receiver changes the shipped filtration files.
// Emil said yes on 2026-11-10 to a later stage naming the flask under the funnel as the receiver.
const WET_PAPER = "warning vanishes filtration--wet-paper-node";
// The chromatography parts' "Fill the capillary": the dye vial is written as a "mixture", which the runtime's
// transfer copies whole instead of sharing out, so the vial's 1 mg of dye appears again in the capillary. Its
// "Spot 1 to 3": the runtime's spot takes 0.005 mL from the capillary and records no amount on the paper. No stage
// owns either yet (S05 does not convert the chromatography parts; the spot is a runtime rule); see the S03 evidence note.
const chromatographyMaterial = (instanceId: string) => [
  `warning appears ${instanceId}--load-capillary-node`,
  `warning vanishes ${instanceId}--spot-1-node`,
  `warning vanishes ${instanceId}--spot-2-node`,
  `warning vanishes ${instanceId}--spot-3-node`,
];

const EXPERIMENTS: Record<string, { line: string; findings: string[] }> = {
  "intro-filtration-demo": {
    line: "ok   Precipitate and Filter Calcium Carbonate (intro-filtration-demo): completes in 33 steps; 1 warning",
    findings: [WET_PAPER],
  },
  "hard-water-demo": {
    line: "ok   Determine Water Hardness (hard-water-demo): completes in 59 steps; 1 warning",
    findings: [WET_PAPER],
  },
  "paper-chromatography": {
    line: "ok   Paper Chromatography (paper-chromatography): completes in 81 steps; 8 warnings",
    findings: [...chromatographyMaterial("trial-water"), ...chromatographyMaterial("trial-propanol")],
  },
  // Built in the Studio at stage S12 and shipped on Emil's yes (decision C5); its filtration part is hard water's.
  "determine-sulfate-in-water": {
    line: "ok   Determine Sulfate in Water (determine-sulfate-in-water): completes in 59 steps; 1 warning",
    findings: [WET_PAPER],
  },
};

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
// With 8 mL each part completes with it, as two copies too. In the Studio, Measure Liquid Volume warns that the
// amount does not fit its cylinder; Transfer Liquid's cylinder has no such warning yet (it lists only its beaker).
const TEN_ML_CYLINDER = "graduated-cylinder-1 as graduated-cylinder-10ml";

// Two copies of the drying part, each with its own oven: copy 2's "Put the watch glass in the oven" is refused,
// "The oven door is closed", with its own oven's door open. The runtime's door check for a step that puts something
// in an oven (or takes it out) looks at the first oven of that kind on the bench, not the one the step names
// (`src/runtime/reducer.ts`, `ovenOf`), and copy 1 closed its oven at the end. Shared runtime: Emil said yes on
// 2026-11-10 to a later stage fixing it; then this line goes. One drying part, or two sharing one oven, is not
// affected. Found in S05.
const DRYING_OVENS = "error stops copy-2--glass-into-oven-node";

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
  ...eachKind("ok", "Hard-Water Calcium Carbonate Precipitation", "hard-water-precipitation-practice", [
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
  ], "completes in 13 steps; 1 warning", ["warning vanishes part--wet-paper-node"]),
  // Alone, its stand-in step notes the filter paper's mass, which the filtration part records in an experiment.
  ...eachKind("FAIL", "Dry and Weigh a Precipitate", "drying-practice", [
    "erlenmeyer-flask-250ml-1 as beaker-250ml",
    "erlenmeyer-flask-250ml-1 as erlenmeyer-flask-125ml",
    // The waste container the filtrate may go into instead of the sink (S12, 2026-11-15, DECISIONS_FOR_EMIL C4).
    "lab-sink-1 as waste-beaker",
    // Breaks up the solid by its blade's end, which its model marks (S14, Emil 2026-11-16: "Mark its blade end").
    "scoopula-1 as spatula",
  ], "completes in 26 steps; 1 error", [DRYING_OVENS], false),
  // Generic since S19 (2026-11-22). "Heat the mixture" gives off water and carbon dioxide as gas, which the ledger
  // reads as solid vanishing, and names the residue, which it reads as sodium carbonate appearing: a heat step does
  // not declare its change yet (C3D_S19_HEATING_EVIDENCE.md, a follow-up there).
  ...eachKind("ok", "Heat and Reweigh a Carbonate Mixture", "thermal-decomposition-mass-loss-practice", [
    "working-sample-portion-1 as reagent-bottle",
    "working-sample-portion-1 as sample-bottle",
    "unused-sample-recovery-1 as erlenmeyer-flask-125ml",
    "unused-sample-recovery-1 as erlenmeyer-flask-250ml",
    "heated-product-recovery-1 as erlenmeyer-flask-125ml",
    "heated-product-recovery-1 as erlenmeyer-flask-250ml",
  ], "completes in 36 steps; 2 warnings", ["warning vanishes part--heat-mixture-node", "warning appears part--heat-mixture-node"]),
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
  ...eachKind("ok", "Calculate Hardness", "hard-water-calculation-practice", [], "completes in 6 steps", []),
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
    "wash-bottle-1 as sample-bottle-1l",
    "water-beaker-1 as beaker-100ml",
    "water-beaker-1 as beaker-250ml",
  ], "completes in 12 steps", []),
  ...eachKind("ok", "Dissolve a Solid", "dissolving-practice", [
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
  ], "completes in 5 steps", []),
  // Standardize the Permanganate (2026-11-24): the automatic player adds titrant in large portions, then small ones, so
  // one trial takes 136 steps. It never sees bubbles in the tip and never rejects a trial, so the tip check's and the
  // decision's other ways and the rejected trial's four steps go unchecked here; the hydrogen peroxide experiment's
  // test plays them.
  ...eachKind("ok", "Standardize the Permanganate", "permanganate-standardization-3d", [
    "titration-flask-1 as erlenmeyer-flask-125ml",
    "titrant-bottle-1 as naoh-bottle",
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle", "sample-bottle",
      "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle", "sample-bottle",
      "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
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
    ...["distilled-water-bottle", "dropper-bottle", "naoh-bottle", "propanol-bottle",
      "reagent-bottle", "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle", "sample-bottle",
      "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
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
  // acid-base titration's own amounts: the 100 mL volumetric flask cannot hold the 120 mL of acid the lab starts with,
  // and the 10 mL cylinder cannot measure the 25 mL of acid (the Studio warns of that one).
  ...eachKind("ok", "Titrate an Acid to an Indicator Endpoint", "indicator-titration-3d", [
    "titrant-bottle-1 as naoh-bottle",
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle",
      "reagent-bottle", "sample-bottle-1l"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    { choice: "analyte-bottle-1 as volumetric-flask", status: "FAIL", result: "completes in 203 steps; 1 error, 6 warnings",
      findings: [
      "warning unchecked-path part--check-tip-node",
      "warning unchecked-path part--deliver-decide-node",
      "warning unchecked-path part--deliver-retry-dispose-node",
      "warning unchecked-path part--deliver-retry-dispose-rinse-node",
      "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
      "warning unchecked-path part--deliver-retry-reset-node",
      "error overfull -",
    ] },
    "analyte-bottle-1 as wash-bottle",
    { choice: TEN_ML_CYLINDER, status: "FAIL", result: "stops after 7 steps; 2 errors, 2 warnings", findings: [
      "error stops part--measure-aliquot-node",
      "warning unchecked-path part--check-tip-node",
      "warning unchecked-path part--deliver-decide-node",
      "error overfull -",
    ] },
    "graduated-cylinder-1 as graduated-cylinder-25ml",
    "indicator-dropper-1 as dropper-bottle",
    "wash-bottle-1 as distilled-water-bottle",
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
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle", "reagent-bottle",
      "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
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
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle", "sample-bottle",
      "sample-bottle-1l", "volumetric-flask", "wash-bottle"]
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
  // acid-base titration's: the 100 mL volumetric flask cannot hold the 125 mL of sample the lab starts with, and the
  // 10 mL cylinder cannot measure the 25 mL aliquot.
  ...eachKind("ok", "Record an Indicator-Free pH Curve", "formal-ph-curve-3d", [
    "titrant-bottle-1 as naoh-bottle",
    ...["distilled-water-bottle", "naoh-bottle", "propanol-bottle",
      "reagent-bottle", "sample-bottle-1l"]
      .map((kind) => `analyte-bottle-1 as ${kind}`),
    { choice: "analyte-bottle-1 as volumetric-flask", status: "FAIL", result: "completes in 176 steps; 1 error, 6 warnings",
      findings: [
      "warning unchecked-path part--check-tip-node",
      "warning unchecked-path part--deliver-decide-node",
      "warning unchecked-path part--deliver-retry-dispose-node",
      "warning unchecked-path part--deliver-retry-dispose-rinse-node",
      "warning unchecked-path part--deliver-retry-dispose-discard-rinse-node",
      "warning unchecked-path part--deliver-retry-reset-node",
      "error overfull -",
    ] },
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
  // the slurry goes in and the vacuum released before the pump stops. Wetting the paper loses its water as the gravity
  // filter does; the Büchner itself has no stand-ins, so only the beakers and the wash bottle vary.
  ...eachKind("ok", "Filter by Suction", "vacuum-filtration-practice", [
    "beaker-250ml-1 as beaker-100ml",
    "beaker-250ml-1 as beaker-150ml",
    "beaker-250ml-1 as erlenmeyer-flask-125ml",
    "beaker-250ml-1 as erlenmeyer-flask-250ml",
    "wash-bottle-1 as distilled-water-bottle",
  ], "completes in 14 steps; 1 warning", ["warning vanishes part--wet-paper-node"]),
  // Dry to Constant Mass (S19 pack 5): Dry and Weigh a Precipitate with a second heating and weighing, judged against
  // the first. Its second copy meets the same closed oven door (C1).
  ...eachKind("FAIL", "Dry to Constant Mass", "constant-mass-drying-practice", [
    "lab-sink-1 as waste-beaker",
    "scoopula-1 as spatula",
  ], "completes in 36 steps; 1 error", [DRYING_OVENS], false),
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
    "test-liquid-1 as distilled-water-bottle",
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
    "first-liquid-1 as naoh-bottle",
    "first-liquid-1 as reagent-bottle",
    "first-liquid-1 as sample-bottle",
    "first-liquid-1 as sample-bottle-1l",
    "first-liquid-1 as volumetric-flask",
    "first-liquid-1 as wash-bottle",
    "second-liquid-1 as distilled-water-bottle",
    "second-liquid-1 as naoh-bottle",
    "second-liquid-1 as reagent-bottle",
    "second-liquid-1 as sample-bottle",
    "second-liquid-1 as sample-bottle-1l",
    "second-liquid-1 as volumetric-flask",
    "second-liquid-1 as wash-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "stock-beaker-1 as beaker-100ml",
    // The foam cup calorimeter can be a receiving vessel since the temperature and time pack (S19, 2026-11-26).
    "stock-beaker-1 as foam-cup-calorimeter",
    "stock-beaker-1 as beaker-150ml",
    "stock-beaker-1 as erlenmeyer-flask-125ml",
    "stock-beaker-1 as erlenmeyer-flask-250ml",
    "stock-beaker-1 as side-arm-filter-flask",
    "stock-beaker-1 as volumetric-flask",
  ], "completes in 5 steps", []),
  ...eachKind("ok", "Dissolve a Solid for an Equilibrium Mixture", "solid-equilibrium-mixture-3d", [
    "first-liquid-1 as distilled-water-bottle",
    "first-liquid-1 as naoh-bottle",
    "first-liquid-1 as sample-bottle",
    "first-liquid-1 as sample-bottle-1l",
    "first-liquid-1 as volumetric-flask",
    "first-liquid-1 as wash-bottle",
    "solid-reagent-1 as reagent-bottle",
    "solid-reagent-1 as sample-bottle",
    "graduated-cylinder-1 as graduated-cylinder",
    "stock-beaker-1 as beaker-100ml",
    // The foam cup calorimeter can be a receiving vessel since the temperature and time pack (S19, 2026-11-26).
    "stock-beaker-1 as foam-cup-calorimeter",
    "stock-beaker-1 as beaker-150ml",
    "stock-beaker-1 as erlenmeyer-flask-125ml",
    "stock-beaker-1 as erlenmeyer-flask-250ml",
    "stock-beaker-1 as side-arm-filter-flask",
    "stock-beaker-1 as volumetric-flask",
  ], "completes in 4 steps", []),
  ...eachKind("ok", "Add a Reagent to an Equilibrium Mixture", "equilibrium-addition-3d", [
    "stress-reagent-1 as distilled-water-bottle",
    "stress-reagent-1 as naoh-bottle",
    "stress-reagent-1 as reagent-bottle",
    "stress-reagent-1 as small-vial",
  ], "completes in 1 steps", []),
  ...eachKind("ok", "Stress an Equilibrium Mixture", "equilibrium-trial-3d", [
    "stress-reagent-1 as distilled-water-bottle",
    "stress-reagent-1 as naoh-bottle",
    "stress-reagent-1 as reagent-bottle",
    "stress-reagent-1 as small-vial",
  ], "completes in 2 steps", []),
  // The temperature and time pack (S19 pack 9, 2026-11-26): a gas collected in a syringe, a calorimeter's heat
  // capacity, and a temperature change on dissolving. The parts measure 100 mL of water, so the 10 and 25 mL cylinders
  // and the bottles under 100 mL are too small (C57, C58); like the 10 mL cylinder above, they are not offered.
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
    { choice: "water-bottle-1 as dropper-bottle", status: "FAIL", result: "completes in 20 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as propanol-bottle",
    "water-bottle-1 as reagent-bottle",
    { choice: "water-bottle-1 as sample-bottle", status: "FAIL", result: "completes in 20 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as sample-bottle-1l",
    { choice: "water-bottle-1 as volumetric-flask", status: "FAIL", result: "completes in 20 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as wash-bottle",
  ], "completes in 20 steps", []),
  ...eachKind("ok", "Measure a Temperature Change on Dissolving", "temperature-change-practice", [
    { choice: "graduated-cylinder-1 as graduated-cylinder-10ml", status: "FAIL", result: "stops after 3 steps; 2 errors",
      findings: ["error stops part--measure-water-node", "error overfull -"] },
    { choice: "graduated-cylinder-1 as graduated-cylinder-25ml", status: "FAIL", result: "stops after 3 steps; 2 errors",
      findings: ["error stops part--measure-water-node", "error overfull -"] },
    { choice: "water-bottle-1 as dropper-bottle", status: "FAIL", result: "completes in 17 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as naoh-bottle",
    "water-bottle-1 as propanol-bottle",
    "water-bottle-1 as reagent-bottle",
    { choice: "water-bottle-1 as sample-bottle", status: "FAIL", result: "completes in 17 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as sample-bottle-1l",
    { choice: "water-bottle-1 as volumetric-flask", status: "FAIL", result: "completes in 17 steps; 1 error",
      findings: ["error overfull -"] },
    "water-bottle-1 as wash-bottle",
    "weigh-boat-1 as reagent-bottle",
    "weigh-boat-1 as sample-bottle",
    "weigh-boat-1 as small-vial",
  ], "completes in 17 steps", []),
  ...eachKind("ok", "Heat an Equilibrium Mixture", "heat-trial-3d", [], "completes in 3 steps", []),
  ...eachKind("ok", "Lower the Pressure on a Gas Equilibrium", "syringe-pressure-3d", [], "completes in 10 steps", []),
  ...eachKind("ok", "Set Out an Equilibrium Colour Display", "colour-display-3d", [], "completes in 7 steps", []),
};

const idOf = (subject: JudgedSubject): string => /\(([^()]+)\)$/.exec(subject.name)![1];

describe("S03 acceptance checks on the shipped 3D content", () => {
  it("judges each shipped experiment as the command prints it, with only the known findings", async () => {
    const subjects = await judgeExperiments(read, modelAnswers);
    expect(subjects.map(idOf)).toEqual(Object.keys(EXPERIMENTS));
    for (const subject of subjects) {
      const expected = EXPERIMENTS[idOf(subject)];
      expect(formatVerdict(subject.name, subject.verdict)[0], subject.name).toBe(expected.line);
      expect(listed(subject), subject.name).toEqual(expected.findings);
    }
    const printed = report(subjects);
    expect(printed.failed).toBe(false);
    expect(printed.lines.filter((line) => !line.startsWith(" "))).toEqual(Object.values(EXPERIMENTS).map((entry) => entry.line));
  }, 120_000);

  it("judges each part in the library as the command prints it, with every kind each job allows", async () => {
    const subjects = await judgeParts(read, modelAnswers);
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

  it("reports a placeholder left in a step's text and a branch the player did not take", async () => {
    const result = await buildShippedExperiment(read, "intro-filtration-demo");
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
    const result = await buildShippedExperiment(read, "intro-filtration-demo");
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
    const transfer = await read("techniques-3d", "transfer-3d.json");
    const verdict = await checkPart(transfer);
    expect(verdict.completes).toBe(false);
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind}`)).toEqual(["error no-defaults"]);
  });

  it("types a stand-in only where the student writes in their own words, and a given answer wins (S19)", async () => {
    const curve = await read("techniques-3d", "ph-curve-titration-3d.json");
    // The two written answers; not the teacher's readiness choice, the approval, the equivalence volume or the calculation.
    expect(standInAnswers(curve as never)).toEqual({ "justify-equivalence": STAND_IN_ANSWER, "equivalence-analysis": STAND_IN_ANSWER });
    expect(standInAnswers((await read("techniques-3d", "indicator-titration-3d.json")) as never)).toEqual({});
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
