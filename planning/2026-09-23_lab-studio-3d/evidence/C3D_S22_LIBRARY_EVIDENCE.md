# S22-library: the experiment library on the 3D home page

Written 2026-12-14 by the cloud session that built it, on branch `claude/c3d-s22-library`, which builds on the growth
plan and wave 1 (pull request jivishov/Lab_Studio_v2#1, not yet merged).

## What was wrong

22 experiments now ship, but the 3D home page (`#/3d`) listed none of them. It only offered "Open an experiment
file". The one place a student could find the experiments was the top bar's switcher inside an experiment, which
showed all 22 as one flat list under "Experiments", after the techniques. The Studio's "Open…" dialog also lists
them; that dialog belongs to the separate package S22-examples and is not changed here.

## What was built

**Three optional fields on the experiment document** (`src/studio3d/experiment/document.ts`), as Emil allowed in
the growth plan's question 6:

- `topic`, one of a fixed list of ten: Measurement, Stoichiometry and gravimetry, Solutions and colour, Acids and
  bases, Redox, Thermochemistry, Kinetics, Equilibrium, Separation, Analysis and identification;
- `minutes`, a whole number from 1 to 480;
- `level`, one of Introductory, Standard or Advanced.

A document without them is still valid. A document with a topic or level outside the lists, or minutes that are not
a whole number, is refused with a sentence saying what is allowed. The build copies the three fields into each
experiment's entry in `public/labs-3d/index.json` and never into the compiled lab. A share keeps them, and a share's
fingerprint leaves them out, as it already left out the canvas layout: they describe where the experiment is
listed, not what students do, so changing a level does not break links a teacher has already sent. The Studio
keeps the fields when it opens and saves a document (its edits copy the whole document); it has no control to change
them yet.

**The 22 shipped documents** each gained three lines after `audience`, and nothing else. A script checked, for each
file, that removing those three lines gives back the original bytes.

**The home page** now shows the library under the file opener. Experiments are grouped by topic, in the list's
order, and within a topic they keep the build's order. Each card shows the title, the first three lines of the
description, "About N min" with a clock icon, and the level as a word. The card is a link to the experiment. Above
the list are a search box (every word must appear in the title, description, topic or level, in any order, ignoring
case), a topic filter with each topic's count, and "N of 22 experiments" when narrowed. When nothing matches, it says
so and offers "Show every experiment". Nothing is stored: the search and filter last as long as the page (G-13).
Colours are the theme tokens, so the HUD and Light themes both work, with no liquid colour in the page (G-9). The
cards run from two columns on a tablet to four at 1536 px; there is no phone layout (G-12).

**The switcher** in the top bar, the list students use inside an experiment, groups its experiments by topic in the
same order ("Experiments · Kinetics", and so on), using the same grouping function. Each experiment shows its minutes
and level under its description ("About 20 min · Introductory"), and a search box above the list narrows the whole
list, techniques included. Closing the switcher clears the search.

## How each value was chosen

**Minutes** come from the step counts `npm run c3d:check` prints, with one adjustment. In four titrations most of
the counted steps are the same burette addition repeated: How Much Acid Is in Fruit Juice and Soft Drinks? counts
1548 steps, of which only 192 are different steps. Counting each repeat as a full step would say about nine hours.
So the rule is: about 20 seconds for each different step, about 3 seconds for each repeat, rounded up to the next 5
minutes. The different-step counts were measured once with the automatic player on the shipped labs (a throwaway
script, not committed). These are estimates of time at the bench in the simulation; nobody has timed a student.

| Experiment | Steps (different) | Minutes | Topic | Level |
| --- | --- | --- | --- | --- |
| Precipitate and Filter Calcium Carbonate | 33 | 15 | Separation | Introductory |
| Determine Water Hardness | 59 | 20 | Stoichiometry and gravimetry | Introductory |
| Paper Chromatography | 81 | 30 | Separation | Standard |
| Determine Sulfate in Water | 60 | 20 | Stoichiometry and gravimetry | Introductory |
| Acid-Base Titration | 210 (34) | 25 | Acids and bases | Standard |
| How Much Acid Is in Fruit Juice and Soft Drinks? | 1548 (192) | 135 | Acids and bases | Advanced |
| Determine Hydrogen Peroxide by Redox Titration | 1226 (178) | 115 | Redox | Advanced |
| Exploring Acid-Base Titration Curves | 187 (37) | 20 | Acids and bases | Advanced |
| Blue #1 Calibration | 107 | 40 | Solutions and colour | Standard |
| Crystal Violet Calibration | 66 | 25 | Solutions and colour | Standard |
| Four Crystal Violet Standards | 36 | 15 | Solutions and colour | Introductory |
| Crystal Violet Fading | 108 | 40 | Kinetics | Advanced |
| Copper in Brass by Colorimetry | 120 | 40 | Solutions and colour | Advanced |
| What Makes Hard Water Hard? | 240 | 80 | Stoichiometry and gravimetry | Advanced |
| What's in That Bottle? Bonding in Unknown Solids | 117 | 40 | Analysis and identification | Standard |
| Equilibrium Rainbow Display | 87 | 30 | Equilibrium | Advanced |
| Separating the Components of Quick Ache Relief | 122 | 45 | Separation | Advanced |
| Heat a Carbonate Mixture in Replicate | 74 | 25 | Stoichiometry and gravimetry | Standard |
| Weigh and Dissolve Sodium Carbonate | 15 | 5 | Measurement | Introductory |
| Make and Dilute a Sodium Carbonate Solution | 33 | 15 | Solutions and colour | Introductory |
| How Long Will That Marble Statue Last? | 54 | 20 | Kinetics | Standard |
| Designing an Effective Hand Warmer | 128 | 45 | Thermochemistry | Standard |

**Topics** follow what the student measures or learns. The Beer's-law experiments (Blue #1, the crystal violet
standards and calibration, copper in brass) are under Solutions and colour; Crystal Violet Fading is under Kinetics,
since its point is the rate law. Making and diluting a solution of known concentration is under Solutions and colour,
not Measurement. Thermochemistry, Redox, Equilibrium and Measurement each have one experiment for now.

**Levels** follow the document's own audience where it names one ("Introductory chemistry students" is
Introductory), then the size of the work: a single short procedure is Introductory, a full procedure with a
calculation is Standard, and a long investigation with a plan the teacher approves, several conditions or a curve
to interpret is Advanced.

Emil may want to change any of these. Each is three lines in a document under `scripts/practice3d/experiments/`,
then `npm run practice3d:build`.

## What was checked

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `npm run practice3d:check`: exit 0.
- `npm run c3d:check`: exit 0, all 22 experiments complete, findings as before.
- Fingerprints: `UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts`
  left `golden/labs.json` unchanged, so the fields did not reach any compiled lab. No file `public/labs-3d/<id>.json`
  changed either; only `index.json` and the 22 shipped documents did.
- Tests run: the new `library.test.tsx` (11 tests, two of them on the switcher), and `acceptance`, `catalogue`, `connections`,
  `experimentDocument`, `goldenLabs`, `home`, `lab3d`, `milestoneB`, `shelfRoutes` and `share`. All pass. One
  assertion in `milestoneB` compares the shipped sulfate document with the Studio's saved copy and lists the known
  differences; the three new fields were added to that list.
- One browser look, with Playwright's Chromium and `VITE_STUDIO_3D_V1=true`, at 1536 × 864 in both themes, with the
  topic filter set to Acids and bases, and at 1024 × 768. No horizontal scroll and no console errors. The look found
  one fault, fixed before committing: when a card's title took two lines, the description showed part of a fourth
  line. Screenshots: `renders/S22_LIBRARY_HOME_1536.jpg` (HUD) and `renders/S22_LIBRARY_HOME_LIGHT_1536.jpg`.
- A second look, at the switcher inside Determine Sulfate in Water at 1536 × 864, scrolled through the topics and
  searched for "titration": no console errors. It found a doubled focus ring on the search box, fixed for both
  search boxes.

## What was not done

- The Studio has no field to set a document's topic, minutes or level, so a teacher's own experiment has none. If
  a later package ships a document without them, the library lists it under "Other experiments", with no minutes or
  level on its card. Adding the fields to "About this experiment" is a small later change.
- The minutes have not been compared with a real class.
- No 2D file was touched.
