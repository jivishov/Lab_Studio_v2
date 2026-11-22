# Composable 3D, stage S19: the colour and absorbance pack

Built 2026-11-22 on `claude/lab-studio-3d`, starting from `f56e9a5` (C20 built, the end of the weighing pack).
Nothing was pushed, merged or deployed.

The pack lists ten techniques, all from two shipped experiments: Spectroscopy of Blue #1 Dye in a Sports Drink
and Rate Law of Crystal Violet Fading Using Beer's Law. One technique is now a Studio part: the crystal violet
dilution series, through the new part Mix a Dilution from Measured Volumes. A saved experiment of four copies of
that part makes the series' four standards and plays to the end with the right numbers.

Then the pack stopped, as the brief asks, because everything else in it needs a figure or a safety instruction
that no shipped file gives. The questions are C21 in the plan's `DECISIONS_FOR_EMIL.md`: the wavelength the
photometer is set to, what neutralises the treated crystal violet waste, and the Blue #1 stock concentration. C21
also recommends making neither of the two models C18 counted (a permanent marker and a 1 L water bottle). Nothing
in this pack has touched shared code or data, and no shipped 3D file has changed.

## What now works

**Mix a Dilution from Measured Volumes** (`scripts/practice3d/parts/measuredDilution.mjs`, part `measured-dilution`,
preset `measured-dilution-3d`) mixes one standard of a dilution series in a test tube. Nine steps:

1. put a clean, dry test tube out;
2. put the 10 mL graduated cylinder out;
3. measure the stock in the cylinder;
4. pour it into the tube;
5. measure the water in the cylinder;
6. pour it into the tube, which records the final volume;
7. stopper the tube;
8. turn it over to mix;
9. work out the diluted concentration in micromolar.

The defaults are the crystal violet series' 5 micromolar standard: 2 mL of 25.0 micromolar stock and 8 mL of
water, 10 mL in all. A teacher can change the stock and water volumes, the final volume and the stock
concentration, and can rename the stock. The stock can come from a sample bottle (the default), a reagent bottle,
a 1 L sample bottle, a volumetric flask or a wash bottle; the water from the wash bottle (the default), the
distilled water bottle or a 1 L sample bottle; and the cylinder can be the 10 mL one (the default), the 25 mL one or the plain graduated cylinder. The part plays
with every one of those choices.

The part's results are the stock volume, the water volume and the diluted concentration, so a later part or an
experiment calculation can use them.

It also chains. When it follows a part that hands on its vessel stoppered, as Make a Solution does, the Studio
gives it one extra first step, taking the stopper out of the stock, exactly as C20 did for Dilute. The steps for
that are copied from Dilute.

**Why this is a part of its own.** C18 expected the absorbance pack's standards to be presets of the weighing
pack's Make a Solution and Dilute. They are not. The shipped series measures stock and water and pours them
straight into test tubes, with no volumetric flask and no working beaker, and neither of those parts can be set
up to do that. The steps here are the first half of Analyze Transmittance of a Dilution, which already plays in
3D. A dated note in the S19 brief now records the correction.

**The dye in the tubes.** The stock bottle now carries its dye: 40 mL at 2.50 x 10^-5 mol/L is 1.00 x 10^-6 mol.
Each pour carries its share, so the 5 micromolar tube ends holding 5.0 x 10^-8 mol and the 20 micromolar tube
2.0 x 10^-7 mol. Without that amount the runtime showed the dye as "NaN" in every tube.

## Where the numbers come from

- 25.0 micromolar crystal violet, 40 mL in a sample bottle; 50 mL of distilled water; four standards of 2, 4, 6
  and 8 mL of stock made up to 10 mL in test tubes: `public/techniques/crystal-violet-micromolar-dilution-series.json`.
- The dye amount, 1.00 x 10^-6 mol, is worked out from those two figures (40 mL x 2.50 x 10^-5 mol/L).
- The steps, the 10 mL cylinder and the test tube with its stopper: `public/techniques/transmittance-dilution.json`.
- The look of crystal violet in solution ("purple-solution"): `src/equipment/visualStateRegistry.json`.
- The saved experiment's two safety notes are cut down from the shipped crystal violet experiment's
  (`public/labs/crystal-violet-rate-law.json`), keeping only what applies with no sodium hydroxide on the bench.

## The experiments

**Four Crystal Violet Standards** (`evidence/S19_cv_standards.experiment.json`, made for this note, not shipped).
Four copies of the part share one stock bottle, one 10 mL cylinder and one water bottle, and each has its own
tube and stopper. The copies are set to 2 + 8, 4 + 6, 6 + 4 and 8 + 2 mL. The check script
(`evidence/S19_weighing_check.mts`, which now lists test tubes too) prints:

- **ok** in 36 steps, with no findings;
- calculations of 5, 10, 15 and 20 micromolar, all passed;
- each tube holding 10 mL of crystal violet solution, with 5.0 x 10^-8, 1.0 x 10^-7, 1.5 x 10^-7 and
  2.0 x 10^-7 mol of dye, each stoppered;
- the stock bottle left with 20 mL and the water bottle with 30 mL.

**The weighing pack's experiment with Dilute swapped for this part.** A new test loads
`evidence/S19_weighing_solutions.experiment.json` (weigh 1.060 g of sodium carbonate, make it up to 100 mL),
removes Dilute and adds this part, as a teacher would in the Studio. The Studio binds the part's stock to Make a
Solution's flask and gives it the stopper step. With the stock concentration set to 0.100 mol/L, the experiment
plays to the end: the stopper comes out right after Make a Solution's last step, and the tube ends with
20000 micromolar (0.100 x 2 / 10 = 0.0200 mol/L), stoppered.

## Checks

All run on 2026-11-22, after the last change:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe.
- `npm run c3d:check`: every shipped experiment as before, no failures.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: all nine subjects of the new part are **ok** in 9 steps with no findings. The
  command still exits 1, for the seven failures already on record: the 10 mL cylinder in Transfer Liquid and in
  Measure Liquid Volume is overfull (S15), and five Dry and Weigh subjects stop at the closed oven door (S05, C1).
- Vitest, 3D files only, with `--pool=forks`:
  - `measuredDilution.test.ts`, new: 2 tests, both pass. One plays the four-standard experiment and checks the
    four concentrations, each tube's volume, dye and stopper, and what is left in the bottles. The other is the
    swap into the weighing pack's experiment above.
  - `catalogue`, `experimentEdits`, `lab3d` and `acceptance`: 80 tests, all pass. They now list the new part:
    the catalogue holds 26 entries; jobs with a choice are 31 of 76 (the new part adds 3 of 5); thirteen
    catalogue-only presets became fourteen; and the acceptance test plays all nine kinds of the part.
  - The whole `src/studio3d` folder in one run: 62 files, 687 tests. All pass but one, the known `home.test.ts`
    camera test ("keeps Home's angle and comes closer on a wide screen"), which predates S17.

**Intentionally not run:**

- the whole Vitest suite, beyond the 3D folder (B1);
- a look in the browser. As with the weighing pack, the new part is only in the Studio's library, so no route
  plays it on its own, and the evidence experiment is not shipped. Seeing it on screen means loading
  `S19_cv_standards.experiment.json` into Studio 3D by hand.

## The coverage report

`reference/COVERAGE.md` (in the plan folder) was regenerated with the brief's command
(`--entry weighing.solidMassG=2.037`). The crystal violet dilution series left the absorbance pack's list in
`scripts/practice3d/coverage.mts`, as finished techniques did in the weighing pack, and the pack gained a note
pointing to C21.

What the report now says:

- 13 of the 42 techniques in the 2D catalogue are Studio parts, up from 12. 28 do not play in 3D, down from 29.
- The colour and absorbance pack keeps its fourth place. It now needs 15 units of work rather than 16 (20 rather
  than 22 if it went first), with nine techniques still to make into parts.
- Rate Law of Crystal Violet Fading Using Beer's Law shows its dilution series as a part.

## Known limits

- **The cylinder, not the pipette.** The shipped crystal violet and Blue #1 series measure with a 10 mL graduated
  pipette and a pump. The part uses the cylinder route that already plays in 3D. A pipette version is a
  follow-up.
- **The calculation runs the other way.** The shipped series asks the student first how many millilitres of
  stock each standard needs (2 mL for 5 micromolar). The part instead has the student measure the given volumes,
  then work out the concentration they made.
- **The teacher types the stock concentration.** When the part follows Make a Solution, it does not read the
  flask's concentration. The teacher sets it to match, as the test above does with 0.100 mol/L.
- **The dye amount does not follow the concentration setting.** The default stock holds 1.00 x 10^-6 mol of dye
  whatever concentration the teacher types, because only the steps and the calculation read that setting. The
  numbers the student sees and is marked on are right. Only the amount of dye inside the tube would be off.
- **The final volume cannot be connected to a later part.** The runtime records it only through the pour's
  volume, which the Studio's list of results does not count. The stock volume, the water volume and the
  concentration can be connected. Counting the pour's record would mean a change to shared Studio code
  (`src/studio3d/experiment/specialise.ts` reads it for every part), so it was left alone.
- **The tube's label.** After mixing, the tube's contents read "Diluted solution", as Analyze Transmittance's do.

## Follow-ups

- **After C21:** one reading part covering the three calibrations; Crystal Violet Kinetics on top of it; waste
  treatment; a Blue #1 preset of this part; the two calculation-only techniques as experiment steps; then the two
  experiments themselves. Nothing waits on shared code so far.
- **The Blue #1 end tubes** (all stock, all water) need the part to be able to skip its water or stock step.
  3D-only code.
- **A pipette version** of the part, with the 10 mL graduated pipette and pump the shipped series use.
- **A "how much stock?" calculation** before the measuring, as the shipped series has.
- **Connecting the stock concentration** from Make a Solution's result, so the teacher does not type it.

## The commits

- `004d068` Mix a Dilution from Measured Volumes, its preset, the regenerated catalogue, and the four test files.
- `17e2789` The four-standard experiment, the dye amount in the stock, the new test file, and the check script
  listing test tubes.
- The last commit: this note, the coverage script's pack list, and C21 pointed to from it.
