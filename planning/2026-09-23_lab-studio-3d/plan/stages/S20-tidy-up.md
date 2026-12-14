# S20 Tidy-up: one table for what each action does, and the last duplicated test code

- **Needs:** S02 and S06. S06 may edit the same function, so it must be finished first. The first half also needs Emil's yes to B3 item 6 in `DECISIONS_FOR_EMIL.md`, because it changes how a piece of shared code is produced. The second half needs only S02.
- **Seat:** B, or A when A is free.
- **Runs beside:** anything that is not adding atoms or editing `src/domain/atomRegistry.ts` (check the board for S15's second half, S16 and S19 packs).
- **Stops for Emil:** before the first half starts.

This stage is last on purpose. Nothing else waits for it. Do it when the milestones are behind you, or when a session has time and the other free stages are blocked.

## Why

Two things are kept by hand in more than one place, and each has already cost time.

First, what each action does. The reducer decides which handler an action gets in a fixed order. `deriveActionEffectContract` in `src/domain/atomRegistry.ts` (near line 377) repeats that order by hand so that validation can check a technique's declared effects. When someone adds a branch to one and not the other, techniques that are fine get rejected, or wrong ones pass. S06 had to check whether formulas need a branch there; every new atom in S19 risks the same.

Revised 2026-11-09. The first draft described the decision as "verb plus which parameters are present". It is not that simple, and a table of that shape could not have held it. Read on 2026-11-09, the function has three parts:

- About twenty checks that add an error message (near lines 406 to 441): an atom that requires a typed operation, an operation that requires its atom, and so on.
- An ordered chain of about fourteen branches that picks the handler's effects (near lines 447 to 550). The branches test typed fields on the action (`extractionIdentity`, `fractionHandling`, `extractionDrain`, `extractionOperation`, `extractionObservation`, `sourceInventory`, `materialTransition`), named operation parameters (`titrationOperation`, `mixOperation`, `benchOperation`), the atom id, the verb, and the resolved interaction type. Then a second chain for observe steps (`observeHandlerEffectContract`, near line 304), and last the default for the interaction type.
- A ceiling from the atom (near lines 552 to 575): the handler's effects must be allowed by the atom, and the result is the two combined.

The ordered chain is the part that mirrors the reducer, and the part this stage is about.

Second, test code. S02 replaced the copies of the automatic player. Other helpers are still copied between test files: building a state at a given step, loading bundled files, typed-answer tables.

An earlier draft of this plan also listed "one module for the step rules", because the 3D player's `stepRules.ts` and the 2D sidebar each work out which step is next. That is dropped. The 2D copy lives in the 2D player, which this work never edits, and the 3D copy is already one module.

## Read first

- `src/domain/atomRegistry.ts`: `deriveActionEffectContract`, top to bottom, with the helpers it calls (`observeHandlerEffectContract`, `effectContractForInteraction`, `isExternalMaterialTransitionForm`) and the comments in it. Several comments say which reducer branch wins and why; they are the best guide to the order.
- `src/runtime/reducer.ts`: the dispatch that it mirrors. Find where an action's typed fields, verb and parameters choose a handler.
- Who calls the function, because each caller must get the same answers afterwards. On 2026-11-09: `src/domain/compositionValidation.ts` (near lines 96 and 442), `src/domain/bundledCatalogPolicy.ts` (near line 731) and `src/data/compositionStaticFixtures.ts` (near line 1457). `git grep -n deriveActionEffectContract -- src` lists them.
- The test files under `src/studio3d/__tests__/` and their `support/` folder from S00 and S02.

## First half: one table (shared code, needs Emil's yes)

The aim is that the order "an action like this gets this handler, with these effects" is written once, as data, and that the reducer is checked against it.

1. **Describe the ordered chain as data.** A list of rows, in the order the function tests them. Each row has a name, a condition, and the effects (classes and targets). A condition is a small named function of the action and its resolved interaction type, such as "has fraction handling" or "is a dilution that reports its final volume"; it is not limited to which parameters are present. Several rows share the same effects; that is fine, the order is what matters. The error checks and the atom ceiling stay as code. So does the observe chain, unless it falls into the same shape without strain.
2. **Make the function walk the list.** The ordered chain inside `deriveActionEffectContract` becomes a loop over the rows. Prove it changed nothing: for every action in every shipped technique and experiment, 2D and 3D, compiled where the catalogue compiles them, the old function and the new one return the same contract and the same error messages in the same order. Keep the old function in the test as the reference until the proof passes, then delete it.
3. **Check the reducer against the list, without changing the reducer.** A test that, for each row, builds a minimal action matching it and confirms the reducer takes the branch the row names. Where the reducer and the list disagree, that is a finding to report with the action that shows it. Do not fix the reducer here. This step is where the protection comes from: steps 1 and 2 only prepare for it.
4. **Stop and report.** Whether the reducer itself should later dispatch from the list is a bigger change to shared code. Write what it would take and what it would risk, and leave the decision to Emil.

If Emil says no to the first half, skip it, record his answer in `DECISIONS_FOR_EMIL.md`, and do the second half only.

## Second half: test helpers (3D tests only)

1. List every helper function defined in more than one file under `src/studio3d/__tests__/`. A quick way: search for `const \w+ = ` and `function \w+` across the folder and look for repeated names with similar bodies.
2. Move each to `src/studio3d/__tests__/support/`, one helper per commit, running the files that used it each time.
3. Do not change what any test asserts. A test that only passes with its private copy is hiding a difference: report it.

## Steps

1. Ask Emil about the first half. Show him the rows you would write (names and order, from your reading), the proof you will give, and the fact that the proof is a new test file under `src/domain/__tests__/`, outside the 3D folder, run alone.
2. With his yes: the list, the function walking it, the equality proof. Commit.
3. The reducer agreement test and its findings. Commit.
4. The test helpers, one per commit.
5. Evidence note `C3D_S20_TIDY_UP_EVIDENCE.md`: the equality proof's numbers (how many actions compared, zero differences), any disagreement between reducer and table, the helpers moved.

## Files this stage owns

First half: the effect table (a new file beside `atomRegistry.ts`), `deriveActionEffectContract` in `src/domain/atomRegistry.ts`, tests `src/domain/__tests__/` for the proof. Second half: `src/studio3d/__tests__/support/` and the test files that lose a private helper.

## Checks

- Type-check.
- The proof test alone.
- The content check against its baseline. It exercises validation over the whole catalogue and is the strongest sign that nothing moved.
- `goldenLabs.test.ts`, `npm run practice3d:check`, `npm run c3d:check`.
- The 3D tests once.

## Done means

- The rule for what each action does is written once, and `deriveActionEffectContract` is produced from it with proof that its answers did not change.
- Any place where the reducer disagrees with that rule is known and reported.
- No helper is defined twice in the 3D tests.

## Do not

- Do not edit the reducer in this stage.
- Do not edit the 2D player, the 2D sidebar or the original Studio, for any reason, including to remove duplication.
- Do not change a test's assertions while moving its helpers.

## Known unknowns

- Whether a list is worth it. If, after reading, the honest answer is that the rows would be the same code in a different shape, tell Emil so and propose doing only step 3 against the function as it stands: one minimal action per branch, and a test that the reducer and the function agree on each. That gives the protection without touching shared code at all.
- Whether the reducer can be asked "which branch did you take" without editing it. If its handlers are not separately visible, the agreement test has to judge by the state change each minimal action causes (a material changed, a measurement recorded, a notebook line written), which is the effect contract's own vocabulary. Read before promising Emil a shape.
- How many shipped actions there are to compare. Record the count.
