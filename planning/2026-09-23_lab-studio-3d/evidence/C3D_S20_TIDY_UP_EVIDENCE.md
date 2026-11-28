# Composable 3D, stage S20: tidy-up

Done 2026-11-26 on `claude/lab-studio-3d`, starting from `55871fe`. Nothing was pushed, merged or deployed. The brief
stopped for Emil before the first half; under his instruction of 2026-11-24 ("go with the best recommendation without
asking") the session took the smaller version of it, recorded as C59 in the plan's DECISIONS_FOR_EMIL.md.

## First half: the smaller version (C59)

The brief asked for the ordered chain inside `deriveActionEffectContract` (`src/domain/atomRegistry.ts`) to be written
once as a list of rows, the function rebuilt to walk that list, and the reducer then checked against the list. The
rows would have been the same conditions as the code, in another shape: the check against the reducer is where the
protection comes from, and that check does not need the list. So the session wrote the check and left the function
and the reducer as they are. No shared code changed in this half.

**The check** (commit `8c8f58a`, `src/studio3d/__tests__/effectAgreement.test.ts`) plays every shipped 3D experiment
and every experiment saved in this folder to the end with the automatic player, 27 in all and about 4,980 steps. For
each step it compares what the step changed in the run (the items and their fittings, what is in them, the
instruments, the measurements, the notebook, the calculations) with what `deriveActionEffectContract` says the step
may change. Items the player sets on the bench before a step are not counted against the step; that needed a new
`beforeStep` hook in `autoPlay`. Where an item stands on the bench is not counted at all, because the contract's
"equipment" means fittings and states, not places.

It found 28 kinds of step where the two disagree. They are listed in the test with a reason each. The test fails when
a new disagreement appears and when a listed one stops happening, so the list stays current and a fix deletes its line.

- **The runtime writes a notebook line the checker does not expect** (12 kinds): the rinse steps (quantitative
  transfer, stirring rod, titration receiver, wet filter, washing a precipitate, conditioning a burette), pouring
  through a filter, pouring a filtrate or a used calorimeter's solution down the sink, adding a reagent or changing
  the temperature in the equilibrium labs, and placing a pH probe.
- **A recorded value is also kept as a measurement** (8 kinds): typed records and observations, the photometer
  reading, and deliveries that name an output (dropwise to a graduation, dropwise to a mark, a pipette delivered to a
  line, a photometric aliquot); tipping a weighed solid into a calorimeter starts its temperature curve.
- **A reading or a fitting's state is kept inside an item's contents** (5 kinds), where the checker sees a change of
  material: the pH meter's readout, the developing chamber's lid (open and close), and what was seen of the layers in
  a separating funnel (two kinds).
- **A real change the checker misses** (1 kind): the equilibrium syringe step changes the soda in the syringe (its
  look, label and temperature), and neither the checker's order nor the atom allows a change of material.
- **A runtime bug** (2 kinds): an item that sits in a fitting is also attached to the first item of its parent's kind on
  the bench, as well as to the one it is really in. `resolveAttachments` in `src/runtime/attachments.ts` adds the
  guess from `deriveLegacyAttachments` even when the item already has a real attachment. In the marble statue the
  stopper sits in two flasks at once; in the brass and weighing experiments the second crucible also sits on the first
  balance. The 2D labs never have two parents of one kind, so they never showed it.

None of these was fixed in S20, as the brief says. The first three groups are the checker being too narrow, not the
runtime being wrong; whether to widen the checker's contracts or keep the list is a later choice. The syringe and the
attachment bug are real.

**What making the reducer dispatch from a list would take** (left to Emil, as the brief asks). The reducer picks a
handler with its own chain of tests on the action's typed fields, named parameters, atom, verb and interaction type,
and `deriveActionEffectContract` repeats that chain by hand (about fourteen branches, then a second chain for observe
steps, read in the brief on 2026-11-09). To make one table drive both, each row would need its condition and also
the handler it chooses, and the reducer's chain would become a loop over the rows. The risk is the order: today two
chains that look alike can differ where a branch was added to one only, and a table would make the reducer follow the
checker's order wherever they differ. The agreement test above would have to pass, unchanged, before and after. The
session does not recommend it now: the agreement test already catches a branch added to one side only.

## Second half: test helpers

Each helper that was copied into several 3D test files now lives once, under `src/studio3d/__tests__/support/`, or the
tests use the app's own function where it already existed. One helper per commit, running the files that used it each
time. No test's assertions changed.

| Helper | Where it lives now | Files that had a copy | Commit |
| --- | --- | --- | --- |
| `readPublic` | `support/publicFiles.ts` | 14 | `c758efc` |
| `readRepoJson` | `support/publicFiles.ts` | 9 | `6ed31f9` |
| `readTechnique` | `support/publicFiles.ts` | 5 | `46e35d6` |
| `technique3d` | `support/publicFiles.ts` | 3 | `7427704` |
| `results`, `roundedResults` | `support/runState.ts` | 8 (5 and 3) | `5896fa4` |
| `readings` | `support/runState.ts` | 3 | `3abe45f` |
| `leftIn` (now takes the list of items) | `support/runState.ts` | 4 | `49cb2fb` |
| `stage`, `projected` | `support/benchView.ts` | 2 | `4f25e10` |
| `shippedDocument` | `support/experimentLibrary.ts` | 2 | `4f37a00` |
| `built` | the existing `builtOf` in `support/experimentLibrary.ts` | 2 | `c38ef2d` |
| `empty` | the app's `emptyContents()` in `src/domain/types.ts` | 2 | `f6af141` |
| `defaults` | the app's `lab3DDefaults` in `src/studio3d/labs3dSetup.ts` | 2 | `2f6ef16` |

A scan for top-level helpers with the same name and the same body in more than one 3D test file now finds only a
shared constant (the 2D catalogue's index, in two pack tests) and `evidence = () => saved(SAVED)`, a one-line binding
to each file's own saved experiment. Helpers that share a name but not a body (`shippedLab`, `inTheStudio`, `build`,
`library` and others) do different work in each file and were left.

> Corrected 2026-11-27 (the fidelity review of S00-S20, M8). The scan missed three copies, so the claim above was
> wrong. `stopperHandOn.test.tsx` had its own `readPublic` and `errors`, the same as `support/publicFiles.ts` and
> `support/experimentLibrary.ts`. `clone` was written out in both `equipment3dRegistry.test.ts` and
> `modelAbilities.test.ts`. Fixed in `f3213ac`: `stopperHandOn.test.tsx` imports `readPublic`, `errors`, `evidence`
> and `labOf` from the support files, and `clone` lives only in `support/clone.ts`. The fixes were written; the
> tests were not run.

## Found on the way: the temperature and time pack's steps without atoms (C60)

Running the tests that used `readRepoJson` showed `lab3d.test.ts` failing since the temperature and time pack (S19
pack 9): nine steps in its four parts had no registry atom, and the bundled catalogue policy refuses a physical step
without one, so loading any of those parts on its own failed. Commit `13ec01a` adds four atoms, citing no dated plan, as
the earlier 3D-only atoms do: recording a gas-volume series from the run's rate model, taking down the gas-collection
apparatus, taking the probe out of the calorimeter, and pouring a used calorimeter's solution down the sink where the
teacher directs it there. The same commit brings `lab3d.test.ts`'s list of parts up to date. Commit `51d58c8` had
already updated three other tests the pack left behind.

## Checks

- Type-check: clean.
- The agreement test alone: passes (27 experiments, 28 listed disagreements, nothing new).
- Every test file a helper left, after its move: passes, except two Paper Chromatography layout checks in
  `home.test.ts` and `labRoom.test.ts`. Both fail the same way at `19aebb0`, before the temperature pack and before
  this stage (checked in a throwaway worktree).
- `npm run registries:check`: both registries current. `npm run practice3d:check`: clean. `npm run content:check`:
  its findings are all in the 2D Paper Chromatography technique and one 2D alias, none in anything this stage or C60
  touched.
