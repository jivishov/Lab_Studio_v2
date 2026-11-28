# Composable 3D, stage S11 (Milestone A): hard water rebuilt in the Studio

Built 2026-11-11 on `claude/lab-studio-3d`, starting from `10126e0` (S06's last commit). The question was whether
the Studio can build a real experiment: the shipped "Determine Water Hardness", made from an empty experiment through
the interface alone, and compared with the shipped one. **It can now, and the result is the same apart from names.**
It could not before this stage: the first attempt met 20 moments where the interface had no way to do what was
needed. Those are fixed, each in its own commit, and listed in `C3D_S11_FRICTION.md`.

A fidelity review the same evening checked this note against the code and the saved files. It corrected several
claims here (the first count said 26; the walkthrough promised the success message too early; the reason given for
the first pass's stop was wrong) and fixed four more things in the Studio. "The fidelity review", near the end,
lists both.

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

   The top bar still says the run stops, at the precipitation's first portion ("does not hold enough reagent"):
   the sodium carbonate beaker starts empty until step 7.
5. **Name three items.** Click an item's picture in a part's Equipment section to open it, and type in Name: the
   measuring part's dropping pipette is "Dropping pipette (sample)", the transfer's 250 mL beaker is "Sample beaker",
   the precipitation's dropping pipette is "Dropping pipette (carbonate)".
6. **Put the wash bottle on the bench.** Open the wash bottle (the transfer part's), switch the canvas to "Starting
   bench", and drag its highlighted shelf card onto the bench. Back in Flow, open it again and click "Let the bench
   place it".
7. **Fill the sodium carbonate beaker.** Open the precipitation part's reagent beaker ("Sodium carbonate solution").
   Under Starting contents: Contents "solution", Contents label "Sodium carbonate solution", Volume 50 mL, Wet state
   "wet", Look "clear solution". The top bar should now say "Students can complete this: 59 steps".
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

    Only three rows change what the page shows: the sample volume's name, the reagent's name, and the working
    portion's name and limits. In the other rows the parts library's words and limits already match the worksheet,
    so the table is there to check against. Help lines are optional wording; the shipped file's are there to copy.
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
14. **Save it.** "Save to file" writes a file named after the title from step 2: with the shipped title, "Determine
    Water Hardness", that is `determine-water-hardness.experiment.json`.

## The verdict

**The same as the shipped experiment, apart from names.** The file the Studio saved in the second pass
(`S11_browser_rebuild_after.experiment.json`, beside this note) was built and compared with the shipped one by
`sameExperiment` (step 1 of this stage): no differences, no wording differences. Both play to the end with the
automatic player, 59 steps each, and end in the same state after the same renaming. `milestoneA.test.ts` now checks
this on the saved file itself. The comparison adds two notes, kept apart as the brief asks for such things: the
starting bench holds the same items in another order (friction item 8), and two "Before you start" fields have other
ids than the shipped file's, the sample volume and the working portion (question 6 below). The Checks tab shows one
warning for the rebuild, and the shipped experiment has the same warning word for word (friction item 14).

The same rebuild done by a test through the Studio's own changes alone (`milestoneA.test.ts`, step 2) gives the same
verdict.

**Before the fixes it was not the same.** The first pass, against the Studio as S10 and S06 left it, gave 98
differences and 23 wording differences, and its run stopped after 35 of 59 steps, at the drying part's "Read its
mass" (the reading for the empty watch glass was required). Where they came from:

- Six items that could not be shared (friction item 1) left later parts with their own copies: a second balance, a
  second funnel stand and the rest. All 36 step differences are in the drying part, whose steps named its own
  balance, and items numbered one later because of it. The copies and the same numbering make most of the 25 bench
  differences; the rest are the wash bottle's place and the beaker's look.
- The stop came from one of those copies, but not the balance, as this note first said without checking. It was the
  calculation part's own filter paper. That part's bench seats its paper, with the dried precipitate on it, on a
  watch glass, and does not say which watch glass. When a run starts, such an item goes on the first item of that
  kind on the bench, here the drying part's watch glass, the one it weighs empty. The balance then had a paper on it
  whose mass nothing gives, showed no reading, and the automatic player had nothing to type. Checked in the review
  on the first pass's saved file (`S11_browser_rebuild_before.experiment.json`): sharing the filter paper alone lets
  it play through; sharing the balance alone, or any other one of the six, does not. `milestoneA.test.ts` checks the
  first two. This is friction item 15.
- The working portion could not go on the "Before you start" page (item 5), so the page had 9 fields, not 10, and
  every field after the second was compared with the next one along: that is the 36 setup-field differences.
- The bench kept places the shipped one leaves to the bench's plan, and the carbonate beaker looked empty (items 3
  and 4).
- There were no rules (item 7).
- The 23 wording differences were the three item names (item 2), five bench items' names compared with the wrong
  item because of the numbering, and 15 field names and help lines (item 6), most of them compared with the wrong
  field because of the missing one.

## The time it took

The browser rebuilds were not done by me at the keyboard. A script drove the real Studio in Chromium at 1536 by 864,
clicking and typing through the interface as a person would, and saved with the Studio's own "Save to file". Nothing
in the document was written any other way. The walkthrough above is the human version of the same route. The
script, the two files it saved and its summaries (clicks, times, what it could not do) are beside this note as
`S11_browser_rebuild*`.

- **The second pass:** 174 clicks and typed boxes, 156 seconds of script time with short waits after each. By part
  of the work: about the experiment 8, adding the parts 19, sharing 18, the starting bench 34, connections 6, the
  "Before you start" page 69, the rules 15, saving 5.
- **The first pass:** 126, in 141 seconds; fewer, because what could not be done took no clicks.
- **For a person:** roughly 20 to 30 minutes with the worksheet beside them, guessing 7 to 10 seconds a step. That is
  an estimate, not a measured time. The "Before you start" page is the longest part.

The brief asked for this pass by hand. A script finds what cannot be done and what needs a trick, but not what a
person would find unclear, and it does not measure a person's time. So the friction list has few "unclear" items,
and the time above is a guess. Building it yourself with the walkthrough is the way to find both.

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
"targetVolumeMl"; the shipped file's was written by hand, "sampleVolumeMl"). This note said a teacher never sees
either; the page does show a field's id, as a grey tag beside its name, so since the review an id that differs is
reported apart (`843845b`).

The brief says to add no features, and calls a missing feature a finding. Each of these was a finding that blocked
the rebuild, and step 4 says to fix those, so they are fixed here; the others are left listed. The two outside the
files the brief names are both in the Studio's 3D folder: the starting bench's inspector (`BenchSetupView.tsx`) and
the Studio's stylesheet (`studio3d-studio.css`). Nothing in the 2D player or 2D Studio, the shared app stylesheet, or
the shipped experiment files was touched.

## The friction list, short

Fixed (all blocked a teacher): 1 sharing a one-kind job's item (6 times), 2 naming a bench item (3), 3 giving an
item back to the bench's plan (4), 4 a filled vessel's look (1), 5 a bench item's volume before class (1), 6 a field's
words (3), 7 adding rules (2). That is the 20.

Left as they are: 8 the bench order (cosmetic, but students see it), 9 fields cannot be moved on the page (slows),
10 a new part keeps its own bench places (slows), 11 no button puts a shelf item on the bench (slows), 12 making two
values follow one field needs a trick (slows, and needs knowledge), 13 the parts are only in the Flow view
(cosmetic), 14 the shipped experiment's own warning (not the Studio's; its fix was already decided as C2), 15 an
unshared item seated on a holder lands on another part's holder (slows, and the verdict points at the wrong part;
found in the review).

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
   asking, so nothing new was decided.** Built 2026-11-26 as C63 (`5ab9233`; the flask goes under the funnel before the paper is wetted since `d6c521e`, C65): the water drains into the flask, so the warning is gone from both experiments (noted 2026-11-27 by the fidelity review of S00-S20).

### A question from the fidelity review, and his answer

6. **A setup field's id.** The Studio names a new field after the value it sets ("targetVolumeMl", or
   "reagent-beaker-1-volume" for a bench item's volume), and a teacher cannot change it. Two of the shipped file's ids
   were written by hand ("sampleVolumeMl", "workingPortionMl"). The page shows the id as a grey tag beside the field's
   name. Nothing saved outside the experiment refers to it yet: the lab page keeps the values a teacher types, by id,
   only while it is open. Should a different id make two experiments different? **Recommended: no, keep it apart**,
   like the wording and the bench order. If ids ever name stored values, the question comes back. **Answer
   (2026-11-11, "No, keep it apart"): keep it apart, as `fieldIds` does; recorded in `DECISIONS.md`.**

## The fidelity review

Emil asked for a critical review of S11 against its brief the same evening. It checked each claim in this note and
in the friction list against the code and the saved files. What it found, each now corrected or fixed:

- **The scripted rebuild used a change the screen does not use.** `milestoneA.test.ts` gave each field its words with
  `setSetupField`, which the screen calls only for a field's starting value. It now calls `setFieldWords`, the change
  behind the boxes under "Name, unit, limits and help" (`9fca54a`).
- **The comparison hid a field's id** on the grounds that a teacher never sees it, but the page shows it. An id that
  differs is now reported apart (`843845b`; question 6).
- **Three controls added in S11 went wrong in a case the rebuild did not meet:**
  - the Look list showed the palette's first look for contents that had none, and choosing that look did nothing
    (`5832021`, with `d9f96e4` for its test);
  - renaming a field whose starting value a file had put outside its limits was refused as "outside the new
    limits", though the limits had not changed (`7a610ec`);
  - the rule form kept a field chosen as the limit after that field left the page: the list showed "A number" with
    no box for it, and adding the rule was refused (`7f2c85a`).
- **The browser pass's files were only in a scratch folder.** The script and what it saved are now beside this note,
  and `milestoneA.test.ts` checks both saved files (`6d2d018`).
- **This note and the friction list said things that were not so:**
  - the walkthrough promised "59 steps" after sharing, but the run stops until the carbonate beaker is filled in step
    7 (checked step by step, in the walkthrough's own order);
  - the first pass's stop was put down to the balance without checking; it was the calculation part's filter paper
    (friction item 15, new);
  - friction item 6 counted nine fields needing new words, but six of them already had the worksheet's words, so the
    first pass met 20 real moments, not 26;
  - the saved file's name depends on the title given in step 2.

Looked at and left as they are:

- The scripted rebuild's bench changes hand `writeBenchItem` a whole item, which is what the item inspector hands it;
  the browser pass used the inspector itself. The test now says so.
- Neither rebuild renames a part: the Studio gives each part the id the shipped file uses. Only
  `sameExperiment.test.ts` tests the comparison's renaming of parts and items, by changing the shipped experiment.
  Those tests change one thing each, and the "another size" case changes a bench item's kind without the list of
  kinds a real build would change too.
- The comparison renames a bench item's id where it is a whole value or a whole key, not inside a longer name. The
  compiler writes item ids only whole (a test checks this for values), so for this experiment it could only show a
  false difference, never hide one.
- Neither rebuild sets a value on the parts: every value it needs is already the parts library's starting value,
  which matches the shipped file. That control was not exercised.
- Not checked, and no effect on this rebuild: whether a contents label changes what the bench draws (the comparison
  counts it as wording); text the comparison never looks at (labels on the ways between steps, actions no step
  uses, the lab's list of techniques); `addRule` given no sentence at all, which the screen never does; and a bench
  item's volume put on the page with an empty unit, which keeps the empty unit.

## Checks

After the fidelity review, at `d9f96e4`:

- Type-check: clean. (The review's first Look test failed it, fixed in `d9f96e4`.)
- The new and changed tests, each alone: `sameExperiment.test.ts` 9, `milestoneA.test.ts` 5, `experimentEdits.test.ts`
  36, `startingItemInspector.test.tsx` 6 (new in S11), `experimentSetup.test.tsx` 3 (new in S11). All pass.
- `goldenLabs.test.ts`: 4 pass, unchanged. `npm run practice3d:check`: exits 0, so the shipped 3D files are
  unchanged.
- The 3D tests once (`src/studio3d`, three workers): 52 files, 565 tests, all pass (560 before the review).
- The browser: two scripted sessions at 1536 by 864, the first pass before the fixes and the second after, each one
  run through. No console errors in either. They were not run again after the review: its four fixes are to cases
  neither pass meets, and each has its own test.
- Not run, as the plan asks: full suites, performance tests, playthrough matrices, publishing, webcam, mobile sizes.
