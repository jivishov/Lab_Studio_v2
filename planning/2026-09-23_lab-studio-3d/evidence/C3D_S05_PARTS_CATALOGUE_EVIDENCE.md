# Composable 3D, stage S05: the rest of the chain, presets and the parts library

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `78aa6dd` (S04's last commit). S04 made two parts generic.
This stage made the other four parts of the hard-water chain generic and wrote the one file the Studio will read
to offer parts: `public/techniques-3d/catalogue.json`, the parts library. The three shipped experiments now get
their parts through it. Every 3D file that shipped before is byte for byte the same.

Commits: `ff6b7ac` (filtering), `e5cf71c` (drying), `a96ec63` (calculating), `ef51a7f` (measuring a volume),
`1cb7c2f` (what each part records, reads and hands on), `5c00d37` (the library and the resolver), `0084eab` (the
part checks for every kind), `5c9a903` (line endings), `83fb38e` (`catalogue.test.ts`), and the commit that adds
this note.

## What was built

- **Four more parts**, each one module under `scripts/practice3d/parts/`: `filtration.mjs`, `drying.mjs`,
  `calculation.mjs` and `measuringVolume.mjs`, written the way S04 wrote transfer and precipitation. The old modules
  (`filtrationPractice.mjs`, `dryingPractice.mjs`, `hardWaterCalculationPractice.mjs`, `measuringVolumeTwin.mjs`)
  are now one line each that passes the new module on, because the lab modules import them and those belong to S07.
- **Each part's sheet says what it records, what it reads and what it hands on**
  (`src/studio3d/experiment/partSheet.ts`): its settings with labels, units and limits; the values it needs from an
  earlier part; the results it records; which item receives the part before's product and which holds its own; a
  family and a one-line description for teachers. The build checks each of these against the part's own steps and
  stops with a plain message if one is wrong.
- **The parts library**, `public/techniques-3d/catalogue.json`. The build writes it from the part modules; nothing
  in it is written by hand. It replaces `twins.json` and the `sheets/` folder S04 added, which are gone.
- **`src/studio3d/experiment/catalogue.ts`**: `loadCatalogue` reads the library and refuses a broken one;
  `resolvePart(catalogue, partOrPresetId, choices)` turns a part or a preset and a teacher's choices into a
  finished technique. With the library bound, it has the shape S07's `buildFromDocument` takes.
- **`resolve3DTechnique` in `src/studio3d/labs3d.ts`** now makes each part an experiment asks for from the library,
  and still takes Pack 1 originals from `public/techniques/`. The checks (`src/studio3d/check/shipped.ts`) resolve
  the same way.
- **The part checks**: `npm run c3d:check -- --parts` now judges every generic part from its own defaults, once as
  it is and once for every other kind each job allows.
- **`src/studio3d/__tests__/catalogue.test.ts`**, described under "Checks".

## The six parts

Each part plays alone from its own defaults and is, with no choices, byte for byte its shipped practice file. Each
preset is byte for byte its shipped twin. Each job lists every kind it allows; with no choice, each item is the
kind the part's own file gives it.

**Transfer Liquid** (measurement). Pour a measured sample into a beaker, let the cylinder drain, rinse it in.

- The cylinder can be the 100 mL or the 25 mL graduated cylinder. The vessel poured into can be the 150 mL beaker,
  the 250 mL beaker or the 250 mL Erlenmeyer flask. The rinse bottle can be the wash bottle or the distilled-water
  bottle.
- Records the student's note on the transfer (a notebook entry). Reads nothing. Receives the cylinder, passes on
  the beaker.
- Preset: `transfer-3d`, with the 25 mL cylinder.

**Hard-Water Calcium Carbonate Precipitation** (gravimetry). Add sodium carbonate in portions while stirring, then test that precipitation is
complete.

- The beaker the precipitate forms in can only be the 250 mL beaker (only it has a rest for the rod). The working
  reagent beaker can be the 150 mL or 250 mL beaker. The rinse bottle can be either bottle. The rod and the pipette
  can only be their own kind.
- Records two notebook entries: the note on the precipitate and the drop test's result. Receives and passes the
  same beaker.
- Preset: `hard-water-precipitation-3d`.

**Filter a Precipitate** (filtration). Weigh and fold the paper, then filter by gravity: decant, pour down a rod,
rinse and wash.

- The vessel the mixture is poured from can be the 150 mL beaker, the 250 mL beaker or the 250 mL Erlenmeyer flask.
  The rinse bottle can be either bottle. The vessel the filtrate runs into can only be the Erlenmeyer flask: the
  steps have the funnel's stem touch the inside of the flask's neck, and a beaker has no neck, so the sheet
  excludes the 250 mL beaker with that reason. The rod, balance, ring stand, funnel, funnel-in-stand and paper can
  only be their own kind.
- Records the dry paper's mass (a measurement in g) and that the mixture was filtered (a notebook entry). Receives
  the beaker, passes on the paper.
- Preset: `filtration-3d`.

**Dry and Weigh a Precipitate** (gravimetry). Dry the precipitate in two oven stages, handle it hot with tongs, and
weigh it by difference.

- The vessel holding the filtrate can be the 250 mL beaker or the Erlenmeyer flask. The tool that breaks up the
  solid can be the scoopula or the spatula. The oven, funnel-in-stand, paper, balance, heat-safe pad, sink, watch
  glass and tongs can only be their own kind.
- Records the empty watch glass's mass and the combined mass (measurements in g) and the solid's mass by difference
  (a calculation). Reads the dry paper's mass from the filtering part. Played alone, its own step "Note the filter
  paper's mass" records that value instead. Receives and passes the paper.
- Preset: `drying-3d`, which leaves out that stand-in step because filtering has recorded the real mass.

**Calculate Hardness** (gravimetry). Work out the precipitate's mass by difference, then calculate the water's
hardness in mg/L as CaCO3. A formula a teacher types is S06's work; this part keeps the shipped calculation.

- The cylinder (25 mL), watch glass and paper can only be their own kind.
- Records the hardness (a calculation in mg/L as CaCO3). Reads the sample's volume (a measurement in mL) and the
  solid's mass (a calculation in g). Played alone, its own steps note the volume and the three masses and work out
  the solid's mass. It hands nothing on.
- Preset: `hard-water-calculation-3d`, which leaves out those stand-in steps.

**Measure Liquid Volume** (measurement). Pour a sample to just below a cylinder's line, bring it to the line drop by
drop, and read the volume.

- The cylinder can only be the 25 mL one: the sheet excludes the 100 mL cylinder because a 20 mL level in it is out
  of reach of the dropping pipette, as you decided on 2026-10-10. The bottle the sample is poured from can be the
  reagent bottle, the sample bottle, the 1 L sample bottle or the wash bottle; the sheet excludes the distilled-water
  and 2-propanol bottles, whose models have their contents written on them. The small vessel the pipette draws from
  can be the 150 mL or 250 mL beaker. The pipette can only be its own kind.
- Records the sample's volume (a measurement in mL). Passes on the cylinder.
- It has no practice version in 3D, so its default is itself the composable part experiments use, and it has no
  preset.

## How much choice there is (this bears on S15)

Plainly: the mechanism works, but the choice is thin. Across the six parts there are 34 jobs. Only 11 allow more
than one kind, with 15 other kinds in all. The other 23 allow only their own kind.

**Since (noted 2026-11-27 by the fidelity review of S00-S20).** These counts are S05's. S15's glassware and later
stages widened the lists. The six parts' 34 jobs now have 14 that allow more than one kind, with 19 other kinds in
all:

- Transfer's cylinder can also be the 10 mL one, and its vessel also the 100 mL beaker or the 125 mL flask.
- Precipitation's working beaker can also be the 100 mL beaker.
- Filtering's poured-from vessel can also be the 100 mL beaker or the 125 mL flask, and its receiver either flask.
- Drying's filtrate vessel can also be the 125 mL flask. The sink can be a waste beaker (S12, gap 2). The scoopula
  can be the spatula, as before.
- Measuring's cylinder can also be the 10 mL one. Its bottle can also be the 0.100 M NaOH bottle, and its small
  vessel also the 100 mL beaker.

The whole library has 50 parts now, with 288 jobs (284 until the pipette pump joined the four titration parts on
2026-11-28, the review's M11); 114 allow more than one kind, over 64 kinds. Since the review's
H3, a kind too small for an amount an item starts with is never offered (`offersOnlyWhatFits` in `catalogue.ts`).

Most of the single-kind jobs are instruments, tools and holders that have only one model today: the oven, the
balance, the ring stand, the funnel and the funnel in its stand, the filter paper, the watch glass, the tongs, the
heat-safe pad, the sink, the rod and the dropping pipette. The glassware that matters most is just as narrow: the
beaker the precipitate forms in (only one beaker has a rest for the rod), the flask under the funnel (only the
flask has a neck), the measuring cylinder (the pipette's reach), and all three items of the calculation. Where
choice exists it is between two or three sizes of beaker, the flask, and two kinds of bottle.

So S15 (more glassware) matters soon. The lists widen by themselves when a model or an attachment point is added,
because nothing in a part lists kinds by hand.

## The results, the needs and the three connections

Each result is named by the technique's `referenceId`, not by the evidence output's own id, and its kind is what
the runtime writes, checked against the step that records it. Two places where the file's own list would have
misled:

- `measuring-volume-3d.json` lists `sample-volume` as a notebook output, but the step records a measurement and the
  calculation reads a measurement. The sheet declares a measurement.
- The solid's mass by difference is recorded by a calculation step whose stored unit is empty (the runtime writes
  the step's `unit` parameter, and this step has none). The sheet declares grams, which is what it is. The runtime
  was not changed.

Determine Water Hardness fills three needs by hand, and all three match by kind and unit (`catalogue.test.ts`
checks this):

- Drying reads `filtration--filter-paper-mass`: a measurement in g, which filtering records.
- The calculation reads `measuring-volume--sample-volume`: a measurement in mL, which measuring a volume records.
- The calculation reads `drying--precipitate-mass`: a calculation in g, which drying records.

S08 will connect these from the declarations instead of by hand.

## The parts library

For each part: its id, title, description, family, the technique file, each job with its label, its own kind and
the kinds it allows, each setting with its label, unit, limits and default, each need with its default, the results,
the hand-on marks, the words and materials, and each preset with its file and what it keeps. It also carries a
version, `catalogue-fnv1a-c2433905` today: a fingerprint of the library and the text of every technique file it
names, so a change to either gives a new version. S13 keeps it in shared experiments.

The parts not converted are listed as not yet generic, with only their shipped files and nothing to choose:
thermal decomposition (its practice version; no shipped experiment uses it), and paper chromatography (its practice
version and its two shipped twins, for water and 2-propanol). Asking for a choice in one of them is refused with a
plain message.

`resolvePart` takes a part's id (`transfer`), its default technique's id (`transfer-practice`) or a preset's id
(`transfer-3d`). With no choices, a shipped id gives exactly the shipped file's content. A generic part's preset is
made from the part, not read from its file; its file is still written by the build and checked like every other.
`resolve3DTechnique` asks the library only by technique id, never by part id, because Pack 1 originals with the same
names as four parts (`transfer`, `filtration`, `drying`, `measuring-volume`) live in `public/techniques/`.

## The part checks

`npm run c3d:check -- --parts` judges 23 subjects: the six generic parts, each as it is and with every other kind
of every job, one job at a time (21), and the two paper chromatography twins, as S03 did.

- Every one completes alone: transfer in 4 steps, precipitation in 11, filtering in 13, drying in 26, the
  calculation in 6, measuring in 5, and each chromatography twin as before.
- None has the warning "has no defaults of its own" any more. The check no longer borrows a bench and values from
  a shipped experiment; a part that lacks a default is refused.
- Two copies of each part, one after the other, complete with their own results, for every part except drying.
- **Two copies of drying stop** at the second copy's "Put the watch glass in the oven": "The oven door is closed",
  though its own oven's door is open. When a step puts something in an oven or takes it out, the runtime checks the
  door of the first oven on the bench, not the oven the step names (`src/runtime/reducer.ts`, the `ovenOf` lookup
  near line 2774). Copy 1 closed its oven at the end. Today's experiments have one oven, so nothing shipped is
  affected. Fixing it means changing the runtime, which B3 does not cover, so it is a question for you (status file,
  question 1). The finding is listed in `acceptance.test.ts` with that explanation.
- No choice of vessel is too small for the part's own amounts.

Three things about how the check works now:

- A part's default is a practice version, which the composer will not compose. The check judges it in its
  composable form: the same steps and bench, marked composable, stand-in steps included.
- A need that the part's own stand-in step records gets its own name in each copy (`copy-1--filter-paper-mass`), as
  a connection to its own earlier part would give it. Without that, both copies' stand-ins would write one name and
  the second copy could read the first's.
- The twins of the generic parts (`drying-3d` and the rest) are not judged alone any more. Each starts from what the
  part before hands it and reads that part's results, so `npm run c3d:check` judges it where it is composed, in the
  shipped experiments.

## S03's findings for this stage

- **No defaults of their own** (transfer, precipitation, filtering, drying, measuring): fixed. Every part plays from
  its own defaults.
- **Drying stops alone; the hardness calculation stops alone**: fixed. Played alone, each records the values it
  needs with its own stand-in steps.
- **"Wet the paper" loses 5 mL**: still open. The rinse names nothing to catch the water, so the runtime drops it.
  Naming a receiver (most likely the flask under the funnel, where the water drains) changes the shipped filtration
  files and the two experiments that use them, so it waits for you (status file, question 2).

## Departures from the design note

Recorded, with the reasons, in the dated S05 section at the end of `proposals/C3D_GENERIC_PARTS_DESIGN.md`. In
short: sheets live in the library, not in `sheets/`; every bench item is a job; the rules for which kinds a job
allows were tightened, and a sheet may exclude a kind with a reason; sheets declare settings, needs, results and
hand-on marks; Measure Liquid Volume's default is itself composable; and `loadCatalogue` takes a reader.

## Found on the way

- **Line endings.** My edits through Python on Windows wrote Windows line endings into 16 files the repository keeps
  with Unix ones. Commit `5c9a903` put them back; it changes no content.
- **The precipitation description** ("Add sodium carbonate ...") is the default part's, as S04 noted for the practice
  list. A teacher who chooses another reagent sees the default's description in the library.

## Not covered

- Kinds were changed one job at a time, not in combination (two jobs changed at once).
- Wording and material choices for the four new parts were not exercised beyond their defaults. S04's test does
  this for transfer and precipitation.
- The wash bottle as the sample bottle in Measure Liquid Volume: the registries allow it and the part check passes,
  but in 3D the wash bottle squirts from its tube, so "pour" will look like a squirt. Not looked at in a browser.
- No browser look at any part or at the three experiments.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the tests): exit 0.
- `npm run practice3d:check`: exit 0. Since `78aa6dd` the only change under `public/` is the new `catalogue.json`,
  and the removal of `twins.json` and S04's two sheet files, which the library replaces. Every technique and lab
  file is byte for byte what it was.
- `goldenLabs.test.ts`: not changed since `78aa6dd`; run alone, 4 tests pass, so the three experiments'
  fingerprints and end states have not moved.
- `npm run c3d:check`: exit 0, the same three lines and warnings S03 recorded.
- `npm run c3d:check -- --parts`: exit 1, because of the drying two-copy stop above (three subjects). Everything
  else completes.
- `catalogue.test.ts`, alone: 10 tests pass. They check that the library covers every technique the shipped
  experiments compose; that every input of a generic part has a default and every setting is declared once; that
  every job allows its own kind; that each default and preset resolves byte for byte to its shipped file; that the
  version recomputes; that the three connections match by kind and unit; and that choices for a part not yet
  generic, an unknown id and a broken library file are refused.
- `lab3d.test.ts`, alone: 24 tests pass.
- The 3D tests, once (`npx vitest run --pool=forks src/studio3d`): 42 files, 433 tests, all passed.
- The content check (`npm run content:check`): exit 1 with 22 violations (21 missing source traces and 1 label
  collision, all in 2D content), the baseline S00 recorded.
- `git diff --stat 78aa6dd -- src/player src/studio src/styles/app.css src/runtime src/data src/domain public/techniques
  public/labs` prints nothing: no shared code changed.

Not run, as the brief and the repository's validation policy say: the rest of the test suite, a browser look, and
any performance measurement.
