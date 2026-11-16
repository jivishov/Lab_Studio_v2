# Composable 3D, stage S14: what each 3D model can do

Built 2026-11-16 on `claude/lab-studio-3d`, starting from `e226ad5` (S12's catalogue-test fix, after S13). Nothing
was pushed, merged or deployed. No model (`.glb`) or thumbnail changed.

**What now works.** The 3D code no longer recognises equipment by name to decide what to do with it. It asks the
model what it can do instead: whether it can be poured from, hold liquid, hang a paper strip, heat behind a door,
stir, and so on. Most of these answers come from what the model already says about itself in the registry (a pour
lip, a fill profile, graduations, a display). The three that nothing in the registry implies are declared by the
model's own Blender module. So a new model that says what it can do works with no code change, and a teacher who
swaps one kind of equipment for another gets the same behaviour from both.

The experiment check can now say why a step cannot be shown. It asks, for every step, what the step needs of each
item it names, and reports a model that cannot do it, naming the step, the item and what is missing. The parts
catalogue asks the same question when it decides which kinds a teacher may choose for a job.

## The commits

- `3dafa17` `src/studio3d/equipment3d/modelAbilities.ts`: `abilitiesOf`, which reads a model's abilities from its
  registry entry, with `__tests__/modelAbilities.test.ts`, which prints all 47 models' abilities.
- `be17760` `stepNeeds`, `canShow`, `unmetNeeds` and `needWords` in the same file: what each step needs of the
  items it names.
- `96266ab` The declared abilities and empty masses, written by seven Blender modules and carried into the registry
  by the generator (see "The model data" below).
- `1a9d1b6` `adapters/instrumentDisplay.ts`: a vessel's approved empty mass comes from its model.
- `ed498f1` `adapters/sceneToIntent.ts`: a tray drop's station is an oven when its model heats behind a door.
- `6ea71dc` `adapters/shelfSpots.ts`: a model stands at the side station when it declares `side-station`.
- `945010e` `adapters/stableBench.ts`: a model that declares `back-of-bench` stands at 2D's back spot.
- `5a8d0f0` `adapters/twoDPlacement.ts`: the Studio's copy of 2D's placement rule asks the same.
- `4696636` `bench/BenchEngine.ts`: any seated model that declares `stir-with` stirs.
- `2f3faac` `player/usePlayer3D.ts`: a filter step's guide rod is the bound item that declares `stir-with`.
- `1914b64` `player/Player3D.tsx`: the oven, invert and capillary hints ask the model and the lab.
- `c616b72` `prepared3d.ts`: the chromatography chamber and capillary are found by what they do.
- `76c0498` `bench/input/useBenchCarry.ts`: the marking tool's hint uses its own label.
- `c77f190` The "cannot-show" finding in `check/checkExperiment.ts`, and `canShow` in place of `offers()` in
  `experiment/specialise.ts`.
- `d5728c4` The evidence commit: this note.
- The spatula's blade end, after Emil's answer (below): `tools/blender/equipment/spatula.py` marks it, the
  registry is rebuilt, and `acceptance.test.ts` no longer expects the spatula finding. This note is updated in
  the same commit.

## How it works, in plain words

**Abilities read from the registry.** Eighteen abilities follow from fields every model already has. A model can be
carried unless it is room scenery. It can be poured from if it has a pour lip or jet, and rinse with a squeeze jet
if that lip is a jet. It holds liquid if it has a fill profile, and takes liquid or solid in if it has a fill
profile or a place where a solid rests; it holds a solid if it has that place. It reads a scale if it has
graduations or a printed scale, and measures a volume if it has graduations or a calibration mark. It shows a
display if it has one, and weighs if that display is the balance's. It heats from below if it has a flame, and
heats inside if it has a set-temperature control and a door. It draws up and delivers drops if it is carried by its
tip and holds liquid. It works by its tip if its working end is marked. It needs a support if it says so. It takes
another item in a seat if it has seats; it shows spots if it has a strip face; and it hangs a paper strip if one of
its seats takes a model with a strip face.

**Abilities declared by the model.** Three abilities follow from nothing drawn, so the model's Blender module
declares them and the generator copies them into the registry: `stir-with` (the stirring rod), `side-station` (the
ring stand and the Bunsen burner, which stand at the side station although they are small enough for the shelf),
and `back-of-bench` (the ring stand, which stands at 2D's back spot). The registry contract refuses an ability it
does not know, so a typing slip in a module fails the parse rather than silently doing nothing. Four vessels also
declare their approved empty mass (`emptyMassG`), which the balance's tare check used to read from a table keyed by
equipment name.

**What a step needs.** One table says, for each kind of step, what it needs of the item it moves and the item it
acts on: a pour needs a source that pours or delivers drops and a target that takes liquid or solid in; a rinse
needs a lip to pour from; a spot needs a dropper and a strip; and so on. A second table does the same for each bench
operation (stirring needs a rod that stirs and a vessel that holds liquid; the oven steps need an oven that heats
inside; breaking up a solid needs a tool that works by its tip). Chromatography's development needs a strip that
shows spots and a chamber that hangs it. Any one ability in a group will do where the step allows alternatives.

**The check.** For each step, `checkExperiment` asks each named item's model for what the step needs. A kind with
no model at all stays the "no-model" finding's, and an item that never appeared is not judged. A finding reads, for
example, as it read before the spatula's blade end was marked: `At step "Break up the solid" of "Dry and Weigh a
Precipitate", Metal scoop (spatula, the step's tool) must work with its tip, but its 3D model cannot, so the
player cannot show the step.`

**The catalogue.** S04's `offers()` asked whether a kind had a pour lip, a fill and a scale, and whether its
attachment points matched. The first three questions are now `canShow` with the abilities `pour-from`,
`hold-liquid` and `measure-volume`; the attachment points are asked as before. `allowedKinds` was listed for all
102 bench items of the 3D parts before and after the change, and the two lists are identical.

## Equipment names written into the 3D code

`hardcoded-ids.mjs` over `src/studio3d`: 30 places in 15 files before, 10 places in 8 files after. For each place,
what the name test was really asking:

- `instrumentDisplay.ts` (watch glass, weigh boat, 250 mL beaker, crucible with lid): what this vessel's approved
  empty mass is. Now the model's declared `emptyMassG`.
- `sceneToIntent.ts` (drying oven): whether the station is an oven. Now `heat-in`.
- `shelfSpots.ts` (balance, Bunsen burner, ring stand, spectrophotometer): whether the model stands at the side
  station. The balance and the spectrophotometer were already caught by the size rule below the list (each is
  deeper than the shelf's tier), so only the burner and the ring stand declare `side-station`.
- `stableBench.ts` and `twoDPlacement.ts` (ring stand): whether the model stands at the back. Now `back-of-bench`.
  `stableBench.ts` also named `ring-stand-clamp`, which has no model, so it is dropped.
- `BenchEngine.ts` (stirring rod) and `usePlayer3D.ts` (stirring rod, twice): whether the item stirs. Now
  `stir-with`.
- `Player3D.tsx` (drying oven): whether the item is an oven, now `heat-in`. (Test tube): which noun the invert hint
  uses, now the item's own label. (Capillary spotter): whether the held pipette spots a strip, now whether the lab
  has a spotting step done with it.
- `prepared3d.ts` (chromatography chamber, capillary spotter): which model gives the solvent depth, now the one
  that hangs a strip, with the depth measured from its strip seat; and which tube's capacity limits the spotting,
  now the item the spotting steps spot with.
- `useBenchCarry.ts` (pencil): the word in "Carry the pencil to the strip", now the tool's own label.

The ten that remain are on purpose. Seven are the icon named "pencil" (`HandControlPanel.tsx` twice, `Player3D.tsx`,
`studio/flowModel.ts`, `studio/LibraryPanel.tsx`, `studio/Studio3D.tsx`, `ui/ProvenanceChip.tsx`), which is a
picture, not equipment. Three are room scenery the bench loads itself, never equipment a step uses: the reagent
shelf (`shelfSpots.ts`, twice) and the spine rods (`BenchEngine.ts`).

## Two wording changes

The hint for turning a vessel over used to say "test tube" for a test tube and "flask" for anything else. It now
uses the vessel's own label, in lower case. The hint for carrying the marking tool used to say "pencil"; it now
uses the tool's label, and every shipped label is "Pencil", so it reads the same.

## The model data

Seven Blender modules gained a field each, with a comment giving S14 and the date: `stirring_rod.py`
(`stir-with`), `ring_stand.py` (`side-station`, `back-of-bench`), `bunsen_burner.py` (`side-station`),
`watch_glass.py` (30 g), `weigh_boat.py` (1.5 g), `beaker_250ml.py` (100 g) and `crucible_with_lid.py` (25 g). The
masses are the values the code already used. The metas were rebuilt with Blender 5.2.2 (the version the metas
record) using `--no-render`, and the registry with `pack_models.py --registry-only`. The asset folder was hashed
before and after: only the seven `meta.json` files changed, and no `.glb` or thumbnail. `validate_equipment3d.py`
passed for each of the seven models in each pack that has it: the stirring rod, ring stand, Bunsen burner, 250 mL
beaker and crucible in pack 2, the watch glass in packs 1, 2 and 3, and the weigh boat in pack 1.

After Emil's answer, an eighth module changed the same way: `spatula.py` gained its working end, `tipMm`
`[L / 2 - 6.0, 0.0, 0.8]`, which is 84 mm along the handle, at the flat blade's end on its top face, 6 mm in from
the end as the scoopula's is. Its blade is 36 by 9 by 0.8 mm; the spoon that carries a scoop of powder is at the
other end and is not affected (`solidRest` is unchanged, and the code that aims a tool by `tipMm` is used only
for tongs and for breaking up a solid). Rebuilt the same way, hashed before and after: only `spatula.meta.json`
and `registry.json` changed. `validate_equipment3d.py --pack 1 --only spatula` passed; the spatula is in no other
pack.

## Abilities of all 47 models

As `__tests__/modelAbilities.test.ts` prints them (and the scratch script that prints the same list):

```
analytical-balance         carry, show-display, weigh-on, hold-in-seat
beaker-150ml               carry, pour-from, hold-liquid, receive
beaker-250ml               carry, pour-from, hold-liquid, receive, hold-solid, hold-in-seat
beral-pipette              carry, hold-liquid, receive, dispense-drops
bunsen-burner              carry, heat-on, side-station
capillary-spotter          carry, hold-liquid, receive, dispense-drops
chromatography-chamber     carry, pour-from, hold-liquid, receive, hold-in-seat, hang-strip
chromatography-paper       carry, show-spots
clay-triangle              carry
crucible-tongs             carry, work-by-tip
crucible-with-lid          carry, pour-from, receive, hold-solid
cuvette                    carry, hold-liquid, receive
distilled-water-bottle     carry, pour-from, hold-liquid, receive, hold-solid
drying-oven                carry, show-display, heat-in, hold-in-seat
erlenmeyer-flask-250ml     carry, pour-from, hold-liquid, receive, hold-in-seat
filter-paper               carry, receive, hold-solid
funnel                     carry
funnel-stand               carry, hold-liquid, receive, hold-in-seat
graduated-cylinder         carry, pour-from, hold-liquid, receive, read-scale, measure-volume
graduated-cylinder-25ml    carry, pour-from, hold-liquid, receive, read-scale, measure-volume, hold-in-seat
graduated-pipette-10ml     carry, hold-liquid, receive, read-scale, measure-volume, dispense-drops, hold-in-seat
heat-safe-pad              carry, hold-in-seat
lab-sink                   carry, hold-liquid, receive
metric-ruler               carry, read-scale
pencil                     carry, work-by-tip
pipette-pump               carry
propanol-bottle            carry, pour-from, hold-liquid, receive, hold-solid
reagent-bottle             carry, pour-from, hold-liquid, receive, hold-solid
reagent-shelf              (none)
ring-stand                 carry, hold-in-seat, side-station, back-of-bench
rubber-stopper-set         carry
sample-bottle              carry, pour-from, hold-liquid, receive, hold-solid
sample-bottle-1l           carry, pour-from, hold-liquid, receive, hold-solid
scoopula                   carry, work-by-tip
small-vial                 carry, pour-from, hold-liquid, receive, hold-solid
spatula                    carry, receive, hold-solid, work-by-tip
spectrophotometer          carry, show-display, hold-in-seat
spine-rods                 (none)
stirring-rod               carry, stir-with
test-tube                  carry, pour-from, hold-liquid, receive, rest-on-support, hold-in-seat
test-tube-rack             (none)
volumetric-flask           carry, pour-from, hold-liquid, receive, hold-solid, measure-volume, hold-in-seat
wash-bottle                carry, pour-from, rinse-with, hold-liquid, receive
waste-beaker               carry, pour-from, hold-liquid, receive, hold-solid
watch-glass                carry, receive, hold-solid, hold-in-seat
weigh-boat                 carry, pour-from, receive, hold-solid
white-tile                 (none)
```

Read for sense: one ability was renamed while reading. A pipette takes liquid in by drawing it up, which is not
being poured into, so "pour-into" became "receive". The loose funnel has no abilities beyond being carried: its
model has no fill profile and no seats. In the shipped filtration steps the liquid goes into the funnel stand,
whose model has the fill profile and the paper seat, so no shipped step asks the loose funnel to take liquid in.

## What the checks found

Over all shipped 3D content, the step-needs scan asks 407 needs and finds none unmet. `npm run c3d:check` prints
exactly what it printed before S14. `npm run c3d:check -- --parts` found one new thing, and still exits 1 for the
known two-oven bug (C1):

- **A spatula in the scoop's place.** The drying part lets the teacher swap the metal scoop for the spatula (S05).
  The spatula's model did not mark its working end, so the player would have aimed it, and dipped it into the
  solid, by its middle. The check said so at "Break up the solid". Emil chose to mark its blade end (below), and
  with that done, `npm run c3d:check -- --parts` prints exactly what it printed before S14.

The first run also flagged the distilled-water bottle in the wash bottle's place, in every rinse step. That was the
needs table being too strict: the player drives a rinse step the same way whatever the bottle, and the bench
squirts a squeeze jet or tilts any other lip to pour (`planPour`). So a rinse needs a lip to pour from, which is
what the catalogue already asked. The table was corrected and the finding went away.

## Emil's answer on the spatula

Asked at the end of the session: "For the spatula in the scoop's place, which fix should a later stage make?"
The choices were to mark its blade end in `tools/blender/equipment/spatula.py`, rebuilt without touching the
model file, or to have the catalogue stop offering the spatula for that job. My recommendation was the first:
it is a fact about the real spatula, and it keeps the teacher's choice. Emil answered on 2026-11-16: "Mark its
blade end". It was done in S14 the same day ("The model data" above), and recorded in DECISIONS.md and as C9
in the plan's DECISIONS_FOR_EMIL.md.

## Later work that needs Emil's yes: equipment named in the shared runtime

`hardcoded-ids.mjs` over `src/runtime` finds 22 places in 3 files. This is shared 2D and 3D code, so S14 did not
touch it. Most are fallbacks used when a step names no definition; a few decide behaviour by name:

- `src/runtime/interactionIntents.ts:245` drying oven.
- `src/runtime/titrationProcedure.ts:111` funnel.
- `src/runtime/reducer.ts`: the drying oven (1866, 4767), heat-safe pad (1932), Bunsen burner (1947, 4904),
  crucible with lid (1949), waste beaker (2222), funnel stand (3785), capillary spotter (3871), chromatography paper
  (3872, 3891, 4228, 5340), chromatography chamber (4229, 5258), filter paper (4451, 4552), crucible tongs (5012),
  and spectrophotometer (5736, 6279).

## Checks

Run, under the repository's policy and the checks Emil allowed on 2026-11-09 (B1):

- `npm run typecheck`: clean.
- `npm run practice3d:check`: exit 0.
- `npm run c3d:check`: unchanged from before S14 (all four experiments ok, warnings only).
- `npm run c3d:check -- --parts`: exit 1 as before (C1). With the spatula's blade end marked, its output is
  identical to the output saved before S14.
- `npm run content:check`: exit 1 with 22 violations, its accepted baseline.
- The 3D tests once (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`): 56 files, 628 tests,
  all passed. (In an earlier, narrower run of 20 files side by side, `share.test.ts`'s rebuild test once ran
  5,032 ms against its 5-second limit and failed; it passed alone in 2.4 s and in this run.)
- Each step-3 file's own tests with `goldenLabs.test.ts`, one file at a time, with `--pool=forks`: all passed.
- After the spatula change: `npm run typecheck` clean, and `acceptance.test.ts`, `modelAbilities.test.ts`,
  `goldenLabs.test.ts` and `equipment3dRegistry.test.ts` with `--pool=forks`: 4 files, 30 tests, all passed.
- `git diff --stat e226ad5 -- src/player src/studio src/styles/app.css public/techniques public/labs`: empty. No
  `.glb`, thumbnail or image in the diff, and nothing outside `src/studio3d`, `tools/blender`,
  `public/assets/equipment-3d` and `planning/`.

Not run, under the policy: the whole test suite, the browser and Playwright matrices, and any check in a browser.
No golden fingerprint in `golden/labs.json` moved.
