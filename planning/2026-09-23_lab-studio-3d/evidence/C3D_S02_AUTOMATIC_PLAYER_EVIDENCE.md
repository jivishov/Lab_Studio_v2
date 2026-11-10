# Composable 3D, stage S02: one automatic player

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `9398b28`. Until now nothing in the product could say
"students can complete this experiment". Six test files and seven probe scripts each carried their own code for
playing a technique or an experiment without a screen, each with its own typed answers and special cases. This
stage replaces all of them with one automatic player. No product behaviour changes: nothing under `src/runtime`,
no 2D path and no shipped 3D file changed, and the three shipped experiments still compile to the fingerprints
recorded in S00.

Commits: `9c6adc7` (the player), `9d93597` (labSteps and makingSolutionScene), `eec7a41` (Pack 2's practice
tests), `f4cfa7d` (Pack 3's), `0bb6fdf` (the shelf routes), `da8d52d` (the 3D labs and the golden end states),
`22204ef` (the probes), and the commit that adds this note.

## What the player is

Two files in `src/studio3d/check/`. They import no three.js, React, test library or browser API (the imports were
walked: 50 modules, none of them a package), and they name no step, experiment or equipment.

- `autoPlay(definition, options)` plays a compiled experiment, or a single technique with its configuration
  applied, from the start. At each step it does what the step card's Confirm does in the 3D player: it makes the
  free moves the step needs, types what a student would type, builds the intent with the same adapter functions
  (`intentTypeForInteraction`, `mergeActionInput`), resolves it and performs it through `performRuntimeAction`,
  then tries again until the runtime marks the step complete, forty tries at most. It follows the step the runtime
  names as current, not the list of steps. It returns the final state, the steps completed and, if it stopped
  short, where and why.
- `playTo(definition, { nodeId } or { actionId })` returns the state just before a named step and throws if the run
  stops first. `attemptStep(definition, state, options)` makes one try at the current step and returns the new
  state and the runtime's refusal, if any.
- `answers.ts` decides what to type at a step.

## What it can do

It plays every experiment and technique the 3D tests play to the end: the three shipped experiments with the setup
page's defaults, the seven practice versions, Paper Chromatography's 2-propanol trial on its own, the four 2D
techniques that open in 3D, and labSteps' small lab. For all of them it needs only the free text a student writes
(listed below).

It presses only what a student can press. A record or a calculation is made from the step card alone (its button,
a key or the instrument's control), and the card waits until the entry is valid, so the player does not send a
required entry left empty, or a number out of range, at those steps. This was added in the fidelity review after
the stage closed: before it, the player sent Paper Chromatography's eight written answers empty, the runtime
accepted each and wrote the step's own prompt where the student's answer belongs, and a run with none of them
completed all 81 steps. Now it stops at the first, "Your answers to questions 1 to 3", and `lab3d.test.ts` checks
that. Steps that can also be done on the bench do not wait for the entry, so there the runtime still decides.

It works out for itself:

- readings off an instrument, from the same display text the 3D player draws on the instrument's face (the
  balances, the photometer's %T), a volume read off a cylinder at its line, and a distance read with a ruler off a
  developed chromatography strip;
- a setting within the range the step declares, which it takes as the middle (the oven: 115 for 110 to 120);
- a calculation's answer, by submitting a number on a throwaway copy of the state, reading the expected value the
  runtime writes into its record, and then answering for real;
- a choice, by taking the first option; this is how it gives Paper Chromatography's teacher approval;
- the free moves before a step: an item lifted off a balance pan before it is folded or carried on, the tongs
  brought to the bench when a step must be done with them, and the item a bench operation is done with brought
  from the shelf. These follow from what the step declares. They match exactly the five moves the tests used to
  pass by hand, and the tests now pass none;
- the drops a drop-to-the-line step needs, both for bringing a vessel to its mark and for a pipette delivering a
  set volume from its line.

It can play wrongly on purpose: `mistakes.extraDrops` sends that many drops past the line (or short of it, when
negative) at every drop-to-the-line step, and `mistakes.drawnBackDrops` then draws some back up before saying "at
the line".

When it stops short it says where (the step, its action and the part it came from) and why, in the runtime's own
words: `refused` (the runtime refused the step), `needs-answer` (a required entry the player could not write: at a
record or a calculation it is not sent, with the field's own "... is required."; elsewhere it was sent empty and
refused), `cannot-perform` (a step with no action or no interaction) or
`loop-limit` (the step stayed open after forty tries, or the caller's action limit was reached).

`playTo` works for an experiment (the hardness test in `lab3d.test.ts` plays Water Hardness to its last step) and
for a single technique (`makingSolutionScene.test.ts` and the practice tests).

## What it cannot do yet

- **One path only.** It follows the runtime's current step and never chooses between branches. All three shipped
  experiments are a single line of steps: following the runtime walks exactly their list of steps, every edge is a
  plain one, and after the last step the current step stays on it. Compositions with retry edges, approval gates
  or variants will need more; S03 reports any branch the player did not walk. A step that is already complete is
  taken as the end of the run.
- **No free text.** It cannot write a hypothesis, a conclusion or a band identification. Those must be given.
- **A choice takes its first option.** For a choice the runtime does not grade, that may not be the true answer:
  Paper Chromatography's water trial accepts "Resolved" although its bands overlap, so the model answers give
  "Overlapping".
- **The calculation trick has been exercised on one kind of calculation only.** Of the fourteen calculation steps
  in the files the tests play, two take a typed answer, and both are the water-hardness calculation
  (`hardnessMgLAsCaCO3`, once in Water Hardness and once in its practice version); the other twelve ask for no
  entry, and the runtime works them out itself. In the 2D catalogue eight other calculation templates, and 38
  calculation steps with no template, take a typed answer. Every place the runtime's calculate handler writes a
  calculation record also writes the expected value (seven places in the reducer, read in the fidelity review), so
  the player should handle them the same way, but only where its throwaway try reaches a record: a template that
  refuses the try (some wait for a convention the content must state first) leaves it nothing to read. None of them
  has been run. The brief's open question stays open for those.
- **A wrong calculation is not a refusal.** The runtime leaves the step open with a warning ("Review Calculate the
  hardness and try again."), so the player reports `loop-limit` with that warning as the reason.
- **Settings other than a temperature range** are sent empty.
- **Stirring between portions** (`stirBetweenPortions`) is not handled. No shipped file uses it.
- **It never sends a step out of order.** A check that something done too early is refused sends that one intent
  itself (two probes do).
- **A move override is one item per step**, which is all any step has needed.

## Answers and moves still passed in, and why

Moves: none.

Answers, by kind:

- **Free text the player cannot write.** Paper Chromatography's eight texts (the prelab questions, the hypothesis,
  the solvents chosen, the procedure, the data table, the evaluation, the conclusion and the postlab answer) and
  its two band identifications, all of them required; the practice versions' band identifications;
  transmittance-dilution's two descriptions of wiping a cuvette; labSteps' conclusion. For the three shipped
  experiments these are in one file,
  `src/studio3d/__tests__/support/modelAnswers.ts`, keyed by compiled action id. S07 is to move them into the
  experiment document.
- **Given because it is true, not because it is needed.** The water trial's band quality, "Overlapping" (see
  above).
- **Given on purpose by a test about that value.** 20.1 mL; a hardness of 400 and then 375; 375.6 and then 375.4; a
  solvent front of 82 and then 80, and 80 against the teacher's 70; 0.250 and then 0.150 in Pack 2; and an
  explicit empty entry where a test checks that a missing one is refused (Pack 3's hardness and solvent front).
  Since the fidelity review that refusal is the player's, as the step card's would be; the runtime's own refusal
  of a missing entry is tested in `src/runtime/__tests__/interactionIntents.test.ts` and `runtime.test.ts`.

## The tests

The six test files now play through the player, and none keeps a playing loop or drop arithmetic of its own. No
assertion was weakened or deleted; the fidelity review compared every matcher in the six files with `9398b28`.
Pack 2's tests compare the runtime's refusal word for word, as they did ("The crucible's lid is not askew.", "The
flame is still yellow.", "The burner is still lit." and "Use the crucible tongs."). The 3D lab tests match the same
part of the message they matched before, "past the line" or "not reached the line", now on the reason the player
gives instead of on an exception. The two that expected any exception now name what stops the run: the wrong
hardness stays open at its step ("loop-limit", with the step's id, which the old exception's message carried), and
the practice's 80 mm solvent front is refused. Pack 2 keeps two single set-up actions on purpose (balance B placed
and aimed at, and the tongs moved onto the bench before the lit-burner refusal); they are one action each, not a
loop. The shelf check that four of the files (`lab3d`, `pack2Practice`, `pack3Practice` and `shelfRoutes`) made
after every step is now one helper, `shelfObserver` in `src/studio3d/__tests__/shelfLayout.ts`, passed to the
player.

Two runtime tests still play with loops of their own: `src/runtime/__tests__/makingSolution.test.ts` and
`markDispense.test.ts`. This stage was not to touch `src/runtime`, so they stay as they were.

## The golden fingerprints

`golden/labs.json` gained two fields per experiment, and its existing values did not change. `completedSteps` is
the number of steps the player completes with the defaults and the model answers (33, 59 and 81).
`endState` is the SHA-256 of what the run leaves behind: the measurements, the calculations, the notebook entries
and every item's contents. A notebook entry's clock time is left out, because it records when the run happened;
with it left out, two runs give the same end state for all three experiments. `goldenLabs.test.ts` plays each
experiment and compares both fields.

## The probes

`probe-lab3d.mts` is now a short script that builds an experiment with `buildExperiment` and calls `autoPlay`. Four
other probes were converted: their static checks are unchanged and their runs are the player's. Two were deleted:
`probe-d8-twins.mts` (its hand-bound filtration lab now ships as `intro-filtration-demo`, and it had stopped
completing) and `probe-making-solution-baseline.mts` (a record of behaviour before the techniques were atomized,
which no longer runs). Old and new output were compared on the same values and agree: the same volumes, contents
and refusals, and the transmittance probe's output for 28 steps is the same line for line. `probes/README.md`
records the decision for each. Two planning documents written before this stage still name the deleted probes as
history (`proposals/D8_EXPERIMENT_ASSEMBLY.md` and `SESSION_HANDOFF.md`).

## How long it takes

A build and a full play of each shipped experiment take well under a tenth of a second under Node: Filtration 35 ms
to build and 25 ms to play on a cold start, the other two about 20 to 30 ms and under 10 ms. The figures are in
the plan's `reference/CODE_MAP.md` under "Timings", for S09.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the test files): clean.
- Each test file alone, as it was converted: labSteps 3 tests, makingSolutionScene 3, pack2Practice 26,
  pack3Practice 20, shelfRoutes 15, lab3d 24 and goldenLabs 4, all passing.
- The 3D tests once at the end (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`), run at `22204ef`
  with this note the only change since: 39 files, 406 tests, all passing, in 85 s.
- No 2D path changed: `git diff --stat 9398b28 -- src/player src/studio src/styles/app.css public/techniques
  public/labs` prints nothing. Nor do `src/runtime`, `public/labs-3d`, `public/techniques-3d`,
  `src/studio3d/equipment3d` or `public/assets`.
- Each converted probe was run once.

Not run, as the brief says: the rest of the test suite, the content check, the generated-file check and a browser
look. No generator and no generated file changed, and nothing visible changed.

## Fidelity review (2026-11-10, after the stage closed)

Checked: every assertion matcher in the six test files against `9398b28` (none loosened; the changes are described
under "The tests"); no playing loop left in them; the player's two files changed only in `9c6adc7` until this
review, and they name no step, experiment or equipment; the slow probe run noted in the status file was a one-off
(the same run takes 0.6 s and completes 33 of 33).

Changed: the player no longer sends an entry the step card would not send at a record or a calculation (see "What
it can do"), and `lab3d.test.ts` checks that Paper Chromatography with no written answers stops at the first one.
This note's calculation counts, its claim that every branch writes an expected value, its word-for-word claim,
which files use `shelfObserver`, and its list of what is played to the end were corrected.

Left as it is: the runtime accepts an empty required answer at an observation step and records the step's prompt
in its place. `src/runtime` is outside this stage, and the step card never sends such an entry.

Checks after the review: type-check clean; the seven files that use the player, 95 tests, passing; the 3D tests
once more, 39 files and 406 tests, passing in 81 s; the 2D, `src/runtime` and shipped-3D diffs against `9398b28`
still empty.
