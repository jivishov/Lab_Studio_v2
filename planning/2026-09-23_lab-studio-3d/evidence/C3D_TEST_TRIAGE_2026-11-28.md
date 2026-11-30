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

**Follow-up, later on 2026-11-28.** Groups 2, 4, 5, 6, 8, 9, 10 and 11 are fixed and committed, group 1's decision
has its row in `DECISIONS.md`, group 3 is analysed with options and a recommendation (nothing applied), and group 7
waits. See "Status after the follow-up" below. Two of this report's readings were wrong and are corrected in their
groups: group 6's new steps, and where group 9's new jobs came from.

**Second follow-up, later still on 2026-11-28.** The user answered the orchestrator's two questions. Group 3: "A:
label-only bottle (Recommended)", applied in `718b0ec` with its `DECISIONS.md` row. The test run: "Run both
(Recommended)", that is, one narrow run of the 3D test files the triage changed, then the golden regeneration, on
Node 24.18.0, with the golden diffs reviewed by the orchestrator before anything is committed. Run 1 found two more
stale assertions in the fruit juice titration's test, fixed in `0c74355` (group 12, new). The goldens were regenerated
in run 2 and confirmed in run 3, and are **left uncommitted** for that review. Every 3D group is now settled. See
"Status after the follow-up" and "The runs".

**Third follow-up, 2026-11-29 (records only).** The two goldens were committed on 2026-11-28 at 21:41, in `1ad84d2`:
`golden/labs.json` (the sulfate entry) and `golden/effectAgreement.json`. That was one minute after this note's last
commit (`793aa09`), so the note went on calling them uncommitted. The five places that said so are corrected below,
each to name its commit. Group 1's fix is in `322d5b3`. Everything up to `1ad84d2` is pushed
(`origin/claude/lab-studio-3d`, checked 2026-11-29); the commits after it are local. The committed effect golden is
read entry by entry in `C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md`, another session's report of the same day.
No test was run for this follow-up, and no code, test or content file was changed.
What is still open after the triage is listed in the plan's `NEXT_SESSION.md`, items 9 to 18.

## Summary (3D only)

| # | Group | Tests | Kind | Shared with 2D? | Action |
|---|---|---|---|---|---|
| 1 | Titrate an Acid and Record its pH Curve stops at a refused addition | 4 | real bug, pinned: `fd0e610` made the deliveries 0.05 mL steps, which jump over the faint pink | no: 3D generator and part content only | **Fixed** (your decision), committed in `322d5b3`: deliveries back to 0.01 mL, readings still 0.05 mL. Recorded in `DECISIONS.md` (`9eaaee7`) |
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

## Status after the follow-up (2026-11-28)

| # | Status | Commit | What changed |
|---|---|---|---|
| 1 | Decided and fixed; decision recorded | `322d5b3`, `9eaaee7` | Deliveries 0.01 mL, readings 0.05 mL. Row "Titrate an Acid and Record its pH Curve delivers in 0.01 mL steps" in `DECISIONS.md`, with a pointer from the M11 row |
| 2 | Fixed (test) | `31f508d` | `quickAcheRelief.test.ts:50-87` checks the part as `judgeParts` does |
| 3 | Decided and applied: option A (the user: "A: label-only bottle (Recommended)") | `718b0ec` | The rainbow's 12 M HCl bottle is label-only (`solutes: []`). A `DECISIONS.md` row, which row 189 now points to. `equilibriumRainbow.test.ts` passed in run 1 |
| 4 | Fixed (3D Studio code and test) | `1e995c0` | `removePart` (`experimentEdits.ts:283-325`) drops a rule whose vessel leaves the bench; `experimentEdits.test.ts:234-237` pins which rule goes |
| 5 | Fixed (tests), then the Studio helper | `0a45c8f`, `0f9bbce` | `share.test.ts` and `experimentDocument.test.ts` pass `declared`; `experimentEdits.test.ts`'s `studioCheck` builds with it, as the draft hook does. `share` and `experimentEdits` passed in run 1, `experimentDocument` in run 3, once the sulfate golden was rewritten |
| 6 | Fixed (tests); report corrected | `979b6f3` | Played counts +2 each; the step list's slice is 8..42 |
| 7 | Regenerated (the user: "Run both (Recommended)") and committed | `1ad84d2` | Run 2 rewrote the sulfate entry of `golden/labs.json` and wrote `golden/effectAgreement.json`; run 3 passed against both. See group 7 |
| 8 | Fixed (test) | `e38bf3d` | `milestoneA.test.ts:235-248` lists the two differences; the saved record is unchanged |
| 9 | Fixed (tests); report corrected | `c7dd365` | 288 jobs (114 with a choice), 80 techniques |
| 10 | Fixed (tests), settled by reading | `ed68024` | The shelf fits in start order; `fruitJuiceTitration.test.ts`, `shelfRoutes.test.ts`, and a comment in `shelfSpots.test.ts` |
| 11 | Fixed (test) | `e152cb8` | `toAdd("gas-collection-3d")` |
| 12 | Found by run 1; fixed (test) | `0c74355` | `fruitJuiceTitration.test.ts`: 1548 played steps, not 1546, and each trial's acid concentration 0.099 M, not 0.0992 M. Both stale since `fd0e610` (M11). Passed in run 3 |

Every test change is written, not run, under the repository's validation policy: no Vitest, `c3d:check`, Playwright or
browser was run in the follow-up. Static checks afterwards, on Node 23.3.0: `tsc -p tsconfig.app.json --noEmit` exits
0; `registries:check`, `practice3d:check`, `c3d:costs:check` and `capabilities:check` pass; `content:check` reports the
same 22 violations as its baseline (source traces of 2D techniques and one alias collision, none in a file the
follow-up changed), so it exits 1 as before. No file under `src/runtime`, `src/domain`, `src/player` or any 2D path was changed.

In the second follow-up the user allowed three bounded Vitest runs ("Run both (Recommended)"), described under "The
runs". Together they ran the 12 3D test files the triage changed and the four more its groups name
(`equilibriumRainbow`, `acceptance`, `effectAgreement` and `goldenLabs`): 16 files, 148 tests. Every fix of groups 1
to 6 and 8 to 11 passed as written. Run 1's six failures were group 7's three golden comparisons, the shipped-documents test
that compares with the same golden (group 5), and the two stale fruit juice assertions (group 12). Run 3 passed all
four of those files. After the second follow-up's changes, `tsc -p tsconfig.app.json --noEmit` exits 0 and the
rainbow document parses. Still no file under `src/runtime`, `src/domain`, `src/player` or any 2D path was changed, and
no whole suite, `c3d:check`, Playwright or browser was run.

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

**Fixed (2026-11-28, the user: "Yes, 0.01 mL deliveries"), committed in `322d5b3`.**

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

**Fixed in `31f508d`.** The test takes the catalogue's entry, resolves it, makes it composable as `judgeParts` does,
and checks it with the catalogue's defaults and own names. The denser values sit on top of the defaults; the lighter
case uses the defaults alone, both ways round.

### 3. A conservation error on the cobalt chloride trial (1 test)

`equilibriumRainbow.test.ts:38`: the findings gain `error appears cobalt-chloride--add-reagent-node`.

`e4bebd0` (M13) gave the rainbow's chloride trial 12 M HCl, so that it turns blue. The checker's conservation ledger
(`checkExperiment.ts`, around lines 270 to 325) now sees something appear at that step that it cannot account for. An
"appears" finding is an error unless it is a listed known gap (M14). This is a real gap in the part or in the
ledger's account of the added acid, or one to list as known. That choice is yours.

**Analysed in the follow-up (2026-11-28). Nothing applied; your decision.**

What appears, where and why, read from the source. The run's output kept only the finding's severity, kind and step,
so the message below is worked out from the code, not printed by a run.

- **The finding**, as `checkExperiment`'s `observe` and `whereItWent` word it: *At step "Add the reagent to the test
  tube" of "Cobalt chloride with 12 M hydrochloric acid", 0.18 mol of Hydrochloric acid (dissolved) appeared (it
  reached Cobalt-chloride HCl trial; nothing lost it).* Ledger line `dissolved:hcl-12m:mol`, item
  `tube-cobalt-chloride`.
- **What changed.** `e4bebd0` replaced the trial's stress reagent. Before, it was `cobalt-nacl`, a small vial of 10 g of
  solid NaCl with `solutes: []`. Now it is `cobalt-hcl`, a dropper bottle of 15 mL of 12 M HCl, written as the 2D lab
  writes it: `solutes: [{ id: "hcl-12m", amount: 0.18, unit: "mol" }]` (15 mL × 12 M) and a 12 M `concentration`.
- **The step.** `add-reagent` is `stressEquilibrium` with `preserveSource: true` and no `volumeMl`
  (`scripts/practice3d/parts/equilibriumSteps.mjs`, `reagentStress` and `stressResult`). The reducer's
  `executeStressEquilibrium` (`src/runtime/reducer.ts`, around lines 1400 to 1450) gives the target every solute of
  the source that the target lacks (`sourceSolutes`), whole. With `preserveSource` and no volume, the source stays as
  it was and the target's volume does not grow. So the 3 mL portion gains the bottle's whole 0.18 mol, and the bottle
  keeps its 0.18 mol. To the ledger, that is 0.18 mol that no item lost.
- **Why it was silent before.** The NaCl vial listed no solutes. Its 10 g is `massG`, which the stress step never
  copies.
- **Why it is an error and not a warning.** `knownGap`'s "copied-whole" matches only `verb === "transfer"`. Otherwise the
  change has its shape: the target alone gained it, nothing lost it, and it is no more than the source held. M14's
  rule (row 186) names three gaps and makes anything else an error, so the experiment check fails and sharing refuses.
- **The rest of the rainbow.** Its other seven stress reagents (0.10 M HCl, NaOH, NaCl, the iron nitrate, the FeCl3 and
  phosphate vials, and water) are written label-only, `solutes: []`, as is the trial part's own default reagent
  (`liquid("0.10 M HCl", …)` in `equilibriumTrial.mjs`). Their stresses copy nothing. The 12 M HCl bottle is the one
  exception.
- **2D.** The same reducer branch runs in 2D's `equilibrium-rainbow-inquiry`. All 14 of its reagent additions
  (`pourInto` stresses) have `preserveSource: true` and no volume, and 2D's bottles carry amounts (0.10 M HCl 0.0015 mol,
  1.0 M HCl 0.015 mol, 12 M HCl 0.18 mol). So 2D tubes are given each bottle's whole amount too, and nothing reports it,
  because 2D has no ledger. The colours do not depend on it: `instanceShowsColor` reads the look and the label, and
  `displayColorRecorded` reads the notebook.

The options:

| | Option | Files | 2D | What it leaves |
|---|---|---|---|---|
| A | **Fix the part content.** Write `cobalt-hcl` like the lab's other reagents: keep the label "12 M HCl", the solution kind, the 15 mL, the look and the 12 M concentration; set `solutes: []`. | `evidence/S19_equilibrium_rainbow.experiment.json`, one bench item. No test changes: `equilibriumRainbow.test.ts:38` already expects no error there. | Not affected | The tube does not list the acid, as no tube in the lab lists its reagent. It fixes the shipped document only. A hand-written or imported document with a quantified reagent meets the same error: `setMaterial` copies a material's `solutes` (`experimentEdits.ts:762`). Whether the Studio's form lets a teacher enter amounts was not traced. |
| B | **Fix the 3D ledger:** `isDeclaredChange` declares a stress step's gain in its target. | `src/studio3d/check/conservation.ts` | Not affected | A runtime copy is passed as a real change, silently, for every quantified reagent from now on. Not recommended. |
| C | **A fourth known gap under M14 (row 186),** such as `stress-copies-reagent`, matched as narrowly as "copied-whole": verb `stressEquilibrium`, a `dissolved:` line, gained only by the result target, lost by nothing, no more than the reagent held. | `conservation.ts`; `equilibriumRainbow.test.ts` (the finding becomes a warning, and its "copied-whole" assertion must allow the new gap); a narrow conservation test; a `DECISIONS.md` row widening row 186 to four gaps | Not affected | The experiment plays, with the false 0.18 mol in 3 mL and a warning. |
| D | **Fix `src/runtime`, which needs your yes.** `executeStressEquilibrium` adds the reagent's solutes in proportion to the volume it adds: none when no volume moves (`preserveSource`, or no volume), and when the source is used up, a share by volume taken from it. | `src/runtime/reducer.ts` (around lines 1400 to 1450); a test in `src/runtime/__tests__/equilibriumStress.test.ts` | **Affected:** 2D's rainbow tubes stop listing the reagents' amounts. Colours, labels and the notebook stay the same. Whether any 2D screen or check reads those amounts was not traced. | The root fix, for both apps and for any document. |

**Recommendation: A now.** D is a separate shared-code decision, only if stress steps should carry real reagent
amounts. The scientific reasons:

- The stress steps are qualitative by design. The part says the simulator does not assign an endpoint volume or an
  exact species concentration, and the step adds no volume. A reagent amount has nothing to scale by in such a step,
  so the runtime can only copy it whole.
- What it copies is false. The bottle's 0.18 mol in a 3 mL portion is about 60 M of HCl, five times concentrated acid's
  own 12 M. A dropwise addition is a few drops of about 0.05 mL, each about 0.0006 mol.
- Label-only is what every other trial in this lab, and the part's own default, already do. The tube's record is then
  incomplete, not false.
- The colour does not depend on it. The result look (`equilibrium-blue`) is the part's setting, so A changes no
  colour, step or answer. The bottle still reads 12 M HCl, and the safety note and the teacher's approval still apply.
  In 3D only the ledger, the Studio's material copy and a bench-setup colour preview read `solutes` (a search of
  `src/studio3d`).
- The ledger caught a false state, as M14 meant it to. C would keep that state with a warning, and B would hide it. A
  removes it without touching shared code, and D, the root fix, is a choice for both apps.

Once A is applied, a narrow run of the rainbow's test would confirm it, with your OK. Then write the effect golden
(group 7), which includes the rainbow.

**Applied: option A, in `718b0ec`** (the user, 2026-11-28, answering the orchestrator: "A: label-only bottle
(Recommended)"). `cobalt-hcl` in `evidence/S19_equilibrium_rainbow.experiment.json` keeps its label "12 M HCl", the
solution kind, the 15 mL, its wet state, the `clear-solution` look and the 12 M concentration, with `solutes: []`.
Nothing else in the document changed. The `DECISIONS.md` row "The Equilibrium Rainbow's 12 M HCl bottle is written
label-only in 3D" records it: row 189's "the same contents" now means the same label, strength and volume, label-only
in 3D; D was not taken, so 2D's tubes still receive each bottle's whole amount, unreported; and the Studio cannot make
a quantified stress reagent (`PartSections.tsx`, `setContentsMaterial`, the `equilibrium-trial-3d` default, the bench
editor), though a hand-written or imported document still could. Row 189 points to the new row. **Run 1:**
`equilibriumRainbow.test.ts` passed, so the conservation error is gone, and the effect agreement's first test, which
plays every evidence experiment, the rainbow among them, to the end, passed in runs 1 and 3.

### 4. Removing a part leaves a rule naming a removed vessel (1 test)

`experimentEdits.test.ts:234`. After the filtration part is removed, the check says: A rule ("The sample, the reagent
and the rinses must fit in the 250 mL receiving flask…") is about "erlenmeyer-flask-250ml-1", which is not on the
bench.

`fd0e610` (M7) let a rule name its vessel. `removePart` takes away what only the removed part used, but it does not
take away a rule whose vessel it removed, or clear that vessel. Real bug, 3D only. Fix `removePart`.

**Fixed in `1e995c0`: the rule is dropped, not cleared.** Under M7 a rule's sum is the fields plus what the parts'
steps put in the vessel it names (the shipped receiving-flask rule adds 37.25 mL for the run's own additions).
`removePart` takes a vessel off the bench only when no other part uses it, so no step left puts anything in it, and
the rule's sum and its words ("…must fit in the 250 mL receiving flask") are about contents that no longer exist. A
rule left with its vessel cleared would lose M7's capacity check and keep that stale sum. `withoutVessels` (a job moved
to another item, or an unused item taken off the bench) still clears only the vessel: there the work goes on in the
new item. The test now checks that the intro filtration's receiving-flask rule goes with the filtration part and its
working-portion rule, which names no vessel, stays.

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

**Fixed in `0a45c8f`.** Each of the three product paths was read and passes it: `share.ts:254`,
`useExperimentDraft.ts:216`, `build.mjs:145-185`. `experimentDocument.test.ts`'s shipped-documents test still waits
for the sulfate golden (group 7).

**Then, on the orchestrator's review:** `experimentEdits.test.ts`'s `studioCheck` helper (lines 73-89), documented as
what the Studio's draft hook keeps, now builds with `declared`, as the hook does, and the sulfate preview test
(line 567) uses it again instead of its own build. Its ~20 other callers were read: none depends on the declarations
being missing. The four shipped documents compose with them and with no diagnostic at all, a warning included
(`practice3d:check`), and only the sulfate experiment holds amounts. The documents built from nothing (the intro's
four parts, a transfer into a flask, a renamed product, a part's wording) have no part that reads a result, holds
amounts, passes on a stopper or has a value outside its limits, and the hard-water example with a typed formula keeps
the shipped connections to its calculation's needs, so the declarations add no problem there. The `build`
helper (line 95) stays without them: it pairs with the plain `check`, not with a product path, and no product path
builds without them.

### 6. Prepare a Burette's two new steps (5 tests)

Files: `acidBaseTitration.test.ts` (208 to 210 steps), `peroxideTitration.test.ts` (1224 to 1226),
`titrationCurves.test.ts` (185 to 187, 180 to 182, and the step list at line 219).

`fd0e610` (M11) conditions the burette through the funnel and tip, which adds `remove-funnel` and
`discard-rinsate`. That commit raised the node counts by 2 but not the played-step counts. The step list at
`titrationCurves.test.ts:219` takes a fixed slice (6 to 40), so the two new steps shift it. Stale. Update the counts
and the slice.

**Fixed in `979b6f3`, with a correction.** The two new steps are `seat-funnel` and `remove-funnel`. `discard-rinsate`
was already there (`scripts/practice3d/parts/burettePreparation.mjs`, the nodes at lines 130 to 140). Each of the four
experiments runs one Burette Preparation, played once, so each played count gains 2: acid-base 208 to 210, peroxide
1224 to 1226, titration curves 185 to 187, and its acid and base runs 180 to 182. Those counts are worked out from the
part source and agree with the triage run's measured values. The step list now starts at index 8 (the plan, then the
preparation's seven steps), so the slice is 8 to 42, with the same length and contents.

### 7. Golden files (3 tests)

- `goldenLabs.test.ts` (2 tests): the sulfate experiment has 60 steps, not 59, and a new fingerprint. `fd0e610` said
  "the sulfate golden needs UPDATE_GOLDEN=1", and `f3213ac` changed the document again.
- `effectAgreement.test.ts:345`: `golden/effectAgreement.json is missing`. `f3213ac` (M8) wrote the test, and the golden
  is written on its first `UPDATE_GOLDEN=1` run, which never happened.

Regenerate both, after groups 1 to 3 are settled, so that the effect golden does not record a broken fruit juice run.
Then review the diff. That is a test run, so it needs your OK.

**Not run in the follow-up.** This waits for group 3's decision and your OK. Two more tests depend on it:
`experimentDocument.test.ts`'s shipped-documents test compares with `golden/labs.json` and fails until the sulfate
entry is rewritten, even with group 5's fix. The effect golden walks every evidence experiment, the rainbow among
them, so write it after group 3 is settled.

**Regenerated in run 2, after group 3's option A (`718b0ec`) and with the user's OK ("Run both (Recommended)").
Confirmed in run 3. Committed in `1ad84d2`.**

- `golden/labs.json`: only `determine-sulfate-in-water` changes, in four values. Its `sha256` (the fingerprint)
  `2cfe950a…` becomes `5eb3c56e…`, and `steps` 59 becomes 60. Two more follow from the added step: `completedSteps` 59
  becomes 60, and `endState`, the end state's hash, `605227fe…` becomes `c3f9b6ef…`. `benchItems` stays 21. The other
  three experiments (`intro-filtration-demo`, `hard-water-demo`, `paper-chromatography`) are unchanged. A git diff
  of 4 lines changed.
- `golden/effectAgreement.json` (new, 642 lines): `unusedDomains` for 168 step kinds (what a kind's contract allows but
  no step of that kind changed); `unreachedBranches`, six branches of the checker's chain that no experiment takes
  ("source inventory", "material transition", "material transition, confirmed", "observe: timer", "observe: visual
  state" and "observe: photometer configuration"); `widerDisagreements`, empty; and `widerRuns`, where the three 2D
  labs played for breadth end.
- **What it records for the rainbow and the fruit juice experiment.** Nothing by name. The golden has no entry for
  any one experiment: both are played to the end, and their steps feed the pooled tallies behind `unusedDomains` and
  `unreachedBranches`. That both complete is asserted by the file's first test, not by the golden: `stopped` must be
  exactly `["S11_browser_rebuild_before.experiment.json"]`, the Studio session's first save, which stops at a balance
  reading it was not given. That test passed in runs 1 and 3. So the rainbow (after option A) and the fruit juice
  experiment (after group 1's 0.01 mL deliveries) both play to the end. Group 1's `effectAgreement.test.ts:309` is that
  test.
- **`widerRuns`, for review.** The golden pins how the three 2D labs end, and none completes:
  `hand-warmer-calorimetry` "needs-answer at hand-warmer--p1-09-node", `brass-colorimetry` "refused at
  scan-configure-salt-a-inventory-action-node", `blue1-spectroscopy` "refused at i1-record-stock-concentration-node".
  These are 2D labs, out of this triage's scope, so they were recorded as they are and not investigated. The brass and
  Blue 1 stops may be related to `content:check`'s source-trace violations on 2D techniques. Committing the golden
  makes these stops the expected result; a 2D fix would then show up as a golden change.

### 8. Milestone A's saved experiment (1 test)

`milestoneA.test.ts:238`:

```
Rule 1: "plus" is 37.25 in the first experiment and 32.25 in the second.
Rule 1: "vessel" is "item 15" in the first experiment and not set in the second.
```

`fd0e610` (M7) changed the shipped documents' flask rule from 32.25 to 37.25 mL and gave it a vessel. The experiment
saved from the browser is a fixed record that keeps the old rule. Stale. Update the test to list these two differences
and say why. Leave the saved record as it is.

**Fixed in `e38bf3d`.** The test lists the two differences, expects `same` to be false and the wording to match, and
says why: 37.25 mL is what the run puts in the flask besides the sample and the reagent, not the 32.25 mL typed by
hand, and "item 15" is the 250 mL flask the rule guards. A rule limits only the setup page, so both experiments still
play to the same end. The saved record is unchanged.

### 9. Library counts (2 tests)

- `experimentEdits.test.ts:942`: 288 jobs, not 281. `33aa6c7` says "50 parts, 288 jobs".
- `catalogue.test.ts:170`: 80 techniques, not 79. `e4bebd0` added `equilibrium-portion-3d`.

Stale. Update the counts.

**Fixed in `c7dd365`, with a correction.** The seven new jobs come from three commits, not from `33aa6c7` alone:
Prepare a Burette's filling funnel (`fd0e610`, 1), Keep a Portion of an Equilibrium Mixture's stock beaker and
comparison tube (`e4bebd0`, 2), and the pump on the pipette of four titration parts (`33aa6c7`, 4). None has a
choice, so 114 still do. The 80th technique is Keep a Portion's default (`e4bebd0`).

### 10. The fruit juice shelf (2 tests)

`fruitJuiceTitration.test.ts:260` and `shelfRoutes.test.ts:121`. The fruit juice experiment's shelf is no longer dealt
longest first, which the tests expect because "in the teacher's order the burette would overfill" a shelf.

`33aa6c7` changed the experiment's bench (the pipette now carries its pump) and edited this test file, but not this
line. Probably stale. Before updating the two tests, check that the teacher's order really fits now.

**Settled by reading, fixed in `ed68024`.** `33aa6c7` moved the 10 mL graduated pipette off the shelf: it now starts
on the bench, seated with its pump. `dealShelf` (`src/studio3d/adapters/shelfSpots.ts`), worked through with the
registry's bounds:

- Each tier has 1132 mm: 1200 mm, less two 24 mm uprights and two 10 mm edges.
- The ring stand and the pH meter go to the side station, and the wash bottle (260 mm tall) to the upper tier.
- In start order, with 22 mm between items, the tiers now hold 680.1 mm and 1104.5 mm, so neither is overfull.
- Before, the pipette lying along a tier (330 mm) left the burette (750 mm) an upper tier of 1160.8 mm, overfull, so
  the shelf was dealt longest first.
- The triage run's measured `false` agrees.

`fruitJuiceTitration.test.ts` now expects start order, and `shelfRoutes.test.ts` names only Quick Ache Relief.
`shelfSpots.test.ts` keeps its fixed list of members, which still exercises C26, and its comment now says the list is
the bench as it was before `33aa6c7`. The upper tier has 27.5 mm to spare: about 3 cm more on that tier would tip the
experiment back to longest first.

### 11. The wrong id for Collect a Gas (1 test)

`experimentEdits.test.ts:200`: `Cannot read properties of undefined (reading 'composable')` in `addPart`.

Line 199 (`18620ce`) calls `toAdd("gas-collection")`. `gas-collection` is the part's id. The technique id is
`gas-collection-3d`, and `catalogueTechnique` matches only technique and preset ids. Test bug. Change it to
`"gas-collection-3d"`.

**Fixed in `e152cb8`.**

### 12. Found by run 1: the fruit juice titration's steps and results (2 tests)

`fruitJuiceTitration.test.ts`, two assertions, both stale since `fd0e610` (M11). The whole-suite run could not reach
them: the same two tests failed earlier there, at the shelf order (`:260`, group 10) and at the refused addition
(`:316`, group 1).

- `:268`, `expected [ true, 1548 ] to deeply equal [ true, 1546 ]`. M11's two new Prepare a Burette steps,
  `seat-funnel` and `remove-funnel`, as in group 6. The experiment runs one Burette Preparation, so 1546 + 2 = 1548.
- `:341`, every trial's `--acid-concentration` result is 0.099, not 0.0992, and still passes. `fd0e610` set the
  equivalence pick's `inputStep` to 0.05 mL, and group 1's decision (`322d5b3`) kept it there. The autoplay picks the
  equivalence volume rounded to the field's step: 9.92 mL becomes 9.90 mL, and 0.10 M × 9.90 mL ÷ 10 mL = 0.0990 M,
  0.2% under the lab's 0.0992 M. The calculation still passes.

Test only. **Fixed in `0c74355`:** the count is 1548, and `RESULTS` is 0.099, each with the reason. Run 3 passed all
three of the file's tests.

Noted, not changed or traced: the test expects each trial's final burette reading to be 10.12 mL (line 192), which is
not on the 0.05 mL grid, although M11 says burette readings are recorded to 0.05 mL. It passed, so the played run
records it. That is a question for M11, not for this triage.

## What needs your decision

- **Group 1** is decided and fixed (deliveries 0.01 mL, readings 0.05 mL). Committed in `322d5b3`, with its
  `DECISIONS.md` row in `9eaaee7`.
- **Group 3** is decided and applied: option A ("A: label-only bottle (Recommended)"), committed in `718b0ec` with
  its `DECISIONS.md` row. D, the root fix in `src/runtime`, was not taken; it would also change 2D and still needs
  your yes if wanted.
- **The goldens** (group 7) were regenerated and confirmed in the runs you allowed ("Run both (Recommended)"). They
  were committed in `1ad84d2`. Committing `effectAgreement.json`
  also accepts its `widerRuns`, three 2D labs that do not complete (see group 7).

Everything else is 3D only and needs no decision: groups 2, 4 to 6 and 8 to 12. No group needs a change to code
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
- **Run 1** (21:32:48, 36.05 s, Node 24.18.0, HEAD `718b0ec`), the narrow run the user allowed ("Run both
  (Recommended)"): `fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts` with
  these 16 files under `src/studio3d/__tests__/`: `quickAcheRelief`, `experimentEdits`, `share`,
  `experimentDocument`, `acidBaseTitration`, `peroxideTitration`, `titrationCurves`, `milestoneA`, `catalogue`,
  `fruitJuiceTitration`, `shelfRoutes`, `shelfSpots`, `equilibriumRainbow`, `acceptance`, `effectAgreement` and
  `goldenLabs`, each `.test.ts`. Test files: 4 failed, 12 passed, 16 in all. Tests: 6 failed, 142 passed, 148 in all.
  The failures:
  - `goldenLabs.test.ts` (2 of 4): "compile … exactly as recorded" and "play to the end … ending exactly as
    recorded", both for `determine-sulfate-in-water` (the stale sulfate golden, group 7);
  - `effectAgreement.test.ts` (1 of 2): "golden/effectAgreement.json is missing" (group 7);
  - `experimentDocument.test.ts` (1 of 12): the shipped documents' fingerprints, `determine-sulfate-in-water`,
    bundled (the same golden, group 5);
  - `fruitJuiceTitration.test.ts` (2 of 3): 1548 played steps, not 1546, and 0.099 results, not 0.0992 (stale since
    M11, group 12).
- **Run 2** (21:35:56, 4.02 s, HEAD `0c74355`), the golden regeneration:
  `UPDATE_GOLDEN=1 fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts src/studio3d/__tests__/effectAgreement.test.ts`.
  Test files: 2 passed. Tests: 6 passed. It rewrote `golden/labs.json` and wrote `golden/effectAgreement.json`.
- **Run 3** (21:36:18, 4.23 s, HEAD `0c74355`), the confirming run, without `UPDATE_GOLDEN`:
  `env -u UPDATE_GOLDEN fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts`
  with `goldenLabs`, `effectAgreement`, `experimentDocument` and `fruitJuiceTitration` (`.test.ts`, under
  `src/studio3d/__tests__/`). Test files: 4 passed. Tests: 21 passed. It was the only re-run.
- Not run: no third whole-suite run, no watch mode, no `c3d:check`, no Playwright, e2e or browser. After the whole-suite
  run, only the narrow scratchpad runs and runs 1 to 3 above.
- The raw JSON report, the 3D failure messages and the narrow runs' output are in the session's shared notes folder.
  That folder was the triage session's scratchpad, a temporary folder. On 2026-11-29 the Node 24 run's report
  (`vitest24-results.json`), the list of all 150 failures and 10 load failures (`failures.tsv`), the 3D failure
  messages (`fail3d.txt`) and the narrow runs' test file and output (`diag/`) were copied to the plan folder,
  `tmp/lab-studio-3d-plan/reference/test-triage-2026-11-28/`. The plan folder is outside this repository and on this
  computer only. `failures.tsv` is where a triage of the non-3D failures would start. No output file from runs 1
  to 3 was in that scratchpad; their counts are above.
