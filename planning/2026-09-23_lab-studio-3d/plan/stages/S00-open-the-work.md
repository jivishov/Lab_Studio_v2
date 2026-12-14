# S00 Open the work

- **Needs:** Emil's answers to B1 and B2 in `DECISIONS_FOR_EMIL.md`. Ask if they are empty.
- **Seat:** A.
- **Runs beside:** nothing. Everything else waits for this.
- **Stops for Emil:** only to get the answers.

## Why

Every later stage leans on three things that do not exist yet: Emil's decisions written where the repository keeps them, a true baseline of the checks, and a way to prove that the three shipped experiments still compile to exactly what they compile to today. This stage makes those and changes nothing else.

## Read first

- `DECISIONS_FOR_EMIL.md` in this folder.
- In the worktree: `planning/2026-09-23_lab-studio-3d/NEW_ACCOUNT_HANDOFF.md` (all of it; its rules still hold), and the last 60 lines of `DECISIONS.md` to see how a row is written.
- `src/studio3d/__tests__/lab3d.test.ts` lines 1 to 110: how the tests feed the loader from files on disk (the mocked fetch, the `read` helper, the default values).
- `src/studio3d/labs3d.ts`.

## Steps

1. **Decisions.** If any answer in block B of `DECISIONS_FOR_EMIL.md` is empty, ask Emil for all of block B in one message, each with the recommended answer first. In the same message ask him to confirm A2 in a word: its answer line says the plan took it as decided, not that he said it. Write his words on the answer lines. Add rows to the repository's `DECISIONS.md` for A1, for A2 once he has confirmed it, and for each B item he answered, quoting him exactly. That file uses Windows line endings; use `tools/crlf_edit.py` if your edit tool would change them. If he says no to A2, stop: the plan from S07 on rests on it.
2. **State of the branch.** Confirm the branch, the head commit, that the tree is clean, and how it stands against `origin`. Write the head commit as `Base commit` in your status file. If the tree is not clean, follow "Leftovers" in `WORKING_RULES.md`.
3. **Baseline.** Run each check in `WORKING_RULES.md` section 2 except the model validator and the browser look. Write the results to `reference/BASELINE.md` in this folder: the date, the commit, the type-check result, the number of 3D test files and tests and the name of any that fail, the build check's exit code, and the content check's violation count. Later stages compare against this file.
4. **One shared test fixture.** What lets tests load 3D experiments from `public/` is the `beforeEach` block near the top of `lab3d.test.ts` (lines 33 to 49 on 2026-11-09), and it is three things together: a stand-in for `fetch` that reads from `public/`, a `fetched` list of every path asked for (several tests read that list, near lines 151 to 153, 187 and 445), and a reset of the module cache followed by a fresh import of the loader. Move all three into `src/studio3d/__tests__/support/bundledFiles.ts` as one function a test file calls from its own `beforeEach`, which gives back the freshly imported loader and the `fetched` list, plus the matching clean-up for `afterEach`. Have `lab3d.test.ts` use it, so the next step and later stages use the same one. Behaviour must not change: every test in `lab3d.test.ts` that reads `fetched` must read the same paths as before.
5. **Fingerprints of the shipped experiments.** Add `src/studio3d/__tests__/goldenLabs.test.ts` and `src/studio3d/__tests__/golden/labs.json`. For each of the three shipped experiments, with the setup page's default values: call `loadLab3D`, turn `{ lab, authored, parts }` into JSON with object keys sorted (so a harmless change in key order does not count) and arrays left in order, and take its SHA-256. `parts` is a `Map`, and JSON writes any `Map` as an empty object, so first turn it into a list of its entries sorted by key; otherwise the part labels would silently be left out of the fingerprint. Check once that changing one part label changes the fingerprint. Store, per experiment: the fingerprint, the number of steps and the number of bench items. The test fails when a fingerprint differs. Running it with the environment variable `UPDATE_GOLDEN=1` rewrites the file; say so in a comment, and say that rewriting it needs Emil's yes because it means a shipped experiment changed.
6. **Second seat.** If Emil said yes to B7, create seat B as `WORKING_RULES.md` describes (the worktree, then the `node_modules` link through `cmd /c mklink`), run the type-check there once to prove the link works, and note in `reference/BASELINE.md` that it exists. If he said no or has not answered, skip this.
7. **Evidence note and commit.** Write `planning/2026-09-23_lab-studio-3d/evidence/C3D_S00_OPENING_EVIDENCE.md`: what was recorded, the baseline numbers, what the fingerprints cover and do not cover. Commit by explicit path.

## Files this stage owns

`planning/2026-09-23_lab-studio-3d/DECISIONS.md` (new rows only), `src/studio3d/__tests__/support/bundledFiles.ts`, `src/studio3d/__tests__/goldenLabs.test.ts`, `src/studio3d/__tests__/golden/labs.json`, the import lines and the `beforeEach` and `afterEach` blocks of `src/studio3d/__tests__/lab3d.test.ts` (nothing else in that file), the evidence note. In this plan folder: `reference/BASELINE.md` and the answer lines of `DECISIONS_FOR_EMIL.md`.

## Checks

- Type-check.
- `goldenLabs.test.ts` and `lab3d.test.ts`, each alone.
- The build check.
- The 2D-untouched diff.

## Done means

- Block B has Emil's answers, in his words, here and in `DECISIONS.md`.
- `reference/BASELINE.md` exists with real numbers.
- The fingerprint test passes and would fail if any shipped experiment compiled differently.
- No product behaviour changed.

## Do not

- Do not fix failing tests you find. Record them in the baseline. Emil's standing rule is that failures that do not affect the 3D work are left alone.
- Do not rewrite the fingerprints after this stage without Emil's yes.
