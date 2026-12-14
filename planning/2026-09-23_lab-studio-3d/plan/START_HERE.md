# Lab Studio composable 3D: start here

Written 2026-11-09 by Claude Fable 5.2 for Claude Opus 5.5 sessions.

**Since 2026-11-26 every stage is done. Start with `NEXT_SESSION.md` for what is left. Since 2026-12-14 the next
work is `GROWTH_PLAN.md`: more experiments, parts and atoms, built by several cloud sessions at once.**

This folder is the whole plan. Do not rely on memory, on an earlier conversation, or on another session's scratchpad. If something is not written here or in the repository, assume nobody knows it.

Folder: `planning/2026-09-23_lab-studio-3d/plan/` in the repository `jivishov/Lab_Studio_v2`, on branch `claude/lab-studio-3d`.

## In the cloud, from 2026-12-13

Until 2026-12-13 this folder lived only on Emil's laptop, outside git (`C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan`), and every session ran there. That day Emil moved the work to Claude Code cloud sessions on another account, so that it no longer depends on the laptop. He chose to move the plan's working documents into the repository ("Working docs") and to have each cloud session open a pull request ("PR per session"). The copy here is now the plan; the laptop copy is no longer kept up to date.

Older text in this folder still names laptop paths, the two "seats" and the laptop's tools. Where it does, this section and section 0 of `WORKING_RULES.md` say what to do instead.

**Left on the laptop**, not in the repository: the raw output of the 2026-11-28 test triage and of the 2026-11-30 verification (logs, JSON results; the evidence notes in `../evidence/` summarise them, and the verification's screenshots are in `../evidence/renders/`), the spot-check screenshots of 2026-12-13, and the two local-only planning files named in `WORKING_RULES.md`. A path here that starts `reference/test-triage-2026-11-28/`, `reference/verification-2026-11-30/` or `reference/spot-check-2026-12-13/` exists only on the laptop.

### Starting a cloud session

1. At claude.ai/code, choose the repository `jivishov/Lab_Studio_v2`, and set the branch control next to it to `claude/lab-studio-3d`. Never start from `main`: it is the 2D product.
2. In the cloud environment's settings, add the variable `VITE_STUDIO_3D_V1=true`. The default network setting ("Limited", with package managers allowed) reaches npm and GitHub. Model work also needs Blender (below).
3. Run these first, from the repository folder:

   ```
   export PATH=/opt/node24/bin:$PATH
   mkdir -p "$(git rev-parse --git-path info)"
   echo "* -text" >> "$(git rev-parse --git-path info/attributes)"
   printf 'VITE_STUDIO_3D_V1=true\n' > .env.development.local
   npm install
   npx tsc -p tsconfig.app.json --noEmit
   npm run practice3d:check
   ```

   - The cloud's default Node is 22, and Node 24 is installed at `/opt/node24`. Use 24 for everything: the 3D tests have only ever been run on Node 24 (24.18.0), and the laptop's default Node, 23.3, cannot start them (jsdom 31 needs zstd support). Put `/opt/node24/bin` first on `PATH` in every shell command, since the shell does not keep it from one command to the next.
   - `* -text` makes git keep every file's line endings byte for byte, as on the laptop, whose checkout has the same line in its local git settings (`.git/info/attributes`). The repository's own `.gitattributes` says `* text=auto eol=lf`, but files with Windows line endings are committed throughout (see "Line endings" in `WORKING_RULES.md`).
   - `.env.development.local` is ignored by git, so every new clone needs it for the dev server. Vite also takes the variable from the environment settings of step 2.
   - The repository has no lockfile and asks for `latest` of most packages, so `npm install` may get newer major versions than the laptop has. If something breaks, compare with `reference/LAPTOP_PACKAGES_2026-12-13.txt`.
   - As far as the records show, the code has only been built and checked on Windows; the repository has no CI. Linux file names are case-sensitive, and paths use `/`. The first cloud session confirms that the type-check and the content check pass, before it changes anything, and writes the result, with the Node and npm versions, in `NEXT_SESSION.md`.

### Landing work

- Work on a branch of your own, made from `claude/lab-studio-3d`. If `git branch --show-current` prints `claude/lab-studio-3d` itself, make one before your first commit: `git switch -c claude/c3d-<short-name>`. Never commit to `claude/lab-studio-3d` or `main` directly. Commit as `WORKING_RULES.md` says.
- *Note, 2026-12-14, from the first cloud session:* the cloud may give a session a branch of its own name and allow it to push only there (that session had `claude/charming-goldberg-z0j7tc`). Use that name instead of `claude/c3d-<short-name>`. That branch had been made from `main`. If yours was too, check `git merge-base --is-ancestor HEAD origin/claude/lab-studio-3d` (after `git fetch origin claude/lab-studio-3d`). If that succeeds and the branch has no commits of its own, `git merge --ff-only origin/claude/lab-studio-3d` makes it the 3D branch. Otherwise stop and ask Emil.
- Push your branch after every commit. A session can be cut off by a usage limit without warning, and work that is only in its clone is lost with it.
- When a piece of work is done and checked, open a pull request from your branch into `claude/lab-studio-3d`, never into `main`. If the pull request button offers only `main` as the base, change the base to `claude/lab-studio-3d` on GitHub before anything is merged, or give Emil the branch name and let him open it. Emil reviews and merges.
- Put the record in the same pull request as the work: the status file or `NEXT_SESSION.md`, and a `DECISIONS.md` row for anything Emil decided.
- Each cloud session has its own clone and branch, so the two seats of `WORKING_RULES.md` do not apply. Emil names the item for each session. A session started without one takes the first item of the list "Work a session may take without Emil" in `NEXT_SESSION.md`, under "Where things stand", and names it in its pull request's title. Most other open items are parked or wait on Emil's decision. Two sessions must not take the same item. A session sees only what is merged into `claude/lab-studio-3d`, so a session started before the previous one's pull request is merged would take the same item: until that merge, start the next session with a named item.
- A scheduled cloud task can start sessions with the same prompt. Such a session has nobody to ask: it takes only work from that list, and where it needs Emil's answer it stops, writes the question in its pull request and in `NEXT_SESSION.md`, and opens the pull request with the work it has.

### Tools in the cloud

- **Python** is `python3` where this plan says `py -3.13` (the laptop has 3.13; check the cloud's with `python3 --version`). The cloud's is 3.13.18, and it runs the Blender scripts (2026-12-14, below).
- **Blender** 5.2 or later is needed only for model work (`tools/blender/`). It is not in the cloud image, and Ubuntu's own package is too old. Add `download.blender.org` to the environment's allowed domains and install the Linux build of Blender 5.2 from there. Not tried, and not needed: see the next item.
- **Blender in the cloud** (2026-12-14, S21-prep-blender): the Blender program is not needed. Blender's Python module from PyPI runs the model scripts: `python3 -m venv <scratch>/bpyenv && <scratch>/bpyenv/bin/pip install "bpy==5.2.2"`, then `<scratch>/bpyenv/bin/python tools/blender/build_equipment3d.py -- --only <id>` in place of `blender -b --factory-startup -P ...`. `pack_models.py` needs gltfpack at `node_modules/gltfpack/cli.js` (`npm i gltfpack`), and `validate_equipment3d.py` runs with plain `python3`. Two unchanged models rebuilt this way had the same geometry as the committed ones, and pack 1 validated. Expect a rebuilt GLB's bytes to differ even with no change (Blender exports triangles in a varying order), and expect a `sourceHash` change for most models (70 of 75 are older than the generator). Keep the venv (about 1 GB) out of the repository and delete it after. Exact commands, timings and caveats: `../evidence/C3D_S21_PREP_BLENDER_EVIDENCE.md`.
- **A browser look:** Chrome is at `/usr/bin/google-chrome` (also in `CHROME_PATH`), and Playwright can use it through `executablePath`. A cloud machine probably has no graphics card, so expect the 3D bench to draw in software, slowly: judge text and layout there, never speed. Not yet tried. A browser look still needs the brief's or Emil's word (`WORKING_RULES.md`, section 2). The desktop app's browser pane and the webcam do not exist in the cloud.

## The goal, in Emil's words

> "I want to build atomic techniques/actions which later can be recombined in a process flow diagram (2D canvas, nodes, etc) to build any other high school level (or higher) 3D experiment and the studio will compile it into the interactive experiment. The idea is that a teacher builds a process flow diagram of an experiment, let's the studio compile it into executable interactive 3D experiment which can be shared with students to interact with."

And on 2026-11-09:

> "3D is the main goal, and 2D never should be considered."

So: a teacher draws an experiment as a flow of parts, presses Compile, gets a 3D experiment students can play, and shares it. The 2D player is not a goal, not a test target and not a design constraint.

## Where the product stands today

Three 3D experiments ship and play. Each was written by hand as a script, by a developer. The Studio's flow canvas cannot yet produce one: it never calls the compiler, and the parts it could offer were each written for one experiment, with one piece of equipment per job and fixed wording.

`PLAN.md` explains what has to change and in what order. `reference/REVIEW_AND_PROPOSAL.md` is the review that the plan comes from.

## What is in this folder

- `START_HERE.md`: this file. Read it at the start of every session.
- `WORKING_RULES.md`: the rules for the repository, the checks you may run, and how to hand work over. Read it at the start of every session.
- `PLAN.md`: the target design, the stages, their order, and which can run side by side.
- `GROWTH_PLAN.md`: since 2026-12-14, the plan for growing the product: its waves, its packages and how several cloud sessions work at once.
- `DECISIONS_FOR_EMIL.md`: what Emil has decided, what still needs his yes, and my recommendation for each.
- `stages/`: one brief per stage. A brief says why the stage exists, what to read first, what to build, which checks to run and what "done" means.
- `status/`: one status file per stage. This is the live record. Keep yours current as you work.
- `BOARD.md`: all the status files in one view. It is generated: run `node tools/board.mjs` to refresh it. Never edit it by hand.
- `reference/CODE_MAP.md`: where things are in the code, with facts I checked.
- `reference/REVIEW_AND_PROPOSAL.md`: the review and proposal behind the plan.
- `tools/`: small helper scripts. `tools/README.md` lists each one and how to run it.
- `handoff/`: on the laptop only, a place to save a patch of unexplained leftover changes before you touch them. A cloud session starts from a fresh clone and has no leftovers.
- `reference/LAPTOP_PACKAGES_2026-12-13.txt`: the package versions installed on the laptop when the work moved to the cloud.

## The code

- Worktree on the laptop: `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`. In the cloud, the session's own clone.
- Branch: `claude/lab-studio-3d`. On 2026-11-09 it was at `d77938a`, clean, and level with `origin/claude/lab-studio-3d`.
- Remote: `https://github.com/jivishov/Lab_Studio_v2.git`
- The branch's own planning folder: `planning/2026-09-23_lab-studio-3d/` inside the worktree. `NEW_ACCOUNT_HANDOFF.md` there is the earlier handoff and its rules still hold. `DECISIONS.md` is the record of Emil's decisions. `UI_UX_HANDOFF.md` governs the interface.

`Lab_studio` is one folder name. The underscore is part of the name. Never use `Lab\_studio`.

## What to do at the start of every session

1. Read this file and `WORKING_RULES.md`.
2. Run `node planning/2026-09-23_lab-studio-3d/plan/tools/board.mjs` from the repository folder and read what it prints. Since every stage is done, `NEXT_SESSION.md` is where the open work is.
3. Choose your stage. If Emil named one, take it. If he said "continue", take the stage marked in progress whose owner has stopped (see "Taking over" in `WORKING_RULES.md`). Otherwise take the one the board names under "Take this next": the first stage in `PLAN.md`'s order whose needs are all done and which nobody holds. If the board says that stage first needs an answer from Emil, ask him before anything else; if the board shows his answer beside the stage, read the answer, because it may be a "no". If another session is working, use the other seat and a stage whose brief says it can run beside theirs.
4. Read that stage's brief in `stages/` and its status file in `status/` from top to bottom. Then read the files the brief lists under "Read first".
5. Look at the seat you will work in: `git status --short`, `git log --oneline -5` and the branch name, in the worktree the status file names. Compare with the status file's "Last commit". If they differ, or there are changes nobody explains, follow "Leftovers" in `WORKING_RULES.md` before doing anything else.
6. Claim the stage: set `State`, `Owner` and `Updated` in the status file and add one line to its log.
7. Work in small steps. After every commit, update `Last commit`, `Next step` and `Updated`. Before any long or risky step, write what you are about to do under `In flight`. A session can be cut off at any moment by a usage limit, with no chance to tidy up, so the status file must always be true.
8. When the stage is done: run the checks the brief names, write the evidence note the brief asks for, set `State: done`, refresh the board, and tell Emil plainly what was built, what was checked and what was not.

**If you are a session that was paused and has come back** (your limit reset, or Emil typed "continue" in an old conversation): do not trust what you remember. Read your stage's status file again before touching anything. If `Owner` is no longer you, another session took the stage over while you were away. Stop. Do not commit. If you have uncommitted work that the new owner might want, save it as a patch in `handoff/` (see "Leftovers" in `WORKING_RULES.md`), tell Emil, and take a different stage.

## The prompt Emil pastes to start a cloud session

Change the line marked with an arrow, then paste into a new cloud session started on `claude/lab-studio-3d` (see "Starting a cloud session" above).

```
You are continuing the Lab Studio composable 3D build on branch claude/lab-studio-3d. Everything you need is in the repository. Do not rely on memory or on earlier conversations.

Read planning/2026-09-23_lab-studio-3d/plan/START_HERE.md and follow it exactly.

Item: the first of "Work a session may take without Emil" in NEXT_SESSION.md   <- or name one, e.g. "item 8, the S11 frictions"

Keep the plan's records current and push your own branch after every commit, because this session may be cut off without warning. When the work is done and checked, open a pull request into claude/lab-studio-3d, never main. Stop and ask me only where a stage brief or WORKING_RULES.md says to.
```

## The prompt Emil pasted to start a session on the laptop (until 2026-12-13)

Kept for the record. Change the two lines marked with arrows, then paste into a new Claude Opus session opened on the folder `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d` (seat A). When a first session is already working there, open the second one on `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-b` (seat B) instead; that folder exists once stage S00 has created it.

```
You are continuing the Lab Studio composable 3D build. Everything you need is on disk. Do not rely on memory or on earlier conversations.

Read C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan\START_HERE.md and follow it exactly.

Session label: work            <- "work" or "personal"
Stage: take the next free one  <- or "continue S05", or "S02"

Keep your stage's status file current as you go, because this session may be cut off without warning. Stop and ask me only where the stage brief or WORKING_RULES.md says to.
```

If the session cannot read or write the plan folder, add the folder to the session (in the desktop app: add a folder to the session; in a terminal: `/add-dir`).

## Two sessions at once

Two sessions may work at the same time, one per seat. `WORKING_RULES.md` describes the two seats and how the second seat's work is merged. `PLAN.md` says which stages can run side by side. Never put two sessions in the same seat.

## If the two accounts are on different computers

Settled on 2026-12-13: the plan is in the repository and the work runs in the cloud (see "In the cloud, from 2026-12-13" above). Work not yet in a pull request does not travel by itself, so push your branch before you stop.
