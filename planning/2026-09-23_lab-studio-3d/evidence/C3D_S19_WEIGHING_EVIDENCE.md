# Composable 3D, stage S19: the weighing and making solutions pack

Built 2026-11-22 on `claude/lab-studio-3d`, starting from `7ccefb8` (the heating pack's evidence). Nothing was
pushed, merged or deployed.

The pack lists four techniques: Weigh a Solid, Make a Solution, Dilute a Stock Solution and Hard-Water Practice
Preparation. The first three are now generic parts that an experiment can compose. The fourth is not built: its
dissolving step needs a decision from Emil first. That is question C19 in the plan's `DECISIONS_FOR_EMIL.md`, and
it is explained at the end of this note.

## What now works

There are three new part modules in `scripts/practice3d/parts/`. Each is a template technique and its sheet, made
with `partFrom` like the other generic parts, and each has one composable preset.

- **Weigh a Solid** (`weighing.mjs`, preset `weighing-3d`). The student puts the balance out, sets an empty weighing
  boat on the pan, zeroes the balance with it there, taps the solid on with the spatula, then reads and records the
  mass. Six steps.
- **Make a Solution** (`makingSolution.mjs`, preset `making-solution-3d`). The original's 14 steps, unchanged:
  funnel in the flask, tip the boat in, rinse the boat and funnel in, fill about half way, swirl to dissolve, fill
  to just below the mark, then drop by drop to it, stopper, invert ten times, record what the solution looks like.
- **Dilute a Stock Solution** (`dilution.mjs`, preset `dilution-3d`). The original's 12 steps, unchanged: pour a
  working portion into a beaker, never a pipette in the stock bottle; pump on the pipette, never by mouth; fill to
  the zero mark and deliver to the aliquot's line; water to just below the mark, then drop by drop; stopper;
  invert; work out the dilution factor and the new concentration.

The three hand on to each other. Weigh a Solid passes its weighing boat, and Make a Solution receives a boat.
Make a Solution and Dilute both pass the flask they made up. Dilute receives the stock bottle.

The parts library (`public/techniques-3d/catalogue.json`) now lists all three. In the Studio's experiment mode
their cards are the composable presets. Weigh a Solid has a family of its own, "Weighing". Make a Solution and
Dilute join the "Measurement" family beside Transfer Liquid and Measure Liquid Volume.

**The 3D practice list is unchanged.** The three parts go into `build.mjs`'s catalogue-only list (`TWINS`), not
its practice list. So `public/techniques-3d/index.json` is byte-identical, and the Pack 1 originals keep playing in
3D exactly as before. Each new part writes two files: its practice (`…-practice.json`) and its preset
(`…-3d.json`). A catalogue-only module may now hand `build.mjs` its presets, and the build checks them against
the sheet. Regenerating `catalogue.json` for a new part is what the heating pack did; no other shipped 3D file
changed.

## Where the numbers come from

The three parts' defaults chain into one sum, so every figure has a source:

- 1.060 g of sodium carbonate is 0.0100 mol. The molar mass is 105.9884 g/mol, from
  `src/studio3d/chemistry/substances.json` (IUPAC 2007, Emil's choice in C15). The balance reads to 0.001 g.
- Made up to 100 mL in the flask, that is 0.100 mol/L.
- A 10 mL aliquot of it made up to 100 mL is a tenfold dilution: 0.0100 mol/L.

Other figures:

- The stock container for Weigh a Solid holds 10 g, the Pack 1 original's own default (`reagentStockMassG` in
  `public/techniques/weighing.json`).
- The weighing boat's empty mass is the 1.5 g approved for its model (`tools/blender/equipment/weigh_boat.py`), so
  the part needs no setting for it.
- Make a Solution takes at most 10 g of solid, and Dilute at most a 10 mL aliquot. Both limits are the shipped
  setup rules for the originals (`src/data/standaloneConfigurationSemantics.ts`). Dilute's smallest aliquot is one
  drop, 0.05 mL, the drop size its own steps use.
- "Clear and colourless" is how the 3D scene test describes the made-up solution (`makingSolutionScene.test.ts`);
  sodium carbonate solution has no colour.

The Pack 1 Dilute's stock is a blue dye at a concentration the teacher types; no default is shipped. Here the
default stock is the solution Make a Solution makes, so the three parts agree. A teacher can name another solution.

## The three parts in more detail

**Weigh a Solid.** Four jobs:

- the balance (an analytical balance only);
- the weighing boat (a boat only, because Make a Solution's boat job takes nothing else, so the hand-on works);
- the container the solid comes from (reagent bottle, sample bottle or small vial);
- the tool that moves it (spatula or scoopula).

Two settings: the planned mass, 1.06 g, and the stock container's mass, 10 g. The preset drops the stock mass,
because in an experiment the experiment's bench fills the container. One result: the solid's mass as read, in
grams. One wording input, the solid's name, "sodium carbonate" by default.

The Pack 1 original weighs onto a watch glass. This part weighs onto a boat, so the boat can be handed on. Its
loading step uses the atom Brass Spectrophotometry uses for loading a weighing support
(`atom.transfer.load-solid-onto-weighing-support`); the original's atom names a receiving vessel, and that role
does not list the boat.

**Make a Solution.** Seven jobs: flask, boat, funnel, wash bottle (or the distilled-water bottle), the beaker of
water for the dropping pipette (100, 150 or 250 mL), the dropping pipette and the stopper. Two settings: the solid
in the boat, 1.06 g (at most 10 g), and the solution's appearance. The preset drops the solid's mass: in an
experiment the boat holds what the weighing put there. Two results: the final volume at the mark (mL) and the
student's note on the solution.

The swirl dissolves sodium carbonate by name, as the original does, so the boat must hold sodium carbonate. A
sheet cannot offer a solid as a choice yet, because its materials are liquids and solutions. So the text names
sodium carbonate, as the original's does.

**Dilute a Stock Solution.** Nine jobs: flask, stock bottle, working-portion beaker, graduated pipette, pump, wash
bottle, water beaker, dropping pipette, stopper. Some kinds that the roles would allow are left out, each with its
reason shown to the teacher:

- For the stock bottle, the distilled-water bottle and the 2-propanol bottle, because their models have "Distilled
  water" and "2-Propanol" written on them.
- For the wash bottle, the 2-propanol bottle for the same reason, and the reagent bottle (250 mL) and sample bottle
  (125 mL), because the wash bottle starts with 500 mL of water.

The stock is a material input: the bottle starts holding it and is labelled with its name. Two settings: the
aliquot (0.05 to 10 mL, default 10) and the stock's concentration (default 0.1 M). Four results: aliquot volume
(mL), final volume (mL), dilution factor (unit "x", which is how the runtime records it) and diluted concentration
(M).

The original writes the concentration into the bottle's label. A label is filled from a setting only when the label
is the setting alone, so the concentration moved into the first step's text instead: "Pour about 20 mL of the
0.1 M stock solution into the beaker."

## Additions to shared code or data

None were made.

One change was made to 3D-only code. The material check (`src/studio3d/check/conservation.ts`) used to report
"solid vanished" at Make a Solution's swirl. A dissolve step now counts as a declared change, the same way
precipitating and drying already did: the solid it loses is not reported missing. The dissolved substance was
already followed as dissolved, so nothing disappears from the count. A new test checks this.

Building the fourth technique would need shared changes, so it stopped there. See "What is not done" below.

## Checks

All run on 2026-11-22, after the last change:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: every new subject is **ok** with no findings. That is each part alone, with its
  defaults and with each other kind each job allows, and two copies of each. Weigh a Solid completes in 6 steps,
  Make a Solution in 14 and Dilute in 12. The command still exits 1, for the seven failures already on record:
  the 10 mL cylinder in Transfer Liquid and in Measure Liquid Volume is overfull (S15), and five Dry and Weigh
  subjects stop at the closed oven door (S05, C1).
- Vitest, 3D files only, each with `--pool=forks`:
  - `catalogue`, `experimentEdits`, `lab3d` and `acceptance`: 80 tests, all pass.
  - `connections`, `experimentDocument`, `formula`, `labSteps`, `milestoneA`, `milestoneB`, `results`,
    `sameExperiment`, `share`, `shelfRoutes`, `specialise` and `workedOutMass`: 153 tests, all pass.

The four test files that list parts now list the three new ones. They now also list Heat and Reweigh, which
`c436637` (the heating pack) wrote but did not run:

- `catalogue.test.ts` lists 22 entries.
- `experimentEdits.test.ts` shows the new "Weighing" family, and its count of jobs with a choice is now 25 of 65.
  The heating part added 3 of 11, and this pack 8 of 20.
- `lab3d.test.ts` lists twelve catalogue-only presets, and knows these three parts are kept out of the practice
  list.
- `acceptance.test.ts` checks every kind of each new part, plus Heat and Reweigh's six kinds. Heat and Reweigh
  has its two known heating warnings and nothing else.

**Intentionally not run:**

- the whole Vitest suite (B1);
- `goldenLabs.test.ts`, which no file of this pack touches;
- `home.test.ts`, whose "keeps Home's angle…" failure predates this pack;
- a look in the browser. The Pack 1 originals play exactly as before, since their files are unchanged, and the new
  parts are only in the Studio's library.

## The experiment

`S19_weighing_solutions.experiment.json` is "Make and Dilute a Sodium Carbonate Solution". It composes all three
parts on one bench of 16 items:

1. **Weigh the sodium carbonate** (Weigh a Solid), from a reagent bottle holding 10 g.
2. **Make up the solution** (Make a Solution). It takes the same weighing boat, so what was weighed is what goes
   into the flask.
3. **Dilute the stock** (Dilute), from a bottle labelled "Sodium carbonate solution (0.100 M)", into its own flask
   with its own stopper. It shares the wash bottle, the water beaker and the dropping pipette with step 2.

Three setup fields with the parts' defaults: 1.06 g to weigh, a 10 mL aliquot, and a 0.1 M stock. Two setup
rules: at most 10 g of solid, and at most a 10 mL aliquot.

`S19_weighing_check.mts` builds it as the Studio's check does, then plays it once more and prints what the
chemistry came to. Run from the repo root:

```
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S19_weighing_check.mts planning/2026-09-23_lab-studio-3d/evidence/S19_weighing_solutions.experiment.json
```

Result: **ok, completes in 32 steps** (6 + 14 + 12). No building diagnostics and no findings. The playback:

- the solid's mass, 1.06 g;
- the made-up solution's volume, 100 mL. At the end the flask holds 1.06 g of sodium carbonate in 100 mL, and the
  boat is empty;
- the aliquot, 10 mL, and the diluted volume, 100 mL;
- the dilution factor, 10, and the diluted concentration, 0.01 M. Both calculations pass.

**Why Dilute starts from a bottle and not from the flask just made.** It would be more natural for Dilute to take
its aliquot from Make a Solution's flask. Dilute's stock job is the "liquid source" role, and that role does not
list a volumetric flask. Adding it is a change to shared registry data, so it is the second part of C19. Until
then the experiment's dilution starts from a bench bottle of the same 0.100 M solution.

## The coverage report

`reference/COVERAGE.md` (in the plan folder) was regenerated with the brief's command
(`--entry weighing.solidMassG=2.037`). The script stops when a pack lists a technique that is already a Studio
part, so `scripts/practice3d/coverage.mts` changed first. The "solutions" pack keeps only Hard-Water Practice
Preparation, with a note saying why it waits.

What the report now says differently from the heating pack's version earlier today:

- 11 techniques are Studio parts, up from 8. One other plays in 3D without being a part: Analyze Transmittance of
  a Dilution, from Pack 1.
- The solutions pack is now ranked eighth, last. It costs 2 units of work: the one step kind `pourInto dissolve`
  and one part. "What Makes Hard Water Hard?" needs both it and the vacuum-gravimetry pack. Neither unlocks that
  experiment alone, and when two packs unlock nothing the script puts first the one covering more techniques per
  unit of work. So vacuum gravimetry is seventh, and the solutions pack, coming after it, is credited with the
  experiment.
- Several techniques show more of their atoms and roles already used by a 3D part: for example Make a Solution
  11 of 11 atoms (was 2), Dilute 10 of 10 (was 1), Weigh a Solid 4 of 4 (was 3).

The other packs keep their order and their figures.

## What is not done: Hard-Water Practice Preparation (C19)

This technique is the practice run for "What Makes Hard Water Hard?". The student weighs about 2 g each of sodium
carbonate and calcium chloride into two beakers, measures 20 mL of water for each, pours it in, stirs until each
solid dissolves, then adds the carbonate to the calcium chloride in four portions and watches the precipitate
form.

Every model it needs exists, and the weighing and pouring are kinds 3D has shown. The one hard step is "Stir until
sodium carbonate dissolves" (and its twin for calcium chloride):

- In the 2D technique it is written as a pour from the distilled-water bottle into the beaker, with the stirring
  rod mentioned only in the instruction. 3D would draw it as exactly that: a second pour of water while the card
  says to stir.
- The registry's dissolving atom for a beaker (`atom.dissolve.solid-in-solvent`, in
  `src/domain/registry-src/atoms/gravimetry.json`) allows only a pour.
- The one dissolve 3D can show honestly is the swirl in Make a Solution (`atom.dissolve.swirl-to-dissolve`). That
  atom asks for a "final-volume vessel", which the registry limits to a test tube or a volumetric flask, not a
  beaker. The shared validation (`src/domain/validation.ts`) also accepts only "swirl" as the motion for that
  kind of dissolve.
- The runtime itself already dissolves a named solid in its vessel (`dissolveSoluteId`), and the 3D player already
  animates a stirring rod in a beaker for bench stirring. So the missing pieces are small, but they are in shared
  registry data and shared validation, which this pack may not change without Emil's yes.

C19 asks Emil to choose:

1. **(Recommended) Let a dissolve be done by stirring.** Accept "stir" as the motion in the shared validation, and
   let the beaker dissolving atom be done through the step card, as the swirl is. The 3D-only work then shows the
   rod stirring in the beaker. Then the practice preparation becomes a part with honest steps.
2. **Build it as 2D wrote it.** No shared change, but the bench shows a pour of water where the student should be
   stirring.
3. **Leave it.** The pack ends at three parts, and "What Makes Hard Water Hard?" waits on this technique as well as
   on the vacuum-gravimetry pack.

And separately: **may a volumetric flask be a liquid source?** That is one kind added to the shared "liquid
source" role, after checking the flask model can pour. Then Dilute can take its stock straight from the flask
Make a Solution made. The later absorbance pack's standard solutions and dilution series would chain the same way.

## Known limits

- **The diluted flask's label grows.** After Dilute, the flask's contents read "Sodium carbonate solution +
  Deionized water + Deionized water + Deionized water". The amount of sodium carbonate in it shows as not a number,
  because the stock's solute carries no amount. The Pack 1 original behaves the same with its blue dye. The
  calculations do not use either figure, so they are right.
- **The solid is fixed to sodium carbonate in Make a Solution.** Its swirl dissolves sodium carbonate by name. A
  teacher who weighs another solid in step 1 would be refused at the swirl. A solid material input for sheets
  would fix this; it is 3D-only code.
- **Teacher-set solid amounts.** As the heating pack found, an experiment's bench can make only a liquid's volume a
  setup value, so the 10 g in the reagent bottle is fixed in the document.

## Follow-ups

- **C19**, above: the stirring dissolve, and a volumetric flask as a liquid source.
- **A solid material input for part sheets**, so Weigh a Solid and Make a Solution can name any solid. 3D-only
  code.
- **The Pack 1 Dilute's bottle label.** It reads "Blue dye stock ({{config.stockConcentrationM}} M)". A label is
  filled only when it is the placeholder alone, so the 3D bench may show the placeholder as written. Worth one
  look; changing it is a change to a shipped file.
- **How the Studio judges solid steps.** When it decides which other kinds can do a job, it goes by the step's
  type (`src/studio3d/experiment/specialise.ts`). A solid tipped from a container counts as a pour, and the item it
  lands in counts as filled, as if it were liquid. That may narrow the kinds offered for some solid jobs. Changing
  it would change what parts already in the library offer, so it is listed, not made.

## The commits

- `bc3fe94` The three parts and their presets, the regenerated catalogue, the dissolve rule in the material check,
  and the four test files (with Heat and Reweigh's missing entries).
- The coverage script change: the solutions pack keeps only the practice preparation.
- This note, the experiment document and its check script.
