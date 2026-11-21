# Composable 3D, stage S17: chemistry rules, first step

Built 2026-11-20 on `claude/lab-studio-3d`, starting from `c78affe` (the end of S16). Nothing was pushed, merged or deployed. Two sessions did the work: the first built steps 1 to 5 and half of step 6, and was cut off by its usage limit at 19:05; the second took the uncommitted half over (saved first as a patch in the plan folder's `handoff/`), finished step 6 and wrote this note.

**The short version.** The Studio can now work out the mass of a precipitate from three amounts a teacher understands, instead of the teacher typing the mass. The working out is done again when the teacher presses start on the "Before you start" page, so the mass now follows the sample volume. A typed mass still wins. No shipped experiment changed: with the working out turned on at its defaults, the hard-water lab a student plays is identical, step for step, to the shipped one.

## What now works

**A small chemistry table with its sources.** `src/studio3d/chemistry/` holds seven atomic masses (IUPAC 2007, Emil's choice C15), eight substances with their molar masses worked out beside each, and the two precipitations: calcium chloride with sodium carbonate giving calcium carbonate, and barium chloride with sodium sulfate giving barium sulfate. Every figure names its source. Tests work every molar mass out again from the atoms, check that every reaction balances element by element and in charge, and check that the table's molar masses are exactly the runtime's.

**Working out what forms.** `settle.ts` takes amounts in moles, finds the first reaction whose reactants are all present, and runs it to completion on the reactant that runs out first. *This is a simplification: no equilibrium and no solubility limit. A precipitate forms completely or not at all.* It runs one reaction per call; that is enough for the two reactions here. Tests check that every element and the charge are conserved over 49 pairs of amounts per reaction, and that for 144 pairs of reactant masses its calcium carbonate, rounded to five places, is exactly what the runtime's `calculateCalciumCarbonateTheoreticalMassG` gives. There was no difference to explain.

**The mass from amounts.** `workedOut.ts` is the one function both the Studio and the class-time build use. It takes how much of the tested substance the sample holds (mg/L), the reagent's strength (mol/L), the sample volume (mL) and the reagent added (the part's existing setting), and gives the mass of solid to 0.0001 g, the balance's last digit. It refuses, with a sentence, when an amount is missing or not above zero, when the reagent runs out before all of the tested substance has formed a solid (the drop test's text would then be untrue, Emil's choice in C16), or when the mass falls outside the setting's own limits.

**In the Studio.** Select the precipitation part. Its Values section has a switch, "Work the mass out from amounts". It appears only on a part whose precipitate the table can form.

- On: the three amounts appear as ordinary value rows. Each can be typed, put on the "Before you start" page, or set to follow a field there. The mass row shows what they give, with the "Teacher setting" chip and the words "worked out from the amounts above", or the sentence saying why they give nothing.
- Off: the mass row is as before, with the chip and the word "typed". When amounts are kept and give a different mass, a note says so, with a button "Use the worked-out mass".
- Turning it on removes the typed mass (and its "Before you start" field when nothing else uses it). The undo list names it, as "Work out the precipitate mass of <the part's title> from amounts (it was 0.0075 g, typed)", and one undo brings it back. Turning it off types the last worked-out mass, so nothing jumps, and keeps the amounts.
- The defaults: hardness 375 mg/L as calcium carbonate (what the shipped 0.0075 g in 20 mL implies), sodium carbonate 0.50 mol/L (the 2D inquiry's "0.50 M sodium carbonate"), sulfate 250 mg/L (EPA secondary level, as milestone B used). Barium chloride has no default, because no source on this computer gives its strength; the Studio says it "needs a value" until the teacher types one. The sample volume starts as the "Before you start" field the measuring part fills the cylinder to.

**At class time.** The experiment's list entry names the worked-out mass and its amounts. When the teacher presses start, `applyLab3DSetup` (inside the shared build step) puts the teacher's values in and works the mass out again from them. A refusal shows as today's checks do, as a sentence under the form. The "Precipitate mass" field is simply not on the page of an experiment that works its mass out.

**A typed mass with amounts kept.** The typed mass is used everywhere. A "Before you start" field that only feeds the unused amounts gets a warning: `The setup field "Hardness of the sample, as calcium carbonate" is on the "Before you start" page but sets nothing: the precipitate mass is typed.`

## The figures, for the record

- The shipped hard-water mass, 0.0075 g in a 20 mL sample, implies a hardness of **375 mg/L as calcium carbonate** (0.0075 × 1,000,000 ÷ 20). Emil can decide later whether the shipped experiment should move to the worked-out form; that would change a shipped file and its setup page, so it is not part of this stage.
- With the working out on: 20 mL gives 0.0075 g, 10 mL gives 0.0038 g, 25 mL (the largest the page allows) gives 0.0094 g. The typed mass stays 0.0075 g at every volume, which is the problem the stage was for.
- Sulfate at 250 mg/L in 20 mL gives 0.0121 g, milestone B's figure worked by hand.
- Rounding: JavaScript's `toFixed(4)` turns 0.00375 into 0.0037. The function clears the computer's leftover digits first and gives 0.0038. The runtime rounds a mass to five places, so a four-place mass passes through it unchanged.

## What changed in shipped files

One generated file, as Emil allowed (C16): `public/techniques-3d/catalogue.json` gains the precipitation part's six-line `workedOut` entry, and the file's content hash (its `version` line) changes with it. Every other generated file is byte-identical (`npm run practice3d:check` exits 0). No experiment document, lab, technique or `index.json` changed. Nothing under `src/runtime/`, `src/player/`, `src/studio/`, `public/techniques/` or `public/labs/` changed.

## Where this differs from the design

- The design put the class-time working out in `build.ts`. It sits in `applyLab3DSetup` (`labs3dSetup.ts`), which `buildExperiment` in `build.ts` calls; the effect is the one designed.
- The note beside a typed mass reads "The amounts kept for this part work out to …" rather than "The amounts above …", because with the switch off the amounts are not shown above it.
- The warning uses the Studio's existing wording for a field, `The setup field "…"`.
- Putting a value on the "Before you start" page, taking it off, and making it follow a field were written for a part's values. They now take amounts too, instead of a second copy of each.

## The commits

- `b0aa3ff` Substance table and atomic masses, with the molar-mass test.
- `e34e441` Emil's choice of IUPAC 2007 atomic masses recorded (C15).
- `b059745` The two precipitations as sourced reactions, with the balance test.
- `2c84356` `settle`, with the conservation tests.
- `cffa8d2` Agreement with the runtime's calcium carbonate function.
- `dae4cc4` The design for Emil (`proposals/C3D_WORKED_OUT_MASS_DESIGN.md`); `5be6a1c` his yes to all four parts recorded (C16).
- `11db6d7` The function, the reaction rows, the sheet declaration, the document field, compose and the setup page (the first session's uncommitted work, committed as found).
- `56269d5` The Studio's switch, amount rows and words.
- `cd87b2b` The parts library file regenerated.
- `70df34e` The tests for the worked-out mass.
- This note.

## What was checked

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `chemistry.test.ts`: 26 of 26. It covers the table, `settle`, the agreement with the runtime, and the function's labels, defaults, rounding, figures and refusals.
- `workedOutMass.test.ts` (new): 9 of 9. Through the Studio's own edits, on copies of the two shipped experiments: the switch is offered with the right defaults; turning it on and off; amounts on the "Before you start" page; at the defaults the compiled lab equals the shipped one and the automatic player reaches 375 mg/L; the mass follows the sample volume set at class time; the reagent running out is refused both in the Studio (on the part's mass) and at class time; barium chloride's strength is asked for, and with 0.1 mol/L the sulfate experiment gets 0.0121 g; a typed mass wins and the unused field is warned of.
- `goldenLabs.test.ts`: 4 of 4.
- `npm run practice3d:check`: exit 0, after regenerating the one allowed file.
- `npm run c3d:check`: exit 0. All four shipped experiments complete, with the same warnings as before (the wet-paper step's 5 mL, and the chromatography capillary's).
- The 3D tests once (`--pool=forks`): 58 files, 663 of 664 tests passed. The one failure is in `home.test.ts`: the camera framing test "keeps Home's angle and comes closer on a wide screen" for Paper Chromatography at 1907 by 897 (it gets 1.2490 where it wants more than 1.25). It fails the same way on its own, and the same way at the starting commit `c78affe` (checked in a temporary checkout, since removed), so it was there before this stage and nothing here touches the camera.
- 2D and runtime untouched: `git diff --stat c78affe -- src/player src/studio src/styles/app.css public/techniques public/labs src/runtime` prints nothing.

## What was not checked

- No browser look at the Studio's switch. The brief names no browser look for this stage, and the second session put the code first because the computer might be turned off. The inspector's rows are the existing value-row component, and what they show is tested through `workedOutView`, but nobody has seen them on screen at 1536 by 864.
- The "Before you start" page's refusal was tested through the build the page calls, not by pressing start in the player.
- No 2D checks, by the plan's rule.

## Where the amounts live, and what moving them would take

The amounts are on the part, in the experiment (`DocumentPart.amounts`), not on the vessels: every bench vessel still has an empty list of solutes. That is the smaller step. Moving them onto the vessels would mean: the sample's starting contents carry calcium chloride with an amount (and the reagent bottle sodium carbonate with a concentration); the measuring and transfer parts carry those solutes along with the liquid, in proportion; and compose reads the amounts from the contents that reach the precipitation part's beaker instead of from the part. The filtration part already writes one solute with an amount, so the shape exists. The liquid transfer helper merges solutes by identity and rounds to 12 places; amounts carried that way would need checking against the mass rounding here.

## A proposal for later: chemistry during play

This stage works the mass out before play. During play the mass is a fixed number, as before. The real prize is the runtime working out what forms when a student pours a different amount. It needs Emil's yes as its own decision, because it changes shared runtime code that every experiment uses.

- **Where it would hook in.** In the runtime's transfer handling, where liquid is added to a vessel: after the contents merge, call `settle` on the vessel's solutes (in moles) and add the solid formed to the vessel's contents. The weighing after drying would then read the solid from the contents instead of from `{{config.precipitateMassG}}`.
- **What it would change.** Vessels would have to carry dissolved amounts from the start (the step above). The drop test's text, now a teacher setting, would have to follow the vessel: new cloudiness when something is left to react. The chemistry table and `settle` would move to, or be imported by, the runtime.
- **What could break.** Every experiment whose vessels start with empty solutes would form nothing until its contents are filled in. The golden labs are pinned byte for byte and would all need regenerating with Emil's yes. Students are marked against `calculations.ts`, so any mass the runtime forms must round as it does. A step that pours in portions would settle three times; one reaction per call is fine for that, but a second reaction in the same vessel would need more than this stage's `settle`.
