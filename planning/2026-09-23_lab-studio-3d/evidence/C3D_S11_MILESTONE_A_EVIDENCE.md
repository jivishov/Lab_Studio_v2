# Composable 3D, stage S11 (Milestone A): hard water rebuilt in the Studio

Built 2026-11-11 on `claude/lab-studio-3d`, starting from `10126e0` (S06's last commit). The question was whether
the Studio can build a real experiment: the shipped "Determine Water Hardness", made from an empty experiment through
the interface alone, and compared with the shipped one. **It can now, and the result is the same apart from names.**
It could not before this stage: the first attempt met 26 moments where the interface had no way to do what was
needed. Those are fixed, each in its own commit, and listed in `C3D_S11_FRICTION.md`.

## Build it yourself: a walkthrough

Open http://127.0.0.1:5182/#/3d/studio at a laptop size. (It is the dev server from seat A. If it is not running,
start it in `tmp\lab-studio-3d` with `npx vite --host 127.0.0.1 --port 5182 --strictPort`.) The Studio keeps one
experiment in the browser; use "Save to file" first if you want to keep the one there now. The shipped experiment's
own file is `public/labs-3d/documents/hard-water-demo.json`, if you want its words to copy.

1. **Start empty.** Click New, then Experiment.
2. **Say what it is.** In the right panel's Setup tab, under "About this experiment", give a title, description,
   audience, learning goals and safety notes. Any words will do: they are not part of "the same".
3. **Add the six parts, in order.** From the Library on the left, click (or drag onto the flow): Measure Liquid
   Volume, Transfer Liquid, Hard-Water Calcium Carbonate Precipitation, Filter a Precipitate, Dry and Weigh a
   Precipitate, Calculate Hardness. Each new part takes over what the part before it hands on. If you like, give each
   a short "Title on the step cards" in the Selected tab.
4. **Share the rest of the equipment.** Click a part's card, then in its Equipment section choose, from the list
   beside each job, the item the earlier part named after it already uses:
   - Precipitation: the wash bottle from the transfer.
   - Filtration: the stirring rod from the precipitation, the wash bottle from the transfer.
   - Drying: the funnel in the ring stand, the receiving flask and the analytical balance, all from the filtration.
   - Calculation: the 25 mL graduated cylinder from the measuring part, the watch glass and the filter paper from the
     drying part.

   The top bar should now say "Students can complete this: 59 steps".
5. **Name three items.** Click an item's picture in a part's Equipment section to open it, and type in Name: the
   measuring part's dropping pipette is "Dropping pipette (sample)", the transfer's 250 mL beaker is "Sample beaker",
   the precipitation's dropping pipette is "Dropping pipette (carbonate)".
6. **Put the wash bottle on the bench.** Open the wash bottle (the transfer part's), switch the canvas to "Starting
   bench", and drag its highlighted shelf card onto the bench. Back in Flow, open it again and click "Let the bench
   place it".
7. **Fill the sodium carbonate beaker.** Open the precipitation part's reagent beaker ("Sodium carbonate solution").
   Under Starting contents: Contents "solution", Contents label "Sodium carbonate solution", Volume 50 mL, Wet state
   "wet", Look "clear solution".
8. **Leave three items to the bench's plan.** Open the drying part's drying oven, heat-safe pad and sink in turn, and
   click "Let the bench place it" for each.
9. **Confirm the connections.** In each part's Connections section, click Confirm on every guess.
10. **Put ten values on the "Before you start" page, in this order.** The page lists fields in the order you add them,
    and has no way yet to move one. For each row, tick "The teacher can change this before class" where it says, then
    in the Setup tab open that field's "Name, unit, limits and help" and give it these:

    | Where to tick | Name on the page | Unit | Lowest | Highest |
    | --- | --- | --- | --- | --- |
    | Measuring part, "The line the sample is measured to" | Sample volume | mL | 5 | 25 |
    | Transfer part, "Observation after the transfer" | (keep) | | | |
    | The sodium carbonate beaker, under Starting contents | Sodium carbonate working portion | mL | 5 | 150 |
    | Precipitation part, "Reagent added" | Sodium carbonate added | mL | 3 | 140 |
    | Precipitation part, "Precipitate mass (the model's value)" | (keep) | g | 0.0001 | 5 |
    | Precipitation part, "Observation after the first portion" | (keep) | | | |
    | Precipitation part, "Observation at the drop test" | (keep) | | | |
    | Filtration part, "Dry filter paper's mass" | (keep) | g | 0.1 | 2 |
    | Drying part, "Empty watch glass's mass" | (keep) | g | 1 | 100 |
    | Drying part, "First drying stage" | (keep) | min | 10 | 15 |

    Help lines are optional wording; the shipped file's are there to copy.
11. **Two values that follow a field.** In the measuring part's Values, the pour volume: "Work it out from a ‘Before
    you start’ value", choose Sample volume, amount −1, Apply. In the drying part's Values, the dry filter paper's
    mass: choose "Dry filter paper's mass", amount 0, Apply (so both parts read one field).
12. **Add the two rules.** In the Setup tab, under "Checked before class", open "Add a rule":
    - tick Sample volume and Sodium carbonate added, amount 32.25, must not pass "A number", limit 250, sentence "The
      sample, the reagent and the rinses must fit in the 250 mL receiving flask: lower the sample or the reagent.";
    - tick Sodium carbonate added, amount 1, must not pass "Sodium carbonate working portion", sentence "The working
      portion must hold the reagent added and 1 mL more for the dropping pipette."
13. **Check it.** The Checks tab should show 0 problems, 1 warning (the shipped experiment's own, about wetting the
    paper) and "Plays through: 59 steps". Preview plays it as a student would.
14. **Save it.** "Save to file" writes `determine-water-hardness.experiment.json`.

## The verdict

**The same as the shipped experiment, apart from names.** The rebuilt file from the second pass was built and
compared with the shipped one by `sameExperiment` (step 1 of this stage): no differences, no wording differences.
Both play to the end with the automatic player, 59 steps each, and end in the same state after the same renaming.
The comparison adds one note, which the brief asked to keep apart: the starting bench holds the same items in another
order (friction item 8). The Checks tab shows one warning for the rebuild, and the shipped experiment has the same
warning word for word (friction item 14).

The same rebuild done by a test through the Studio's own changes alone (`milestoneA.test.ts`, step 2) gives the same
verdict.

**Before the fixes it was not the same.** The first pass, against the Studio as S10 and S06 left it, gave 98
differences and 23 wording differences, and its run stopped after 35 of 59 steps, at the drying part's "Read its
mass" (the reading for the empty watch glass was required). Where they came from:

- Six items that could not be shared (friction item 1) left later parts with their own copies: a second balance, a
  second funnel stand and the rest. Every item after them was numbered one later, which is most of the 36 step
  differences and the 25 bench ones. The stop is where the drying part's own balance first comes in; with the
  balance shared, the run plays through. I did not trace the stop step by step.
- The working portion could not go on the "Before you start" page (item 5), so the page had 9 fields, not 10, and
  every field after the second was compared with the next one along: that is the 36 setup-field differences.
- The bench kept places the shipped one leaves to the bench's plan, and the carbonate beaker looked empty (items 3
  and 4).
- There were no rules (item 7).
- The 23 wording differences were the three item names (item 2) and the fields' names and help (item 6), shifted by
  the missing field.

## The time it took

The browser rebuilds were not done by me at the keyboard. A script drove the real Studio in Chromium at 1536 by 864,
clicking and typing through the interface as a person would, and saved with the Studio's own "Save to file". Nothing
in the document was written any other way. The walkthrough above is the human version of the same route.

- **The second pass:** 174 clicks and typed boxes, 156 seconds of script time with short waits after each. By part
  of the work: about the experiment 8, adding the parts 19, sharing 18, the starting bench 34, connections 6, the
  "Before you start" page 69, the rules 15, saving 5.
- **The first pass:** 126, in 141 seconds; fewer, because 26 things could not be done.
- **For a person:** roughly 20 to 30 minutes with the worksheet beside them, guessing 7 to 10 seconds a step. That is
  an estimate, not a measured time. The "Before you start" page is the longest part.

Screenshots of the second pass, at 1536 by 864, are in `evidence/renders/`: `S11_after_canvas.jpg` (the six parts on
the flow, and the shared items listed), `S11_after_bench.jpg` (the starting bench), `S11_after_verdict.jpg` (the
Checks tab). The first pass's are beside them as `S11_before_*.jpg`.

## What changed in the Studio

Each blocking item was fixed in its own commit, in the Studio's 3D code only (`src/studio3d/`):

- `f5d9921` A part can share an item an earlier part uses, whatever its kind (the Equipment section's lists).
- `bac445d` A starting bench item has a Name box.
- `9331489` "Let the bench place it" gives an item back to the bench's plan.
- `5187cf9` Starting contents has a Look list.
- `5ca4b19` A bench item's starting volume can go on the "Before you start" page.
- `e1c5e0f` Each "Before you start" field has its name, unit, limits and help.
- `eecc0cd` The rules checked before class can be added and removed.

Before them: `83239f8` the comparison, `7e3dd5c` the three changes the scripted rebuild found missing
(`exposeBenchVolume`, `addRule`, `removeRule`), `7ac4656` the scripted rebuild, and the comparison naming
"Before you start" fields by their place on the page (the Studio names a field after the value it sets,
"targetVolumeMl"; the shipped file's was written by hand, "sampleVolumeMl"; a teacher never sees either).

The brief says to add no features, and calls a missing feature a finding. Each of these was a finding that blocked
the rebuild, and step 4 says to fix those, so they are fixed here; the others are left listed. The two outside the
files the brief names are both in the Studio's 3D folder: the starting bench's inspector (`BenchSetupView.tsx`) and
the Studio's stylesheet (`studio3d-studio.css`). Nothing in the 2D player or 2D Studio, the shared app stylesheet, or
the shipped experiment files was touched.

## The friction list, short

Fixed (all blocked a teacher): 1 sharing a one-kind job's item, 2 naming a bench item, 3 giving an item back to the
bench's plan, 4 a filled vessel's look, 5 a bench item's volume before class, 6 a field's words and limits, 7 adding
rules.

Left as they are: 8 the bench order (cosmetic, but students see it), 9 fields cannot be moved on the page (slows),
10 a new part keeps its own bench places (slows), 11 no button puts a shelf item on the bench (slows), 12 making two
values follow one field needs a trick (slows, and needs knowledge), 13 the parts are only in the Flow view
(cosmetic), 14 the shipped experiment's own warning (not the Studio's; its fix was already decided as C2).

Each with what happened, how serious and where the fix belongs: `C3D_S11_FRICTION.md`.

## Questions for Emil, and his answers

Emil accepted the recommended answer to each on 2026-11-11 ("Yes, take them"); they are recorded in `DECISIONS.md`.

1. **The bench order.** Should a teacher be able to reorder the starting bench, should the bench's plan place items by
   kind rather than by list order, or is a different layout of the same items fine? (Friction item 8.) **Answer:
   leave it; a different layout of the same items is fine, and the order does not count toward "the same".**
2. **A new part's own bench places.** When a part is added, should the items it brings keep the places the part gives
   them, or be left to the bench's plan? (Item 10.) **Answer: keep them; "Let the bench place it" gives one back.**
3. **What counts toward "the same".** Wording (names, help, step text) and the bench order are reported apart today and
   do not make two experiments different. Should either count? (The second pass has no wording differences either
   way.) **Answer: keep both apart.**
4. **One-kind jobs now have a list.** Item 1 changes S10's rule that a job taking one kind of item shows no list.
   Is that right? **Answer: keep the list.**
5. **The shipped warning.** The "5 mL of liquid vanished" warning at "Wet the paper" is the shipped experiment's own.
   Should a later stage look at it? (Item 14.) **Answer: yes. This had in fact been decided already, on 2026-11-10, as
   C2 in `DECISIONS.md`: a later stage names the flask under the funnel as the step's receiver. I missed that when
   asking, so nothing new was decided.**

## Checks

- Type-check: clean.
- The new and changed tests, each alone: `sameExperiment.test.ts` 9, `milestoneA.test.ts` 3, `experimentEdits.test.ts`
  35, `startingItemInspector.test.tsx` 5 (new), `experimentSetup.test.tsx` 2 (new). All pass.
- `goldenLabs.test.ts`: 4 pass, unchanged. `npm run practice3d:check`: exits 0, so the shipped 3D files are
  unchanged.
- The 3D tests once (`src/studio3d`, three workers): 52 files, 560 tests, all pass.
- The browser: two scripted sessions at 1536 by 864, the first pass before the fixes and the second after, each one
  run through. No console errors in either.
- Not run, as the plan asks: full suites, performance tests, playthrough matrices, publishing, webcam, mobile sizes.
