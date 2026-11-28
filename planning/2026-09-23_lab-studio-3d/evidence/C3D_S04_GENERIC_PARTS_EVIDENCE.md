# Composable 3D, stage S04: generic parts, the design and the first two

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `02d271d` (S03's last commit). Before this stage a part was
written for one bench: one kind of equipment for each job and fixed wording. Now Transfer Liquid and the hard-water
precipitation are each one module that a teacher's choices can change: which kind of equipment does each job, what
it is called, what the steps call the sample and reagent, and what the vessels hold. With no choices each part is,
byte for byte, the file that shipped. The design is `proposals/C3D_GENERIC_PARTS_DESIGN.md`.

Commits: `811e5e0` (design note), `f634ce9` (sheets, choices and `specialise`), `038ee95` (Transfer Liquid),
`999743e` (precipitation), `8e9afb0` (`twinOf` uses the same code), `d4f0926` (the proof, and a fix to S03's part
check).

## What was built

- `src/studio3d/experiment/partChoices.ts`: what a teacher may choose for a part.
- `src/studio3d/experiment/partSheet.ts`: the sheet a part ships with, which lists those choices and their defaults.
- `src/studio3d/experiment/specialise.ts`: turns a part and a set of choices into a finished technique. The build
  script and the browser run this same file. It also works out which kinds of equipment can do each job
  (`allowedKinds`), names each specialised part, and says when a setting would not fit the equipment chosen
  (`capacityProblems`).
- `scripts/practice3d/parts/transfer.mjs` and `parts/precipitation.mjs`: the two parts. They replace
  `transferPractice.mjs` and `precipitationPractice.mjs`, which are deleted. The two lab modules import from them.
- The build now also writes each part's sheet: `public/techniques-3d/sheets/transfer.json` and
  `sheets/precipitation.json`. These are the only new files; no shipped file changed.
- `twinOf` in `scripts/practice3d/common.mjs` now calls the same code (`presetOf` with no sheet), so steps and
  settings are left out of a twin one way only. Its `swapEquipment` option is gone: its one user, Transfer
  Liquid's 25 mL cylinder, is now a preset in the transfer part's sheet.
- `src/studio3d/__tests__/specialise.test.ts`: the proof below.

## What a teacher can change in each part

**Transfer Liquid.** The three jobs are the cylinder the sample is poured from, the vessel it goes into, and the
rinse-water bottle. There is one wording input (what the steps call the sample, "sample") and two materials (what
the cylinder holds, and the rinse water). The receiving vessel's volume must hold the sample.

**Precipitation.** The five jobs are the beaker the precipitate forms in, the working beaker of reagent, the
stirring rod, the dropping pipette and the rinse-water bottle. The six wording inputs are the title, the sample, the
reagent, the reagent in a word ("carbonate"), what it takes out ("calcium") and the precipitate's colour ("white").
The four materials are the sample, the reagent, the rinse water and the precipitate's name. The working beaker is
labelled with the reagent, as before. The sample beaker must hold the sample and the reagent.

As shipped, the precipitation steps name no precipitate; the runtime supplies calcium carbonate. The part writes
the precipitate's name into the steps only when a teacher chooses another one, so the shipped files stay as they
were.

## Which kinds can do each job

Worked out from what the steps ask of each item and what each 3D model offers. No list is written by hand.

Transfer Liquid:

- The cylinder (`graduated-cylinder-1`) can be the 100 mL or the 25 mL graduated cylinder.
- The receiving vessel (`beaker-250ml-1`) can be the 150 mL beaker, the 250 mL beaker or the 250 mL Erlenmeyer flask.
- The rinse bottle (`wash-bottle-1`) can be the wash bottle or the distilled-water bottle.

Precipitation:

- The sample beaker (`beaker-250ml-1`) can only be the 250 mL beaker.
- The working reagent beaker (`reagent-beaker-1`) can be the 150 mL or the 250 mL beaker.
- The stirring rod and the dropping pipette can only be their own kind.
- The rinse bottle (`wash-bottle-1`) can be the wash bottle or the distilled-water bottle.

The precipitation sample beaker has one kind because the rod must stand in it, and only the 250 mL beaker has a
rest for the rod. The list will widen by itself when S15 adds a beaker with a rod rest. No other kind passes the
same checks for the rod or the pipette today.

**Since (noted 2026-11-27 by the fidelity review of S00-S20).** These are the kinds as they were at S04. S15's glassware
widened the lists by itself, as expected. In the parts library now, Transfer Liquid's cylinder can also be the 10 mL
cylinder, and its receiving vessel also the 100 mL beaker or the 125 mL Erlenmeyer flask. Precipitation's working
reagent beaker can also be the 100 mL beaker. The sample beaker is still the 250 mL beaker only: no beaker S15 added
has a rest for the rod. The proof below lists the variants as they were at S04.

## The proof that the parts are generic

`specialise.test.ts`, run alone: 8 tests pass (7 at first; the review below added one).

- With no choices, each part is exactly the shipped practice file, and its preset is exactly the shipped twin
  (`transfer-3d`, `hard-water-precipitation-3d`).
- Each part was changed to every other kind its jobs allow (six variants: the 25 mL cylinder, the 150 mL beaker and
  the Erlenmeyer flask, and the distilled-water bottle in transfer; the 250 mL working beaker and the
  distilled-water bottle in precipitation). Each was put through S03's part check. Every variant completed alone
  (transfer in 4 steps, precipitation in 11) and as two copies in a row (8 and 22). There were no findings at all,
  not even warnings. The shipped versions also passed with no findings.
- Each part was given made-up wording, materials and item names ("zorbleck", "Quorvane fluid", "Florium quaxide"),
  and transfer's vessel was changed to a flask. In the text a student reads (the title, the learning goal, the
  bench and contents labels, the step titles and descriptions, the action labels, the success messages and the
  checklist labels), none of the default words appears: no "sample", "hard water", "calcium", "carbonate",
  "sodium", "white" or "deionized", and no "beaker" once the vessel is a flask. Both made-up parts still complete
  the part check.
- The same choices always give the same id, in any order. Different choices give different ids. Choices that change
  nothing give the part's own id.
- Bad choices are refused with a plain message. These include a flask as the precipitation sample beaker (it has no
  rod rest), an item the part does not have, an unknown wording or material input, rinse water of the wrong kind, a
  blank name, and an unknown preset.
- A 25 mL cylinder set to hold 40 mL, or a 150 mL beaker set to receive 200 mL, is reported as not fitting.

## A gap found in S03's part check, and fixed

The brief says to play each variant through S03's `checkPart`. On its first run every part failed, the shipped ones
too. checkPart builds a one-part experiment from the part's own bench, but it copied the bench without filling the
settings in it. The cylinder's volume reached the experiment as the text `{{config.transferVolumeMl}}`, not as
20 mL. So no part whose bench reads a setting could be checked alone.

`src/studio3d/check/checkPart.ts` is not in this stage's file list. I changed it anyway, because the brief's check
could not run without the fix and the change is small. checkPart now fills each bench value written as a whole
`{{config.x}}` from the part's settings, as the practice player does. This changes no shipped verdict. The shipped
parts that have no defaults borrow a host experiment's bench, which was already filled. The two chromatography
parts have defaults, but their benches name no setting. `npm run c3d:check -- --parts` prints the same lines S03
recorded.

## Equipment still named in the 3D code (for S14)

These places name a kind of equipment directly. A part specialised to another kind would not get this behaviour.

- `src/studio3d/bench/BenchEngine.ts:1522` and `src/studio3d/player/usePlayer3D.ts:394-395`: the rod in a vessel is
  found as `"stirring-rod"`. Today this is harmless, because the rod has no other allowed kind.
- `src/studio3d/adapters/instrumentDisplay.ts:75-78`: default empty masses for the watch glass, weigh boat, 250 mL
  beaker and crucible. A 150 mL beaker gets no default.
- `src/studio3d/player/Player3D.tsx`: line 688 (`"drying-oven"`), line 1113 (the inverted vessel is called "test
  tube" or else "flask"), line 1122 (`"capillary-spotter"`).
- `src/studio3d/adapters/shelfSpots.ts:31` and `:49` (the reagent shelf, and the large stations: balance, burner,
  ring stand, spectrophotometer); `stableBench.ts:214` and `twoDPlacement.ts:41` (the ring stand);
  `sceneToIntent.ts:192` (the oven); `prepared3d.ts:11-13` (the chromatography chamber and capillary);
  `bench/input/useBenchCarry.ts:232` (the pencil as a tool); `BenchEngine.ts:335` (the spine-rods scenery).

checkPart plays the steps through the runtime, not through the 3D scene, so none of these were exercised by the
proof.

## What the design could not do

- **Wording that follows the kind beyond its name.** Transfer's rinse step says "three small squirts from the wash
  bottle". With the distilled-water bottle the name changes, but the text still says "squirts". In 3D that bottle
  also tips to pour (its model's pour style is `pour`), while the wash bottle squirts from its tube. The steps still
  work, but the text and the animation do not match. Articles ("a" or "an") do not change either; no allowed kind
  needs that today.
- **Words that should follow a material.** The sample's name in the text and the sample's label on the cylinder are
  separate inputs, because the shipped files spell them differently ("hard-water sample" and "Hard water sample").
  An editor should offer them together; S10 decides how.
- **The precipitation title** is one wording input. It is not built from the others.
- **The sheet's `values`** (the settings the part needs to be played alone, such as the transfer observation) are
  plain values, not templates. The default observation still says "white precipitate" and "carbonate" when other
  words are chosen; it is the teacher's setting to change.
- **The practice list's descriptions** in `build.mjs` describe the default parts.
- **Solids** are not material inputs. Neither part holds a solid.
- **"Fill the dropping pipette with reagent"** says "reagent", not the reagent's name.

## A second look, after the build

The same day I reviewed the work again and found one real fault.

- **Settings with a hyphen or underscore in their id.** `specialise` found `{{config.x}}` only when `x` was letters
  and digits. The compiler and the runtime also allow `-` and `_`. If a part had such a setting, its 3D twin would
  have kept a setting it was meant to drop, and the capacity check would have skipped it. No 3D part has such an id
  today; one 2D technique does (`blue1-class-calibration`), so S05 could meet one. Fixed: both patterns now match
  the compiler's. A new test renames transfer's setting to `transfer-volume_ml` and checks that the twin is still
  the shipped file and the capacity check still works. Against the old pattern that test fails.

The rest held up:

- I read every step, action and success message of the specialised variants. They read as written for the chosen
  equipment: "Place the 250 mL Erlenmeyer flask", "Rinse the cylinder into the flask", "three small squirts from
  the distilled water bottle" (the "squirts" problem is listed below).
- The checklist labels the builders make, such as "Action place-beaker was completed.", keep the step ids, which
  never change. The student's 3D player does not show them; only the teacher's Studio inspector does.
- With the 250 mL working beaker, the precipitation bench has two 250 mL beakers. The 3D step card already points
  at the beaker the step names, not the first one of that kind (`player/stepRules.ts`, since 2026-10-11). I did
  not look at it in a browser.
- The capacity messages name a setting by its id ("transferVolumeMl"), because settings have no readable name in
  the file. Only teachers see these messages; S10's editor should show a setting's name.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): exit 0.
- `npm run practice3d:check`: exit 0. Every shipped 3D file is byte for byte what it was. The two new sheet files are
  written by the build and checked like the others.
- `goldenLabs.test.ts`: 4 tests pass. The three shipped experiments' fingerprints and end states are unchanged.
- `specialise.test.ts`, alone: 8 tests pass.
- `npm run c3d:check -- --parts`: the same lines as S03 recorded. It exits 1, as it did before: drying and the
  hardness calculation stop alone, because they need results from other parts (S05, S08).
- `git diff --stat 02d271d -- src/player src/studio src/styles/app.css public/techniques public/labs` prints nothing.

Not run, as the brief and the repository's validation policy say: the rest of the test suite (including
`acceptance.test.ts` and `labSteps.test.ts`, which import code this stage touched), the
content check, a browser look at a specialised part in 3D, and any performance measurement.
