# Composable 3D, stage S09: the Studio edits an experiment built from parts

Built 2026-11-10 and 2026-11-11 on `claude/lab-studio-3d`, starting from `807444a` (S07's fidelity review). Before
this stage, an experiment in Studio 3D was a flat list of steps: adding a technique copied its steps in with their own
equipment, and the Studio never built or played an experiment itself. Now Studio 3D has an experiment mode. An
experiment there is the S07 document, a list of parts in the order they run. The Studio builds it and plays it with the
automatic player a moment after each change, and says in one sentence at the top whether students can complete it.
Technique mode works as it did.

Commits: `7d881d7` (the changes, as pure functions), `28b385b` (the draft, with undo, autosave, build and check),
`2e9f2d1` (the canvas), `653e2bf` (the library), `ac79c1b` (the inspector), `fb471a4` (starting bench and preview),
`92dc3d6` (the verdict, open and save), `9e5967a` (New, then Experiment), `143754d` (three layout faults the browser
look found), `030dee6` (this note), and the commit with the changes Emil approved afterwards (the last section).

## How to look at it

In seat A (`tmp\lab-studio-3d`), run `npm run dev`; the local `.env.development.local` there turns 3D on. Open
`http://127.0.0.1:5175/#/3d/studio`.

1. Choose **New**, then **Experiment**. The canvas is empty and says "Build your experiment"; the library on the left
   lists the parts by family. The top bar already gives a verdict: "Does not build: The experiment has no
   description."
2. In the inspector's **Setup** tab, give the experiment a description (and a title and audience). The verdict changes
   once it builds.
3. Press a part in the library to add it, or drag it onto the canvas. A part is added after the selected part, or at
   the end; dropped on an arrow, it goes before the part the arrow leads to. For the intro experiment: Measure Liquid
   Volume, Transfer Liquid, Hard-Water Calcium Carbonate Precipitation, Filter a Precipitate.
4. Select a part on the canvas. The inspector shows its values with their labels, units and limits, a tick box "The
   teacher can change this before class" beside each, and its equipment (read-only).
5. Read the top bar. A stop names the part and the step, with **Select the part**.
6. Switch to **Starting bench** to see and arrange the equipment, and to **Preview** to play it. On a part, **Preview
   from here** plays the experiment up to that part and opens the player there.
7. **Open…** opens one of the three shipped experiments as an example, the experiment kept in this browser, or a file.
   **Save to file** writes the document.

The experiment is kept in this browser apart from the technique draft. Each Open dialog lists the other draft, so the
two are always one click apart.

## What was built

All new code is in `src/studio3d/studio/experiment/`.

- **The changes** (`experimentEdits.ts`). Every change a teacher makes, each a function from one document to the
  next, with no React: add a part (at the end or between two), remove, move and rename one; set a value; put a value
  on the "Before you start" page and take it off; write a bench item; add, change and remove groups of lab steps; and
  the experiment's title, description, audience, goals and safety notes. A change that cannot be made throws a
  sentence for the teacher. Adding a part gives each item of the part's own bench a bench item of the experiment's,
  with a free id (`graduated-cylinder-2`), and fills each value with the technique's or the parts library's starting
  value. A second copy of a part works: it gets the id `transfer-2` and its own items. A chromatography preset brings
  its model. Removing a group of lab steps also drops its model answers and its place on the canvas.
- **The draft** (`useExperimentDraft.ts`). It holds the document, with labelled undo and redo kept as snapshots like
  the technique draft's, and saves it through S07's `draftStore.ts` under its own key,
  `lab-studio:3d:v1:experiment-draft`. Every change goes through one `edit(label, change)`. 300 ms after the last
  change it builds the document and plays it with the automatic player. S02 measured a build and a full play at well
  under a tenth of a second, so the check runs as the teacher works, never blocks typing, and needs no Check button.
  The last build that worked is kept, so the bench and the preview still show something while a later change does not
  build.
- **The canvas** (`ExperimentFlow.tsx`, `experimentFlowModel.ts`). One card per part, and one per group of lab steps,
  in the order they run. A card shows the part's title, the part's name in the library, how many steps it has, its
  equipment, and a status from the last check: plays through, N warnings, N problems, stops here (with the automatic
  player's sentence under it), not reached, does not build, cannot be made, or not checked yet. Cards drag and nudge,
  Auto-layout forgets where they were put, and Delete removes a part with Undo on its toast.
- **The library** (`partsLibrary.ts`, `LibraryPanel.tsx`). In experiment mode it lists the parts library's parts and
  presets by family, with the catalogue's one-line descriptions, and no 2D techniques or steps. Thermal decomposition
  is listed and greyed, with the reason: nothing in it can go into an experiment yet; it plays only on its own.
- **The inspector** (`ExperimentInspector.tsx`, `partValues.ts`). Selected tab: a selected part's title, Earlier and
  Later, Remove, its values and its equipment (with the job each item does and the other parts that use it); a group
  of lab steps; a bench item; or, with nothing selected, the run in order with each card's status. A value set on the
  "Before you start" page is changed there, and a value worked out from one (the intro's pour, 1 mL under the sample
  volume) is shown, not typed. Setup tab: title, description, audience, goals, safety notes, the "Before you start"
  fields with how many values each sets, and the limits checked before class. Checks tab: every problem and warning
  from the last build and run, once each, with Go to, and Save to file and Open….
- **Starting bench** (`experimentBench.tsx`, `BenchSetupView.tsx`). The bench view is now one shared piece that both
  modes feed. In experiment mode it draws the last good build's starting bench with each item as the document has it
  now, and every move, seat or change of contents goes into the document through `edit`. A volume set on the "Before
  you start" page shows where it is set.
- **Preview** (`ExperimentPreview.tsx`). `Player3D` with the built experiment. **Preview from here** plays the
  experiment to the part's first step with `playTo` and the model answers, and opens the player in that state.
  `Player3D` could not start from a given state, so it can now (`startState`; Restart goes back to it). Since Emil's
  yes, the player's own runtime hook (`src/player/usePlayerRuntime.ts`) takes the starting state, and the 3D copy of
  it is gone.
- **The top bar.** The verdict in one sentence, shared with the Checks tab: "Students can complete this: 33 steps";
  "Stops at Transfer Liquid, step 2: the step was refused (...)" with **Select the part**; "Plays through N steps, but
  a problem needs fixing first: ..." while an error stands; or "Does not build: ...". The save status and the issues
  chip are the experiment's own, and Export becomes Save to file.
- **Opening and saving** (`experimentFiles.ts`, `ExperimentOpenDialog.tsx`). Save to file writes
  `<title>.experiment.json`. Open… takes experiment documents only. Given a compiled experiment it says so and that
  Import…, in the More menu, opens it; given a technique, likewise; given anything else, it says the file cannot be
  opened as an experiment and lists what is wrong with it. Opening over an experiment with anything in it asks first,
  and Undo brings the old one back.
- **New experiments are documents.** New, then Experiment, always makes a document and never touches the technique
  draft. A flat experiment draft already kept in the browser still opens in the flat view as before, with one added
  line: "This is an older kind of experiment draft, a list of copied steps. New experiments are built from parts:
  choose New, then Experiment." Its note that techniques are copied with their own equipment stays. It is never
  converted. I read every place that sets the technique draft's kind: New (now technique only), opening a published
  technique, Import (a file made elsewhere, which opens as it does today) and undo or redo. Nothing in the Studio
  starts a flat experiment any more. A compiled experiment that was imported still opens as "Detached from compiler".

## What the browser look showed

Run once at 1536 by 864 in headless Chromium with the software renderer (SwiftShader), from an empty experiment.

- **Built from nothing.** New, then Experiment: "Does not build: The experiment has no description." I typed the
  intro's title, description and audience, then added its four parts in order. Their starting values are already the
  intro's (the sample line 20 mL, the pour 19 mL), so the value I set was the sample line's tick box, "The teacher can
  change this before class", which put "The line the sample is measured to" on the "Before you start" page. The verdict:
  "Stops at Transfer Liquid, step 2: the step was refused ("The source does not contain enough material for this
  interaction.")." The cards read Plays through, Stops here, Not reached, Not reached. This is the expected stop and
  it is not hidden: each part brings its own equipment, so the transfer pours from its own empty cylinder, not the
  one the measuring part filled. Sharing an item between parts is S10. The bench showed 8 items on the bench and 12
  on the shelf, the four parts' own sets side by side.
  Screenshot: `renders/S09_from_nothing_stops.jpg`.
- **The intro, opened as an example.** Open…, then "Precipitate and Filter Calcium Carbonate". It asked first
  ("Replace the experiment ... Undo brings it back while this page stays open"), then showed four cards, Measure the
  sample, Transfer the sample, Precipitate the calcium, Filter the precipitate, and "Students can complete this: 33
  steps". Its starting bench: 5 on the bench, 9 on the shelf. Screenshot: `renders/S09_intro_bench.jpg`.
- **Preview from a part.** On the intro I selected "Filter the precipitate" and chose Preview from here. The player
  opened at "Part 4 of 4 · Filter the precipitate · Step 21 of 33", "Set up the stand", with the earlier parts' work
  on the bench, and the notice "Playing from “Filter the precipitate”. The automatic player did the steps before it.
  Play from the start". The part's inspector shows its one warning, the intro's known one: at "Wet the paper", 5 mL
  of liquid vanished (it left the wash bottle and nothing received it). Screenshot: `renders/S09_preview_from_part.jpg`.
- No page errors and no console errors in any run.

Opening the Starting bench took between 15 and 49 seconds of the page's time in this headless browser. Technique
mode's Starting bench takes the same (16.5 s for Filter a Precipitate alone, measured the same way), so it is the
software renderer drawing the bench, not the experiment code. On a real graphics card it should be quick, but I have
not measured it there.

### Three faults the look found, fixed

All three were layout, all in experiment mode, and all are fixed in `143754d`; the screenshots are from after the fix.

- **A long verdict widened the page.** With "Stops at Transfer Liquid, step 2: ..." in the top bar, the page grew
  wider than the screen: New and the inspector's right edge were cut off, and "Lab Studio" wrapped onto two lines. The
  Studio's one grid column was growing to the verdict's full length. The top bar may now be narrower than its
  contents, as the heading row already could, and the brand keeps one line, so the verdict is cut short with an
  ellipsis. Its full sentence is on hover, on the part's card and in the Checks tab.
- **A long part name ran past its card.** "Hard-Water Calcium Carbonate Precipitation" ran out of its card on one
  line, for the same reason inside the card. Now the eyebrow ends in an ellipsis and the title wraps to two lines.
- **The "Playing from ..." notice was hidden behind the player's step card.** The experiment preview's notices now
  sit at the top right, on a solid ground above the panels.

Technique mode's cards and preview notices had the same layout, so a technique step with a long eyebrow, or a notice
in a narrow preview, could show the same faults. After Emil's yes they share the fixed rules (the last section).

## Where this departs from the handoff

`UI_UX_HANDOFF.md` is unchanged. These are the places the experiment mode does something else. Emil accepted all four
on 2026-11-11:

- **4.3, the library.** The handoff gives chips for Techniques, Steps and Equipment, and technique cards marked "Not
  yet in 3D". In experiment mode the library lists the parts library's parts and presets only, by family, as the brief
  says. A part that cannot go into an experiment (thermal decomposition) is greyed with its reason. Technique mode's
  library is as it was.
- **4.4, the flow view.** Its frame, grid, toolbar, zoom, minimap, selection outline and START flag are kept, through
  the pieces both canvases now share. The differences: one card per part, not per step; the card's eyebrow is the
  part's library name, and its chips are the step count and the status from the last check, in place of the validation,
  provenance and evidence chips; a stopped part shows the player's sentence under its title. The arrows show the run
  order only. There is no Connect mode and no branch or retry edge, because the order is the list of parts and changes
  through Earlier and Later or by dropping a part on an arrow. Lab-step groups are cards with a list icon. The badge
  reads "Experiment · 4 parts · 33 steps".
- **4.8, the "Configure before append" dialog.** In experiment mode adding a part opens no dialog. Since S05 every
  part has a starting value for each of its inputs, and the part is added with them; the teacher changes them in the
  inspector afterwards. If a part ever lacks a starting value, the check says "... has no value for ..." on that part.
  The dialog stays in technique mode, where it still opens on adding a technique. I have not removed it anywhere.
- **4.2, the top bar and heading.** Experiment mode adds the verdict sentence after "Studio 3D", with Select the part
  on a stop, as the brief asks. The readiness chip stays, counting the experiment's own problems ("Ready" or "1
  issue"). Export is called Save to file, and the overflow menu has no "Open in the original Studio…". The heading's
  pill reads "Built from parts", which is not one of the handoff's five pills.

## Limits, and what lifts them

- **Parts do not share equipment yet (S10).** Built from nothing, each part brings and uses its own items, so the
  intro experiment stops at the transfer. The shipped intro, opened as an example, plays through because its document
  already maps the items. Equipment choices and result connections are not in the interface, as the brief says.
- **A value worked out from another cannot be made in the interface.** The intro's pour is "the sample volume less
  1 mL" (S07's `offset`). The inspector shows such a value, but a teacher building from nothing cannot create one: the
  sample line and the pour are two separate values, 20 and 19. A teacher who changes the line to 15 must change the
  pour to 14 by hand; nothing ties the two together. I have not tried what the automatic player makes of a pour above
  the line. S07's note asked S09 and S10 not to leave this to the teacher. It is left for S10, which brings result
  connections, as Emil agreed on 2026-11-11.
- **Bench items are not added or removed in experiment mode.** Each comes with a part and goes with the last part that
  uses it, so the bench's Remove is not offered there.
- **Double-clicking an item on the Starting bench** opens the equipment inspection dialog (handoff 4.8) only in
  technique mode. In experiment mode it selects the item, and the inspector shows it with the jobs it does.
- **Import… from experiment mode** opens the file into the technique draft and switches to it, as Import always has.

## Changes outside the brief's file list

Each was needed by the stage. Only the last touches the 2D code, and only after Emil's yes:

- `src/studio3d/experiment/compose.ts`: a draft with no description or audience is now refused in plain words. Before,
  the compiler refused it in its own terms on the teacher's path.
- `src/studio3d/studio/studioUi.ts`: an `editing` field (draft or experiment), default draft.
- `src/studio3d/studio/flowKit.tsx` (new): the React Flow pieces both canvases share, taken out of `FlowView.tsx`
  unchanged.
- `SetupSlotsForm.tsx`: `SlotField` and `SlotControl` taken out, used by the technique form (same text as before)
  and the experiment inspector, so there is one way to show a value. `Inspector.tsx`: `InspectorShell` taken out,
  and the one added line in the flat view.
- `PreviewView.tsx`: `PreviewPlayer`, the preview chrome, taken out and shared by both previews.
- `src/studio3d/labs3d.ts`: `load3DExampleDocument`, which reads a shipped document for Open….
- `StudioDialogs.tsx`: the replace dialog takes an experiment wording, and the technique Open dialog lists the
  experiment kept in this browser. That is a small change to technique mode: one more row in its Open dialog.
- `Player3D.tsx`, `usePlayer3D.ts`: the start-from-a-state ability. It was first a 3D copy of the player's
  `usePlayerRuntime`, because `src/player/` was not to be changed. With Emil's yes, `src/player/usePlayerRuntime.ts`
  now takes an optional starting state and the copy is gone (the last section).

## One defect found in technique mode, fixed after Emil's yes

In technique mode, the Undo on a "Deleted ..." or "Removed ..." toast (and "Connection deleted.") ran the draft's
`undo` as it was before the deletion, so it read the undo list without the deletion on it. If the deletion was the
first change, the toast's Undo did nothing. Otherwise it went back to before the change made just before the
deletion: the deleted thing returned, but that earlier change was lost too. Ctrl+Z and the footer's Undo were not
affected. I found this by reading the code; it is in `useStudio3DDraft.ts`, which this stage does not own, so I asked
first. The fix is in the last section.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): no errors, after every step.
- `experimentEdits.test.ts`, alone: 19 tests pass.
- The 3D tests once (`npx vitest run src/studio3d`): 46 files, 504 tests, all pass.
- `goldenLabs.test.ts`: 4 tests pass.
- One browser look, above. Its three fixes (`143754d`) change only styles and one wrapping element, so I ran the
  type-check again after them (no errors) and retook the screenshots, and did not run the tests again.
- The 2D-untouched diff, `git diff --stat 807444a -- src/player src/studio src/styles/app.css public/techniques
  public/labs`: empty, at `143754d` as at every step. The shipped 3D files (`public/techniques-3d`, `public/labs-3d`)
  are unchanged too.

Not run, as the brief and the repository's validation policy say: the rest of the test suite, `c3d:check`, the
content check, browser matrices and any performance measurement.

## After Emil's answers (2026-11-11)

Emil said yes to all five questions this note raised: accept the four departures from the handoff, leave the
worked-out value for S10, allow one small change in `src/player`, fix the toast Undo, and give technique mode the
layout fixes. The last three are in the commit after `030dee6`:

- **The player's runtime hook takes a starting state.** `src/player/usePlayerRuntime.ts` has one more argument, and
  it is optional: a state to start from and to reset back to. A different one starts the player again. The 2D player
  does not pass it, and with nothing passed the hook does what it did before: the restart check compares the
  definition's id and the starting state, and the starting state is always empty for the 2D player. `usePlayer3D`
  calls this hook again, and `usePlayerRuntime3D.ts` is deleted. The 3D player now also receives the hook's
  `performIntents`, which it does not use.
- **The toast Undo.** `useStudio3DDraft` keeps the last render's draft and its undo and redo lists in a ref, and
  `undo` and `redo` read them there. An Undo made in an earlier render now undoes the latest change. Each change still
  records the state it was made on, as before.
- **Technique mode's layout.** The card rule (one column, the card's width) is now on every flow card, not only the
  experiment's. The notice stack moved into the preview both modes share, so technique mode's notices ("Preview uses
  current bench state ..." and "Showing the last runnable preview ...") also sit at the top right, on a solid ground,
  one under the other. The old rules that centred a notice over the scene and pushed a second one down are gone. In
  technique mode a notice is no longer tinted yellow; it is white with the warning colour's text and border, as in
  experiment mode.

Checks for these:

- Type-check: no errors.
- A new test file, `previewStartAndToastUndo.test.tsx`, run alone: 4 tests pass. The hook starts from a state, resets
  to it in the current mode, starts fresh when the state is taken away, and starts fresh with nothing passed. The
  toast's Undo undoes the deletion only, and Redo brings it back. Run once against the old `useStudio3DDraft.ts`, the
  toast test fails as the fault predicts: it went back to "Untitled technique", the state before the earlier change.
- A browser look at the experiment preview after the move: "Playing from ..." sits at the top right, clear of the step
  card, with nothing over it, and there were no errors.
- I could not bring up a technique-mode notice in the headless browser. Of the techniques I tried, Filter a
  Precipitate needs teacher setup before it previews, Gravimetric Vacuum Filtration is not yet in 3D, and the setup
  dialog for Thermal decomposition wanted values I would have had to make up. The technique notices are the same
  element in the same stack, so they should sit the same way, but I have not seen one.
- The 2D-untouched diff now shows `src/player/usePlayerRuntime.ts` only, as approved. The shipped 3D files are still
  unchanged.
