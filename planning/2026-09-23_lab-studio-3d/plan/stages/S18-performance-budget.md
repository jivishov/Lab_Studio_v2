# S18 A budget for how heavy a bench may be

> **Note, 2026-11-21 (S18 work session):** four 3D experiments ship now, not three: "Determine Sulfate in Water" shipped in S12, so the yardstick uses all four. Also, the count must leave out parts a model hides in its current state (a filter paper's other shapes, a chamber's other cap positions), since the bench does not draw them. And a bench item that no part uses is refused, while the shelf has a fixed number of places, so the recipe's heavy benches repeat the sulfate experiment's wet work rather than adding loose items. Details in the S18 evidence note.

- **Needs:** S03.
- **Seat:** B, or A when A is free.
- **Runs beside:** S11, S13, S17, and S19 packs. Not beside S14 while it is adding its finding to `checkExperiment.ts`, unless both status files agree who merges second.
- **Stops for Emil:** before measuring on real devices, and to agree the budget number.

## Why

A developer who writes an experiment looks at it running and notices if it stutters. A teacher who drags thirty items onto a bench will not know until a student's laptop struggles. The Studio should say so at build time, the same way it says "students cannot complete this".

The repository's rules forbid performance testing unless Emil asks. This stage does not run any. It counts what each model costs to draw, which is arithmetic on files, adds the counts up for a bench, and warns when a bench is much heavier than the ones that ship today.

## Read first

- `tools/blender/validate_equipment3d.py`: the byte-size budgets it already enforces per model (`BUDGET_ITEM`, `BUDGET_INSTRUMENT`).
- `public/assets/equipment-3d/v1/`: the `.glb` files. A `.glb` is a small JSON header followed by binary data; the header lists meshes, their parts and how many indices each part has.
- `src/studio3d/equipment3d/registry.json` and `readiness.ts`.
- `src/studio3d/check/checkExperiment.ts`.
- How the bench draws repeated items and liquids (`src/studio3d/bench/BenchEngine.ts`), only to learn whether two copies of one model cost twice or are shared.

## What to build

**Counting.** `scripts/practice3d/modelCosts.mjs`: for each `.glb`, read the JSON header (no 3D library needed), and record triangles (indices divided by three, summed over parts), the number of drawn parts (one draw per part per material), the number of materials and textures, and the file size. Write `src/studio3d/equipment3d/modelCosts.json`, sorted by id, with a `--check` mode like the other generators. npm scripts `c3d:costs` and `c3d:costs:check`. This is a new generated file beside the registry, so the Blender generator is not touched.

**Adding up.** `src/studio3d/check/benchCost.ts`: `benchCost(lab) -> { triangles, draws, items, heaviest: {...}[] }` for an experiment's starting bench, counting each item's model, plus a stated allowance for liquids and labels if the bench code draws them separately.

**The yardstick.** Compute the cost of the three shipped experiments and record them. They are known to run acceptably on Emil's computer, so they are the only honest reference available without measuring. Set a provisional warning line at a stated multiple of the heaviest shipped bench (start at twice), and a second line where the Studio says "this will probably be slow". Both numbers live in one small file with a comment saying they are provisional and how they were chosen.

**The finding.** `checkExperiment` gains "heavy-bench": a warning, never a failure, in a sentence that gives the bench's triangle and draw counts, the line it crossed, and the three heaviest items. The Studio shows it with the other findings.

**The outliers.** A short table in the evidence note of the ten heaviest models, with what makes each heavy. Do not change any model here; the table is input for a later decision.

## The part that needs Emil

Counts are a stand-in for time per frame. To turn the provisional lines into real ones, someone has to run a heavy bench on the weakest device students actually use and see what it does. Write, in the evidence note, exactly what to measure and how (which route, which bench, what to read off the browser's performance panel), so that Emil or a session with his go-ahead can do it in ten minutes. Do not do it without that go-ahead.

## Steps

1. The counting script, its output and its check mode. Compare one model's triangle count with what the validator or Blender reports for it, to make sure the header is read correctly. Commit.
2. `benchCost` and the numbers for the three shipped experiments. Commit.
3. The provisional lines and the finding. Commit.
4. Evidence note `C3D_S18_PERFORMANCE_BUDGET_EVIDENCE.md`: the counts, the lines and how they were chosen, the outliers, and the measuring recipe. Ask Emil to agree the lines or to schedule the measurement.

## Files this stage owns

`scripts/practice3d/modelCosts.mjs`, `src/studio3d/equipment3d/modelCosts.json` (generated), `src/studio3d/check/benchCost.ts`, one finding in `checkExperiment.ts`, two lines in `package.json` scripts, tests `src/studio3d/__tests__/benchCost.test.ts`.

## Checks

- Type-check.
- `npm run c3d:costs:check`.
- `benchCost.test.ts` alone.
- `goldenLabs.test.ts`: unchanged.
- `npm run c3d:check`: the three shipped experiments give no heavy-bench warning.

## Done means

- Every model's drawing cost is recorded in a generated file that fails its check when a model changes.
- The Studio warns when a bench is much heavier than anything that ships, and says which items are responsible.
- The warning lines are labelled provisional, and Emil has a recipe for making them real.

## Do not

- Do not run a performance test, a frame-rate measurement or a device matrix without Emil's go-ahead.
- Do not make the warning a failure. A heavy bench that works is the teacher's choice.
- Do not change a model to make a number look better.

## Known unknowns

- Whether draws are shared between copies of the same model. Read the bench code; if unsure, count each copy fully and say the figure is an upper bound.
- Whether triangle count or draw count matters more on school devices. Only the measurement answers that; until then warn on either.
