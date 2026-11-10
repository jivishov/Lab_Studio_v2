# Composable 3D, stage S03: acceptance checks

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `988c4f5` (S02's fidelity review). Until now the only
way to know whether a 3D experiment or part worked was to read it, or to write a test for it by hand. This stage
adds checks that judge any built experiment and any part automatically, and one command that runs them on the
shipped content. Nothing the product does changed: no file under `src/runtime`, `src/data` (the compiler), the
2D paths or the shipped 3D content changed. The follow-up at the end, built the same day on Emil's answer to B3
item 5, changed the compiler's naming for 3D builds and two lines of the shipped chromatography experiment.

## What was built

All of it is in `src/studio3d/check/`, beside S02's automatic player. None of it touches a browser, a screen or a
file API.

- `checkExperiment.ts`. `checkExperiment(built, options)` plays the experiment with the automatic player and
  returns whether it completes, how many steps were done, and a list of findings. Each finding has a severity
  (error or warning), a kind, one sentence a teacher can read, and the part and step it belongs to. The kinds
  are one list, `FINDING_KINDS`, so a later stage adds a kind with one line (S14's "cannot-show", S18's
  "heavy-bench"). `formatVerdict` turns a verdict into the command's lines.
- `conservation.ts`. The material ledger behind the "nothing appears or vanishes" check (described below).
- `checkPart.ts`. `checkPart(part, context)` judges one finished technique (described below).
- `shipped.ts`. Reads the shipped experiments and parts and judges them. This file is not in the brief's list.
  The command and the test both need exactly this logic (read the experiment list and the part list, find each
  part's technique, build each experiment the way the 3D player loads it, find a host for each part), and
  writing it twice would have been a copy. So both import it.
- `scripts/practice3d/check.mts`, started by `npm run c3d:check`. With no arguments it judges the three shipped
  experiments; with `--parts` it judges the eight shipped parts; any other argument prints the usage and exits 2.
  It prints one line per subject with its findings indented under it, and exits 1 if any finding is an error.
  Each run takes about 1.4 s.
- `src/studio3d/__tests__/acceptance.test.ts`. Asserts, line by line, what the command prints today, and tests
  the checks on made-up cases.
- `package.json` gained the one `c3d:check` line.

The free-text answers the player cannot write (S02's `modelAnswers.ts`) still live with the tests; the command
imports them from there. S07 gives each experiment document a place for them.

## How the experiment checks work

**Where it stops.** The player's stop becomes one error naming the step and its part, with the runtime's own
reason in quotation marks.

**Nothing appears or vanishes.** Before the checks were written, the runtime's own accounting was read
(`contentTransfer.ts` and the reducer's precipitation, rinse, drain and waste branches). After every step the
check totals, across every item in the experiment:

- all liquid, in mL;
- each dissolved substance, by its id and unit;
- each precipitate, by substance;
- other solids, by mass.

A waste container keeps each pour as a separate packet, so it is counted by its packets. Material the runtime
holds back from an allocation is counted too. Two runtime habits had to be allowed for, or the check would have
counted things twice: a precipitate is listed both as the precipitate and as a dissolved substance under its own
name, and a solid's non-gram substances are name tags copied to both halves when the runtime splits a solid. Both
are counted once.

A change the step itself declares is fine, as the brief lists them. A precipitation may turn dissolved material
into a precipitate. Pouring down the drain may take material off the bench. Drying may remove liquid. A transfer
must lose nothing, and what goes into waste stays counted. Anything else is reported, with the amount and the
items that lost or gained it, for example: 'At step "Wet the paper" of "Filter the precipitate", 5 mL of liquid
vanished (it left Wash bottle; nothing received it).'

It follows total liquid, not each liquid. The runtime keeps one volume per item, so once two liquids are mixed
there is nothing to follow them by; dissolved substances are followed one by one.

The brief says to start this check as a warning and make it an error once every case on today's content is
understood and either fixed or listed as a declared change. Every case is now understood (see the findings
below), but none is fixed yet and none is a change a step declares. So it stays a warning for now.

**Models.** Every kind of equipment the run uses must have a 3D model, by `equipment3dReadiness`.
Today's content raises none.

**The shelf.** After every step the scene is laid out with `runtimeToScene`, the code the player uses, and an
item the shelf has no room for is an error. Today's content raises none. The bench itself is not checked for
crowding: `stableBench.ts` slides an item to the nearest clear spot and has no "does not fit" flag to read. S18
measures how heavy a bench is.

**Placeholders.** The whole compiled experiment is searched for `{{`, together with what the run wrote into the
notebook and the measurements. A placeholder inside a step or its action is reported once per step. Today's
content raises none.

**Paths nobody played.** A step with more than one way on is reported as "This experiment has a branch at ...
that was not checked." When the run completes, every step it never reached is also reported. The three shipped
experiments are single lines and raise none.

## How the part check works

1. **It is a valid technique**, by the technique validator, and has a composition contract.
2. **It builds alone.** The check makes a one-part experiment from the part's own bench and default values and
   builds it the way a teacher's experiment is built. A part missing a required default cannot build alone. If
   a shipped experiment uses it, the check takes the part's values from there and plays that experiment up to the
   part's first step to fill the part's own bench with what each item holds then. It reports "has no defaults of
   its own" as a warning, naming the values. With no host, that is an error.
3. **It completes.** The one-part experiment is played and judged by every experiment check above.
4. **Two copies share no name.** The check builds an experiment of two copies, one after the other, each with its
   own bench items. For each step of the part it compares the two copies' parameters. A value that is the same in
   both and names something a copy owns (a measurement, a calculation, a notebook tag, an evidence item, a step,
   or a prefix the runtime turns into such names) is an error. Attachment points, substances, models and
   chromatography bands are the same on purpose and are not counted. Neither is a value the teacher supplies
   through a configuration slot, which names another part's result on purpose. It also compares the results each
   copy hands on. Then, if the part completed alone, the two copies are played: they must complete, and each copy
   must find its own results in the final state, recorded by its own steps.

The helper that writes the two-copy experiment follows the shape `scripts/practice3d/composeLab.mjs` writes. S07
moves composing into `src/studio3d/experiment/`, and this should then use it.

## What it finds on today's content

`npm run c3d:check` exits 0. All three experiments complete, with warnings only:

- Precipitate and Filter Calcium Carbonate: 33 steps, 1 warning.
- Determine Water Hardness: 59 steps, 1 warning.
- Paper Chromatography: 81 steps, 8 warnings.

`npm run c3d:check -- --parts` exits 1. Transfer (4 steps), precipitation (11), filtration (13) and measuring
volume (5) complete alone and as two copies, each copy with its own results. Drying, both chromatography parts
and the hardness calculation fail. (Since the follow-up, both chromatography parts complete too.)

Each finding, and who deals with it:

- **The filtration part's "Wet the paper" loses 5 mL** (in both hard-water experiments and the filtration part).
  The rinse names nothing to catch the water, and the runtime keeps rinse water only where a receiver is named.
  S05 rewrites the filtration part; the shipped file changes only with Emil's yes.
- **The chromatography parts' "Fill the capillary" makes 1 mg of dye from nowhere.** The dye vial's contents are
  written as a "mixture", which the runtime's transfer copies whole instead of sharing out.
- **Each "Spot 1 to 3" loses 0.005 mL.** The runtime's spot takes the drop from the capillary and records no
  amount on the paper.
  No stage owns these two chromatography cases: S05 converts only the hard-water chain and leaves the
  chromatography parts as they are, and the spot is a runtime rule. They are listed for Emil.
- **No defaults of their own** (transfer, precipitation, filtration, drying, measuring volume). Each was checked
  with its bench and values from the first shipped experiment that uses it. S05 makes defaults compulsory.
- **Drying stops alone** at "Work out the precipitate's mass": nothing in the one-part experiment records the
  filter paper's mass, which the filtration part records in an experiment. **The hardness calculation stops
  alone** at its only step: there is no sample volume or precipitate mass to work from. S05 gives a part's needed
  results defaults; S08 connects them between parts.
- **Both chromatography parts stop alone at "Calculate each band's Rf", and two copies share their reading
  names.** This is B3 item 5, asked of Emil on 2026-11-10 (below). The follow-up removed it.

The test lists each of these by subject, severity, kind and step, with a comment naming the stage that removes
it. A new finding, or one of these going away, fails the test.

## B3 item 5: two copies of a chromatography part share a name

The Rf step finds each band's reading by a prefix, `measurementPrefix` (the water trial's is "water", which makes
`water-band-yellow`). The compiler gives each copy its own reading names (`trial-water--water-band-yellow`) but
leaves the prefix as written. So a chromatography part built the plain way cannot finish its Rf step: "Required
band distance evidence is missing or invalid for the Rf calculation." The shipped experiment works around this
by keeping the reading names as written (`preserveIds`, explained in `scripts/practice3d/labs/paperChromatography.mjs`
near line 55). With that workaround two copies of the same trial complete, but the second copy's readings replace
the first's under the same names, so the first copy's results quietly point at the second copy's ruler readings.

`measurementPrefix` is the only name of this kind in any 3D part. The stage itself did not change the compiler:
the brief says not to, whatever is found. Emil answered the same day, and the follow-up below builds his answer.

## Answers to the plan's open questions (PLAN.md section 7)

**Do two copies of one part collide?** Transfer, precipitation, filtration and measuring volume: no; two copies
complete and each records its own results. Drying and the hardness calculation share no name a copy owns, but
cannot play alone yet, so their two copies were not played. The two chromatography parts: yes, through
`measurementPrefix`, until the follow-up below gave each copy its own.

**Do the thirteen id-like names need a name per copy?** Today's 3D parts use four of them: `snapZoneId`,
`attachmentSnapZoneId`, `chromatographyBandId` and `bandIds`. The first two name attachment points and the other
two name a model's bands, which are the same in both copies on purpose. None needs a name per copy. The name that
does is a fourteenth, `measurementPrefix`.

**Can a teacher build a branch today?** Yes. Studio 3D's step inspector has "Add branch", and each connection
can be set to always, when the step passes, retry, or by a calculation's result. None of the shipped experiments
or parts has a branch. The player follows one path, so the check reports every branch as not checked and never
says such an experiment completes on paths it did not play.

**Is `{{config.x}}` text filled in action labels and messages too?** Today's content cannot say. The shipped 3D
parts put placeholders in step descriptions and in action parameters (amounts, times, measurement names, and the
notes the runtime writes into the notebook), never in an action label or a feedback message. Every one of those
is filled: no `{{` is left anywhere in the three compiled experiments or in what their runs write. A part that
put one in a label and saw it left unfilled would now be reported by the placeholder check.

## Not covered

- The bench is not checked for crowding (see "The shelf").
- No test exercises the "no model" or "does not fit on the shelf" findings, because nothing on today's content
  raises them and making one up would mean changing the model registry or the shelf layout. The "lost result"
  finding is exercised only by parts that complete, and none raises it.
- Liquids are followed as one total (see "Nothing appears or vanishes").
- A part's other choices of equipment are not checked here. S04 and S05 call `checkPart` once for each.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the test files): clean.
- `acceptance.test.ts` alone: 6 tests, passing.
- `goldenLabs.test.ts`: 4 tests, passing; the shipped experiments still compile and play to S00's and S02's
  fingerprints.
- `npm run c3d:check`: exit 0, output as above. `npm run c3d:check -- --parts`: exit 1, output as above.
- `git diff --stat 9398b28 -- src/player src/studio src/styles/app.css public/techniques public/labs src/runtime
  src/data public/labs-3d public/techniques-3d src/studio3d/equipment3d public/assets` prints nothing.

Not run, as the brief and the repository's validation policy say: the rest of the test suite, the content check,
a browser look, and any performance measurement.

## Follow-up: B3 item 5 built (2026-11-10)

Emil answered "Yes, scope it." to the recommendation in the S03 status file: the compiler gives `measurementPrefix`
a per-copy name, looking in the copy's kept names first, and the chromatography lab keeps its prefixes, so the
shipped experiment compiles the same.

**One finding changed how it is built.** The 2D paper chromatography lab (`public/labs/paper-chromatography.json`)
goes through the same compiler, and its technique writes measurement prefixes ("water", "propanol",
"choice-water-1" and so on) that it does not keep. Giving every prefix a per-copy name would have renamed the 2D
lab's readings. So the per-copy name is something a caller asks for:

- `src/domain/compositionValidation.ts` declares the table, `PER_COPY_PARAMETER_NAMES`, with one name,
  `measurementPrefix`. The validator accepts a prefix among a copy's kept names (`preserveIds.references`) for
  every caller, which only widens what a lab may keep.
- The compiler (`src/data/compileLabComposition.ts`) takes a new option, `perCopyParameterNames`, empty by
  default. A name in it is treated like a reading name: the copy's kept names first, otherwise the copy's prefix
  (`trial-water--water`). A value supplied through a configuration slot is used as written, as for a reading name.
- `compileBundledLabCompositionWithPolicy` passes the option through.
- `src/studio3d/experiment/build.ts` passes the table on both its paths, a teacher's experiment and a bundled
  file. Nothing else passes it, so every 2D lab, and every test that calls the compiler directly, compiles as
  before.

**The shipped experiment compiles to the same lab.** `scripts/practice3d/labs/paperChromatography.mjs` now keeps
each trial's prefix beside its reading names, so `public/labs-3d/paper-chromatography.json` gained two lines
(`"water": "water"` and `"propanol": "propanol"`) and nothing else, and the golden fingerprints did not change.
Keeping the prefix matters: with the readings kept and the prefix not, the Rf step would look for
`trial-water--water-band-yellow` while the measuring steps record `water-band-yellow`.

**What the checks find now.** `npm run c3d:check` prints the same lines. In `npm run c3d:check -- --parts`, both
chromatography parts now complete alone (31 and 33 steps) and as two copies, each copy finding its own readings;
their four material warnings remain. The command still exits 1, for drying and the hardness calculation.

**Tests.** `acceptance.test.ts` has the two new part lines. `experimentBuild.test.ts` gained three cases on the
shipped chromatography experiment: it compiles the same with and without the option, because its prefixes are
kept; with its kept names removed, the option gives each trial its own prefix, and the Rf step's solvent-front
reading name matches it; without the option, the prefix stays as written, as on the 2D paths.

**Checks.** Type-check clean. The `acceptance`, `goldenLabs`, `experimentBuild`, `shelfRoutes` and `lab3d` test
files: 56 tests, passing. `npm run practice3d:check`: exit 0. The substrings the Cycle 5 and 6 checkers read from
the compiler are all still there. `git diff --stat 9398b28` of the 2D paths, `src/runtime`, `public/techniques-3d`,
`src/studio3d/equipment3d` and `public/assets` prints nothing. Not run, under the repository's validation policy:
the 2D tests and the content check. No 2D caller passes the new option, so the 2D lab compiles as before.
