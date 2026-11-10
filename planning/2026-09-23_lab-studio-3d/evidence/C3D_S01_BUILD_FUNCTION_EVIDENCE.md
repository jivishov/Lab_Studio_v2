# Composable 3D, stage S01: one build function

Built 2026-11-09 on `claude/lab-studio-3d`, starting from `9db3c61`. Until now, the steps that turn a 3D experiment's
file into something the player can play lived inside the loader for bundled files, `loadLab3D`, which fetches a
file by name. A teacher's experiment, which is not a bundled file, could not use them. This stage puts those steps
into one function that is handed its inputs, and gives it a second way in for a teacher's experiment. No product
behaviour changes: the three shipped experiments compile exactly as before.

Commits: `0d968d4` (repairs moved), `7935ab1` (the build function), `8480510` (its test), `c5f3b12` (npm scripts),
and the commit that adds this note.

## What moved where

**The four repair steps** that tidy the compiler's output before the player sees it moved unchanged from
`src/studio3d/labs3d.ts` to `src/studio3d/experiment/repairs.ts`: `authoredLabView` (each action's parameters as
its technique wrote them), `fillStepText` (setup values written into step titles and descriptions), `inRunOrder`
(steps listed in the order they run) and `labPartLabels` (which part each step belongs to). The type
`Lab3DPartLabel` moved to `src/studio3d/experiment/types.ts`. `labs3d.ts` re-exports all five under the same
names, so no caller and no test changed. The text cut from `labs3d.ts` and the new file's body differ only by the
blank line that separated the block. The fifth repair, `withLabStopDistances`, stays in `prepared3d.ts`, as does
everything else in that file. Nothing in `experiment/` imports from `labs3d.ts`.

**The build function** is `buildExperiment(input)` in `src/studio3d/experiment/build.ts`. It takes the experiment's
source, its summary (parts, setup fields, rules), the setup page's values, a function that returns a technique by
id, and which way in to use. It returns either the built experiment (the source as written, the source with the
teacher's values, the compiled lab, the authored view, the part labels and the techniques used) or a list of
problems. It fetches nothing and uses no browser API, so it runs the same in the browser, in tests and under Node.

- **Bundled files** go through it exactly as they went through `loadLab3D`: the teacher's values, the values the 3D
  version works out (solvent depth, Rf values), the compile with the bundled catalogue policy, then the repairs.
- **A teacher's experiment** is first checked with `validateLabCompositionSource`, then compiled with
  `compileLabComposition` directly, because the bundled policy is for bundled files only and its own comment says
  other paths must not call it. The build then requires the compiler to report the lab as compiled, and applies the
  same values and repairs. It can use only the techniques its resolver returns.
- **Problems come back as a list, never as an exception.** Each keeps the words of whatever raised it. Where the
  words name a part (`Instance "x"`, `lab.techniqueInstances[2]`), a step (`lab node "x"`, `lab.process.nodes[4]`)
  or a configuration slot, the problem carries that id, so the editor can later show it in the right place. A
  technique the resolver cannot give is put on the first part that names it. A compiler message of several lines
  stays one problem, placed by the first part or step it names. A failed source check gives one problem per
  message.

**`loadLab3D`** keeps its signature and what it returns. It fetches and checks the source as before, calls
`buildExperiment` the bundled way, and throws the first problem's words, which are the words it threw before.

**Two npm scripts**, `practice3d:build` and `practice3d:check`, start `scripts/practice3d/build.mjs` through the
TypeScript loader, so later stages can let the build script import product code without changing the command.
Only `practice3d:check` was run; `practice3d:build` writes files.

## What the questions left open turned out to be

**Would the validator for bundled files refuse something a teacher could legitimately write?** No. For a source that
composes techniques, `validateBundledLabSource` and `validateLabCompositionSource` run the same checks (the
composition shape check, then the lab check with imported actions left unresolved). The bundled one only adds a
branch for older labs that list `techniqueRefs`. The teacher path uses `validateLabCompositionSource`, which is
also the compiler's own first check.

**Does the build script still exit 0 through the loader flags?** Yes. `npm run practice3d:check` exits 0, as the
plain `node scripts/practice3d/build.mjs --check` does. A probe script run with the same flags confirmed the
`--check` flag reaches the script. It prints two Node warnings that the type-stripping and loader features are
experimental; they are not failures.

## Checks

Run at `c5f3b12`:

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the test files): clean.
- `goldenLabs.test.ts` alone: 3 tests pass with `golden/labs.json` untouched, so the three shipped experiments
  compile to the same fingerprints as at `9db3c61`. This is the proof that nothing changed.
- `experimentBuild.test.ts` alone: 4 tests pass.
  - For each shipped experiment, building the teacher's way gives a lab deeply equal to building the bundled way,
    and the authored view and part labels are equal too.
  - A source naming a technique the resolver does not know returns a failed result, not an exception, with one
    problem placed on that part, both with the real 3D resolver and with a resolver whose message must come
    through word for word.
  - A source check's message about `lab.techniqueInstances[1]` is placed on that part.
  - `loadLab3D` still throws a setup error in its own words ("Enter ...").
- `lab3d.test.ts` alone: 24 tests pass.
- `npm run practice3d:check`: exit 0.
- No 2D path changed: `git diff --stat 9db3c61 -- src/player src/studio src/styles/app.css public/techniques
  public/labs` prints nothing. Nor did the compiler, the bundled policy boundary, `src/runtime`,
  `public/labs-3d` or `public/techniques-3d`.

Not run: the rest of the test suite, the content check, the model validator and a browser look, as the stage's
brief says. Nothing visible changed.
