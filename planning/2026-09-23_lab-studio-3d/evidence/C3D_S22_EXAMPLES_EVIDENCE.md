# S22-examples and S22-teacher-notes: examples in the Open dialog, and a teacher page per experiment

Written 2026-12-14 by the cloud session that built them, on branch `claude/c3d-s22-examples`. The branch builds on
pull request jivishov/Lab_Studio_v2#4 (S22-library, the home page library by topic) and #1 (the growth plan and
wave 1), neither merged yet. It covers two items of the growth plan's section 6.

## What was wrong

The Studio's "Open…" dialog listed the 22 shipped experiments as examples, but as one flat grid in the build's order,
with no topic, time or level and no way to search. A teacher looking for the nearest experiment to adapt had to read
all 22 cards.

A teacher also had nothing that said, before class, what an experiment asks students to do, how long it takes, what
the 3D version leaves out compared with a wet lab, and which values the teacher must set. That information was spread
over the evidence notes in the planning folder, where no teacher looks.

## What was built

**The Open dialog's examples** (`src/studio3d/studio/experiment/ExperimentOpenDialog.tsx`, with the grouping in
`exampleGroups.ts`). The examples are now grouped under their topics, in the same order as the home page library,
because the grouping is the library's own `libraryGroups`. Each card shows its number of parts, then "About N min ·
Level" from the experiment's own fields, then its description. A search box above them narrows the list: every word
must appear, in any order, ignoring case (the library's `hasEveryWord`). Besides the title, description, topic and
level, the search also looks in the titles of the experiment's parts, so a teacher who types "suction" or "burette"
finds the experiments built from those parts. When nothing matches, the dialog says so and offers "Show every
example". Nothing is stored (G-13).

Opening an example works as before: the shipped document (`public/labs-3d/documents/<id>.json`) is fetched and put in
place of the experiment in this browser, as an undoable change, and the teacher can change anything. The shipped file
is only read; the browser cannot write it. The opened copy keeps the shipped experiment's id; the Studio's "About this
experiment" already asks for an id of its own before an experiment ships (S12 friction 10).

**The teacher notes.** Each shipped experiment's intro page (`#/3d/play/<id>`) has a "For the teacher" section,
closed at first, between the description and the list of parts (`src/studio3d/player/TeacherNotes.tsx`). Opened, it
gives:

- **What students do**, one or two sentences written from the experiment's parts;
- **Time and level**, "About N min · Level" from the experiment's own fields, with a note that the time is estimated
  from its steps (S22-library's evidence: nobody has timed a student);
- **What the 3D version leaves out** compared with the wet lab, as a list, or, where the repository has no record,
  the plain sentence "No record yet of what this 3D version leaves out compared with a wet lab. Check the procedure
  before class.";
- **Classroom values you set**: the names (and units) of the values on the setup page, or that there are none.

**Why the intro page, not the library.** The intro page is where the teacher already reads the parts and the count
of classroom values, and the next button is the setup page where those values are set, so the notes sit exactly
where the teacher prepares. The library's cards are links that open the experiment; a second control inside each
card would crowd 22 cards and put teacher text where students browse. The section starts closed, so a student who
opens the experiment meets the parts first.

**Why only the names of the classroom values.** Some defaults are the results the model produces, such as
"Precipitate mass (the model's value)", 0.0075 g. The intro page is one a student sees, so the notes name the values
and leave the numbers to the setup page.

**The text is data**, in `src/studio3d/teacherNotes.json`, one entry per experiment id, read through
`src/studio3d/teacherNotes.ts`. Each entry has `studentsDo`, `leftOut` (a list) and `sources` (the files the
`leftOut` items come from). The time, the level and the classroom values are not written there: they are read from
the experiment's own index entry, so they cannot drift from it. A new experiment needs one new entry; a later build
(#5, #10) that ships an experiment without one fails `teacherNotes.test.tsx` until it adds it.

## Where the "left out" text comes from

Every item was taken from a file in the repository and only reworded; none was worked out here. The test checks that
every named source file exists.

| Experiment | Source |
| --- | --- |
| Determine Sulfate in Water | its own document's description; `C3D_S12_MILESTONE_B_EVIDENCE.md` |
| Paper Chromatography | `scripts/practice3d/experiments/README.md` (the prepared strip) |
| the four titrations | `C3D_S19_TITRATION_EVIDENCE.md`; `COVERAGE.md` for the review step |
| Blue #1, the three crystal violet experiments | `C3D_S19_ABSORBANCE_EVIDENCE.md`, `COVERAGE.md`; the documents' own descriptions for the calibration profile |
| Copper in Brass | `C3D_S19_BRASS_EVIDENCE.md`, including its later H7 section |
| What Makes Hard Water Hard? | `C3D_S19_VACUUM_EVIDENCE.md`, `COVERAGE.md` |
| Bonding, Equilibrium Rainbow | `C3D_S19_QUALITATIVE_EVIDENCE.md`, `COVERAGE.md` |
| Quick Ache Relief | `C3D_S19_EXTRACTION_EVIDENCE.md`, `COVERAGE.md` |
| Marble Statue, Hand Warmer | `C3D_S19_TEMPERATURE_EVIDENCE.md` (C55, C57), `COVERAGE.md` |
| Make and Dilute a Sodium Carbonate Solution | `C3D_S19_WEIGHING_EVIDENCE.md` |

Four experiments have no record, and their notes say so: Precipitate and Filter Calcium Carbonate, Determine Water
Hardness, Heat a Carbonate Mixture in Replicate, and Weigh and Dissolve Sodium Carbonate. The first two are the
earliest 3D remakes, written before evidence notes listed what was left out; the last two have no 2D original to
compare with.

Most sources compare the 3D experiment with the 2D lab it remakes, whose procedure is the wet lab's; the notes say
"the wet lab" where the sources say "the 2D lab" or "the shipped lab". Where a source's limit was later fixed, the
fixed text was used (the brass digest's 50 mL of water and the teacher dissolving the brass, H7).

## Where this differs from the S22 brief

The S22 brief on `claude/c3d-s21-prep-board` (#2) says S22-teacher-notes gives "the expected results and the safety
text" and is "generated from the document" by a generator under `scripts/practice3d/`. This package's instructions
asked for what students do, time and level, what is left out and the classroom values, written as data in
`src/studio3d/teacherNotes.json`. The instructions were followed. The parts that can drift (time, level, classroom
values) are still read from the experiment, as the brief intended. Expected results and safety text are not on the
page; the safety text already reaches students through each experiment's own safety steps. The brief is not on this
branch, so it was not given a dated note here.

## What was checked

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `npm run practice3d:check`: exit 0. No shipped file under `public/` changed.
- New tests, both pass: `experimentExamples.test.tsx` (6 tests: the dialog's groups equal the library's, search by
  part title, every example listed under its topic with minutes and level, no-match and reset, and opening an example
  passes the shipped document unchanged and leaves the file on disk as it was) and `teacherNotes.test.tsx` (9 tests:
  a note for every shipped experiment, none for an experiment that does not ship, a source for every "left out" list
  and each source file present, and the section's content, closed at first, with values named but not given).
- Also run, all pass: `library`, `home`, `lab3d`, `experimentDocument` and `share` (73 tests); `lab3d` again with the
  two new files after the notes moved (40 tests).
- One browser look at 1536 × 864 in each theme, HUD and Light, with Playwright's Chromium against the dev server:
  the Hand Warmer's intro page with "For the teacher" open, and the Studio's Open dialog, with and without a search.
  See "The browser look" below.

## The browser look

Playwright's preinstalled Chromium, at 1536 × 864, against `VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port
5182 --strictPort`, with the theme set through `lab-studio:3d:v1:theme`, once as `hud` and once as `light`. It judged
layout only. No page or console errors, and no horizontal scroll on the intro page in either theme.

- **The teacher notes**, on Designing an Effective Hand Warmer, opened. The first look put the section under the list
  of parts; with 13 parts and 128 steps that list runs several screens, so a teacher would not have found it. It was
  moved above the parts, right under the description, and looked at again: it sits in the first screen, its body
  scrolls within itself past about 420 px, and both themes read clearly. Screenshot:
  `renders/S22_TEACHER_NOTES_HUD_1536.jpg`.
- **The Open dialog**, in experiment mode, with nothing typed and with "titration" typed. The topic headings, the
  cards with their parts, minutes and level, and the search box fit the dialog in both themes. Screenshot (Light,
  searched): `renders/S22_OPEN_EXAMPLES_LIGHT_1536.jpg`.

The look also showed that "titration" does not find How Much Acid Is in Fruit Juice and Soft Drinks?, whose title,
description and part titles say "titrate" and "trial", never "titration". That is the library's word search working
as written (every word must appear); a search that matched word stems would be a change to the shared
`hasEveryWord`, left for later.

## What was not done

- Expected results and safety text on the teacher page (see "Where this differs from the S22 brief").
- The four experiments with no record of what they leave out still need someone to compare them with their wet lab.
- No 2D file and no shared code (`src/runtime`, `src/domain`, `src/equipment`) was touched.
