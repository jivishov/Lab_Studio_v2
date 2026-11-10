# Composable 3D, stage S00: opening the work

Built 2026-11-09 on `claude/lab-studio-3d`, starting from `d77938a`. S00 is the first stage of the plan for letting a
teacher build a 3D experiment from a flow of parts. This stage changes no product behaviour. It records Emil's
decisions, measures where the checks stand, and adds a safety net that later stages lean on: a test that fails if
any of the three shipped 3D experiments compiles differently.

Commits: `3546daa` (decisions), `db05b88` (shared test fixture), `159bdbe` (fingerprints), and the commit that adds
this note.

## What was recorded and built

**Emil's decisions.** Nine rows were added to `DECISIONS.md`: 3D only ("3D is the main goal, and 2D never should be
considered."), and the eight answers he gave with "yes to all." on 2026-11-09: which checks sessions may run, where
they stop for his look, which additions to shared code are approved in advance (items 1 to 3; items 4 to 6 are asked
each time), the new 3D content, the experiment for milestone B (sulfate weighed as barium sulfate), how an experiment
is shared (a file, and a link that carries it), at most two sessions at once, and pushing only when he asks. One more
point, that the Studio's experiment becomes a document of parts it compiles, was taken as decided by the plan but
Emil has not confirmed it in words; its row waits for him.

**The baseline of the checks**, taken at `d77938a` before any source change:

- Type-check: clean.
- 3D tests: 37 test files and 398 tests, all pass. There are 37 test files under `src/studio3d`, so none was skipped.
- Generated 3D content (`build.mjs --check`): exit 0.
- `content:check`: exit 1 with "violations: 22" (21 missing source traces, 1 label collision), the accepted baseline.

**One shared test fixture.** The code that lets a test load the 3D experiments from `public/` (a stand-in for
`fetch`, the list of every path asked for, and a fresh import of the loader) moved out of `lab3d.test.ts` into
`src/studio3d/__tests__/support/bundledFiles.ts`, as `useBundledFiles()` for `beforeEach` and
`releaseBundledFiles()` for `afterEach`. `lab3d.test.ts` now uses it, and so does the new fingerprint test. To show
nothing changed, the old and the new `lab3d.test.ts` were each run once with a temporary hook that wrote down, for
every test, the paths it fetched: all 24 tests fetched the same paths in both. The hook was removed.

**Fingerprints of the shipped experiments.** `src/studio3d/__tests__/goldenLabs.test.ts` loads each experiment in
`public/labs-3d/index.json` the way `#/3d/play/<labId>` does, with the setup page's default values. It turns what
the player receives (the compiled lab, the same lab with the parameters as their techniques wrote them, and each
step's part label) into JSON with object keys sorted and lists left in order, and takes its SHA-256. The part labels
are kept in a `Map`, which JSON would silently write as `{}`, so the test first turns it into a sorted list, and it
refuses any other value JSON would not write faithfully. `src/studio3d/__tests__/golden/labs.json` records:

| Experiment | Steps | Bench items |
|---|---|---|
| `intro-filtration-demo` | 33 | 15 |
| `hard-water-demo` | 59 | 21 |
| `paper-chromatography` | 81 | 13 |

Running the test with `UPDATE_GOLDEN=1` rewrites the record. Rewriting an existing entry needs Emil's yes, because
it means a shipped experiment changed; the test's comment says so. Adding the entry for a new experiment changes no
existing one.

**A second working copy.** Emil allowed two sessions at once, so a second worktree now exists at
`Lab_studio\tmp\lab-studio-3d-b`, detached at this branch's tip, with no branch of its own until a session picks a
stage there. Its packages are a link to this worktree's, and the type-check passes there.

## What the fingerprints cover, and what they do not

They cover everything the three experiments compile to with the default setup values: every step, action and
parameter, the starting bench, the rules, the composition record, and the part labels. So a change to any 3D content
file these experiments read, to the 2D originals they compose, to the compiler, or to the 3D loader's own steps
(filling in the setup values, the prepared depths and Rf values, the step text, the run order) shows up as a failure.

They do not cover:

- setup values other than the defaults;
- the setup page and the summary in `index.json` beyond what reaches the compiled lab;
- playing the experiment (the playthroughs in `lab3d.test.ts` do that) or anything in the 3D scene: models, camera,
  layout, look;
- techniques and practice versions opened on their own, except as parts of these three experiments;
- the order of keys inside objects, which is ignored on purpose.

## Checks

Run, at `159bdbe`:

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean. Also clean in the second worktree.
- `goldenLabs.test.ts` alone: 3 tests pass. It also failed as it should when one hash in the record was altered by
  hand, and passed again once the record was put back.
- `lab3d.test.ts` alone: 24 tests pass.
- Generated 3D content (`node scripts/practice3d/build.mjs --check`): exit 0.
- No 2D path changed: `git diff --stat d77938a -- src/player src/studio src/styles/app.css public/techniques
  public/labs` prints nothing.

Not run: the model validator (no model changed), a browser look (nothing visible changed), and the rest of the test
suite after the baseline run, as the stage's brief says.
