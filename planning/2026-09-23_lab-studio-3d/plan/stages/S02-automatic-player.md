# S02 Automatic player

Revised 2026-11-09 after a fact-check against the code. The first draft's player took a compiled experiment only, always played correctly, and threw nothing a test could hook into. Four of the six test files play a single technique, one plays wrongly on purpose, and four check the shelf after every step, so that player could not have replaced them. The interface below is written for what the tests really do. The first draft also asked for a new helper in shared code to learn a calculation's expected answer; reading the reducer shows the player can get it without one.

- **Needs:** S00.
- **Seat:** B when S01 runs at the same time, otherwise A.
- **Runs beside:** S01. This stage owns the test files; S01 owns `labs3d.ts`.
- **Stops for Emil:** no.

## Why

Nothing in the product can say "students can complete this". That is proved by hand-written tests, and the code that plays without a screen is written out separately in six test files. Seven probe scripts drive the runtime by hand as well. Each copy carries its own list of typed answers and its own special cases.

This stage makes one player, in the product, that plays a compiled experiment or a single technique through the same runtime and the same adapter functions the real 3D player uses. Compile will show its verdict (S03, S09). The tests shrink to a call. Preview at any step falls out of it.

## Read first

- The six copies. Read every one before designing anything; they differ, and the differences are the requirements.
  - `src/studio3d/__tests__/lab3d.test.ts`, `playLab(lab, inputs, moves, dropsOff = 0, drawnBack = 0)` near line 56. It plays a compiled experiment. Its last two arguments make it play wrongly on purpose: tests near lines 222, 230 and 244 expect it to throw with the runtime's words (`/past the line/`). It calls `shelfLaidOut(...)` after every step.
  - `labSteps.test.ts`, `play(lab, inputs)` near line 77.
  - `makingSolutionScene.test.ts`, `playTo(stopBefore)` near line 25.
  - `pack2Practice.test.ts` near lines 53 to 91 and `pack3Practice.test.ts` near line 64: `load`, `attempt` and `playTo(id, stopBefore?, play)`. They play a single technique, configured first with `applyTechniqueConfiguration`. `attempt` makes one try at the current step and hands back the runtime's refusal instead of throwing; tests call it directly. `playTo` stops before a named action and returns `{ technique, state }`. Both check the shelf after every step.
  - `shelfRoutes.test.ts`, `play(technique, inputs)` near line 57. It has the fullest rule for drop-to-the-line steps (line 75) and sends drops forty at most at a time.
- The seven probe scripts under `planning/2026-09-23_lab-studio-3d/probes/` that call `performRuntimeAction`: `probe-lab3d.mts` (92 lines, the fullest), `probe-d8-twins`, `probe-dilution`, `probe-making-solution-baseline`, `probe-making-solution`, `probe-practice` and `probe-transmittance-steps`.
- `src/runtime/createRuntime.ts` line 13: `RuntimeDefinition = LabDefinition | TechniqueDefinition`. The runtime plays either.
- `src/studio3d/adapters/sceneToIntent.ts`, `src/studio3d/player/usePlayer3D.ts` and `stepRules.ts`: how a real gesture becomes a runtime intent. The automatic player must go through the same functions, or it proves the wrong thing.
- `src/runtime/actionInputs.ts`.
- How a calculation is marked: in `src/runtime/reducer.ts` the calculate handler ends each branch by writing a record `{ id, value, unit, expected, tolerance, passed }` into `state.calculations` (see near lines 7062 to 7081 and 7957 to 7994 on 2026-11-09). In `src/runtime/validation.ts` near line 116 the rule `calculationWithinTolerance` decides whether the step is complete.

## What to build

A new folder `src/studio3d/check/`. Nothing in it may import three.js, React, a test library or any browser API.

**`autoPlay.ts`.**

```ts
export interface AutoPlayOptions {
  answers?: Record<string, string | number>;   // by action id; overrides what the player would type
  moves?: Record<string, string>;              // by action id; a bench item to put on the bench first
  untilNodeId?: string;                        // stop before this step
  untilActionId?: string;                      // the same, named by action (today's tests stop this way)
  maxActions?: number;                         // loop guard
  mistakes?: { extraDrops?: number; drawnBackDrops?: number };   // play a drop-to-the-line step wrongly on purpose
  observe?: (state: RuntimeState, node: ProcessNode | null) => void;   // called at the start (null) and after each completed step
}

export interface AutoPlayStop {
  kind: "refused" | "cannot-perform" | "needs-answer" | "loop-limit";
  nodeId: string;
  actionId: string;
  instanceId?: string;                         // which part, from the compiled manifest, when there is one
  reason: string;                              // the runtime's own message, word for word, where there is one
}

export interface AutoPlayResult {
  completes: boolean;
  state: RuntimeState;
  completedNodeIds: string[];
  actionsPerformed: number;
  stop?: AutoPlayStop;
}

export const attemptStep = (definition: RuntimeDefinition, state: RuntimeState, options?: AutoPlayOptions)
  => { state: RuntimeState; refusal?: string };
export const autoPlay = (definition: RuntimeDefinition, options?: AutoPlayOptions) => AutoPlayResult;
export const playTo = (definition: RuntimeDefinition, stopBefore: { nodeId?: string; actionId?: string }, options?: AutoPlayOptions) => RuntimeState;
```

- `definition` is a compiled experiment or a single technique. A technique played alone must already have its configuration applied; the caller does that with `applyTechniqueConfiguration`, as the tests do today.
- `attemptStep` is one try at the current step and never throws. `autoPlay` is a loop over it. The tests that call `attempt` today call `attemptStep`.
- `autoPlay` never throws for a refusal. It stops and reports. A test that expected an exception now asserts on `result.stop.reason` with the same text it matched before.
- `observe` is how a test keeps its shelf check: it calls `shelfLaidOut` inside the callback. The player itself knows nothing about shelves or about `expect`.

How it plays one step: find the step's action, resolve its interaction, build the intent with the adapter functions, perform it through `performRuntimeAction`, and repeat as the action's own parameters require, forty tries at most as the copies do. Today's copies walk the steps in the order of `process.nodes`. Check whether `state.currentNodeId` always names the same step for the three shipped experiments; if it does, follow the runtime instead of the list, because that is what will be right when an experiment branches. If it does not, walk the list as today and write what you found in `reference/CODE_MAP.md`. Stop at a step with no way on, at the requested step, or at `maxActions`.

**Repeats.** Put the arithmetic in one function that reads only the action's parameters and the state. No step names.

- A drop-to-the-line step (`dispenseDrops`): the number of drops is `(markDispense === "source" ? deliverMl : markVolumeMl - current level) / dropVolumeMl`, rounded. The `source` case, where a pipette delivers a set volume, is only in `shelfRoutes.test.ts`; the probe and `lab3d.test.ts` lack it. Send the drops forty at most at a time, then the draw-back if `mistakes.drawnBackDrops` is set, then "at the line". `mistakes.extraDrops` adds to the count.
- Other repeated steps: the probe counts from `rinsePortions`, `inversions`, `portionsThisStep` or the pour portion, doubled when the action stirs between portions, while the test copies simply try up to forty times until the step is complete. Find out whether the two always agree; if they do, keep the simpler one.

**Moves.** The copies pass hand-written moves: `filtration--fold-paper` moves `filter-paper-1`, and the drying practice needs three (`watch-glass-1`, `crucible-tongs-1`, `scoopula-1`). Find out why those steps cannot work out their own item, and derive it from the action's role bindings and parameters if you can. Keep `options.moves` as an override. Write what you found in `reference/CODE_MAP.md`.

**`answers.ts`.** What the player types.

- A reading the student types (volume, mass, temperature): the true value from the state, read the way the 3D player's display reads it. These are not marked against the scene, so the true value is the honest input. Several tests pass readings by hand today (`"weigh-paper": "0.5520"`); keep passing them through `options.answers` until the player works them out, then remove them.
- A calculation: the runtime is a pure function from a state to a new state, and every branch of its calculate handler writes the expected value into the record it makes. So try the step once on the current state with any number, read `expected` from the calculation record in the state that comes back, throw that state away, and then perform the step for real with the expected value. This needs no change to shared code. If you meet a calculation where it does not work, take the answer from `options.answers`, write the case in your status file, and only then consider B3 item 1 in `DECISIONS_FOR_EMIL.md` (an exported helper in the runtime), which needs Emil's yes.
- A choice: `options.answers`, or else the first allowed option.
- Free text: `options.answers`. If there is none, stop with `needs-answer`. S07 gives the experiment document a place for model answers.

**Replace the copies.** Each of the six test files imports from `autoPlay.ts`. Delete their local players, `attempt` functions and drop arithmetic. Every assertion that passed before must still pass with its expected values unchanged. Go one file at a time, simplest first (`labSteps`, `makingSolutionScene`), and leave `lab3d.test.ts` for last. If a copy does something the player cannot do, extend the player; do not keep the copy.

**The probes.** Turn `probe-lab3d.mts` into a short script that builds and calls `autoPlay`. For each of the other six, decide: convert it to a call, or delete it because a test now covers what it probed. Write the decision for each in `probes/README.md` (create the file if there is none). None may keep its own playing loop.

**Fingerprint the end state.** Extend `golden/labs.json` and its test with, for each shipped experiment played with default values: the number of completed steps and a fingerprint of the final state's measurements, calculations, notebook entries and vessel contents. This is new information, not a rewrite of the existing fingerprints, so it needs no approval. It becomes the strongest guard S04 and S05 have.

## Files this stage owns

`src/studio3d/check/autoPlay.ts`, `src/studio3d/check/answers.ts`, the six test files (`lab3d`, `labSteps`, `makingSolutionScene`, `pack2Practice`, `pack3Practice`, `shelfRoutes`), `goldenLabs.test.ts` and `golden/labs.json` (additions only), the seven probe scripts and `probes/README.md`.

## Checks

- Type-check.
- The six test files and `goldenLabs.test.ts`, each alone, then the 3D tests once at the end.
- The 2D-untouched diff.

## Done means

- One player. No playing loop left in any test or probe.
- It contains no step name, experiment name or equipment name.
- The three shipped experiments complete with default values using only what the player works out for itself, or the status file lists exactly which answers and moves still had to be passed in and why.
- `playTo` returns the state just before a named step, for an experiment and for a single technique.
- The tests that play wrongly on purpose still see the runtime's refusal, word for word.
- The evidence note `C3D_S02_AUTOMATIC_PLAYER_EVIDENCE.md` says what the player can and cannot do yet.

## Do not

- Do not change what the runtime does. This stage should need no edit under `src/runtime` at all.
- Do not make the player lenient to get a test through. If an experiment stops, the stop is the finding.
- Do not weaken or delete an assertion to make a file fit the new player.

## Known unknowns

- Branches. Today's 3D experiments are a single line of steps. Compositions can have retry edges, approval gates and variants. This stage follows one path. Say so in the evidence note; S03 reports any branch that was not walked.
- How long a full play takes. Time the three experiments once under Node and write the figures in `reference/CODE_MAP.md` under a heading "Timings". That is a note for S09, not a performance test.
- Whether the trial-and-discard way of learning a calculation's answer works for every template. It was read in two branches of the reducer, not run.
