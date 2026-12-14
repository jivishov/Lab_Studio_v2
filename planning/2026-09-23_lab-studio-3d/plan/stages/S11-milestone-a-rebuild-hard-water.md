# S11 Milestone A: rebuild hard water in the Studio

- **Needs:** S10.
- **Seat:** A.
- **Runs beside:** S06, S14, S18. If S06 is still running, tell its session before fixing anything in the inspector.
- **Stops for Emil:** yes. This is the first proof that the Studio builds a real experiment.

## Why

The hard-water experiment exists today because a developer wrote it as a file. If the Studio is real, the same experiment can be built in it from an empty canvas, by hand, with no file edited. This stage does exactly that and compares the result with the shipped one. It adds no features. What it produces is a verdict and a list of everything that got in the way.

## Read first

- `scripts/practice3d/experiments/hard-water-demo.json` (the shipped document, after S07 and S08) and `public/labs-3d/hard-water-demo.json`.
- `src/studio3d/__tests__/golden/labs.json` and `goldenLabs.test.ts`.
- `src/studio3d/studio/experiment/experimentEdits.ts`.
- `src/studio3d/check/autoPlay.ts`.

## What to build

**A comparison that ignores names.** `src/studio3d/check/sameExperiment.ts`: `sameExperiment(a, b) -> { same: boolean; differences: string[] }`, taking two built experiments. A teacher will name parts and bench items differently from the shipped file, so the comparison first rewrites instance ids and bench item ids to position-based names (first part, second part; first item used, second item used) everywhere they appear, including inside compiled names, and then compares: the steps in run order with their actions and parameters, the starting bench (kinds, contents, amounts), the setup fields with their limits and targets, and the rules. Canvas layout, titles a teacher may reword and the experiment's own id are left out. Each difference is one plain sentence saying where and what.

Test the comparison itself first: the shipped experiment against itself (same), against itself with every id renamed (same), and against itself with one value changed, one step removed, and one bench item of another size (three different differences, each named correctly).

**The rebuild, twice.**

1. *By script.* A test that starts from an empty document and applies only the edit functions the interface calls (`experimentEdits.ts`), in the order a teacher would: add the six parts from the catalogue, accept or adjust the equipment sharing, connect the results, set the values, expose the setup fields, add the rules. No field of the document is written directly. Then: `sameExperiment` with the shipped one, and `autoPlay` on both reaching the same end state (compare the end-state fingerprints from S02, after the same renaming).
2. *By hand, in the browser.* Do the same through the interface at 1536 by 864, once, start to finish. Export the document and run it through the same comparison. Time it roughly. Write down every moment where the interface was unclear, needed a workaround, or needed knowledge a teacher would not have.

**The friction list.** `planning/2026-09-23_lab-studio-3d/evidence/C3D_S11_FRICTION.md` in the repository: each item with what happened, how serious it is (blocks a teacher, slows a teacher, cosmetic), and where the fix belongs. Fix the ones that block, in the layer where they belong, each as its own commit with its own check. Leave the rest listed.

**A walkthrough for Emil.** Ten to fifteen numbered steps he can follow to build the experiment himself, with the route to open. Put it at the top of the evidence note.

## Steps

1. `sameExperiment.ts` and its tests. Commit.
2. The scripted rebuild as a test, `src/studio3d/__tests__/milestoneA.test.ts`. If it cannot be completed with the edit functions alone, that is the finding: record what was missing, fix it where it belongs (usually S10's edits), and continue. Commit.
3. The rebuild by hand. Screenshots of the finished canvas, the bench, and the verdict to `evidence/renders/`.
4. Fix the blocking friction items. Commit each.
5. Evidence note `C3D_S11_MILESTONE_A_EVIDENCE.md`: the verdict (same or not, with the differences), the time taken, the friction list, the walkthrough. Then stop for Emil.

## Files this stage owns

`src/studio3d/check/sameExperiment.ts`, `src/studio3d/__tests__/sameExperiment.test.ts`, `src/studio3d/__tests__/milestoneA.test.ts`, and small fixes in `src/studio3d/studio/experiment/` and `src/studio3d/experiment/`.

## Checks

- Type-check.
- The two new test files, each alone.
- `goldenLabs.test.ts` and `npm run practice3d:check`: unchanged.
- The 3D tests once.
- One browser session, as in step 3.

## Done means

- The hard-water experiment rebuilt in the Studio is the same as the shipped one apart from names, and a student's automatic run of both ends in the same state.
- Nothing outside the Studio's interface was edited to get there.
- Emil has a walkthrough, a verdict and a friction list.

If it is not the same, the stage is still finished when the differences are understood and written down, each with its cause. Do not adjust the comparison until it passes.

## Do not

- Do not write the document's fields directly in the scripted rebuild. The point is that the interface's own functions are enough.
- Do not loosen `sameExperiment` to hide a real difference. Only names and layout are ignored.
- Do not add features here. A missing feature is a finding.

## Known unknowns

- Step wording. If the shipped experiment carries wording that the catalogue's templates do not reproduce exactly, the difference will show. Decide with Emil whether wording belongs in the comparison; until he answers, report wording differences separately from behaviour differences.
- Order of bench items. If the shelf order differs only because items were added in another order, say so and compare as a set as well as in order.
