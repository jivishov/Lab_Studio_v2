# Lab Studio 3D: a study guide for another LLM

Written 2026-12-13 for an LLM that has never seen this project and should come away understanding the 3D app and
the idea behind it. Read it top to bottom, then follow "Reading order". It is a study brief: change nothing, push
nothing.

## 1. How to reach the code

- **Repository:** https://github.com/jivishov/Lab_Studio_v2 (public).
- **Branch:** `claude/lab-studio-3d`. All of the 3D work is on this branch. `main` does not have it: the branch is
  about 500 commits ahead of `main`, and nothing has been merged or opened as a pull request.
- **Browse without cloning:** https://github.com/jivishov/Lab_Studio_v2/tree/claude/lab-studio-3d
- **Clone:**

  ```
  git clone --branch claude/lab-studio-3d --single-branch https://github.com/jivishov/Lab_Studio_v2.git
  ```

- **The working plan** (`PLAN.md`, `NEXT_SESSION.md` with the open to-do list, `DECISIONS_FOR_EMIL.md` with
  decisions C1 to C65, the stage briefs and status files) was kept on the owner's computer only, in
  `tmp/lab-studio-3d-plan`, until 2026-12-13. Since then its working documents are in the repository at
  `planning/2026-09-23_lab-studio-3d/plan/` (start with its `START_HERE.md`); notes in the repo that name the old
  folder or a "C" number refer to them. Its raw test output and screenshots stay on that computer. The in-repo record
  of every decision is `planning/2026-09-23_lab-studio-3d/DECISIONS.md`.

## 2. The idea

Lab Studio is a client-side React and TypeScript app (Vite, hash routes; it needs no backend) for chemistry lab practice. It
began as a 2D simulator: teachers author labs, and students play them in a 2D Student Player. The 3D work on this
branch is a separate, additive app under `#/3d`.

The owner's goal for 3D, in their own words:

> "I want to build atomic techniques/actions which later can be recombined in a process flow diagram (2D canvas,
> nodes, etc) to build any other high school level (or higher) 3D experiment and the studio will compile it into
> the interactive experiment. The idea is that a teacher builds a process flow diagram of an experiment, let's the
> studio compile it into executable interactive 3D experiment which can be shared with students to interact with."

And, on 2026-11-09: "3D is the main goal, and 2D never should be considered."

So the product is a **compiler from a teacher's flow of parts to a playable 3D experiment**:

1. A teacher opens Studio 3D, drags **parts** (generic techniques such as "Transfer Liquid", "Filter a
   Precipitate" or "Titrate an Acid to an Indicator Endpoint"; the parts library has 50) onto a flow canvas,
   connects them, and picks equipment, materials and wording for each.
2. There is no Compile button. Shortly after each edit the Studio builds the experiment, and an **automatic
   player** plays it through the same runtime a student uses. The verdict reads "Students can complete this", or
   says where and why it stops ("Stops at ...", "Does not build", "Not ready for students"). The plan documents
   still call this step Compile.
3. Only an experiment the check says students can complete can be shared: as a file, or as a link that carries the
   experiment inside it.
4. A student opens it and plays it on a 3D bench, with mouse, keyboard or optional webcam hand control, and can hand
   in a results file.

Design rules that explain much of the code:

- **One experiment document, one build function, one check.** The document is small JSON (the bench, the parts in
  order, which bench item does which job, values, wording, the fields a teacher may change before class). One
  function turns it into a playable experiment, and one checker decides whether it can be finished. The Studio, a
  shared link, the shipped experiments and the tests all build through that function. The build script composes the
  shipped documents with the same part and compose code, and `npm run c3d:check` judges them with the same checker.
- **The shared compiler and runtime are not rewritten.** They are also used by 2D. Instead, before compiling, a
  part is **specialised** for the equipment the teacher chose, so the compiler receives a part that reads as if it
  had been written for that equipment (`specialise.ts`; the build script and the browser run the same code). The
  branch did change shared code in a few places, mostly as opt-in parameters that change nothing unless a step sets
  them; two of the changes can alter what a 2D lab does. `evidence/C3D_SHARED_CODE_REVIEW_PACKET.md` lists each.
- **Results flow between parts by connection**, not by typed internal names. A calculation the student answers can
  be declared as data (inputs, constants, arithmetic, tolerance), so a new quantitative experiment needs no new code.
- **Scientific fidelity over decoration.** 3D models are generated from real dimensions, carry no baked contents or
  false labels, and instruments never show a reading the runtime did not produce (see `AGENTS.md`).

## 3. How a document becomes a playable experiment

Paths are under `src/studio3d/` unless they start with `src/` or `scripts/`.

```
experiment document  (JSON; the Studio edits it; a shared link carries it)            experiment/document.ts
        |
   buildFromDocument({ document, resolvePart, values, authority })                    experiment/build.ts
        |   1. resolve each part through the parts library with the document's
        |      choices, specialising it for them           resolveDocumentParts: experiment/compose.ts,
        |                                                   catalogue.ts, specialise.ts
        |   2. check the document against those parts and compose it: bench,
        |      parts, connections -> one composition source  checkDocument: experiment/compose.ts, connections.ts
        v
   buildExperiment({ source, summary, values, resolveTechnique, authority })           experiment/build.ts
        |   3. apply the teacher's values                                              labs3dSetup.ts
        |   4. compile with the shared compiler                                        src/data/compileLabComposition.ts
        |   5. the loader's repairs: stop distances, step text, run order              experiment/repairs.ts, prepared3d.ts
        v
   { ok: true, built: { lab, authored, parts, techniques, ... }, diagnostics }   or   { ok: false, diagnostics }
        |
   checkExperiment(built, { answers }) -> a verdict                         check/checkExperiment.ts, check/autoPlay.ts
        |
   Player3D  (the Studio's preview, a shared link, a shipped experiment)               player/
```

The shipped experiments take a shortcut: `scripts/practice3d/build.mjs` runs steps 1 and 2 when the content is
built and ships the composition source (`public/labs-3d/<id>.json`); the app runs `buildExperiment` on it when the
experiment opens (`labs3d.ts`).

## 4. Map of the code

The 3D app lives in `src/studio3d/`. Shared code it builds on (and must not change lightly, because 2D uses it):
`src/runtime/` (the reducer a student's every action goes through), `src/domain/` (types, validation, the atom
and role registries), `src/data/` (the compiler).

| Area | Where | What to look at |
|---|---|---|
| Routes and flag | `src/studio3d/routes3d.ts`, `src/platform/featureFlags.ts` | `#/3d` (home), `#/3d/studio`, `#/3d/play/<labId>` (a shipped experiment), `#/3d/open/<shared>` (a shared link), `#/3d/technique/<id>` (one 2D-catalogue technique or a 3D practice version, never a library part). On only when `VITE_STUDIO_3D_V1=true`; off by default. |
| Experiment document and build | `src/studio3d/experiment/` | `document.ts` (shape), `build.ts`, `compose.ts`, `specialise.ts`, `connections.ts`, `results.ts`, `share.ts`, `catalogue.ts` |
| Parts (generic techniques) | `scripts/practice3d/parts/*.mjs` | Each part's jobs (called roles in the code), which kinds of equipment may do each job, values, wording, presets |
| Build script | `scripts/practice3d/build.mjs` | Writes `public/techniques-3d/` (including `catalogue.json`, the parts library the Studio reads) and `public/labs-3d/` |
| Experiments | `scripts/practice3d/experiments/*.json` and its `README.md`; `planning/2026-09-23_lab-studio-3d/evidence/S1*_*.experiment.json` | Four shipped documents: filtration of calcium carbonate, water hardness, paper chromatography, sulfate in water. The evidence files are experiments built in the Studio during S11 to S19 (fruit-juice titration, brass colorimetry and others). They are not shipped; Studio 3D opens them from its Checks tab (Save and open, Open…) |
| Check (automatic player) | `src/studio3d/check/` | `autoPlay.ts`, `checkExperiment.ts`, `checkPart.ts`, `benchBudget.ts`, `conservation.ts`, `sameExperiment.ts` |
| Player3D | `src/studio3d/player/` | `Player3D.tsx`, `usePlayer3D.ts`, `StepCard.tsx`, `readingText.ts` (how the Notebook prints readings) |
| 3D bench | `src/studio3d/bench/` (three.js) | `BenchEngine.ts`, `BenchView.tsx`, `scene/`, `camera/`, `input/` |
| Runtime to scene and back | `src/studio3d/adapters/` | `runtimeToScene.ts` (what the student sees), `sceneToIntent.ts` (what a drag or click asks the runtime to do), `footprints.ts`, `stableBench.ts` |
| Studio 3D editor | `src/studio3d/studio/` | `Studio3D.tsx`, `FlowView.tsx` (the flow canvas, `@xyflow/react`), `Inspector.tsx`, `LibraryPanel.tsx`, `BenchSetupView.tsx`, `PreviewView.tsx`, `experiment/` |
| Chemistry rules | `src/studio3d/chemistry/` | A sourced substance table, reaction rules, and worked-out amounts (`workedOut.ts`) |
| 3D models | `tools/blender/equipment/<id>.py`, `tools/blender/labeq/`, `public/assets/equipment-3d/v1/` | Procedural Blender modules; `src/studio3d/equipment3d/registry.json` is generated from them, and `modelAbilities.ts` says what each model can do |
| Hand control | `src/studio3d/hand/` | MediaPipe hand tracking in a worker; the hand only says when to act, and the bench's normal carry does the acting |
| Tests | `src/studio3d/__tests__/` | `acceptance.test.ts`, `effectAgreement.test.ts`, stored goldens in `golden/`, and play-throughs such as `hardWaterAnalysis.test.ts` |

## 5. Reading order

Read in this order. Each item says why. The root `README.md` describes the 2D app and its WebMCP composer, not 3D;
skip it at first.

1. **`AGENTS.md`** (repo root). The rules every change follows: the validation policy (static checks only unless
   the owner asks for tests), the 3D equipment asset rules, the Player3D hand-control rules.
2. **`planning/2026-09-23_lab-studio-3d/evidence/C3D_S00_OPENING_EVIDENCE.md`**, then the rows of `DECISIONS.md`
   dated 2026-11-09 (search for "3D only"). The start of the composable plan and the owner's ground rules for it.
   The plan itself is in `planning/2026-09-23_lab-studio-3d/plan/` (since 2026-12-13); the 2026-11-09 evaluation it
   came from is kept outside the repository.
   `proposals/D8_EXPERIMENT_ASSEMBLY.md` (2026-10-10) shows how experiments were assembled before it.
3. **`planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md`**. How a part accepts the
   teacher's equipment, materials and wording while shipped files stay byte for byte the same.
4. **`scripts/practice3d/experiments/README.md`**, then one document, `hard-water-demo.json`, then
   `src/studio3d/experiment/document.ts`. That is what a teacher's experiment is.
5. **`src/studio3d/experiment/build.ts`**, following the imports in section 3. Then
   `src/studio3d/check/checkExperiment.ts` and `autoPlay.ts`.
6. **`src/studio3d/player/Player3D.tsx`** and **`src/studio3d/adapters/runtimeToScene.ts`**: how runtime state
   becomes the bench a student sees.
7. **`src/studio3d/studio/Studio3D.tsx`** and **`FlowView.tsx`**: the teacher's editor.
8. **`planning/2026-09-23_lab-studio-3d/DECISIONS.md`**. Every decision the owner made, with dates. Long; skim the
   headings, then read the rows that touch what you studied.
9. **The evidence notes** in `planning/2026-09-23_lab-studio-3d/evidence/`, one per stage:
   `C3D_S00_OPENING_EVIDENCE.md` to `C3D_S20_TIDY_UP_EVIDENCE.md`. The milestones matter most:
   `C3D_S11_MILESTONE_A_EVIDENCE.md` (the shipped hard-water experiment rebuilt by hand in the Studio) and
   `C3D_S12_MILESTONE_B_EVIDENCE.md` (an experiment nobody wrote code for, built in the editor).
10. **Where it stands now:** `evidence/C3D_S00_S20_FIDELITY_REVIEW.md` (a review of all stages),
    `evidence/C3D_TEST_TRIAGE_2026-11-28.md`, `evidence/C3D_VERIFICATION_2026-11-30.md` (the latest test run and
    browser spot checks, with faults F1 to F4) and `evidence/C3D_SHARED_CODE_REVIEW_PACKET.md` (the changes to code
    2D also runs).
11. **Background, only if needed:** `IMPLEMENTATION_PLAN.md` and `UI_UX_HANDOFF.md` (the original 3D plan and
    interface brief, 2026-09-23), `SESSION_HANDOFF.md` and `NEW_ACCOUNT_HANDOFF.md` (earlier handoffs; their branch
    and push states are out of date).

## 6. Where it stands (2026-12-13)

- **Stages S00 to S20 are done.** In order: the build function, the automatic player, acceptance checks, generic
  parts and their catalogue, formula calculations, the experiment document, result connections, the Studio's
  experiment mode, equipment choices, milestones A and B, sharing and results files, model abilities, glassware
  families, registries split by family, first chemistry rules, a bench performance budget, the S19 part packs
  (weighing, titration, vacuum filtration, heating, temperature, qualitative tests, extraction, absorbance, brass),
  and a tidy-up.
- **Since then:** a fidelity review of every stage, a triage of the whole test suite, and a verification run on
  2026-11-30. The 3D tests (`src/studio3d/__tests__/`) passed on Node 24.18.0: 88 files and 784 tests, none failed.
  Browser spot checks found four faults, all fixed by 2026-12-13: F1 (the Studio preview's Examine card), F2 (the
  Notebook's burette decimals), F3 (contents names that repeat a part on every addition) and F4 (a step card
  clipped in the fruit-juice experiment: the progress bar's fixed gaps, 216 of them, made every row wider than the
  card). F1, F3 and F4 were spot-checked in a browser that day, F2 was not.
- **Also on 2026-12-13:** the clamped burette now drains through its stopcock without leaving its clamp, with the
  receiver brought under its tip (`ffbd437`); the pH curve titration reads the burette, and picks the equivalence
  volume, to 0.01 mL, the step it adds in (`ec2031e`); and the plan moved into the repository, for Claude Code cloud
  sessions that land their work as pull requests into `claude/lab-studio-3d` (`planning/2026-09-23_lab-studio-3d/plan/`).
- **Not done yet:** 3D is still behind its flag; the S19 packs have not shipped and have not been looked at on
  screen; hosting for shared experiments is undecided; the bench budget was never measured on a student laptop; the
  real-webcam run has not happened; several runtime fixes wait for the owner's yes because they change 2D too.
- **Out of scope by the owner's ruling:** 2D. Its 126 failing tests (counted on 2026-11-28) are left alone. Do not
  judge the 3D work by them.

## 7. Running it (only if your environment can)

- **A Claude Code cloud session** follows `planning/2026-09-23_lab-studio-3d/plan/START_HERE.md`, "In the cloud,
  from 2026-12-13", which has the setup commands.
- **Node 24.** Vitest does not start on Node 23.3 (`jsdom` needs zstd).
- **No lockfile.** Most dependencies are `latest`, so a fresh `npm install` can pick up a breaking major version.
  If the build fails on a library's API, check that library's version first.
- **Start the 3D app:**

  ```
  npm install
  VITE_STUDIO_3D_V1=true npm run dev          # PowerShell: $env:VITE_STUDIO_3D_V1='true'; npm run dev
  ```

  Then open `http://127.0.0.1:5175/#/3d` (home), `#/3d/studio` (the editor) or `#/3d/play/hard-water-demo`
  (a student's run). On Windows, `launch-lab-studio-3d.bat` does the same on port 5182. In the Studio, "Preview
  from here" on a part lets the automatic player do the earlier steps, and "Open full player" plays from there.
- **Static checks** (the ones the repository's policy allows by default):
  `npx tsc -p tsconfig.app.json --noEmit`, `npm run practice3d:check`, `npm run registries:check`,
  `npm run capabilities:check`, `npm run c3d:costs:check`. `npm run c3d:check` is the experiment checker.

## 8. Check your understanding

When you are done you should be able to answer these from the code, with file references:

1. What is in an experiment document, and what is not (what does the build work out instead)?
2. How does a generic part become one "written for" a 25 mL cylinder instead of a 10 mL one? What does
   specialising change besides the equipment id?
3. How does a part receive a mass measured by an earlier part, and what stops a connection to a part that comes
   later?
4. What exactly does the Studio's verdict prove, and what does it not prove?
5. Where does a student's drag on the bench turn into a runtime action, and where is it refused?
6. Why does the 3D code keep its hands off `src/runtime`, `src/domain` and `src/player`, and which changes to
   shared code did the 3D work make anyway?
7. What does a shared link carry, and what is rebuilt when a student opens it?

## 9. Boundaries

- Study only. Do not commit, push, open pull requests or change GitHub settings unless the owner asks you to.
- Treat 2D (`src/player/**`, `src/studio/**`, `public/techniques/`, `public/labs/`) as out of scope.
- If a note in the repo disagrees with the code, the code is what runs; the note's date tells you how stale it is.
