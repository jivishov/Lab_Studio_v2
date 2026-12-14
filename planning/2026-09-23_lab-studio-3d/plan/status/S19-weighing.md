# S19-weighing Weighing and making solutions
State: done
Owner: work (Opus 5.5), started 2026-11-22 10:15
Updated: 2026-11-22 15:05
Seat: A  C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d  branch claude/lab-studio-3d
Base commit: 7ccefb8
Last commit: f56e9a5  [S19] C20 built: Dilute takes the stopper out of a stock handed on stoppered
Next step: none; the pack is done, C20 included. Follow-ups are in the evidence note.
In flight: nothing
Waiting on: nothing

## Done so far

- bc3fe94: three generic parts, each with one composable preset.
  - Weigh a Solid (`weighing`, preset `weighing-3d`), onto a weighing boat.
  - Make a Solution (`making-solution`, preset `making-solution-3d`), the original's 14 steps. It receives the boat
    and hands on the flask.
  - Dilute a Stock Solution (`dilution`, preset `dilution-3d`), the original's 12 steps, with the stock as a
    material input.
- The parts are catalogue-only (build.mjs TWINS), so `public/techniques-3d/index.json` is unchanged.
  `catalogue.json` is regenerated, as the heating pack did.
- The material check now counts a dissolve step's solid as dissolved, not vanished (`src/studio3d/check/conservation.ts`,
  3D-only code).
- 6dfd678: the coverage script's "solutions" pack keeps only Hard-Water Practice Preparation, with a note that it
  waits on C19. `reference/COVERAGE.md` regenerated with the brief's command: 11 techniques are parts, up from 8.
- 06a6979: the evidence. `S19_weighing_solutions.experiment.json` composes all three parts (weigh 1.060 g of sodium
  carbonate, make it up to 100 mL, dilute a 0.100 mol/L stock tenfold). Its check plays it: ok, 32 steps, no
  findings, dilution factor 10 and 0.01 M, both passed. The note is
  `planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_WEIGHING_EVIDENCE.md`.
- Checks, all after the last code change:
  - practice3d:check clean, registries:check current; tsc was not in fact clean: the dissolve test in
    acceptance.test.ts typed its unit as a plain string (the tests passed). Fixed in 9d6260f, tsc now clean;
  - c3d:check --parts: every kind of the three new parts completes with no findings, and only the 7 failures from
    before remain;
  - vitest (3D files only, --pool=forks): catalogue, experimentEdits, lab3d and acceptance, 80 tests, pass (rerun
    at 10:58); twelve more 3D files, 153 tests, pass. The four files now also list Heat and Reweigh, which c436637
    wrote but did not run.
  - Intentionally not run: the whole suite (B1), goldenLabs, home.test.ts (its failure predates this pack), a look
    in the browser.
- e6839cc: the two shared changes Emil said yes to in C19, additions only.
  - `src/domain/validation.ts` accepts "stir" beside "swirl" for a dissolve through the step card, and
    `src/domain/atomRegistry.ts` gives a stirred dissolve the same effects as a swirled one.
  - `atom.dissolve.solid-in-solvent` allows the step card as well as a pour, and so also permits the notebook
    record (the evidence-recording effect) a step-card dissolve makes, as the swirl atom does.
  - The volumetric flask joins the `liquid-source` role. Its 3D model pours (lip at 170 mm, tilt 110 degrees).
  - Registries and `docs/atomic-steps.md` regenerated. Content check: the same 26 problems before and after,
    none about this atom; compiled content check 22, none about it. registries:check current, tsc clean.
  - Not run: makingSolution.test.ts (a 2D runtime test, B1) quotes the message; the new wording still holds
    the words it looks for.

- 164f0d3: the 3D player shows a solid stirred until it dissolves (3D files only): the rod standing in the beaker
  stirs, and the beaker is drawn as it was until the last quarter of the stir, then as a clear solution. A click on
  the beaker, Enter, the hand or the step card's Stir does it.
- a738e9f: Dissolve a Solid (`dissolving`, preset `dissolving-3d`), based on Hard-Water Practice Preparation: tip the
  weighed solid into a beaker and rinse the boat in, measure about 20 mL of water, stir with the rod until it
  dissolves, record the solution, rinse the rod in and lift it out. It receives the boat and hands on the beaker.
  - catalogue.json regenerated, which also carries the flask as a possible stock for Dilute (C19). The flask is ruled
    out, with a reason, as Measure Liquid Volume's sample bottle (120 mL) and Dilute's wash bottle (500 mL).
  - Checks on it: tsc clean; catalogue, experimentEdits, lab3d and acceptance 80 tests pass; the new
    dissolvingStir.test.tsx 3 pass; c3d:check --parts, every kind of the new part completes with no findings and only
    the 7 failures from before remain; practice3d:check clean.
- 1101e48: Dilute chained from the made flask, a second experiment, and the evidence.
  - `S19_weighing_solutions.experiment.json` now takes Dilute's stock from the flask Make a Solution fills, with no
    bench bottle. It checks ok in 32 steps with no findings; the playback shows 0.848 g left in the first flask after
    the 20 mL working portion, and 0.106 g in the diluted 100 mL (0.0100 mol/L).
  - `S19_weigh_dissolve.experiment.json` composes Weigh a Solid and Dissolve a Solid: ok in 15 steps, no findings,
    2.037 g dissolved in 34 mL (20 mL of water plus the rinses).
  - `S19_weighing_check.mts` also prints each 250 mL beaker. The solutions pack left `coverage.mts`'s list, and
    `reference/COVERAGE.md` was regenerated: 12 of the 42 techniques are parts, 29 do not play in 3D, and the vacuum
    filtration pack now unlocks What Makes Hard Water Hard? on its own.
  - The evidence note `C3D_S19_WEIGHING_EVIDENCE.md` now covers the whole pack.
- The whole practice preparation (both weighings, both dissolvings, then Precipitation) was not composed: with the
  rinses the carbonate beaker holds about 34 mL, and Precipitation adds only part of it, which would leave the calcium
  short of carbonate. The amounts are a chemistry choice for Emil; listed as a follow-up in the note.
- Final checks, run at 14:33 to 14:36 after the last change: tsc clean; practice3d:check clean; registries:check
  current; c3d:check --parts, every subject of the four parts ok, and only the 7 failures from before (exit 1);
  vitest, 3D files only with --pool=forks, 20 files in one run, 231 tests pass, plus the 80 in the four listing files.
  Intentionally not run: the whole suite (B1), goldenLabs, home.test.ts (its failure predates this pack),
  makingSolution.test.ts (2D, B1), and a look in the browser (the parts are only in the Studio's library; no route
  plays them alone).
- Follow-ups in the note, not asked and not blocking: compose the whole practice preparation once the amounts are
  chosen; a solid material input for part sheets; the runtime's dissolve hints, which mention a flask and a swirl
  (runtime, needs Emil's yes); the Pack 1 Dilute bottle label's placeholder; how the Studio judges solid steps.
- f56e9a5: C20 built, 3D code only (no runtime or shared file).
  - Make a Solution's hand-on says it passes its flask stoppered (`passesStoppered`). Dilute carries a first step,
    "Take the stopper out" (`atom.place.remove-stopper`), which it has only when an experiment says its stock
    arrives stoppered (`receivesStoppered`), and only for a stock in a volumetric flask; otherwise refused.
  - `src/studio3d/experiment/stoppers.ts` follows stoppered items through the run order. The Studio sets or clears
    each part's step after every add, move and remove; the inspector shows the stopper with nothing to choose.
    The composition check: a step nothing can satisfy is an error, a stoppered stock poured from is a warning.
  - Dilute's pour step now names the stock's kind ("stock flask"); the plain part still says "stock bottle".
  - The 3D bench needed nothing new: it already lets the step that takes a seated part off lift it, and keeps it
    seated before. The new `stopperHandOn.test.tsx` plays that on the composed experiment.
  - `S19_weighing_solutions.experiment.json` takes the stopper out: ok in 33 steps (6 + 14 + 13), same numbers.
  - Checks after the last change, 15:00 to 15:04: tsc clean; practice3d:check clean; registries:check current;
    c3d:check --parts, only the 7 failures from before (exit 1), Dilute alone still 12 steps with every kind;
    both S19 experiments ok (33 and 15 steps); vitest, 3D files only with --pool=forks, 25 files in one run,
    284 tests pass (no old test needed changing). Intentionally not run: the whole suite (B1), goldenLabs,
    home.test.ts (its failure predates this pack), makingSolution.test.ts (2D, B1), a look in the browser.
  - Known limit added to the note: that version of Dilute played on its own would seat its stopper in its own
    flask, since the runtime seats a starting part in the first item of that kind; only an experiment adds the step.
    Follow-up added: a switch for the step, if a teacher wants the stock left open.

## Questions for Emil

C19, answered 2026-11-22: "yes to both, go with the recommendations" (relayed by the session that started this pack). Recorded in DECISIONS_FOR_EMIL.md and the repository's DECISIONS.md (37fafd3).

C20, asked 2026-11-22, answered the same day, "Take stopper out" (Emil, here): Make a Solution ends with its flask stoppered, and Dilute pours from it without taking the stopper out. The runtime allows it, so the numbers are right, but on the 3D bench the student would pour with the stopper in. Recommendation: Dilute takes the stopper out when its stock arrives stoppered (3D code only; the registry already has the step). In DECISIONS_FOR_EMIL.md.

## Log

- 2026-11-22 Status file created for this pack.
- 2026-11-22 10:15 (work, Opus 5.5) Claimed in seat A, clean at 7ccefb8. Read START_HERE, WORKING_RULES, the S19 brief, the heating pack's status, this pack in COVERAGE.md and C18 (Emil's recommended order puts this pack second).
- 2026-11-22 10:49 bc3fe94: the three parts, the dissolve rule in the material check, four tests updated and passing.
- 2026-11-22 11:00 6dfd678: coverage script and COVERAGE.md. 06a6979: the evidence experiment, its check and the note.
- 2026-11-22 11:01 C19 written (the stirring dissolve; a volumetric flask as a liquid source). Waiting for Emil.
- 2026-11-22 11:23 C19 answered, yes to both (relayed). 37fafd3 records it. Back to work on the stirring dissolve and the flask as a liquid source.
- 2026-11-22 11:33 e6839cc: the two shared changes (stir; flask as a liquid source). 9d6260f: the S19 dissolve test's
  unit typed, so tsc is clean (it was not at 11:00, though the status said so).
- 2026-11-22 14:27 Back after the usage limit. Status made true: the stirring dissolve and Dissolve a Solid are written and tested but not committed; committing next.
- 2026-11-22 14:29 164f0d3 (the stir in 3D) and a738e9f (Dissolve a Solid) committed. Next: chain Dilute from the flask.
- 2026-11-22 14:37 1101e48: Dilute chained from the made flask, the Weigh and Dissolve experiment, the evidence note and the coverage script. COVERAGE.md regenerated. C20 written (the stoppered flask; not blocking). Final checks as listed above. Pack done.
- 2026-11-22 14:39 Emil answered C20, "Take stopper out". Pack reopened to build it.
- 2026-11-22 14:39 36ab35b records C20's answer in the repository's DECISIONS.md.
- 2026-11-22 15:05 f56e9a5: C20 built and tested, evidence note updated. Pack done again.
