# Working rules

Read this at the start of every session. It has four parts: what you must never do, which checks you may run, how to work so another session can take over, and things that have bitten earlier sessions.

Where a rule quotes Emil or the branch's own handoff, the words are theirs and they win over anything in this plan.

## 0. In the cloud (since 2026-12-13)

Since 2026-12-13 the work runs in Claude Code cloud sessions, and this plan is in the repository at `planning/2026-09-23_lab-studio-3d/plan/` (`START_HERE.md`, "In the cloud, from 2026-12-13"). The rules below were written for Emil's laptop. Where they differ, this section wins:

- **Landing work.** Each session works on its own branch made from `claude/lab-studio-3d`, pushes it after every commit, and opens a pull request into `claude/lab-studio-3d` when the work is done and checked. Emil reviews and merges. Never commit to `claude/lab-studio-3d` or `main` directly, and never open a pull request into `main` (Emil, 2026-12-13: "PR per session").
- **Seats** (section 3, "The two seats") are the laptop's. In the cloud every session has its own clone. Merges into `claude/lab-studio-3d` are Emil's, through pull requests.
- **Taking over** (section 3) works through branches in the cloud. A session cut off by a usage limit leaves only what it pushed. The next session continues from that branch only when Emil names it; otherwise it starts from `claude/lab-studio-3d`.
- **Choosing work.** Emil names the item. Without one, take the first item of "Work a session may take without Emil" in `NEXT_SESSION.md` that is not marked DONE, and mark it DONE in your pull request. A session sees only merged work, so two unnamed sessions between merges would take the same item (`START_HERE.md`, "Landing work"). A scheduled session, which has nobody to ask, takes only from that list and writes any question for Emil in its pull request and in `NEXT_SESSION.md`.
- **Laptop paths** (`C:\Users\EmilJivishov\...`), the laptop's Python (`py -3.13`), Blender path and in-app browser pane apply on the laptop only. In the cloud: Node 24 is `/opt/node24/bin`, Python is `python3`, the plan's tools are under `planning/2026-09-23_lab-studio-3d/plan/tools/`, and Blender and a browser look are as `START_HERE.md` says.
- **Line endings** still matter. Run the `* -text` step of `START_HERE.md` in every new clone, and check `git diff --stat` after every edit.
- **The checks** in section 2 are unchanged, and so is the repository's validation policy in `AGENTS.md`.

## 1. Never

**Git**

- Never merge, fast-forward or push the 3D branch into `main`. `main` is the 2D product.
- On the laptop: commit locally, and push only when Emil asks. In the cloud: push your own branch and open a pull request into `claude/lab-studio-3d` (section 0).
- Stage explicit paths. Never use `git add -A`, `git add .` or `git add -u`.
- Never use a bare `git stash`. The stash is shared by every worktree and every session. To set work aside, make a commit marked work in progress.
- Never run `git clean -x`, a recursive `git reset --hard` or a whole-worktree checkout from `C:\Users\EmilJivishov\Projects`.
- Never change the branch that is checked out in `tmp\github-export\Lab_Studio_v2`. That folder is the main checkout that owns the 3D worktree. Leave it alone.
- End every commit message with the attribution line your own session gives you.

**Folders that are not yours**

- `C:\Users\EmilJivishov\Projects\Lab_studio` itself, except its git-ignored `tmp\` folder.
- `tmp\github-export`, `virtual_lab`, `AP_CHEM_LABS`.

**2D**

Emil, 2026-11-09: "3D is the main goal, and 2D never should be considered."

- Do not design for 2D, test in 2D, or keep anything working "for 2D's sake".
- Do not edit `src/player/**`, `src/studio/**` (the original Studio; Studio 3D imports from it), `src/styles/app.css`, `public/techniques/` or `public/labs/`. Not because 2D matters, but because nothing in this plan needs them and leaving them alone keeps every diff readable.
- 2D and 3D are one app and one type-check. A change that stops the app from type-checking or building stops 3D too, so the type-check must stay clean. That is the only sense in which shared code must keep working.
- When shared code (anything outside `src/studio3d`, `scripts/practice3d`, `public/techniques-3d`, `public/labs-3d`, `tools/blender`) has to change, add to it. Do not rewrite it. And check `DECISIONS_FOR_EMIL.md` first: shared-code changes need Emil's yes, and that file lists which ones he has given.

**Local-only files**

- `planning/2026-09-23_lab-studio-3d/FABLE_EVALUATION_PROMPT.md` and `planning/2026-09-23_lab-studio-3d/proposals/COMPOSABLE_3D_EVALUATION.md` are kept out of git on purpose. Never commit, push, force-add, copy or publish them. Do not quote them in anything you commit.
- Until 2026-12-13 this plan folder was local too. That day Emil had its working documents moved into the repository ("Working docs"); its raw test output and screenshots stay on the laptop.
- A new file you put in the repository's `planning` folder is not ignored. Only those two exact paths are. Check with `git check-ignore -v <path>` if unsure.

**Interface**

- Never edit `IMPLEMENTATION_PLAN.md` or `UI_UX_HANDOFF.md`. Where this plan and `UI_UX_HANDOFF.md` disagree about how something looks or behaves, the handoff's guardrails (G-1 to G-13) win, and you tell Emil about the conflict.
- Tablet, laptop and larger screens only. No phone layouts. No sound.
- Emil's screen is 1536 by 864 CSS pixels (about 1536 by 726 inside a browser). Check that things fit there.

**Content and science**

- Every 3D file that ships today must stay byte for byte the same unless Emil has approved a change to it. `npm run practice3d:check` is the proof. This is the main safety net of the whole plan.
- Do not invent chemistry. A number a student will see (a mass, a volume, a colour, a formula) comes from the existing content, from a named textbook value, or from Emil.

## 2. Checks

The repository's standing policy is source review plus basic static checks, and "Never run detailed tests, full test suites, end-to-end or browser matrices, exhaustive runtime checks, performance tests, or similarly broad validation unless the user explicitly requests them". On this branch Emil authorised the 3D tests and the content check on 2026-10-05, and build prompts since then name their checks. This plan follows that practice: each stage brief names its checks. Run those and no others. `DECISIONS_FOR_EMIL.md` records whether Emil has confirmed this for the plan; if its answer line is still empty, ask him before running anything beyond the type-check.

Run everything from the worktree folder.

- **Types:** `npx tsc -p tsconfig.app.json --noEmit`. Must be clean.
- **3D tests:** `npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`. A file can fail to start when the machine is busy. Re-run that file alone before believing a failure. Never run the whole suite.
- **One test file:** `npx vitest run --config vite.config.ts <path>`.
- **Generated 3D content:** `npm run practice3d:check` (added by S01, commit `c5f3b12`, 2026-11-09; it runs `scripts/practice3d/build.mjs --check` through the TypeScript loader, so the build may import product code). Exit 0 means every generated file matches what is on disk. It prints two Node "ExperimentalWarning" lines; they are not failures. Never run `npm run practice3d:build` as a check: that one writes files.
- **Capability manifest:** `npm run capabilities:check`. Must exit 0. When a catalogue change alters `public/capabilities/v2/manifest.json`, regenerate it with `npm run capabilities:generate` in the same change (fidelity review of S00–S20, H1, 2026-11-27).
- **Content check:** `npm run content:check`. It exits 1 with "violations: 22". That is the accepted baseline as last recorded, on an older commit; stage S00 runs it and writes the real figure in `reference/BASELINE.md`, and that file wins. Only a number different from the baseline is news.
- **Models:** `py -3.13 tools/blender/validate_equipment3d.py --pack <n>`, only when models or their registry change. `<n>` is the number of the pack the changed models belong to (a whole number; the packs are defined in `tools/blender/inventory_pack.ts`, and the validator takes pack 1 if you give none).
- **2D untouched:** `git diff --stat <base> -- src/player src/studio src/styles/app.css public/techniques public/labs` must print nothing. `<base>` is the commit your stage started from.
- **A browser look:** only where the brief says so, one look per change, one session at a time. Start the server with `npx vite --host 127.0.0.1 --port 5182 --strictPort`. If the port is busy, another session is looking; wait. The flag `VITE_STUDIO_3D_V1=true` must be set. Routes: `#/3d/studio`, `#/3d/technique/<id>`, `#/3d/play/<labId>`.
- **Never:** performance measurements, full playthrough matrices, publishing, webcam runs. Those gates are closed until Emil opens them.

Python on this computer is `py -3.13`. Bare `python` is an older version.

Node is 23.3. A script that imports TypeScript from `src/` needs: `node --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs <script>`.

## 3. Working so that another session can take over

A session can stop at any moment when its account reaches a five-hour or weekly limit. It gets no warning. The next session, possibly on the other account, must be able to carry on from the files alone.

### The status file is the truth

Each stage has `status/Sxx.md`. Its first lines are fixed fields:

```
# S02 Automatic player
State: in progress
Owner: work, started 2026-11-10 09:15
Updated: 2026-11-10 10:42
Seat: A  C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d  branch claude/lab-studio-3d
Base commit: d77938a
Last commit: 3f2a91c  Move the lab player into src/studio3d/check
Next step: Step 4 of the brief: replace the copy in pack3Practice.test.ts
In flight: nothing
Waiting on: nothing
```

- `State` is one of: `not started`, `in progress`, `ready to merge`, `waiting for Emil`, `blocked`, `done`.
- Update the file after every commit. It takes one edit.
- Before a step that will take more than a few minutes, or that leaves files half-changed, write under `In flight` what you are doing and what the next session should do if it finds the step unfinished. Clear it when the step is committed.
- Below the fields are three sections: `## Done so far` (short list, newest last), `## Questions for Emil`, and `## Log` (one dated line per event, never rewritten).
- Only the session that holds a stage writes its status file. Two sessions never write the same file, so there is nothing to collide on. That is why the board is one file per stage.
- `BOARD.md` is made from the status files by `tools/board.mjs`. Run it when you start, and again after you change your stage's `State`. Never edit `BOARD.md`.
- A stage that repeats (S19, one pack at a time) has one status file per pack, made with `node tools/new-status.mjs S19-<pack> "<title>"`. The script never overwrites a file.

### Commits

- Commit after each step that type-checks. Small commits. No step should leave more than about half an hour of work uncommitted.
- Start the message with the stage: `[S02] Move the lab player into src/studio3d/check`.
- A commit that is not yet finished work is fine if the type-check passes; say so: `[S02 wip] ...`.
- The tracked planning files and several source files use Windows line endings and git stores them as they are. Do not let an editor change them. See "Line endings" below.

### Taking over

You may take over a stage that is marked in progress when either:

- Emil tells you to ("continue S05"), or
- its status file has not been updated for two hours and no file in its seat has been modified for two hours. Check with `git status --short` and by looking at the newest modification times of the changed files.

Then:

1. Read the status file and the brief.
2. Compare `Last commit` with `git log --oneline -5`. If the log is ahead, the last session committed and was cut off before writing it down. Read those commits (`git show --stat <hash>`) and bring the status file up to date.
3. Deal with leftovers (next section).
4. Run the type-check, and the stage's quickest check, to confirm you are starting from a working state.
5. Change `Owner` to yourself, add a log line "taken over from <previous owner>", and continue from `Next step`.

**If you were the one cut off.** A paused session can wake up hours later still believing it holds its stage. Before your first action after any pause, read your status file again. If `Owner` names someone else, the stage is theirs now: do not edit, do not commit, do not "just finish the step". Save any uncommitted work of yours as a patch in `handoff/` (the command is under "Leftovers"), restore those paths so the seat is as the new owner left it, write one line in the log of the status file saying where the patch is, and take another stage. This is the one case where a session writes a line in a status file it does not hold.

### Leftovers

Uncommitted changes you did not make:

- If `In flight` explains them, finish that step or undo it as the note says.
- If nothing explains them, save them first: `git diff > "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan\handoff\Sxx-<date>-leftover.patch"` and copy any new untracked files into the same folder. Then read the patch. If it is clearly the next step of the brief, keep it and continue. If you cannot tell, restore only those paths (`git restore <explicit paths>`), note it in the log, and continue from the last commit. Nothing is lost, because the patch is saved.
- Changes that belong to another stage or to another session's seat are not yours. Do not touch them. Write a question in your status file.

### The two seats

- **Seat A** is the main 3D worktree, `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`, always on branch `claude/lab-studio-3d`. Work here commits straight to that branch. This is the main line.
- **Seat B** is a second worktree, `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-b`, on one branch per stage, named `claude/c3d-Sxx`. Create it once (stage S00 does this if Emil wants two sessions at a time):

  *Note added 2026-11-09 by S00:* seat B now exists. S00 made it detached (`git worktree add --detach`) at the main line's tip, because no stage had been chosen for it, so it has no `claude/c3d-Sxx` branch yet. The first session in seat B starts with `git switch -c claude/c3d-Sxx claude/lab-studio-3d`, naming its own stage. Its `node_modules` link and `.env.development.local` are already in place (`reference/BASELINE.md`, "Seat B"). The command below is kept for the record.

  ```
  git -C "C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d" worktree add "C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d-b" -b claude/c3d-Sxx claude/lab-studio-3d
  ```

  It has no installed packages. Link the main seat's instead of installing, so both seats use exactly the same versions (the repository does not pin them). `mklink` is a command of the old Windows command prompt, not of PowerShell or Git Bash, so run it through `cmd`:

  ```
  cmd /c mklink /J "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-b\node_modules" "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d\node_modules"
  ```

  The link is not a copy: never delete `node_modules` in seat B with a recursive delete, which could empty seat A's; remove the link itself with `cmd /c rmdir "<seat B>\node_modules"`. For the next stage in seat B: `git switch -c claude/c3d-Syy claude/lab-studio-3d` after the previous branch has been merged.

- A stage in seat B, when finished, first merges the main line into itself (`git merge claude/lab-studio-3d`), fixes any conflict on its own side, runs its checks again, and sets `State: ready to merge`.
- The merge into the main line happens in seat A, by the session working in seat A at its next commit point, or by the next session that starts when seat A is free: `git merge --no-ff claude/c3d-Sxx`, then the type-check and the 3D tests, then set that stage to `done`. Never merge into seat A underneath a session that is in the middle of a step there.
- The dev server and browser looks are one at a time across both seats. The port is the lock.
- If you are the only session, use seat A for everything.

### Asking Emil

- Ask only where a brief says "stops for Emil", where a rule here says to ask, or where you have found that the plan is wrong. Otherwise decide, write down what you decided and why in the log, and continue.
- Ask in the conversation, with your recommended answer first, marked "(Recommended)". Also write the question in your status file under `## Questions for Emil` and set `Waiting on`, so the other account's session sees it.
- When Emil decides something, record it as a row in the repository's `planning/2026-09-23_lab-studio-3d/DECISIONS.md`, quoting his words exactly, and note it in `DECISIONS_FOR_EMIL.md` here.
- While waiting, carry on with any step that does not depend on the answer.

### When you find the plan is wrong

The plan was written from reading the code, not from building. It will be wrong somewhere. When a brief's assumption turns out false: stop that step, write what you found in the status file, fix the brief itself (add a dated note at its top saying what changed and why; do not silently rewrite), and continue. If the finding changes other stages, add the same kind of note to `PLAN.md`. Tell Emil in your closing message.

### Evidence notes

The branch's convention is one note per build that says what was built, what was checked and what was not. Each stage ends with one: `planning/2026-09-23_lab-studio-3d/evidence/C3D_Sxx_<NAME>_EVIDENCE.md` in the repository, committed with the stage. Keep it short and plain. Do not quote the two local-only files in it.

## 4. Things that have bitten earlier sessions

**Line endings.** Git stores bytes as they are here (`* -text`), and the two kinds of ending are mixed file by file with no pattern you can rely on. Files with Windows line endings include `DECISIONS.md`, `UI_UX_HANDOFF.md`, `src/studio3d/bench/BenchEngine.ts`, `BenchView.tsx`, `player/Player3D.tsx`, `usePlayer3D.ts`, `stepRules.ts`, `Technique3DRoute.tsx`, `Studio3DApp.tsx`, `styles/studio3d.css`, `equipment3d/viewerMaterials.json`, `equipment3d/readiness.ts`, `copy/slotLabels.ts`, the tests `adapters.test.ts` and `slotLabels.test.ts`, the evidence note `M2_EVIDENCE.md` and several `tools/blender/` modules. Most files under `bench/look`, `bench/camera`, `bench/input`, `hand` and `adapters`, most evidence notes and `SESSION_HANDOFF.md` use Unix endings. This list is not complete. Before editing any file, check which it has (`git ls-files --eol -- <path>`), and check `git diff --stat` afterwards: a one-line change must show as one line. If your edit tool would change the endings, use the helper in this plan folder: `py -3.13 "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan\tools\crlf_edit.py" "<file>" "<edits.json>"` (in the cloud: `python3 planning/2026-09-23_lab-studio-3d/plan/tools/crlf_edit.py "<file>" "<edits.json>"`), where the JSON is a list of `[old, new]` pairs. Do not use it on `src/App.tsx` or `src/player/ProcessSidebar.tsx`, which mix both.

**The edit tools may refuse files in the worktree.** If Edit or Write is refused there, make the change through a script run from the shell.

**Shell.** In the Bash tool, quoted heredocs break. Write a script to a file, then run it. `cd` in the Bash tool moves the session's working folder; use absolute paths and `git -C`.

**Running a headless browser.** Playwright is in the main seat's `node_modules` (checked 2026-11-09), so a script run from the worktree can import it. If the import fails in your seat, fall back to `NODE_PATH=C:/Users/EmilJivishov/Projects/Lab_studio/node_modules`. Headless looks run under software rendering, one at a time. Never read frame times from them. The in-app browser pane's screenshots time out and animation frames never fire there; use it for reading the page, not for judging 3D.

**The runtime.**

- Every physical action needs an atom in `src/domain/atomRegistry.json`.
- The two registry files (`src/domain/atomRegistry.json` and `src/domain/equipmentRoleRegistry.json`) are generated; edit `src/domain/registry-src` and run `npm run registries:build` (since S16, 2026-11-20; its README says which file an entry goes in). `npm run registries:check` exits 1 when they disagree.
- Do not add a sentence to the atom registry's `extensionScope` paragraph (`src/domain/registry-src/order.json`) for a new atom. Say why the atom exists in its own `sourceExamples` and in the stage's evidence note (S16 question 2, decided 2026-11-27 under Emil's "Go with your recommendations and ask if only you can't decide confidently.").
- A `legacyActionEffects` entry in a technique must equal the effect the runtime derives for that action, or validation fails.
- A step that should finish only when an answer is accepted must be validated by a recorded measurement or a notebook tag, not by action evidence.
- The reducer answers any second attempt at a completed step before any handler runs. A test that repeats a completed step sees a notice, not the handler.
- `{{config.x}}` in an action's parameters is replaced only when it is the whole string. In step titles and descriptions the 3D loader fills it anywhere in the text.
- A technique that uses `{{config.x}}` without declaring the slot cannot be placed in an experiment.
- Solids and liquids are transferred by different helpers with different rounding. Do not reuse the liquid one for solids.

**React.** React 19's `useRef` needs an initial value. React Flow's controlled nodes must keep `dimensions` changes and pass `measured` back, or nodes jump.

**Tests.** The default test pool can crash workers and skip files, which makes numbers look better than they are. If counts look odd, add `--pool=forks`. A vendored old copy of the source exists under a `hand_warmer/.../phase7-work/` folder in the wider repository; never grep or test recursively from above `src`.

**Blender.** `C:/Program Files/Blender Foundation/Blender 5.2/blender.exe`. One Python module per piece of equipment in `tools/blender/equipment/`, on the shared library `tools/blender/labeq/`. The model registry `src/studio3d/equipment3d/registry.json` is generated by `pack_models.py`; never edit it by hand.

**Writing.** Emil called a jargon-heavy write-up "gibberish". In anything he will read (closing messages, evidence notes, questions) say what happened in ordinary words. Prose before tables. He treats duplicated code as a defect: when you find two copies of something, make it one as part of the work.
