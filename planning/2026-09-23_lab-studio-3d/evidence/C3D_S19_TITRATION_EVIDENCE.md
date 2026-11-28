# Composable 3D, stage S19: the titration pack

Built 2026-11-23 and 2026-11-24 on `claude/lab-studio-3d`, starting from `fe1b0c4`, the end of the colour and
absorbance pack. A session on Emil's work account built it as far as `14d2c9a` and stopped at its five-hour limit on
2026-11-24. A session on his personal account took it over at 14:17 the same day, finished the last part and the
curves experiment, and wrote this note. Once Emil answered C26 that afternoon, a session on the same account
finished the fruit juice experiment and closed the pack, then made C27's change to the shared runtime once Emil
answered that too. Nothing was pushed, merged or deployed.

The pack lists five techniques from four shipped experiments: Acid-Base Titration, Determining Hydrogen Peroxide
Concentration by Redox Titration, How Much Acid Is in Fruit Juice and Soft Drinks?, and Exploring Acid-Base
Titration Curves. Four of the five techniques are now Studio parts, as nine parts:

- getting the burette ready, through Prepare a Burette;
- the hydrogen peroxide titration, through Standardize the Permanganate, Titrate a Hydrogen Peroxide Sample,
  Average the Standardizations and Average a Sample's Trials;
- the acid-base titration, through Titrate an Acid to an Indicator Endpoint;
- the fruit juice titration, through Count Drops to an Indicator Endpoint and Titrate an Acid and Record its pH
  Curve;
- the titration curves, through Record an Indicator-Free pH Curve.

The fifth technique, Titration Curve Analysis, is left out by C23. It uses an older drop-by-drop burette and a data
collection interface, and no shipped experiment uses it.

Four new 3D models came first: the 50 mL burette, the ring stand with burette clamp, the pH meter and the
phenolphthalein dropper.

All four experiments are saved in the evidence folder and check clean, each with the shipped lab's chemistry,
bottles, words and safety notes:

- `S19_peroxide_titration.experiment.json`: the burette prepared, three standardizations averaged, then two
  samples titrated twice each and averaged. 1,224 steps; every result passes.
- `S19_acid_base_titration.experiment.json`: the burette prepared, then one titration of the unknown acid to a
  faint pink, with the pH read at the endpoint. 208 steps; the acid comes out at 0.0992 M.
- `S19_titration_curves.experiment.json`: the lab's plan question, the burette prepared, a pH curve with no
  indicator, then the lab's interpretation, uncertainty and disposal questions. 185 steps; the pH jumps from
  3.70 to 10.30 across 25.00 mL.
- `S19_fruit_juice_titration.experiment.json`: two drop-count practices, the planning questions and the teacher's
  approval, the burette prepared, then two trials of each drink with the pH read after every addition, and the
  write-up. 1,546 steps; the acid comes out at 0.0992 M in all four trials.

Nothing in the pack changed shared code or data: no file in `src/runtime/`, `src/domain/`, `src/data/`, the 2D
player, the original Studio, `public/techniques/` or `public/labs/` changed, and the registries are as they were.

> Corrected 2026-11-27 (the fidelity review of S00-S20, section 4). That sentence held until the pack's last step.
> Then `eb9cca4` (C27, Emil's "Recommended") changed `src/runtime/titrationProcedure.ts`: the formal pH curve's
> stability review judges the steep part per mL. It is described below under "The runtime's stability review judges
> the steep part per millilitre". After the pack, the review's H6 (`131ceea`, C28 reopened, recorded in
> `DECISIONS.md`) changed the same file again. The decide-curve step takes an opt-in `minimumEquivalenceMultiple`,
> and Record an Indicator-Free pH Curve sets it to 1.2 by default. No 2D content sets it. So the pack and its
> follow-up made two changes to shared runtime code, both approved, and none to `src/domain/`, `src/data/` or the 2D
> content.
>
> Corrected again 2026-11-28 (the review's M11). The four titration parts now start the pipette pump fitted on the
> graduated pipette and need it there for every draw. For that, two atoms in `src/domain/registry-src` list
> `pipette-filler` as an optional role, and `deriveLegacyAttachments` (`src/runtime/attachments.ts`) seats a starting
> item on a holder whose fitting is still free. Both are approved and recorded in `DECISIONS.md`; no 2D content
> changes.
The changes outside the part modules are all 3D code, the shelf's new rule for a full shelf (C26) among them, listed under "What else changed in 3D code". No existing 3D
part's generated file changed; the catalogue was regenerated.

## Emil's answers that shaped the pack

**C23** (asked 2026-11-23): the trial record, the models, and how the student adds titrant. Answered the same day,
"Yes, all three", relayed by the session that started the pack (recorded in `ba3f955`). What it means here:

- The runtime's titration record stays as it is, and no shared code changes. The shipped trials start by draining
  "any residual titrant" from a burette that is empty, a pour the shared intent check refuses before the runtime
  sees it. The 3D parts leave that step out: in 3D the burette always starts empty.
- Four models, made one at a time in this order: the 50 mL burette, the ring stand with burette clamp, the pH
  meter and the phenolphthalein dropper. The acid and the sodium hydroxide go in the existing reagent and sample
  bottles, with their labels. Items on a shipped bench that no step uses stay off the 3D bench.
- The student types how much titrant to add on the step card, from 0.01 mL up to the teacher's largest addition.
  A stopcock the student holds open is a separate question for later.

**C24** (asked 2026-11-23): the burette's scale. **C25** (asked 2026-11-23): how the pH meter is carried. Both
answered the same day, "Yes, both", relayed by the session that started the pack (recorded in `ba0c93a`):

- The burette has real lines 0.1 mL apart. The model check, which wants a scale's lines as fine as the catalogue's
  0.05 mL, has one named exception for it (`READ_BETWEEN_LINES` in `tools/blender/validate_equipment3d.py`): the
  0.05 mL is how finely a student reads between lines. The catalogue is unchanged.
- While dragged, the pH meter is carried standing on its case, raised by the 167 mm it rests at. Before, its
  origin (the electrode's top) rode just above the bench, so the case hung under the bench top. It is the only
  item that rests upright and lifted, so nothing else is carried differently.

**C26** (asked 2026-11-24): the fruit juice bench does not fit on the shelf. Answered the same day, "Recommended",
relayed by the session that started the pack (recorded in `864a725`):

- The fruit juice experiment uses one bottle of the lab's 0.10 M sodium hydroxide for both practices and the
  burette, where the shipped lab has two bottles of the same base, and one test tube for both practices: the HCl
  practice empties and rinses it, and the acetic acid practice uses it next. What the student does is unchanged.
- When the items in the teacher's order would overfill a tier, the 3D shelf places them again longest first, each
  on the tier with more room left, and each tier still runs left to right in the teacher's order. A shelf that fits
  in the teacher's order is placed exactly as before, and a test pins it.

**C27** (asked 2026-11-24): the runtime's stability review can accept a weak acid's or weak base's pH curve before
its steep rise. Answered the same day, "Recommended", relayed by the session that started the pack: the review now
judges the steep part by its pH change per millilitre, in shared code (see "What else changed").

**C28** (asked 2026-11-24): what measuring C27's change showed. It fixes more than C27 said for the strong acid,
and less for the weak pairings. Answered the same day, "Recommended", relayed by the session that started the pack:
C27's change stays and no code changes. The weak pairings' early finish and the rare stuck trial stay as known
limits, open until someone has a sourced figure for how steep a real jump is.

No question to Emil from this pack is still open.

## The models

All four are under `tools/blender/equipment/`, packed into `public/assets/equipment-3d/v1/`, and validated with
`validate_equipment3d.py` in every validation pack that includes them, with no failures. None loses a triangle in
compression (`benchCost.test.ts`), and `modelCosts.json` was regenerated each time.

- **The ring stand with burette clamp** (`ring_stand_clamp.py`, `3ec7b20`, 31,656 bytes). The existing ring
  stand's cast base with a 750 mm rod, the longest a clamp stand comes in by Wikipedia's "Clamp stand" article,
  since a 50 mL burette is 750 mm tall. The clamp's rubber-padded prongs hold the burette's tube at its sides, so
  the scale stays in view from the front. Its two anchors are the catalogue's two places: the burette's tip 10 mm
  inside the neck of a 250 mL flask standing on the base, and that flask's place on the base. The clamp's height
  and the tip's depth are drawn, not sourced. `_stand.py` was split so this stand reuses the base and rod; the
  ring stand and funnel stand build exactly as before (compared in Blender), and their files were not rebuilt.
- **The pH meter** (`ph_meter.py`, `5655050`, 76,184 bytes). A benchtop case 216 x 178 x 57 mm, the size of Sper
  Scientific's meter 860031, with the display and four keys on a sloping top and no maker's name. The electrode is
  12 mm across and 150 mm long, the size of Sensorex's pH1400, on a stainless rod and arm, with a cable to the
  case's back. Its origin is the electrode's top, which the 250 mL flask seats 10 mm above its rim; from there the
  case reaches the bench 167 mm below, and the model's rest lifts it by the same amount. The electrode leans 4
  degrees to clear both the flask's neck and the burette's tip; checks in the module test each clearance.
- **The phenolphthalein dropper** (`phenolphthalein_dropper.py`, `99558b1`, 78,132 bytes). A 30 mL plastic
  dropping bottle with a white spouted cap whose small overcap hangs open: 34.29 mm across and 99.06 mm tall, from
  Thermo Scientific's listing of the Nalgene 2411-0030, and 76.2 mm to the neck's top, from US Plastic's listing of
  the same bottle. Nothing is printed on it. It is a dropping bottle rather than the 2D picture's glass dropper
  because the shipped indicator step is a pour, and the bench pours by tipping the source about its lip: here the
  lip is the spout's tip, so a thin stream runs from the tip into the flask.
- **The 50 mL burette** (`burette_50ml.py`, `8c63a5c`, 219,068 bytes of a 250,000 budget). 750 mm long, its origin
  at the tip, with a glass stopcock and a seat at the top for the filling funnel. The scale reads 0 at the top and
  50 at the foot, with numbered lines every 1 mL, middle lines every half mL and short lines every 0.1 mL. Sizes and
  scale follow DURAN's 50 mL class AS burette (Buch & Holm item 7022044; Hirschmann part 9.270 163).
  `titrationFits.test.ts` checks that the clamped burette's tip sits 10 mm inside the neck of a 250 mL flask on the
  stand's base, that the pH meter seats there beside it, and that the dropper's drops leave the spout above the
  liquid.

## What else changed in 3D code

- **The automatic check plays a titration** (`src/studio3d/check/answers.ts`, `autoPlay.ts`; `d8390bf`). It adds
  titrant in large portions, then small ones near the equivalence volume worked out from the step's own model. It
  accepts a faint pink, finishes a pH curve when the runtime allows, picks the accepted endpoint as the equivalence
  point and works out a curve's concentration. To accept an endpoint the runtime wants the colour watched for 5
  seconds by the computer's clock; the check moves the clock on for that one call and puts it back. A student
  simply waits. `titrationLoop.test.ts` plays the four shipped 2D titration experiments, compiled, through the 3D
  step path, each without its empty-burette drain step.
- **A part's steps can branch** (`src/studio3d/experiment/specialise.ts`, `scripts/practice3d/common.mjs`;
  `883b8c6`). The trials loop (add, swirl, decide) and offer a restart; before this, a part's steps had to run in
  one line. Every existing part rebuilt byte for byte.
- **Experiment documents carry titration models** (`document.ts`, `compose.ts`, `share.ts`, `experimentEdits.ts`;
  `58e32a0`), as they already carried chromatography models. Adding a titration part in the Studio copies its
  model in; removing the last part that uses one takes it out.
- **The pH meter is carried standing on its case** (`src/studio3d/bench/scene/carryLift.ts`, `BenchEngine.ts`;
  `71a411e`), as C25 allowed. `carryLift.test.ts` pins it, and that no other model is raised.
- **The part check types a stand-in answer** at a required free-text step that no shipped experiment answers
  (`src/studio3d/check/checkPart.ts`; `3a0924e`): only text the student writes, as the pH-curve part's
  justification is. An experiment that leaves such an answer out still stops when the experiment itself is checked.
- **A formal pH curve is finished one millilitre past equivalence** by the automatic player (`answers.ts`;
  `532f145`), not as soon as the runtime allows. See C27 and C28 under the known limits.
- **The runtime's stability review judges the steep part per millilitre** (`src/runtime/titrationProcedure.ts`), as
  C27 allowed. This is the pack's one change to shared runtime code. The review used to take the recorded change
  that moved the pH most as the curve's steep part; it now takes the change with the largest pH change per millilitre
  added. Everything else in the review is as it was: that change must still move the pH more than the configured
  threshold (0.12 in the shipped lab), the last two changes must each be at or below it, and at least 6 mL must be
  recorded after it. New cases in `src/runtime/__tests__/titrationProcedure.test.ts` pin it with the shipped lab's
  settings:
  - adding 5 mL portions to a millilitre short of equivalence, then 0.1 mL, the acetic acid curve now finishes at
    26.10 mL instead of 19.20 (equivalence 20.00) and the ammonia curve at 24.85 instead of 17.95 (18.75);
  - 5 mL first and then 0.5 mL at a time, the hydrochloric acid curve now finishes at 31 mL instead of 11 (25);
  - the shipped strong acid run still finishes at 31.10 mL, and 1 mL at a time at 31.

  What changes in 2D: the 2D player's route for the formal pH curve technique, and any 2D lab a teacher composes
  with that technique, run through this code and change the same way. The shipped titration curves lab is played on
  its own 2D page (`src/investigations/acidBaseTitrationCurves/`), which works the steep part out per addition and
  checks it in its own route code, never reaching this review, so it does not change; it now judges the steep part
  differently from the runtime. No 2D file was edited. The 3D automatic player's runs do not change either: it
  already finished each weak pairing a millilitre past equivalence, where the jump is the steepest change by either
  rule.
- **The model tools:** the burette's named exception (C24); `build_equipment3d.py` lifts a model that rests
  lifted, the pH meter, for its thumbnail and review renders; `_fits.py` holds the burette's sizes, which the meter
  checks its clearances against.
- **A full shelf is placed longest first** (`src/studio3d/adapters/shelfSpots.ts`; `59f7871`), as C26 allowed.
  The shelf deals its items to the two tiers in the teacher's order, as before; only when that would overfill a
  tier does it deal them again longest first, each to the tier with more room left. Either way each tier stands its
  items left to right in the teacher's order. `shelfRoutes.test.ts` pins that of the 51 shelves the 3D labs, parts
  and saved experiments start with, only the fruit juice one is placed the new way; the three calculation parts
  start with an empty shelf. A one-off comparison of every one of those shelves under the old and new code found the
  same: only the fruit juice shelf changed, and it was the only one that overflowed before. `shelfSpots.test.ts`
  tests the fruit juice shelf in its own right: nothing overflows, the two longest items go to different tiers, and
  items keep their spots as others leave the shelf.
- **The tests' shared helpers** (`src/studio3d/__tests__/support/experimentLibrary.ts`; `f66ef65`): five tests of
  composed experiments carried the same copies of the library loader and build helpers. They now share one, which
  also holds the Studio session the titration experiments are built with. No test changed what it checks.

## The parts

Every titration trial is built from one set of shared steps in `scripts/practice3d/parts/titrationSteps.mjs`: fill
the clamped burette through the funnel, clear the tip and check it for bubbles, read and record the starting
volume, measure the sample into the flask, then add, swirl and look until the student decides to stop, and read and
record the final volume. A rejected trial can be emptied, rinsed and started again. The steps run in three ways: to
an indicator endpoint, along a pH curve with an indicator, and along a pH curve with none. Each part names the
items it works with, so the same steps also run in a test tube from a bottle (the drop-count practice). Each
part's own file is ready to compose, with the shipped lab's numbers as its defaults; the three parts that read
another part's result also have a preset that drops the stand-in value they use when played alone. (Measure Liquid
Volume was already built this way.)

"Played alone" below means `npm run c3d:check -- --parts`, which plays each part with its defaults and with every
equipment swap it allows.

**Prepare a Burette** (`burettePreparation.mjs`, part `burette-preparation`; `00ea6f5`, `2e0b50f`) in five steps:

1. stand the ring stand with burette clamp on the bench;
2. clamp the 50 mL burette in it;
3. stand the titration flask under the tip, the 250 mL or the 125 mL Erlenmeyer;
4. condition the burette with 1 mL of the titrant;
5. drain that into the waste beaker.

It hands the burette on, and the trials after it share its stand, flask, titrant bottle and waste. The titrant
played alone is the hydrogen peroxide titration's permanganate. Both flask sizes play.

**Standardize the Permanganate** (`permanganateStandardization.mjs`, part `permanganate-standardization`;
`96038e1`). One standardization trial of the hydrogen peroxide titration: measure 10 mL of the iron(II) standard
in the cylinder, acidify it, fill the burette, clear the tip, titrate to the first lasting faint pink, and work out
the permanganate's molarity. 136 steps played alone, ok with all 16 swaps.

**Titrate a Hydrogen Peroxide Sample** (`peroxideSample.mjs`, part `peroxide-sample`, preset
`peroxide-sample-standardized-3d`; `43c664c`). One sample trial: measure 1 mL of the sample with the graduated
pipette, acidify it, fill the burette, titrate to the first lasting faint pink, and work out the percent hydrogen
peroxide from the permanganate's standardized molarity. That molarity is read from an earlier part; played alone,
the lab's 0.020408 M stands in, as a value the teacher notes. The preset drops it. The chemistry defaults to Sample
A. 170 steps played alone, ok with all 14 swaps.

**Average the Standardizations** and **Average a Sample's Trials** (`standardizationMean.mjs`, `sampleMean.mjs`,
both from `trialMean.mjs`; parts `standardization-mean` and `sample-mean`, presets
`standardization-mean-of-trials-3d` and `sample-mean-of-trials-3d`; `fb74fac`). The lab's mean of three
standardizations, accepted within 0.0005 M, and of a sample's two trials, within 0.15 percentage points. Each
trial's result is read from that trial; played alone, noted values stand in (7 and 5 steps), and the presets drop
them. The mean is a formula over the trials' answers, because the compiler renames every name in the runtime's own
list of averaged results.

**Titrate an Acid to an Indicator Endpoint** (`indicatorTitration.mjs`, part `indicator-titration`; `4f441e9`).
The acid-base titration's trial: measure 25 mL of the acid in the cylinder, add 0.1 mL of phenolphthalein, fill the
burette, titrate with 0.100 M sodium hydroxide to the first faint pink that lasts, read the pH at the endpoint with
the pH meter, and work out the acid's molarity, accepted within 0.0005 M. 203 steps played alone, ok with 7 of its
9 swaps. The two that fail are too small for the lab's amounts: a 100 mL volumetric flask for the 120 mL acid
bottle, and the 10 mL cylinder for 25 mL (the Studio warns of the cylinder).

**Titrate an Acid and Record its pH Curve** (`phCurveTitration.mjs`, part `ph-curve-titration`; `3a0924e`). One
beverage trial of the fruit juice titration: measure 10 mL of the drink with the graduated pipette, read the pH
after each addition to the first lasting pink and on past it, pick the equivalence volume from the curve, justify
it and have it approved, work out the acid's concentration, and compare the indicator with the curve. 178 steps
played alone, ok with all 7 swaps.

**Count Drops to an Indicator Endpoint** (`dropCountPractice.mjs`, part `drop-count-practice`; `14d2c9a`). The
fruit juice titration's warm-up: 5.0 mL of 0.10 M acid and phenolphthalein in a test tube, then 0.10 M sodium
hydroxide from its bottle one counted drop at a time, mixed, looked at and written down after each, to the first
colour change that lasts. No drop volume is claimed and nothing is worked out, so it has no results. Its chemistry
is the lab's HCl practice; the acetic acid practice is a second copy with the lab's other practice chemistry and
its own words on the indicator. 413 steps played alone, ok with all 7 swaps. The shipped titles that call the test
tube a flask now name the test tube.

**Record an Indicator-Free pH Curve** (`formalPhCurve.mjs`, part `formal-ph-curve`; `96fc9d6`). The titration
curves experiment's trial: measure 25 mL of the sample in the 25 mL cylinder, add no indicator, read the pH after
every addition and record each volume and pH, and finish only when the runtime's stability review allows. Its
teacher settings keep the lab's limits: the sample 10 to 25 mL, the largest addition 0.1 to 5 mL, delivery up to
50 mL, and the review's 0.12 pH, two readings and 6 mL past the steepest change. Which pairing is titrated is two
settings, the pairing and its chemistry, which must name the same one; the help text says so. It carries the lab's
three pairings. 176 steps played alone, ok with 7 of its 9 swaps; the two failures are the same two sizes as the
indicator part's.

## The experiments

Each was put together in a test with the Studio's own edits, as a teacher would (add a part, share its items,
connect a result, set a material or a bench bottle), and the test checks the result equals the saved file. None is
shipped.

**Determining Hydrogen Peroxide Concentration** (`S19_peroxide_titration.experiment.json`,
`peroxideTitration.test.ts`; `60adc75`). Prepare a Burette; three copies of Standardize the Permanganate and their
average; then Samples A and B, two trials each, each pair averaged. One bench of 13 items: the lab's 15 less the
pipette pump and the stirring rod, which no step uses (14 since 2026-11-28: the pump is fitted on the pipette, which
starts on the bench; the review's M11). The lab's three chemistries, safety notes and first three
learning goals (the fourth, the class comparison, has no part). It builds to 204 steps and the 3D check plays it in
1,224, leaving only the six branches no default answer takes in each trial. Every result passes:

- each standardization takes 9.8 mL, and the permanganate comes out at 0.020408 M, three times and on average;
- Sample A takes 17.25 mL and comes out at 2.9936 % hydrogen peroxide; Sample B takes 34.5 mL, 5.9872 %;
- the 250 mL waste beaker ends 218.3 mL full, so it can take at most one restarted trial.

The test also plays the branches the check leaves: a second purge of the tip, and a trial thrown out and done
again. One thing was done by hand, because the Studio has no control for a part's chemistry: the two Sample B
trials are bound to the lab's Sample B chemistry.

**Acid-Base Titration** (`S19_acid_base_titration.experiment.json`, `acidBaseTitration.test.ts`; `8a9fe46`).
Prepare a Burette with the 0.100 M sodium hydroxide, then one Titrate an Acid to an Indicator Endpoint of 25 mL of
the unknown acetic acid. One item for each of the lab's eleven, named and filled as the lab's; the acid is in a
sample bottle and the base in a reagent bottle (C23). The lab's chemistry, safety notes and last three learning
goals. Its first goal is left out: it asks the student to condition the burette through the funnel, and 3D
conditioning pours straight from the bottle. It builds to 36 steps and the check plays it in 208, with the same six
branches left. The burette reads 0.20 mL before and 25.00 mL after, the pH at the endpoint is 8.73, and the acid
comes out at 0.0992 M, which passes. The test also plays a second purge and a trial thrown out and done again.

**Exploring Acid-Base Titration Curves** (`S19_titration_curves.experiment.json`, `titrationCurves.test.ts`;
`532f145`). The lab's plan question; Prepare a Burette with the lab's titrant; Record an Indicator-Free pH Curve;
then the lab's interpretation, uncertainty and disposal questions, as the experiment's own notebook steps with the
lab's words. One item for each of the lab's ten, named and filled as the lab's; all three learning goals and all
three pairings' chemistries. It builds to 39 steps and the check plays it in 185, with the same six branches left.
With the default pairing, 25 mL of 0.1 M hydrochloric acid and 0.1 M sodium hydroxide:

- the pH is 1.00 at the start, 3.70 at 24.90 mL, 7.00 at 25.00 mL and 10.30 at 25.10 mL;
- the curve is finished at 31.10 mL, pH 12.04, after the stability review, with 32 points recorded;
- the burette reads 0.20 mL before and 31.30 mL after.

The test also changes the two pairing settings, as a teacher would, and plays the other two pairings to the end:

- the weak acid, 0.08 M acetic acid: pH 2.92 at the start, 4.74 at 10 mL (half-way, the pKa), 7.04, 8.70 and
  10.35 at 19.90, 20.00 and 20.10 mL, and 12.08 at 26.10 mL;
- the weak base, 0.075 M ammonia titrated with 0.1 M hydrochloric acid: pH 11.06 at the start, 6.98, 5.31 and 3.64
  at 18.65, 18.75 and 18.85 mL, and 1.91 at 24.85 mL.

A pairing given another pairing's chemistry is refused by the runtime at the trial's first reading, so the check
stops there. The test plays the thrown-out trial done again as well.

**How Much Acid Is in Fruit Juice and Soft Drinks?** (`S19_fruit_juice_titration.experiment.json`,
`fruitJuiceTitration.test.ts`; `c9cbeaf`). Seven parts: Count Drops to an Indicator Endpoint twice, for the lab's
hydrochloric and acetic acid practices; Prepare a Burette with the 0.10 M sodium hydroxide; then Titrate an Acid and
Record its pH Curve four times, two trials of each drink. The lab's planning questions and the teacher's approval
come after the practices, and its class comparison and postlab reasoning after the last trial, as the experiment's
own steps with the lab's words. The lab's four chemistries, safety notes and all four learning goals. One thing was
done by hand, because the Studio has no control for a part's chemistry: the acetic acid practice and the two
Beverage B trials are bound to the lab's own.

The bench has 15 items. Of the lab's 23, six stay off because no step uses them: the sample rack, the
student-chosen indicator's bottle, the pH paper, the stirring rod, the pipette pump and the 0.25 M sodium hydroxide
option. Two more are shared, as C26 allowed: the second bottle of 0.10 M sodium hydroxide and the second practice
test tube. Thirteen go on the shelf's two tiers and fill 1,068 mm of each tier's 1,132; the ring stand and the pH
meter stand at the side station. Since 2026-11-28 the pump is on the bench too, fitted on the pipette, which starts
on the bench, not the shelf (16 items; the review's M11).

It builds to 214 steps and the 3D check plays it in 1,546, leaving only the branches no default answer takes in
each practice and trial. Every result passes:

- the HCl practice reaches the first lasting pink after 101 drops (5.05 mL), the acetic acid practice after 100
  (5.00 mL), each from 5 mL of 0.1 M acid;
- in each trial the burette reads 0.20 mL before and 10.12 mL at the endpoint, the curve is finished at pH 10.40,
  and the acid comes out at 0.0992 M;
- the one bottle of base gives the practices 10.05 mL and the burette 81.51 mL, and ends with 158.44 mL left.

The test also plays the branches the check leaves: the HCl practice and a beverage trial thrown out and done again,
a second purge of the tip, and a curve carried on past the point where it could be finished.

## Where the numbers come from

Every number a student sees comes from a shipped file, as C23 found:

- The hydrogen peroxide titration: `public/labs/hydrogen-peroxide-redox-titration.json`. Its three chemistries
  (the 0.1 M iron(II) standard, 10 mL, five to one; Samples A and B, 0.88 M and 1.76 M, 1 mL, five to two, 34.0147
  g/mol and density 1; the permanganate, 0.020408 M), its bench bottles and their amounts. The steps, the two
  means' tolerances (0.0005 M and 0.15) and the trial's settings: `public/techniques/redox-titration.json`.
- The acid-base titration: `public/labs/acid-base-titration.json`. Its chemistry (0.0992 M acetic acid, 25 mL,
  its acid constant 1.753 x 10^-5 with its NIST source; 0.100 M sodium hydroxide), its eleven items, the 0.05 mL
  endpoint window, the 5 second wait and the 0.1 mL of indicator. The steps, the indicator's change at pH 8.2 and
  the molarity's tolerance (0.0005 M): `public/techniques/titration-endpoint.json`.
- The fruit juice titration: `public/labs/beverage-acidity.json`. The two drinks' chemistry (0.0992 M, 10 mL), the
  two practices' (0.1 M, 5 mL), the bench. The steps: `public/techniques/beverage-ph-volume-titration.json`.
- The titration curves: `public/labs/acid-base-titration-curves.json`. The three pairings' chemistries, the trial's
  settings (25 mL, 5 mL largest addition, 0.12 pH, two readings, 6 mL), the ten items, and the plan,
  interpretation, uncertainty and disposal steps. The trial's steps:
  `public/techniques/ph-volume-formal-titration-trial.json`.
- The models' sizes: as listed under "The models", with what is drawn rather than sourced said there.

## Checks

Run on 2026-11-24 after the last change (the coverage script's pack list):

- `npm run typecheck`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe.
- `npm run c3d:check`: every shipped experiment as before, no failures.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: exits 1, for the 11 failures on record. Seven are older: the 10 mL cylinder in
  Transfer Liquid and Measure Liquid Volume, and five Dry and Weigh subjects at the closed oven door (S05, C1).
  Four are this pack's: the indicator part and the indicator-free curve part each fail with the 100 mL volumetric
  flask and the 10 mL cylinder. Every other run of the nine new parts is ok: 68 of 72.

Vitest, with `--pool=forks`, only the files this pack touched or added:

- for C27's change: `npm run typecheck` exits 0; the runtime's `titrationProcedure` test (three new cases) and the 3D
  `titrationCurves`, `titrationLoop`, `titrationFits`, `acidBaseTitration`, `fruitJuiceTitration` and
  `peroxideTitration` tests pass (7 files, 30 tests); `practice3d:check` and `c3d:check` exit 0. The measurements in
  C28 came from a one-off script outside the repository that uses the runtime's own pH model.
- after `c9cbeaf`, closing the pack: `fruitJuiceTitration`, `shelfSpots`, `shelfRoutes`, `shelfCarry` and
  `shelfList` (41 tests). All pass. `typecheck`, `practice3d:check`, `c3d:check` and `registries:check` exit 0 again,
  and `c3d:check -- --parts` exits 1 with the same 11 failures, none about the shelf.
- after `532f145`, in the session that wrote this note: `titrationCurves`, `acidBaseTitration` and `peroxideTitration` (10 tests);
  `acceptance`, `titrationLoop` and `titrationFits` (18); `catalogue`, `lab3d` and `experimentEdits` (73). All pass.
- earlier, in the work account's session, with each commit: the new parts' and experiments' own tests, the list
  tests, `carryLift`, `modelAbilities` and `benchCost`. Up to `60adc75` it also ran the whole `src/studio3d` folder,
  which passed but for the known `home.test.ts` camera test (Paper Chromatography at 1907 x 897), which predates S17.

**Intentionally not run:**

- the whole Vitest suite, and the whole `src/studio3d` folder after `60adc75`. Seat A's `AGENTS.md` allows only
  narrowly relevant tests, so only the files above were run;
- a look in the browser at 1536 by 864 (step 7 of the brief). No titration part or experiment has been seen on
  screen. The parts are only in the Studio's library and the experiments are not shipped, so seeing one means
  loading it into Studio 3D by hand.

## The coverage report

`reference/COVERAGE.md` in the plan folder was regenerated on 2026-11-24 with the brief's command
(`--entry weighing.solidMassG=2.037`). The titration pack in `scripts/practice3d/coverage.mts` now lists only
Titration Curve Analysis, with a note on what was built. What the report says now:

- 20 of the 42 techniques in the 2D catalogue are Studio parts, up from 16; 21 do not play in 3D, down from 25.
- All four titration experiments count as unlocked, and all four now pass the 3D check (the fruit juice one since
  C26).
- The report names one part per technique, so Redox Titration shows as "Prepare a Burette", the first of its five.
  It also lists one step kind of the shipped redox technique as not shown in 3D, the review that accepts the
  standardizations' mean: the 3D average works it out as a calculation instead.
- The titration pack is now last, for 6 units of work with no experiment to unlock: Titration Curve Analysis's
  part, its model of the unknown acid, its two step kinds, and two model abilities (a reading on the 250 mL beaker,
  and drops from the burette).
- The qualitative tests pack moved up to second and now counts two more models, the 0.100 M sodium hydroxide
  bottle and the indicator dropper bottle (17 units of work, from 15). The titration pack counted them before; by
  C23 it never needed them. Whether the qualitative pack needs them is for that pack to find out.

## Known limits

- **The pH curve can still be finished too early with a weak acid or weak base (C28).** Judging the steep part per
  millilitre (C27) stops a large first addition passing for the steep rise, but not steady small additions. Adding
  1 mL or 0.5 mL at a time from the start, the review accepts the acetic acid and ammonia curves at 7 mL, as it did
  before: the start of a weak acid's curve rises about 0.5 pH per mL, faster than its buffer region's 0.1, so the
  start passes for the steep part and the buffer region for the levelled-off part. In 20,000 runs of random additions
  between 0.1 and 5 mL, the weak pairings finished before equivalence in a little over half, under either rule. The
  strong acid, the shipped default, finished early in about a quarter of them under the old rule and in none under
  the new one. The automatic player goes a millilitre past equivalence, so the tests record the full curve. Emil
  kept it so (C28): this stays open until someone has a sourced figure for how steep a real jump is.
- **A weak-pairing trial can rarely get stuck (C28).** In under half a percent of those random weak-pairing runs,
  and in none of the strong acid's or of any regular way of adding, the review can no longer accept the curve: a
  tiny addition just past the jump is steeper per millilitre than the jump itself was, yet moves the pH 0.12 or less.
  The student must choose "Dispose and restart trial". The old rule never did this. Emil kept this too (C28), open
  on the same sourced figure.
- **The fruit juice shelf is nearly full.** Its two tiers hold 1,068 mm of 1,132 each, so a teacher who adds much
  more to that experiment will find it does not fit. A longer shelf or a third tier would be a change to the shelf
  model and every experiment's layout (C26's third option), left for later.
- **The Studio has no control for a part's chemistry.** In the hydrogen peroxide experiment, Sample B's trials
  were bound to its chemistry by hand. In the curves experiment the pairing is two settings that must agree, and a
  mismatch is only caught when the first reading is refused, not in the Studio.
- **No stopcock.** The student types each addition on the step card (C23).
- **The waste beaker is small for restarts.** The hydrogen peroxide experiment's single 250 mL waste ends 218.3 mL
  full, so a second restarted trial in one run would overflow it.
- **Left off the benches, as no step uses them:** the pipette pump (until 2026-11-28, the review's M11) and stirring
  rod (hydrogen peroxide, fruit juice), the sample rack, the student-chosen indicator's bottle, the pH paper and the 0.25 M sodium hydroxide
  option (fruit juice). The fruit juice bench also shares one bottle of base and one practice test tube where the lab
  has two of each (C26).
- **Learning goals left out:** the hydrogen peroxide lab's class comparison (no part), and the acid-base lab's
  conditioning through the funnel (3D conditions straight from the bottle).
- **The standardizations' mean is a calculation,** not the shipped review step, as the coverage report shows.
- **Two sizes too small for the lab's amounts,** the 100 mL volumetric flask as the acid or sample bottle and the
  10 mL cylinder for 25 mL, are offered as swaps and fail the part check, as other parts' too-small sizes do.
- **The 5 second wait is the computer's clock.** The automatic check moves it on for the one call that accepts an
  endpoint. Students simply wait.

## Follow-ups

- **Closing the weak pairings' early finish and the stuck trial** (C28 kept both as known limits): the review would
  need a sourced figure for how steep a real jump is, which no shipped file gives. Shared runtime code, so it needs
  Emil's yes.
- **A Studio control for a titration part's chemistry,** so a teacher can bind a trial to a sample's chemistry, or
  pick a curve's pairing with one choice. 3D Studio work.
- **A stopcock control,** if Emil wants one (C23 left it for later).
- **A look in the browser** at each saved experiment at 1536 by 864, including the burette's level falling, the
  flask's colour and the meter's reading as the student titrates.
- **Titration Curve Analysis,** only if a shipped experiment comes to use it.
- **A longer shelf or a third tier,** if a bench ever needs more than the two tiers hold (C26's third option).

## The commits

- `d8390bf` The automatic check plays a titration loop; `titrationLoop.test.ts`.
- `ba3f955` Emil's answer to C23 recorded in `DECISIONS.md`.
- `3ec7b20` The ring stand with burette clamp.
- `5655050` The pH meter.
- `99558b1` The phenolphthalein dropper.
- `ba0c93a` Emil's answers to C24 and C25 recorded in `DECISIONS.md`.
- `8c63a5c` The 50 mL burette, with real 0.1 mL lines.
- `71a411e` The pH meter carried standing on its case (C25).
- `883b8c6` A part's steps can branch.
- `00ea6f5` Prepare a Burette.
- `2e0b50f` Prepare a Burette also stands the flask under the burette.
- `96038e1` Standardize the Permanganate, and the shared trial steps.
- `43c664c` Titrate a Hydrogen Peroxide Sample.
- `fb74fac` Average the Standardizations and Average a Sample's Trials.
- `58e32a0` Experiment documents carry titration models.
- `60adc75` The hydrogen peroxide experiment and its test.
- `4f441e9` Titrate an Acid to an Indicator Endpoint.
- `f66ef65` The experiment tests' shared helpers.
- `8a9fe46` The acid-base experiment and its test.
- `3a0924e` Titrate an Acid and Record its pH Curve, and the part check's stand-in answers.
- `14d2c9a` Count Drops to an Indicator Endpoint.
- `96fc9d6` Record an Indicator-Free pH Curve.
- `532f145` The titration curves experiment and its test; the automatic player's formal curve one millilitre past
  equivalence.
- `d480049` This note and the coverage script's pack list.
- `864a725` Emil's answer to C26 recorded in `DECISIONS.md`.
- `59f7871` A full shelf placed longest first (C26).
- `c9cbeaf` The fruit juice experiment and its test.
- `c778d71` This note brought up to date, and the coverage script's note on the fruit juice experiment.
- `eb9cca4` Emil's answer to C27 recorded in `DECISIONS.md`, the runtime's stability review judging the steep part
  per millilitre with its test, and this note.
- The last commit: Emil's answer to C28 recorded in `DECISIONS.md`, and this note.
