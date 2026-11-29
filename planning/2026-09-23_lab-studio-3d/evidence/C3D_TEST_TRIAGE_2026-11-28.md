# Composable 3D: whole-suite test triage, 2026-11-28

The user approved one whole-suite Vitest run for this triage ("Yeah, for the issues, you listed 8 issues, just go
with your recommendations", answering item 7 of the fidelity review's eight decisions). That run could not start the
suite on Node 23.3.0, so the user approved a second run on Node 24 ("Yes, rerun on 24"). This note covers the second
run. Mid-triage the user narrowed the scope: "Do not deal with 2d at all. The 3d is the main focus." So only the 3D
failures are triaged here. The user then approved narrow runs to pin groups 1 and 2 ("Yes, run them"). Those ran
from a test file in the session's scratchpad. The user then decided group 1's fix ("Yes, 0.01 mL deliveries"), and it
was made: two generator files and the two files they write. No other code, test or content file was changed, and
nothing was committed.

**Result:** 150 of 2264 tests failed, and 10 test files failed to load. **24 of the failures are 3D**, in 11 groups
below. All 24 are new since S20. They come from the fidelity-review commits of 2026-11-27 and 2026-11-28
(`18620ce` to `33aa6c7`), whose tests were "written, not run". The other 126 failures and the 10 load failures are
outside the 3D paths and were not triaged, at the user's instruction. The new photometer test passed.

## Summary (3D only)

| # | Group | Tests | Kind | Shared with 2D? | Action |
|---|---|---|---|---|---|
| 1 | Titrate an Acid and Record its pH Curve stops at a refused addition | 4 | real bug, pinned: `fd0e610` made the deliveries 0.05 mL steps, which jump over the faint pink | no: 3D generator and part content only | **Fixed, uncommitted** (your decision): deliveries back to 0.01 mL, readings still 0.05 mL. Record it in `DECISIONS.md` |
| 2 | The denser-solvent test of Separate Two Layers never plays the part | 1 | test bug (`e4bebd0`); the reducer change works | no fix needed in shared code | Build the part in the test the way `judgeParts` does |
| 3 | The equilibrium rainbow's chloride trial now has a conservation error | 1 | real bug, or a gap to record (`e4bebd0`, M13) | no | Your decision: fix the part or the check, or record it as a known gap (M14's rule) |
| 4 | Removing a part leaves a rule that names a vessel no longer on the bench | 1 | real bug (`fd0e610`, M7) | no | Fix `removePart` in `experimentEdits.ts` |
| 5 | The sulfate experiment is built without `declared` in three tests | 3 | stale tests (`f3213ac`, M12) | no | Update the tests to pass `declared: declaredIn(catalogue)` |
| 6 | Prepare a Burette's two new steps are missing from the played-step counts | 5 | stale tests (`fd0e610`, M11) | no | Update the counts and one step list |
| 7 | Golden files: the sulfate golden is out of date, and the effect golden was never written | 3 | stale golden files (`fd0e610`, `f3213ac`) | no | Regenerate with `UPDATE_GOLDEN=1` after groups 1 to 3 are settled (needs your OK to run) |
| 8 | The Studio-saved Milestone A experiment differs from the shipped one in the flask rule | 1 | stale test (`fd0e610`, M7) | no | Update the test to list the two known differences |
| 9 | Library counts: 288 jobs, not 281; 80 techniques, not 79 | 2 | stale tests (`33aa6c7`, `e4bebd0`) | no | Update the counts |
| 10 | The fruit juice experiment's shelf no longer needs re-dealing | 2 | stale tests, probably (`33aa6c7`) | no | Check that the new shelf fits, then update the tests |
| 11 | A test asks for `gas-collection`, a part id, not the technique id `gas-collection-3d` | 1 | test bug (`18620ce`) | no | Update the test |

## The groups

### 1. The pH curve stops at a refused addition (4 tests)

Files: `acceptance.test.ts:627` and `:773`, `fruitJuiceTitration.test.ts:316`, `effectAgreement.test.ts:309`.

```
Expected: "ok   Titrate an Acid and Record its pH Curve (ph-curve-titration-3d): completes in 178 steps; 7 warnings"
Received: "FAIL Titrate an Acid and Record its pH Curve (ph-curve-titration-3d): stops after 436 steps; 1 error, 3 warnings"
```

The fruit juice test gives the refusal: "This addition exceeds the available titrant, receiver capacity, or approved
allocation", at `ph-curve-titration--deliver-node`. The made-up case at `:773` now stops at the same step, not at
`justify-equivalence`. `S19_fruit_juice_titration.experiment.json` now stops in the effect agreement too, for the
same reason.

Cause, pinned by the narrow runs. `fd0e610` (M11, "burettes read to 0.05 mL") changed both of the part's delivery
steps and its equivalence pick from 0.01 mL to 0.05 mL. Now every delivered total is a multiple of 0.05 mL. Near
equivalence the curve jumps from pH 7.45 at 9.90 mL to pH 10.18 at 9.95 mL. The faint pink (pH 8.2 to 10 in this
part) lies between those two points, so the flask goes from clear straight to overshot. The autoplay
(`titrationDecision` in `src/studio3d/check/answers.ts`) accepts only a faint pink, so it keeps choosing "Continue",
1 mL at a time, until the 45 mL limit refuses the next addition.

- With the steps set back to 0.01 mL in memory, the part completes in 178 steps (two copies: 356), as the tests
  expect. In the fruit juice experiment the first curve then reaches 9.92 mL at pH 8.73, a faint pink, and finishes.
  Setting the two delivery steps back is enough; the equivalence pick can stay at 0.05 mL.
- The last additions are still 0.05 mL each (the part's `endpointWindowMl`). With 0.01 mL steps the earlier additions
  leave the totals off the 0.05 grid, and that is why 9.92 mL is reached. So the pass depends on where the grid
  falls.
- `33aa6c7` (the pipette pump and the shared `src/runtime/attachments.ts` change) is cleared. Removing the pump
  requirement in memory changes nothing.

Kind: real bug in 3D content, no shared code. It probably affects students too: the field takes 0.05 mL steps, so
with the shipped values a student can't stop at a faint pink either. Every trial overshoots.

Action, your decision, because M11 is a recorded decision: it says burette **readings** are recorded to 0.05 mL.
Recommended: set the two delivery steps back to 0.01 mL, as split drops are on a real bench, and keep the readings
and the equivalence pick at 0.05 mL. A 0.02 mL `endpointWindowMl` would also stop the autoplay depending on the grid.

**Fixed (2026-11-28, the user: "Yes, 0.01 mL deliveries"), not committed.**

- `scripts/practice3d/parts/titrationSteps.mjs`: `titrationTrial` takes `deliveryStepMl`, 0.05 mL by default, for the
  delivery field's step. The other four titration parts keep 0.05 mL, and their files are unchanged.
- `scripts/practice3d/parts/phCurveTitration.mjs` passes `deliveryStepMl: 0.01`, with the reason.
- `npm run practice3d:build` rewrote `public/techniques-3d/ph-curve-titration-3d.json` (the two `inputStep`s, 0.05 to
  0.01) and `public/techniques-3d/catalogue.json` (its version hash only; nothing pins the old hash).
- Checks: `practice3d:build --check` passes before and after, the two JSON files parse, and `node --check` passes on
  both modules. The repository has no lint script.
- One narrow scratchpad check on the shipped files: the part alone completes in 178 steps (two copies: 356), and the
  fruit juice experiment completes, with all four of its trials accepting a faint pink at 9.92 mL.
- The four tests themselves were not run. `effectAgreement.test.ts:345` still needs its golden (group 7).
- `DECISIONS.md` was not edited (the brief's rule). The decision still needs a row there.

### 2. The denser-solvent test never plays the part (1 test)

`quickAcheRelief.test.ts:61`: `expected false to be true` for `denser.completes`.

`e4bebd0` (M13, "the reducer's layer check also accepts organic below aqueous when the densities agree") made Separate
Two Layers offer both layer orders, and added this test. Cause, pinned by the narrow runs: the test, not the reducer.
It hands the raw `liquid-extraction-practice.json` to `checkPart` with five values. `checkPart` stops before the
first step: `sampleVolumeMl` and `washVolumeMl` have no default. With those two added, the build refuses a part whose
disposition is `standalone-practice`. So the test's other two checks (`wrongOrder` and `lighter`) pass for the wrong
reason.

Checked the way `judgeParts` checks the practice (`src/studio3d/check/shipped.ts`: `asComposable` and the catalogue's
defaults), the reducer branch works:

- denser solvent, "organic below" completes in 10 steps, and "aqueous below" is refused at "Which layer is which?";
- the shipped lighter solvent completes with "aqueous below", and "organic below" is refused there.

Kind: test bug, 3D test only. The shared reducer change needs no fix. Action: in the test, build the part as
`judgeParts` does, then apply the denser values; give the lighter case the catalogue defaults too.

### 3. A conservation error on the cobalt chloride trial (1 test)

`equilibriumRainbow.test.ts:38`: the findings gain `error appears cobalt-chloride--add-reagent-node`.

`e4bebd0` (M13) gave the rainbow's chloride trial 12 M HCl, so that it turns blue. The checker's conservation ledger
(`checkExperiment.ts`, around lines 270 to 325) now sees something appear at that step that it cannot account for. An
"appears" finding is an error unless it is a listed known gap (M14). This is a real gap in the part or in the
ledger's account of the added acid, or one to list as known. That choice is yours.

### 4. Removing a part leaves a rule naming a removed vessel (1 test)

`experimentEdits.test.ts:234`. After the filtration part is removed, the check says: A rule ("The sample, the reagent
and the rinses must fit in the 250 mL receiving flask…") is about "erlenmeyer-flask-250ml-1", which is not on the
bench.

`fd0e610` (M7) let a rule name its vessel. `removePart` takes away what only the removed part used, but it does not
take away a rule whose vessel it removed, or clear that vessel. Real bug, 3D only. Fix `removePart`.

### 5. The sulfate experiment is built without `declared` (3 tests)

Files: `share.test.ts:181`, `experimentDocument.test.ts:49`, `experimentEdits.test.ts:555`.

```
"The part \"Precipitate the sulfate\" has no value for \"precipitateMassG\"."
```

`f3213ac` (M12) made the sulfate document work the precipitate mass out from `amounts`. The check knows a worked-out
setting only through `declared`. These three tests build or validate the document without it. Every product path
passes it: `openShared` (`share.ts`), the Studio's draft hook (`useExperimentDraft.ts:216`) and
`scripts/practice3d/build.mjs`. So the code is right and the tests are stale. Update the tests to pass
`declared: declaredIn(catalogue)`.

### 6. Prepare a Burette's two new steps (5 tests)

Files: `acidBaseTitration.test.ts` (208 to 210 steps), `peroxideTitration.test.ts` (1224 to 1226),
`titrationCurves.test.ts` (185 to 187, 180 to 182, and the step list at line 219).

`fd0e610` (M11) conditions the burette through the funnel and tip, which adds `remove-funnel` and
`discard-rinsate`. That commit raised the node counts by 2 but not the played-step counts. The step list at
`titrationCurves.test.ts:219` takes a fixed slice (6 to 40), so the two new steps shift it. Stale. Update the counts
and the slice.

### 7. Golden files (3 tests)

- `goldenLabs.test.ts` (2 tests): the sulfate experiment has 60 steps, not 59, and a new fingerprint. `fd0e610` said
  "the sulfate golden needs UPDATE_GOLDEN=1", and `f3213ac` changed the document again.
- `effectAgreement.test.ts:345`: `golden/effectAgreement.json is missing`. `f3213ac` (M8) wrote the test, and the golden
  is written on its first `UPDATE_GOLDEN=1` run, which never happened.

Regenerate both, after groups 1 to 3 are settled, so that the effect golden does not record a broken fruit juice run.
Then review the diff. That is a test run, so it needs your OK.

### 8. Milestone A's saved experiment (1 test)

`milestoneA.test.ts:238`:

```
Rule 1: "plus" is 37.25 in the first experiment and 32.25 in the second.
Rule 1: "vessel" is "item 15" in the first experiment and not set in the second.
```

`fd0e610` (M7) changed the shipped documents' flask rule from 32.25 to 37.25 mL and gave it a vessel. The experiment
saved from the browser is a fixed record that keeps the old rule. Stale. Update the test to list these two differences
and say why. Leave the saved record as it is.

### 9. Library counts (2 tests)

- `experimentEdits.test.ts:942`: 288 jobs, not 281. `33aa6c7` says "50 parts, 288 jobs".
- `catalogue.test.ts:170`: 80 techniques, not 79. `e4bebd0` added `equilibrium-portion-3d`.

Stale. Update the counts.

### 10. The fruit juice shelf (2 tests)

`fruitJuiceTitration.test.ts:260` and `shelfRoutes.test.ts:121`. The fruit juice experiment's shelf is no longer dealt
longest first, which the tests expect because "in the teacher's order the burette would overfill" a shelf.

`33aa6c7` changed the experiment's bench (the pipette now carries its pump) and edited this test file, but not this
line. Probably stale. Before updating the two tests, check that the teacher's order really fits now.

### 11. The wrong id for Collect a Gas (1 test)

`experimentEdits.test.ts:200`: `Cannot read properties of undefined (reading 'composable')` in `addPart`.

Line 199 (`18620ce`) calls `toAdd("gas-collection")`. `gas-collection` is the part's id. The technique id is
`gas-collection-3d`, and `catalogueTechnique` matches only technique and preset ids. Test bug. Change it to
`"gas-collection-3d"`.

## What needs your decision

- **Group 1** is decided and fixed (deliveries 0.01 mL, readings 0.05 mL), not committed. Its row in `DECISIONS.md`
  is still to be written.
- **Group 3:** fix the part or the conservation check, or list the gap as known.
- **Regenerating the goldens** (group 7), after groups 1 and 3: a test run, so it needs your OK.

Everything else is 3D only and needs no decision: groups 2, 4 to 6 and 8 to 11. No group needs a change to code
shared with 2D.

## The new photometer test

`src/studio3d/__tests__/photometer.test.ts`, "say the crystal violet readings are the teacher's simulator profile,
read at the 590 nm peak (fidelity review, 2026-11-28)", committed in `112b634`: **passed.** The other two tests in the
file passed too.

## Compared with S20

S20 counted about 142 failing tests, all outside the 3D work (`NEXT_SESSION.md` line 77). This run has 150, plus 10
files that fail to load. The two counts cannot be compared: the install has changed since S20 (`jsdom` 31,
`vite` 8.4, React 19.3), and the 2D side was not triaged.

On the 3D side, all 24 failures are new since S20. The two older known failures now pass: the Paper Chromatography
layout tests in `home.test.ts` (the camera) and `labRoom.test.ts` (the shelf snapshot), fixed in `db0d74e` on
2026-11-26.

## The runs

- **First run** (18:35, Node 23.3.0, HEAD `112b634`): 265 of 267 files never started. `jsdom` 31.0.1 needs `undici`
  8.14, which calls `zlib.createZstdDecompress`, and Node 23.3.0 does not have it (zstd came in Node 23.8 and 22.15).
  Only the two `node`-environment files ran: 30 tests, 1 failure (`share.test.ts`, group 5). Environment, not code.
- **Second run** (18:42:15, 89 s): Node 24.18.0 through fnm, with the same `node_modules`:
  `fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts --reporter=default --reporter=json --outputFile.json=<file>`.
  Test files: 56 failed (10 of them failed to load), 211 passed, 267 in all. Tests: 150 failed, 2114 passed, 2264 in
  all.
- HEAD was `112b634`. `b0a2bcc` (package.json: `@xyflow/react` `^12`) landed as the run started. It changes no code or
  installed package.
- Versions: vitest 5.1.2, vite 8.4.0, jsdom 31.0.1, React 19.3.1, `@testing-library/jest-dom` 8.0.0, `@xyflow/react`
  12.12.1.
- **Narrow runs** (19:14 to 19:20, Node 24.18.0), approved by the user ("Yes, run them"): one test file in the
  session's scratchpad, run with its own Vitest config whose root is this repository. It called `checkPart` and
  `autoPlay` on the shipped pH curve part, the fruit juice experiment and the extraction practice, with variants made
  in memory. No repository file was changed. After group 1's fix, the same file ran once more (19:25) against the
  shipped files, with no variants.
- Not run: no third whole-suite run, no watch mode, no `c3d:check`, no Playwright, e2e or browser.
- The raw JSON report, the 3D failure messages and the narrow runs' output are in the session's shared notes folder.
