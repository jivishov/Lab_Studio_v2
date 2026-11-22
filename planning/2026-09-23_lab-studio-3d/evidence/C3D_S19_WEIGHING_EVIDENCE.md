# Composable 3D, stage S19: the weighing and making solutions pack

Built 2026-11-22 on `claude/lab-studio-3d`, starting from `7ccefb8` (the heating pack's evidence). Nothing was
pushed, merged or deployed.

The pack lists four techniques: Weigh a Solid, Make a Solution, Dilute a Stock Solution and Hard-Water Practice
Preparation. All four are now covered by generic parts that an experiment can compose. The first three became
parts of their own in the morning. The fourth needed Emil's yes to C19 (two small shared changes, made in
`e6839cc`). It then became the part Dissolve a Solid, and the 3D player now shows a solid being stirred until it
dissolves. With the same yes, a volumetric flask can now be poured from, so Dilute takes its stock from the flask
Make a Solution has just filled.

One new question came out of that chaining, C20 in the plan's `DECISIONS_FOR_EMIL.md`. When Make a Solution ends,
its flask is stoppered, and nothing took the stopper out before Dilute poured from it. Emil answered "Take stopper
out", and that is now built: when Dilute's stock arrives stoppered, Dilute begins by taking the stopper out. It is
explained under "The stopper on the stock flask (C20)" below.

## What now works

There are four new part modules in `scripts/practice3d/parts/`. Each is a template technique and its sheet, made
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
- **Dissolve a Solid** (`dissolving.mjs`, preset `dissolving-3d`), built on Hard-Water Practice Preparation. It is
  the step that technique does twice. Nine steps: tip the weighed solid from the boat into a beaker and rinse the
  boat in; measure about 20 mL of water in a 25 mL cylinder and pour it in; stand the rod in the beaker; stir until
  the solid has dissolved; record what the solution looks like; rinse the rod back into the beaker and lift it out.

The rest of Hard-Water Practice Preparation is parts already. Its two weighings are Weigh a Solid, and adding the
carbonate in portions while stirring is Precipitation. So the practice is not a part of its own: an experiment
composes it from Weigh a Solid, Dissolve a Solid and Precipitation. That follows the brief's rule that a part
should not be one that only its own experiment can use.

The four hand on to each other. Weigh a Solid passes its weighing boat, and both Make a Solution and Dissolve a
Solid receive a boat. Make a Solution and Dilute pass the flask they made up, and Dilute receives its stock
container, which may now be that flask. Dissolve a Solid passes its beaker.

The parts library (`public/techniques-3d/catalogue.json`) lists all four. In the Studio's experiment mode their
cards are the composable presets. Weigh a Solid has a family of its own, "Weighing". Make a Solution, Dilute and
Dissolve a Solid join the "Measurement" family beside Transfer Liquid and Measure Liquid Volume.

**The 3D practice list is unchanged.** The four parts go into `build.mjs`'s catalogue-only list (`TWINS`), not its
practice list. So `public/techniques-3d/index.json` is byte-identical, and the Pack 1 originals keep playing in 3D
exactly as before. Each new part writes two files: its practice (`…-practice.json`) and its preset (`…-3d.json`).
Regenerating `catalogue.json` for a new part is what the heating pack did; no other shipped 3D file changed.

## Stirring a solid until it dissolves (C19, part 1)

The 2D technique writes "Stir until the sodium carbonate dissolves" as a second pour of water, with the rod named
only in the instruction. With Emil's yes, the step is now a real stir:

- **Shared, additions only (`e6839cc`).** The shared validation (`src/domain/validation.ts`) accepts "stir" beside
  "swirl" as the way a solid is dissolved through the step card, and the atom check (`src/domain/atomRegistry.ts`)
  gives a stirred dissolve the same effects as a swirled one. The beaker dissolving atom
  (`atom.dissolve.solid-in-solvent`) allows the step card as well as a pour. Because a step-card dissolve also
  writes a notebook line, the atom now allows that too, as the swirl atom does. Registries and
  `docs/atomic-steps.md` were regenerated. The content check gives the same 26 problems before and after, none
  about this atom.
- **3D only (`164f0d3`).** When the stir is done, the rod standing in the beaker turns, and the beaker is drawn as
  it was (the solid lying under the water) until the last quarter of the stir, then as the clear solution. The
  student does it by clicking the beaker (or the rod in it), by Enter, with the hand, or with the step card's
  button, which reads Stir. The hint line says "Click the beaker to stir it with the rod until the solid dissolves,
  or use Stir in the step card." No minutes are stated, so no clock runs; the stir takes about 3 seconds.

The stir dissolves the solid the step names. Played alone, the boat holds 2.037 g of sodium carbonate, the
original's figure, and the step names sodium carbonate. In an experiment with another solid, the teacher types its
name as the bench knows it, for example `calcium-chloride`, in the setting "The solid the stirring dissolves". The
runtime refuses the stir if the beaker holds none of it, and a test checks that.

## A volumetric flask as a liquid source (C19, part 2)

The flask's 3D model pours: it has a pour lip at 170 mm and tilts to 110 degrees. `e6839cc` added the volumetric
flask to the shared "liquid source" role. Four jobs in the library newly allow a flask:

- **Dilute's stock**, which is the point: Dilute can now take its stock from the flask Make a Solution filled.
- **Dissolve a Solid's water bottle.** Its bottle starts with 100 mL of water, so even the 100 mL flask holds it.
- **Measure Liquid Volume's sample bottle** and **Dilute's wash bottle** cannot use a flask. They start with 120 mL
  and 500 mL, so a flask is ruled out for each, with that reason shown to the teacher. Without that, the library
  check failed both.

## Where the numbers come from

The defaults of Weigh a Solid, Make a Solution and Dilute chain into one calculation, so every figure has a source:

- 1.060 g of sodium carbonate is 0.0100 mol. The molar mass is 105.9884 g/mol, from
  `src/studio3d/chemistry/substances.json` (IUPAC 2007, Emil's choice in C15). The balance reads to 0.001 g.
- Made up to 100 mL in the flask, that is 0.100 mol/L.
- A 10 mL aliquot of it made up to 100 mL is a tenfold dilution: 0.0100 mol/L.

Dissolve a Solid's figures are the original's (`public/techniques/hard-water-practice-preparation.json`): 2.037 g of
sodium carbonate, about 20 mL of distilled water measured to within 1 mL, and "a clear dissolved solution after
stirring", which the part's default note shortens to "Clear, with no solid left".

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

## The parts in more detail

**Weigh a Solid.** Four jobs:

- the balance (an analytical balance only);
- the weighing boat (a boat only, because the boat jobs that receive it take nothing else, so the hand-on works);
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

The swirl dissolves sodium carbonate by name, as the original does, so the boat must hold sodium carbonate.

**Dilute a Stock Solution.** Nine jobs: flask, stock container, working-portion beaker, graduated pipette, pump,
wash bottle, water beaker, dropping pipette, stopper. Some kinds that the roles would allow are left out, each with
its reason shown to the teacher:

- For the stock, the distilled-water bottle and the 2-propanol bottle, because their models have "Distilled
  water" and "2-Propanol" written on them.
- For the wash bottle, the 2-propanol bottle for the same reason, and the reagent bottle (250 mL), sample bottle
  (125 mL) and volumetric flask (100 mL), because the wash bottle starts with 500 mL of water.

The stock is a material input: its container starts holding it and is labelled with its name. Two settings: the
aliquot (0.05 to 10 mL, default 10) and the stock's concentration (default 0.1 M). Four results: aliquot volume
(mL), final volume (mL), dilution factor (unit "x", which is how the runtime records it) and diluted concentration
(M). The concentration appears in the first step's text: "Pour about 20 mL of the 0.1 M stock solution into the
beaker."

**Dissolve a Solid.** Six jobs: the beaker (250 mL only, since the rod rests on that beaker's rim), the boat, the
bottle the water is measured from, the cylinder, the rod and the wash bottle. Left out, with reasons: the
2-propanol bottle as the water bottle (its label), and the 10 mL cylinder (the student measures about 20 mL in one
go). Four settings: the solid in the boat (2.037 g, dropped by the preset), the solid the stirring dissolves, the
water to measure (20 mL) and the solution's appearance. One result: the student's note on the solution. One
wording input, the solid's name.

The rod's two steps reuse Precipitation's registry steps (`atom.place.stirring-rod-in-vessel` and
`atom.place.remove-stirring-rod`). Both call the beaker a "precipitation vessel", though nothing precipitates
here. That role lists the beakers and flasks a rod can stand in, so it was reused rather than adding a role.

## Additions to shared code or data

Only the two Emil said yes to in C19, both additions, in `e6839cc`: "stir" beside "swirl" (validation and atom
check), and the step card for the beaker dissolving atom; and the volumetric flask in the liquid source role.

3D-only code changed twice:

- The material check (`src/studio3d/check/conservation.ts`) counts a dissolve step as a declared change, as it does
  precipitating and drying (`bc3fe94`).
- The 3D player shows the stirred dissolve (`164f0d3`): `BenchEngine.ts`, `usePlayer3D.ts`, `Player3D.tsx` and
  `StepCard.tsx`.

## Checks

All run on 2026-11-22, after the last change:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches what the modules describe.
- `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: every subject of the four new parts is **ok** with no findings. That covers each
  part alone, with its defaults and with each other kind each job allows, and two copies of each. Weigh a Solid
  completes in 6 steps, Make a Solution in 14, Dilute in 12 and Dissolve a Solid in 9. Dilute with a flask as its
  stock also completes. The command still exits 1, for the seven failures already on record: the 10 mL cylinder in
  Transfer Liquid and in Measure Liquid Volume is overfull (S15), and five Dry and Weigh subjects stop at the closed
  oven door (S05, C1).
- Vitest, 3D files only, each with `--pool=forks`:
  - `catalogue`, `experimentEdits`, `lab3d` and `acceptance`: 80 tests, all pass.
  - `dissolvingStir.test.tsx`, new: 3 tests, all pass. Just before the stir, the solid lies under the water and the
    rod stands in the beaker. After the stir, the runtime has dissolved all 2.037 g, and the bench is stirring with
    the rod, with no clock, drawing the beaker changing from solid under water to clear solution. A stir naming a
    solid the beaker does not hold is refused, and nothing stirs.
  - The other 3D test files that compose, check or play experiments, 20 files in one run (among them `dissolvingStir`, `experimentDocument`, `specialise`, `sameExperiment`, `share`, `labSteps`, `makingSolutionScene`, `milestoneA`, `milestoneB`, `player3DHandControl` and `workedOutMass`): 231 tests, all pass.

The four test files that list parts now list the four new ones. They also list Heat and Reweigh, which `c436637`
(the heating pack) wrote but did not run:

- `catalogue.test.ts` lists 24 entries.
- `experimentEdits.test.ts` shows the "Weighing" family, and its count of jobs with a choice is now 28 of 71. The
  heating part added 3 of 11, the first three parts 8 of 20, and Dissolve a Solid 3 of 6.
- `lab3d.test.ts` lists thirteen catalogue-only presets, and knows these four parts are kept out of the practice
  list.
- `acceptance.test.ts` checks every kind of each new part, plus Heat and Reweigh's six kinds. Heat and Reweigh
  has its two known heating warnings and nothing else.

**After C20 was built**, all run again on 2026-11-22:

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npm run practice3d:check`: every generated file matches; `npm run registries:check`: current.
- `npm run c3d:check -- --parts`: the same seven failures and nothing new. Dilute on its own still completes in
  12 steps, with every kind of stock, since it has the stopper step only inside an experiment.
- Both experiment documents with the check script: make and dilute **ok** in 33 steps, with the same numbers as
  before; weigh and dissolve **ok** in 15 steps, unchanged.
- Vitest, 3D files only, in one run with `--pool=forks`: 25 files, 284 tests, all pass. Among them the new
  `stopperHandOn.test.tsx`, 5 tests: Dilute's step as the parts library makes it; the two refusals; the Studio
  adding it after Make a Solution; moving or removing a part, and the check's error and warning; and the 3D bench
  lifting the stopper. The other 24 files are `specialise`, `catalogue`, `experimentEdits`, `experimentDocument`,
  `experimentBuild`, `connections`, `lab3d`, `acceptance`, `labSteps`, `shelfRoutes`, `sameExperiment`, `share`,
  `dissolvingStir`, `makingSolutionScene`, `milestoneA`, `milestoneB`, `player3DHandControl`, `workedOutMass`,
  `stepRules`, `sceneToIntent`, `experimentSetup`, `weighAnimation`, `studio3d` and `startingItemInspector`. None
  needed changing.

**Intentionally not run:**

- the whole Vitest suite (B1);
- `goldenLabs.test.ts`, which no file of this pack touches;
- `home.test.ts`, whose "keeps Home's angle…" failure predates this pack;
- `makingSolution.test.ts`, a 2D runtime test (B1). It quotes the validation message `e6839cc` reworded; the new
  wording still holds the words it looks for;
- a look in the browser. The new parts are only in the Studio's library, so no route plays them alone, and the
  evidence experiments are not shipped. Seeing the stir on screen means loading
  `S19_weigh_dissolve.experiment.json` into Studio 3D by hand. The hook test above checks what the bench is asked
  to draw, but not how it looks.

## The experiments

`S19_weighing_check.mts` builds an experiment document as the Studio's check does, then plays it once more and
prints what the chemistry came to: each measurement and calculation, and what each volumetric flask, weighing
boat and 250 mL beaker holds at the end. Run from the repo root:

```
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S19_weighing_check.mts planning/2026-09-23_lab-studio-3d/evidence/<document>.experiment.json
```

**`S19_weighing_solutions.experiment.json`, "Make and Dilute a Sodium Carbonate Solution".** It composes Weigh a
Solid, Make a Solution and Dilute on one bench of 15 items:

1. **Weigh the sodium carbonate** (Weigh a Solid), from a reagent bottle holding 10 g.
2. **Make up the solution** (Make a Solution). It takes the same weighing boat, so what was weighed is what goes
   into the flask.
3. **Dilute the stock** (Dilute). Since C19 its stock is the flask step 2 filled; the bench bottle of ready-made
   solution is gone. Since C20 it begins by taking out the stopper step 2 left in that flask. It dilutes into its
   own flask with its own stopper, and shares the wash bottle, the water beaker and the dropping pipette with
   step 2.

Three setup fields with the parts' defaults: 1.06 g to weigh, a 10 mL aliquot, and a 0.1 M stock. The stock's
concentration is the planned one, typed in, not worked out from the mass the student weighed; its help line says so.
Two setup rules: at most 10 g of solid, and at most a 10 mL aliquot.

Result: **ok, completes in 33 steps** (6 + 14 + 13), with no building diagnostics and no findings. Before C20 it
was 32 steps; the extra one is Dilute's "Take the stopper out". The playback, the same as before C20:

- the solid's mass, 1.06 g, and the made-up volume, 100 mL;
- the aliquot, 10 mL, and the diluted volume, 100 mL;
- the dilution factor, 10, and the diluted concentration, 0.01 M. Both calculations pass;
- at the end the first flask holds 80 mL with 0.848 g of sodium carbonate (20 mL was poured out as the working
  portion: 1.060 × 80/100 = 0.848). The dilution flask holds 0.106 g in 100 mL, which is 0.0100 mol/L
  (0.106 g ÷ 105.9884 g/mol ÷ 0.100 L). So the material now follows through the chain, which the bench bottle
  could not show.

**`S19_weigh_dissolve.experiment.json`, "Weigh and Dissolve Sodium Carbonate".** It composes Weigh a Solid and
Dissolve a Solid on one bench of 9 items: weigh 2.037 g (the practice preparation's figure) onto the boat, then
tip it into a 250 mL beaker, rinse the boat in, add about 20 mL of distilled water and stir until it dissolves.
This is the first half of the practice preparation.

Result: **ok, completes in 15 steps** (6 + 9), with no diagnostics and no findings. The playback: the solid's mass,
2.037 g; the water measured, 20 mL; at the end the boat is empty and the beaker holds 34 mL of sodium carbonate
solution with all 2.037 g dissolved (20 mL of water, plus the boat's three rinses and the rod's rinse).

## The stopper on the stock flask (C20)

Emil answered C20 on 2026-11-22: "Take stopper out". Dilute gets one extra first step, taking the stopper out of
its stock, and the Studio includes it only when the stock is handed on stoppered. It is built in 3D code only.
Neither the runtime nor any shared file changed, so nothing had to come back to Emil.

**What the parts library says now.** Make a Solution says it hands its flask on stoppered, and names the stopper.
Dilute carries a step it can begin with, "Take the stopper out". It uses the registry's existing step for that
(`atom.place.remove-stopper`), the same one Pack 1's transmittance dilution uses for its test tube. The stopper
starts seated in the stock's flask and the student sets it on the bench. Dilute has the step only when an
experiment says its stock arrives stoppered, and only when the stock is in a volumetric flask; asking for it on a
bottle, or on a part with no such step, is refused with a sentence saying why.

**What the Studio does.** Every time a part is added, moved or removed, the Studio walks the run order. A part that
receives an item an earlier part left stoppered, and can take the stopper out, gets the step, with the stopper that
earlier part put in. Every other part loses it. So Dilute straight after Make a Solution gets the step; move Dilute
first, or take Make a Solution out, and the step goes. A part placed between them that does not use the flask
leaves it alone. In the inspector the stopper shows as one of Dilute's items, named "the stopper in the stock's
flask", with nothing to choose: which stopper it is follows from the run order.

**What the check says.** A document can still be written by hand or loaded from a file, so the check compares it
with the run order. If the document gives Dilute the step when no earlier part leaves a stopper in its stock, or
names a different stopper from the one in it, that is an error, since the step could not be done. If the stock is
stoppered and Dilute does not take the stopper out, that is a warning, since the runtime still lets the pour
happen. For this experiment with the step taken away, the warning reads: The part "Dilute the stock" starts with
"100 mL volumetric flask (stock solution)" still stoppered (the part "Make up the solution" leaves it so) and does
not take the stopper out first.

**One wording fix on the way.** Dilute's pour step said "Never put a pipette into the stock bottle", whatever the
stock was in. It now names the kind: "stock flask" here, and still "stock bottle" for the bottle it has on its own.

**The 3D bench needed nothing new.** The bench already lets a student lift a seated part off at the step that
takes it off, and keeps it seated before that step. The new test file plays this on the composed experiment: just
before the step the stopper is held in the flask; at the step it is still seated and free to lift; set down on
the bench, the step completes, the stopper is off the flask and on the bench, and the run moves on to Dilute's
own first step, placing its dilution flask.

In the run, the stopper step is step 21, straight after Make a Solution's "Record the solution's appearance".
Its text reads: "The stock solution is in the 100 mL volumetric flask (stock solution), still stoppered. Take the
stopper out and set it on the bench before you pour from it."

The files: in `src/studio3d/experiment/`, `partSheet.ts`, `partChoices.ts`, `document.ts`, `connections.ts`,
`specialise.ts`, `compose.ts` and the new `stoppers.ts`, which follows stoppered items through the run order; in
`src/studio3d/studio/experiment/`, `experimentEdits.ts`, `partEquipment.ts`, `ExperimentFlow.tsx` and
`ExperimentInspector.tsx`; the two part modules, `dilution.mjs` and `makingSolution.mjs`; the regenerated
`public/techniques-3d/catalogue.json`; this experiment document; and the new test,
`src/studio3d/__tests__/stopperHandOn.test.tsx`.

## The coverage report

`reference/COVERAGE.md` (in the plan folder) was regenerated with the brief's command
(`--entry weighing.solidMassG=2.037`). The "solutions" pack is finished, so it left the script's list
(`scripts/practice3d/coverage.mts`), as the heating pack did.

What the report now says:

- 12 of the 42 techniques in the 2D catalogue are Studio parts, up from 8 at the start of this pack (11 this
  morning). Hard-Water Practice Preparation now counts as a part, through Dissolve a Solid.
- 29 techniques do not play in 3D, down from 30.
- "What Makes Hard Water Hard?" now needs only the vacuum filtration and drying pack. That pack moves up from
  seventh to sixth, unlocking the experiment on its own for 14 units of work. It now carries the buchner funnel,
  side-arm flask and vacuum source models, which the extraction pack, now seventh, used to carry.
- Several techniques show one or two more of their atoms already used by a 3D part, from the dissolving and rod
  steps.

## Known limits

- **Dilute with the stopper step only works inside an experiment.** If that version of Dilute were played on its
  own, the runtime would seat its starting stopper in the first volumetric flask on the bench, which is Dilute's
  own dilution flask, not the stock. Inside an experiment this cannot happen: the stopper is the one Make a
  Solution put into the stock flask. The Studio adds the step only inside an experiment, and no route plays a
  part on its own, so no student meets it.
- **A teacher cannot turn the stopper step off.** The Studio decides it from the run order. A teacher who wanted
  the stock left open would have to change the run order.
- **The whole practice preparation is not composed yet.** It would be: weigh the sodium carbonate, dissolve it;
  weigh the calcium chloride, dissolve it; then Precipitation, with the calcium chloride beaker as the sample and
  the carbonate beaker as the reagent. The parts allow it, but the figures do not line up yet. The carbonate
  beaker ends up with about 34 mL, because the rinses add water. Precipitation adds a set volume in three
  portions and keeps some back for its test drop, so not all the carbonate goes in. With the original's masses
  (2.037 g of sodium carbonate, 0.0192 mol; 2.006 g of calcium chloride, 0.0181 mol), adding about 20 of the
  34 mL would leave the calcium short of carbonate, and the test drop would then be wrong. The amounts need
  choosing (more carbonate, fewer rinses, or a different volume added) before the experiment is written. That is
  a chemistry choice, so it was not invented here.
- **The runtime's hints for a failed dissolve mention a flask and a swirl.** If the beaker has no solid, the hint
  says "Tip the weighed solid into the flask and rinse it in before dissolving it". If it has no water, it says
  "Add water to about half full, then swirl" (`src/runtime/reducer.ts`). They were written for Make a Solution, so
  they read oddly for a beaker and a stir. The student reaches them only by doing steps out of order, which guided
  play prevents. The runtime is outside 3D.
- **The solid is named by typing.** A sheet cannot offer a solid as a choice yet, because its materials are
  liquids and solutions. So Make a Solution fixes sodium carbonate, and Dissolve a Solid takes the solid's name as
  typed text.
- **The diluted flask's label grows.** After Dilute, the flask's contents read "Sodium carbonate solution +
  Deionized water + Deionized water + Deionized water". The Pack 1 original behaves the same. Now that the stock
  comes from the made flask, the amount of sodium carbonate in it is a real number (0.106 g); before, it showed
  as not a number.
- **Teacher-set solid amounts.** As the heating pack found, an experiment's bench can make only a liquid's volume a
  setup value, so the 10 g in the reagent bottle is fixed in the document.

## Follow-ups

- **A switch for the stopper step**, if a teacher ever wants the stock handed on open (above). 3D-only code.
- **Compose the whole practice preparation** once the amounts are chosen (above).
- **A solid material input for part sheets**, so Weigh a Solid, Make a Solution and Dissolve a Solid can offer any
  solid. 3D-only code.
- **The runtime's dissolve hints** could name the vessel and the motion the step uses. That is a runtime change,
  so it needs Emil's yes.
- **The Pack 1 Dilute's bottle label.** It reads "Blue dye stock ({{config.stockConcentrationM}} M)". A label is
  filled only when it is the placeholder alone, so the 3D bench may show the placeholder as written. Worth one
  look; changing it is a change to a shipped file.
- **How the Studio judges solid steps.** When it decides which other kinds can do a job, it goes by the step's
  type (`src/studio3d/experiment/specialise.ts`). A solid tipped from a container counts as a pour, and the item it
  lands in counts as filled, as if it were liquid. That may narrow the kinds offered for some solid jobs. Changing
  it would change what parts already in the library offer, so it is listed, not made.

## The commits

- `bc3fe94` Weigh a Solid, Make a Solution and Dilute, their presets, the regenerated catalogue, the dissolve rule
  in the material check, and the four test files (with Heat and Reweigh's missing entries).
- `6dfd678` The coverage script: the solutions pack keeps only the practice preparation.
- `06a6979` The first version of this note, the experiment document and its check script.
- `37fafd3` C19's answer recorded in the repository's `DECISIONS.md`.
- `e6839cc` The two shared changes C19 allowed. `9d6260f` A type fix in this pack's own test, so tsc is clean.
- `164f0d3` The 3D player shows a solid stirred until it dissolves.
- `a738e9f` Dissolve a Solid, the catalogue regenerated (with the flask as Dilute's possible stock and the two jobs
  that rule it out), and the tests.
- `1101e48` The chained experiment, the Weigh and Dissolve experiment, the check script printing beakers, the
  solutions pack leaving the coverage list, and this note.
- `36ab35b` C20's answer recorded in the repository's `DECISIONS.md`.
- The last commit: C20 built (Dilute takes the stopper out of a stock handed on stoppered), the regenerated
  catalogue, the experiment document with the step, the new test file, and this note.
