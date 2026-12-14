# Baseline of the checks

Recorded by stage S00 on 2026-11-09, at about 21:40 (Central time), in seat A
(`C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`, branch `claude/lab-studio-3d`).

Commit: `d77938a` "Let items move 300 mm farther left on the 3D bench", clean, level with `origin/claude/lab-studio-3d`.
The checks were run there before any S00 change to source (S00's first commit, `3546daa`, adds rows to `DECISIONS.md` only).

Node 23.3.0, TypeScript 7.0.2 (`npx tsc`).

Later stages compare their own runs with these numbers. Only a difference is news.

## Results

**Type-check** (`npx tsc -p tsconfig.app.json --noEmit`): clean, exit 0, about 4 s.

**3D tests** (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`): 37 test files, 398 tests, all pass, none
failed, none skipped. There are 37 test files under `src/studio3d`, so no file was dropped by a crashed worker. It took
about 80 s with the default pool. (The last recorded figure, at `8c9cc20` on 2026-10-16, was 36 files and 392 tests.)

**Generated 3D content** (`node scripts/practice3d/build.mjs --check`): exit 0, prints nothing. It takes well under a
second. It compares every file the build writes (`public/techniques-3d/*.json`, `twins.json`, `index.json`,
`public/labs-3d/*.json`, `public/labs-3d/index.json`) with what is on disk. It does not notice an extra file that the
build does not write.

**Content check** (`npm run content:check`): exit 1 with `violations: 22`, the accepted baseline:

- `action/source-trace-missing`: 21
- `alias/label-collision`: 1

It also printed `self-fixtures: 113/113 passed`, `registries: 245 atoms, 86 roles, 97 visual states, 9 composites,
126 assets, 5 image aliases, 933 source traces` and `baseline: 22 new, 0 changed fingerprint, 478 resolved`. About 7 s.

**Not run here:** the model validator (no model changed) and a browser look (nothing visible changed), as the brief says.

## Seat B

Created by S00 on 2026-11-09 (Emil said yes to two sessions, B7):
`C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-b`.

- It is a worktree of the same repository, made with `git worktree add --detach` at `claude/lab-studio-3d`'s tip
  (`159bdbe`). It has no branch of its own yet, on purpose: no stage had been chosen for it. The first session there
  starts its stage with `git switch -c claude/c3d-Sxx claude/lab-studio-3d` (after checking that the main line has
  not moved under it; if it has, that command still starts from the main line's newest commit).
- Its `node_modules` is a junction to seat A's (`cmd /c mklink /J`). Remove it only with
  `cmd /c rmdir "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-b\node_modules"`, never with a
  recursive delete.
- `.env.development.local` (the one line `VITE_STUDIO_3D_V1=true`) was copied from seat A, so a dev server started
  there shows 3D. Both are git-ignored, so the seat's `git status` is clean.
- The type-check passes there (`npx tsc -p tsconfig.app.json --noEmit`, exit 0), which proves the linked packages
  work.

## Fingerprints of the shipped experiments

Stage S00 adds `src/studio3d/__tests__/goldenLabs.test.ts` and its record `src/studio3d/__tests__/golden/labs.json`.
The numbers are in the evidence note `planning/2026-09-23_lab-studio-3d/evidence/C3D_S00_OPENING_EVIDENCE.md` and
in the record itself.
