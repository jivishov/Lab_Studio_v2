# S09 Editor: experiment mode

- **Needs:** S03, S07. Better with S05; without it, the library offers the parts that ship today as they are.
- **Seat:** B when S04, S05 or S08 runs in A, otherwise A.
- **Runs beside:** S04, S05, S08. Not S06 or S10: both build on what this stage leaves.
- **Stops for Emil:** yes, at the end. This is the first thing he can see.

## Why

Studio 3D today edits a flat list of steps. Adding a technique copies its steps into that list, with its own equipment, so vessels do not carry from one technique to the next. The Studio never builds an experiment itself: it can open one that was compiled elsewhere, shows it as "Detached from compiler", and that is all. This stage makes an experiment in Studio 3D what it should be: a document of parts that the Studio builds and checks as the teacher works.

## Read first

- `UI_UX_HANDOFF.md` sections 0, 1, 3 and 4 (lines 9 to 38 and 120 to 505). Section 4 is the Studio 3D design: frame, top bar, library, flow view, starting bench, preview, inspector, dialogs, keyboard, smaller widths. The guardrails in section 1 win over this brief.
- `src/studio3d/studio/`: `Studio3D.tsx`, `useStudio3DDraft.ts`, `FlowView.tsx`, `flowModel.ts`, `LibraryPanel.tsx`, `Inspector.tsx`, `BenchSetupView.tsx`, `PreviewView.tsx`, `SetupSlotsForm.tsx`, `techniqueCatalog.ts`. Note three things as you read: `BenchSetupView.tsx` writes its changes into the old draft through `studio.commit`; `SetupSlotsForm.tsx` is built around a technique; and `Studio3D.tsx` (near lines 89, 94 and 267) already handles a draft that was compiled elsewhere.
- `src/studio3d/experiment/`: `document.ts`, `build.ts`, `draftStore.ts`, and `catalogue.ts` if S05 has landed.
- `src/studio3d/check/checkExperiment.ts` and `autoPlay.ts`.
- The stylesheets: `src/studio3d/styles/studio3d-studio.css` holds the Studio's own styles and uses Unix line endings; `src/studio3d/styles/studio3d.css` is shared by all 3D pages and uses Windows line endings; `tokens.css` holds the design system's values. Put new Studio styles in the first.

## What to build

Everything new goes in `src/studio3d/studio/experiment/`. The Studio keeps two kinds of thing to edit: a technique, which stays exactly as it is, and an experiment, which becomes the document.

**The draft.** `useExperimentDraft.ts` holds an `ExperimentDocument`, with undo and redo as snapshot stacks like the existing draft hook, and autosave through `draftStore.ts`. Every change goes through one function, `edit(label, change)`.

**The changes.** `experimentEdits.ts`: pure functions from a document to a document. Add a part (at the end, or between two parts), remove a part, move a part, rename a part, set a value, expose a value on the "Before you start" page or take it off, add and remove a bench item, set what a bench item holds, add a lab step group, set the experiment's title and notes. Adding a part also adds the bench items it needs and maps them. No React in this file; it is tested alone.

**Build and check as you edit.** After each change, `buildFromDocument` then `checkExperiment`, and keep the result as the experiment's status. Use the timing S02 recorded in the plan folder's `reference/CODE_MAP.md` under "Timings": if a build and a play take well under a second, run them after a short pause in typing. If not, show the last verdict marked "out of date" and a Check button. Never block typing on it.

**The canvas.** One node per part, not per step: the part's title, the part's catalogue name, how many steps it has, and a status. Lab step groups are nodes too. Edges show the order. Reuse the React Flow setup, the node styling and the keyboard behaviour that `FlowView.tsx` already has; pull the shared pieces out rather than copying them. When the verdict stops at a part, that node shows it, with the reason in one sentence. When the build fails, the node that the diagnostic names shows it.

**The library.** In experiment mode it lists catalogue parts and their presets, by family, with the one-line descriptions from the catalogue. It no longer lists the 2D techniques in this mode. Dragging or pressing Add puts the part on the canvas.

**The inspector.** For the selected part: its title; its values, each with a label, a unit and its limits; for each value, whether the teacher can change it before class; the equipment it uses, read-only for now (S10 makes it a choice). For the experiment as a whole: title, description, audience, goals, safety notes. The value fields come from `SetupSlotsForm`, which today takes a technique. Give it the part's resolved technique, or take its field pieces out so both callers share them. Do not write a second form.

**Starting bench.** The existing bench view, fed from the built experiment's starting state. Today `BenchSetupView.tsx` writes what the teacher moves or changes into the old draft through `studio.commit`. In experiment mode those changes must go into the document through `edit`. Take the drawing part out as a shared piece that receives a bench and a callback, and have both modes use it. Do not copy the view.

**Preview.** `Player3D` with the built experiment. "Preview from here" on a part plays to that part's first step with `playTo` and opens the player in that state. Check whether `Player3D` can start from a given state; if it cannot, give it that ability inside `src/studio3d/player`, which is 3D-only code.

**The top bar.** The verdict in words: "Students can complete this: 59 steps", or "Stops at Filter the precipitate, step 4: ..." with a button that selects that part.

**Opening and saving.** New experiment; open a shipped experiment as an example (from `public/labs-3d/documents/`); save the document to a file and open one from a file. Sharing with students is S13.

**New experiments are documents; what exists still opens.** There must not be two ways to start an experiment. There must also be no teacher who loses a draft. So:

- "New" then "Experiment" always makes a document, from this stage on. Nothing in the interface starts a flat experiment any more.
- Studio 3D keeps one draft today under one storage key, and that draft is either a technique or a flat experiment. Experiment mode never writes to that key. Documents are saved through `draftStore.ts` under their own key (S07).
- A flat experiment draft that is already in the old key still opens, in the old flat view, exactly as it does today, with one added line saying it is an older kind of draft and that new experiments are built from parts. Its notice that techniques are copied with their own equipment (`Inspector.tsx` near lines 292 to 297) stays for those drafts, because it is true of them. A document never shows it.
- Do not convert a flat draft into a document. A flat draft is a list of copied steps and does not say which part each step came from. And `UI_UX_HANDOFF.md` section 4.2 says an open draft's kind is never flipped in place.
- A draft that was compiled elsewhere and imported ("Detached from compiler") opens as it does today. Experiment mode's own Open accepts documents only. Given a compiled experiment file, it refuses with a sentence saying what the file is and that the existing Import opens it.
- The "Preview in the original Studio (2D)" link (`PreviewView.tsx` near line 67) belongs to technique drafts whose equipment has no 3D model yet (section 4.6). Leave it where it is. Experiment mode has no such link: an experiment whose equipment lacks a model gets a "no model" finding from the check.
- Technique mode is not changed at all.

## Steps

1. `experimentEdits.ts` and its tests. Commit.
2. `useExperimentDraft.ts` with build and check wired in. Commit.
3. The canvas with part nodes, fed from a shipped example document. Commit.
4. The library and adding a part. Commit.
5. The inspector. Commit.
6. Starting bench and preview. Commit.
7. The top bar verdict, open and save. Commit.
8. Make "New" then "Experiment" produce a document, and add the "older kind of draft" line to the flat view. Confirm by reading the code that nothing else can start a flat experiment. Commit.
9. One browser look at 1536 by 864: from an empty canvas, build the intro filtration experiment by adding its four parts and setting its values; confirm the verdict, the bench and the preview. Save two or three screenshots under the repository's `planning/2026-09-23_lab-studio-3d/evidence/renders/`.
10. Evidence note `C3D_S09_EDITOR_EVIDENCE.md`, then stop for Emil with: the route to open, what to click, what works, what does not yet.

## Files this stage owns

`src/studio3d/studio/experiment/` (new), `Studio3D.tsx`, `LibraryPanel.tsx`, the shared pieces taken out of `FlowView.tsx`, `BenchSetupView.tsx` and `SetupSlotsForm.tsx`, one added line in the flat view, `src/studio3d/styles/studio3d-studio.css`, `src/studio3d/player/` (only the "start from a state" ability), tests `src/studio3d/__tests__/experimentEdits.test.ts`.

## Checks

- Type-check.
- `experimentEdits.test.ts` alone, then the 3D tests once.
- `goldenLabs.test.ts`.
- One browser look, as in step 9.
- The 2D-untouched diff.

## Done means

- In Studio 3D a teacher can start an empty experiment, add shipped parts in order, set their values, see whether students can complete it, see the bench, and preview it in 3D from any part.
- The verdict and any build problem appear on the part they concern, in a plain sentence.
- A new experiment is always a document. An older flat draft still opens and can be finished, and nothing new can be started that way.
- Technique mode behaves as before.

## Do not

- Do not edit `src/studio/` (the original Studio's mechanism). Technique mode still uses it. Experiment mode does not.
- Do not add phone layouts, sound or colours outside the design system.
- Do not put equipment choices or result connections in the interface yet. That is S10.
- Do not hide a failing verdict to make the demonstration smoother.

## Known unknowns

- Whether adding a second copy of a part works. S03 will have said. If copies collide, the library must refuse a second copy with a sentence until that is fixed.
- How `UI_UX_HANDOFF.md` section 4 pictures the flow view's nodes. It was written for step cards. Keep its frame, spacing, colours and behaviour; where it specifies a step card's contents, use the nearest equivalent for a part and list the differences for Emil.
- Two more places where this stage departs from the handoff. List both for Emil in the evidence note; do not change the handoff file.
  - Section 4.3 gives the library chips for Techniques, Steps and Equipment, and technique cards with a "Not yet in 3D" status. In experiment mode the library lists catalogue parts and presets only.
  - Section 4.8 has a "Configure before append" dialog that opens whenever a technique is added to an experiment. Keep the dialog for a part that has an input with no default, which is every part that ships today until S05 gives them defaults. Once every input has a default, adding a part needs no dialog. Say that to Emil; do not remove the dialog quietly.
- Whether a part that ships today can be added before S05 at all. Without the catalogue there are no labels for jobs and no defaults, so the first version may offer only "open a shipped example" plus adding copies of the parts that example already uses. If so, say it plainly in the stop note, and say which stage lifts it.
