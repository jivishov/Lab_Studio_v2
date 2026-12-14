# Tools

All of these can be run from any folder. In the cloud (since 2026-12-13), `<plan>` is `planning/2026-09-23_lab-studio-3d/plan` in the repository, `<worktree>` is the repository folder, and `py -3.13` is `python3`. On the laptop, `<plan>` was `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan` and `<worktree>` the seat you were working in, for example `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`.

**`board.mjs`** shows where every stage stands and which one to take next. It reads the briefs, the status files, the needs list and the order in `PLAN.md`, and Emil's answers, prints the board and writes `BOARD.md`. It changes nothing else.

It also checks the plan against itself. If a brief's "Needs" line disagrees with the list in `PLAN.md`, if a need names a stage or an answer that does not exist, or if the order in `PLAN.md` puts a stage before something it needs, the board ends with a section called "Problems with the plan folder itself". Fix those before starting a stage. And where a stage relied on one of Emil's answers, the board prints the answer's words beside it, because a filled-in answer is not always a yes.

```
node "<plan>\tools\board.mjs"
```

**`new-status.mjs`** creates status files and never overwrites one. With no arguments it makes one for every brief that lacks it. With a name and a title it makes the status file for one pack of a stage that repeats (S19).

```
node "<plan>\tools\new-status.mjs"
node "<plan>\tools\new-status.mjs" S19-weighing "Weighing and making solutions"
```

**`crlf_edit.py`** edits a file without changing its line endings. Use it when your edit tool would turn a file with Windows line endings into one with Unix endings, or is refused. The edits file is a JSON list of `[old, new]` pairs; each `old` must occur exactly once.

```
py -3.13 "<plan>\tools\crlf_edit.py" "<file>" "<edits.json>"
```

**`hardcoded-ids.mjs`** counts the places where code names a piece of equipment directly. Read-only. With no folder it looks at `src/studio3d`.

```
node "<plan>\tools\hardcoded-ids.mjs" "<worktree>"
node "<plan>\tools\hardcoded-ids.mjs" "<worktree>" src/runtime
```

**`scan3.mjs`** and **`scan4.mjs`** are the counting scripts behind the "Measured facts" in `reference/CODE_MAP.md`: how often an experiment uses a different kind of equipment from the technique's own, how many jobs allow more than one kind, and similar. Read-only. Run them again after the catalogue changes if you need fresh numbers.

```
node "<plan>\tools\scan3.mjs" "<worktree>"
node "<plan>\tools\scan4.mjs" "<worktree>"
```

**`compose-check.mjs`** composes experiment documents against the parts library on disk, exactly as the build does, and prints every problem the build would report, warnings included. Read-only. Use it on a draft experiment before adding it to the build, and on saved experiments after the parts library changes. Run it from the repository folder; give it files, or a folder to check every `.json` in it. Exit 0 means no problem at all.

```
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/plan/tools/compose-check.mjs <file or folder> [...]
```

**`look.cjs`** takes one browser look at shipped 3D experiments in a cloud session: the intro page, the setup page and the bench, at 1536 by 864, with any page or console error. Start the dev server first (`VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort`). Judge text and layout only. See `../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`.

```
node planning/2026-09-23_lab-studio-3d/plan/tools/look.cjs <out-folder> <experiment-id> [...]
```

If you write a new helper that a later session will want, put it here and add it to this list.
