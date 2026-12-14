# S03 Acceptance checks

- **Needs:** S01, S02.
- **Seat:** B when S04 runs in A, otherwise A.
- **Runs beside:** S04, S07. It shares no file with either.
- **Stops for Emil:** no, unless it finds two copies of a part sharing a name (see B3 item 5).

## Why

With one build function and one player, the product can judge an experiment and a part automatically. That judgement is what lets a teacher trust Compile, and what lets parallel sessions add parts and models and have them accepted on evidence instead of on someone reading them carefully.

## Read first

- `src/studio3d/experiment/build.ts` and `src/studio3d/check/autoPlay.ts` as S01 and S02 left them.
- `src/studio3d/adapters/shelfSpots.ts` around line 79 (the `overflow` flag) and `stableBench.ts`.
- `src/studio3d/equipment3d/readiness.ts`.
- `src/data/compileLabComposition.ts` lines 173 to 238 (which parameter names get a per-copy name) and the compiled manifest in `src/domain/types.ts` near line 1010: `origins` says which steps and actions belong to which part, and `instances[].evidenceOutputs` lists each part's results with their compiled names.
- `reference/CODE_MAP.md`, "Measured facts" and `PLAN.md` section 7.

## What to build

In `src/studio3d/check/`.

**`checkExperiment.ts`.** `checkExperiment(built, options) -> ExperimentVerdict`.

```ts
export interface Finding {
  severity: "error" | "warning";
  kind: "stops" | "appears" | "vanishes" | "no-model" | "bench-full" | "placeholder" | "shared-name" | "unchecked-path";
  message: string;          // one plain sentence a teacher can read
  instanceId?: string;
  nodeId?: string;
}
export interface ExperimentVerdict { completes: boolean; steps: number; findings: Finding[] }
```

It runs the automatic player and adds:

- **Stops.** The player's stop, as one sentence naming the part and the step.
- **Nothing appears or vanishes.** After each action, compare the total of each liquid and each solid across all vessels with the total before. A change the action itself declares (a transfer loses nothing; a precipitation turns dissolved material into a solid; drying removes water; waste is waste) is fine. Anything else is a finding. Start this as a warning and write down every case the three shipped experiments raise. Turn it into an error once those are understood and either fixed or listed as declared changes. Do not guess the rule from one experiment; read how `contentTransfer.ts` and `solidMaterial.ts` account for material first.
- **Models.** Every kind of equipment on the bench has a 3D model (`equipment3dReadiness`). S14 extends this to "can show every step".
- **Bench.** Lay the bench out with the same code the player uses and report overflow.
- **Placeholders.** No `{{` left in any text a student sees.
- **Paths nobody played.** The player follows one path. If the experiment has a step the player never reached, or a step with more than one way on, say so as a warning that names the step: "This experiment has a branch at ... that was not checked." The three shipped experiments are single lines and must raise none. This keeps the verdict honest: "students can complete this" is only ever said about the path that was played. Walking every path is later work; write in the evidence note whether anything a teacher can build today has more than one.

Later stages add kinds to `Finding`: S14 adds "cannot-show" and S18 adds "heavy-bench". Write the type and the command's output so that a new kind is one line.

**`checkPart.ts`.** `checkPart(part, context) -> PartVerdict`, the checks every part in the catalogue must pass. `part` is one finished technique: when parts become generic (S04, S05), the caller specialises the part first and calls `checkPart` once for each kind of equipment each job allows. This function does not know about choices, so it does not need to change then.

1. It is a valid technique.
2. It builds alone, in a one-part experiment made from its own bench and default values.
3. The player completes it.
4. **Two copies share no name.** Build an experiment with two copies of the part, each with its own bench items, one after the other. For each pair of matching compiled actions, compare their parameters. A value that is the same in both copies and names something a copy owns (a measurement, a calculation, a notebook tag, an evidence item, a step) is a shared name. Attachment point names are the same on purpose when both copies use the same kind of equipment; do not report those. Then play the two-copy experiment: it must complete, and each copy must have recorded its own results.
5. None of the experiment findings above.

For parts that cannot build alone because they lack defaults or a bench of their own (today's twins), take the bench and values from a shipped experiment that uses them, and report "has no defaults of its own" as a warning. S05 makes defaults compulsory.

**A command.** `scripts/practice3d/check.mts`, started through an npm script `c3d:check` with the loader flags. With no arguments it builds and judges each shipped experiment. With `--parts` it judges each part. It reads files from `public/` through a resolver, prints one line per subject and the findings under it, and exits 1 if anything is an error. This is the check every later stage runs many times, so keep its output short and readable.

**A test.** `src/studio3d/__tests__/acceptance.test.ts` calls the same two functions for the shipped experiments and parts and asserts what the command prints.

## What to do with what it finds

Running these on today's content will find things. That is the point. For each finding:

- Write it in your status file and in `reference/CODE_MAP.md` with the date.
- If it is a defect in a 3D part's generated file, do not fix the file here. S04 and S05 rewrite those parts; hand them the list.
- If two copies really share a name and the cause is the compiler's naming patterns, that is B3 item 5: ask Emil, with the evidence.
- Do not weaken a check to make today's content pass. Mark the known finding as expected, by name, in the test, with a comment that says which stage removes it.

## Files this stage owns

`src/studio3d/check/checkExperiment.ts`, `checkPart.ts`, `conservation.ts`, `scripts/practice3d/check.mts`, `src/studio3d/__tests__/acceptance.test.ts`, one script line in `package.json`.

## Checks

- Type-check.
- `acceptance.test.ts` alone.
- `npm run c3d:check` and `npm run c3d:check -- --parts`.
- `goldenLabs.test.ts`.

## Done means

- One function judges an experiment; one judges a part; one command runs both from the shell.
- The findings on today's content are written down, each with the stage that will deal with it.
- `PLAN.md` section 7's first two questions (do two copies collide; do the thirteen names matter) have answers, written into `PLAN.md` as a dated note.
- The evidence note `C3D_S03_ACCEPTANCE_CHECKS_EVIDENCE.md`.

## Do not

- Do not change the compiler here, whatever you find.
- Do not add a browser check. Everything in this stage runs without a screen.
