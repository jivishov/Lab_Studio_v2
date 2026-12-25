# Composable 3D, package S24-parts-1: parts for the first design batch's gaps

Built 2026-12-14 by a cloud session on branch `claude/c3d-s24-parts-1`, from `5d939ac` (`claude/c3d-s22-library`
with `claude/c3d-s24-designs-1` and `claude/charming-goldberg-z0j7tc` merged in). Nothing was merged or deployed.

The first design batch (`plan/designs/README.md`) found four gaps the parts library could close. Three are now parts;
the fourth needs a change to the runtime and is written up for Emil instead. No shipped experiment ships or changes
here: a later build package ships the experiments from the updated drafts.

## What was built

**G1, Calculate from Earlier Results** (`result-calculation`, preset `result-calculation-3d`). The one formula part
before it, Calculate, read a volume in mL and a mass worked out in g, nothing else. The new part reads up to three
earlier measurements (a balance reading, a burette reading, a gas volume) and up to three earlier calculations (a
heat, a trial's molarity), in any unit. The experiment's formula says which inputs it reads and what it does with
them; the inputs it leaves unread go, with the steps that stand in for them when the part is played alone. The
answer is the student's, marked against the formula worked out from the student's own records, within the tolerance
the experiment sets. Played alone, the part is the mean of four KHP standardization trials.

Before building it, the runtime's formula step was read (`src/runtime/reducer.ts`, the `template === "formula"`
branch): it reads any recorded measurement or calculation by name, so no runtime code changed. What did change is 3D
code: a part's need may now leave its unit open and may be marked optional (`partSheet.ts`); a teacher's formula drops
the optional needs it does not read, with their stand-ins and the settings only those read (`specialise.ts`); and
compose, the Studio's connection suggestions and its list of a part's inputs skip them (`needsRead` in
`connections.ts`, used in `compose.ts`, `partConnections.ts` and `experimentEdits.ts`). A part without optional needs
behaves as before.

**G3, Standardize a Titrant against a Weighed Solid** (`weighed-standard-titration-3d`). One KHP standardization trial:
weigh a portion of the standard, tip it into the titration flask under the burette, rinse the boat in, add measured
water and swirl it to dissolve, add phenolphthalein, titrate to the first lasting pink and read the pH there. The
part works nothing out: it hands on the mass and the two burette readings, and Calculate from Earlier Results works
out the base's molarity.

The design note proposed a part that receives a solution dissolved by an earlier part. That would leave a student
stuck: a trial the student rejects (overshot) starts again from the trial's first step, and the received sample is by
then in the waste. So the part weighs its own standard, as the wet lab does, and a restart weighs a fresh portion. A
scratch test that rejected the first trial once confirmed it: the student weighed again and the whole experiment
finished. The steps are shared, not copied: Weigh a Solid now exports its six steps, and the shared titration trial
(`titrationSteps.mjs`) takes a sample the trial makes itself (`prepare`) and may leave out its own calculation. The
KHP is swirled to dissolve in the flask, because Dissolve a Solid's beaker has a seat for the stirring rod that the
flask does not.

**G2, Collect a Gas and Read its Volume** (`gas-volume-3d`). Collect a Gas in a Syringe's run, with the last gas volume
read from the recorded table and recorded as a measurement in place of the initial rate, and with the gas named in
the readings' unit. `gasCollection.mjs` became a factory that makes both parts, so the code is one copy and the
shipped part's file is byte for byte as it was. The reading is the student's, unchecked against the table, as
Measure Liquid Volume's reading of a cylinder is. So that the automatic player can answer it, the step names the
series it is read from (`sourceDataSeriesId`, which the runtime ignores), and the player's answers
(`src/studio3d/check/answers.ts`) read that series' last value.

## What was not built

**G4, mix a measured second solution into the calorimeter.** In the runtime only a tipped-in solid makes the
calorimeter's temperature curve; pouring a liquid only averages the two temperatures. So acid and base at 20 °C mix
to 20 °C, and no part can show the neutralization's rise. No atom is missing: `atom.transfer.measured-liquid` already
pours into the foam cup. The design note `plan/designs/gap-mix-solutions-calorimeter.md` lists the one runtime
addition (an opt-in `thermalResponseMode: "reaction"` on the liquid pour), the parts-library work that would follow,
and two questions for Emil.

## The drafts, as they now stand

Each draft's note has an "Update (S24-parts-1)" paragraph. All six drafts compose with 0 problems
(`compose-check.mjs`). Four were also played to the end by the automatic player, with a scratch script that builds a
draft the way the shipped experiments are built (not committed):

| Draft | What changed | Played |
|---|---|---|
| Acetic acid in vinegar | G1 marks the grams of acetic acid per 100 mL from the three trials | finishes, 825 steps |
| Limiting reactant | G1 marks the percent yield, 94.5% | finishes, 97 steps |
| Standardize NaOH with KHP | whole experiment: three G3 trials, a G1 molarity after each, a G1 mean | finishes, 634 steps, 0.1000 M |
| Molar volume of hydrogen | G2 reads the final volume, G1 marks the molar volume, 24.3 L/mol | finishes, 21 steps |
| Enthalpy of neutralization | G1 marks ΔH per mole from the change and the cup's heat capacity | stops at the mixing step (G4) |
| Density | unchanged (G5, wave 5) | not played |

The only findings in the finished runs are titration branches the player did not take, as in the shipped
titrations, and in the limiting reactant the runtime's known accounting gap at the dropping pipette (M14), which the
shipped hard-water analysis also has.

## Things a build package or Emil should know

- **KHP's endpoint follows the measured water.** The runtime's titration model works out the endpoint from a molarity
  and the measured water, not from the weighed mass. The draft dissolves the KHP in 30 mL, measured within 0.5 mL, so
  the endpoint can move by up to about 1.7%. Answers are still marked from the student's own readings. 30 mL rather
  than the design's 50 mL so that three trials' waste fits the 250 mL waste beaker.
- **One squirt to rinse the boat in the KHP trial**, not three: the runtime counts a rinse's squirts by step and does
  not reset the count when a trial is rejected.
- **The final gas reading is not checked** against the table. Checking it would need the runtime to record the
  table's last value (named in the molar volume note); not needed to ship.
- **A part cannot read a lab step's result.** The limiting reactant's percent yield works the theoretical yield out
  again from the calcium chloride's mass, which is right only because calcium chloride is always limiting there.
- **Two tolerances are proposals:** the vinegar's 0.01 g per 100 mL and the percent yield's 0.5 percentage points.
- The KHP's pKa 5.41 is still cited from memory, as in the design; it sets only the pH the meter shows.

## Checks (B1)

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `npm run practice3d:build`, then `npm run practice3d:check`: exit 0. The only new or changed generated files are the
  four new technique files and the catalogue.
- `npm run c3d:check`: exit 0; all 22 shipped experiments with the same verdicts, line for line, as on the base commit.
- `npm run c3d:check -- --parts`: the three new parts complete with every kind their jobs offer; every other line is
  as on the base commit (its failing lines, small cylinders in other parts, were already there).
- `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts`: no fingerprint changed.
- `npm run registries:check` and `npm run capabilities:check`: current.
- Tests, 9 files, 148 tests, all pass: `catalogue`, `connections`, `experimentDocument`, `goldenLabs`, `acceptance`,
  `formula`, `experimentEdits`, `specialise` and `autoPlayActions`. Five assertions pinned the parts library's lists and
  counts; they now include the three new parts. `formula.test.ts` has two new tests for the optional inputs.
- No file changed in `src/runtime`, `src/domain`, `src/equipment`, `src/player`, `src/studio`, `src/styles/app.css`,
  `public/techniques`, `public/labs` or `public/labs-3d`.

Not run: a browser look (no student-facing experiment ships here), the whole test suite, and the Studio's editor with
the new part (how a teacher picks the formula's inputs in the Studio was not tried).
