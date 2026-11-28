# Composable 3D, stage S12 (Milestone B): sulfate in a water sample

Started 2026-11-15 on `claude/lab-studio-3d`, from `a8ee9a4` (S11's last commit). Milestone A rebuilt an
experiment that already shipped. This stage builds one that does not exist, in the Studio alone, and counts every
time code or shared data had to change to make that possible. Emil chose the experiment (B5): sulfate in a water
sample, weighed as barium sulfate. Emil also said yes to new 3D content (B4), but new glassware sizes, new materials
and any change to a shipped file are still asked about one by one.

**Emil approved the design as written on 2026-11-15** ("Approve as written"), with its numbers, its safety text,
its three new materials and the drying part's waste-beaker choice. It is recorded in `DECISIONS.md`. The build
follows it. The waste-beaker choice needed one new shared action, which Emil said yes to the same day ("Yes, add
it", decision C4). On 2026-11-16 Emil said "Yes, ship it" (decision C5), and the experiment ships as the fourth 3D
experiment (`bcabdc3`, "Shipping" below).

## The design, for Emil to approve

### What students learn

The experiment is called **Determine Sulfate in Water**. Its description: "Measure a water sample, precipitate its
sulfate as barium sulfate, filter, dry and weigh the solid, and calculate the sulfate in mg/L." Audience:
introductory chemistry students, as for hard water.

Learning goals. The first five follow the shipped hard-water experiment word for word, apart from the substance
names. The last two are new:

- Measure a liquid sample with a graduated cylinder.
- Transfer it completely into a beaker.
- Precipitate the sulfate completely as barium sulfate.
- Collect the precipitate by gravity filtration.
- Dry the precipitate and find its mass by difference.
- Calculate the sulfate in mg/L from the barium sulfate's mass.
- Collect barium waste instead of pouring it down the sink. This goal depends on gap 1 below being fixed.

### The procedure, as parts from the parts library

It is the hard-water chain with other materials and another formula. All six parts are generic parts that already
exist in `public/techniques-3d/catalogue.json`. Each one is added from the Studio's Library and given new words
through its inspector.

1. **Measure Liquid Volume.** The student measures the sample with the 25 mL graduated cylinder. Words: what is
   measured is "sample", and named in full it is "water sample". The sample bottle holds "Water sample".
2. **Transfer Liquid.** The sample goes from the cylinder into the 250 mL beaker, and the cylinder is rinsed into it.
   What is poured: "sample". The cylinder holds "Water sample".
3. **Precipitation.** Barium chloride solution is added in three portions while stirring. A drop test then shows that
   all the sulfate has precipitated. Words:
   - the part's title: "Sulfate Precipitation as Barium Sulfate";
   - the sample: "water sample";
   - the reagent: "barium chloride solution";
   - the reagent in a word: "barium chloride";
   - what the reagent takes out: "sulfate";
   - the colour: "white".

   Materials: the beaker starts with "Water sample"; the reagent is "Barium chloride solution"; the precipitate is
   "Barium sulfate" (id `barium-sulfate`). The observation after the first portion reads "A white precipitate forms
   where the barium chloride meets the sample." The drop-test observation stays as shipped: "No new cloudiness where
   the drop meets the clear liquid."
4. **Filter a Precipitate.** This part is unchanged. The student weighs the paper, folds it, wets it, and pours the
   mixture through it into the receiving flask.
5. **Dry and Weigh a Precipitate.** This part is unchanged except for where the filtrate goes (gap 1 below). The
   student weighs the empty watch glass, moves the paper onto it, and dries it in the oven in two stages. They then
   weigh the glass, paper and solid together, and find the solid's mass by difference.
6. **Calculate.** The calculating part, with the formula below typed into its Formula section. Words:
   - the step's name: "Calculate the sulfate";
   - the question: "Calculate the sulfate in the water in mg/L: the barium sulfate's mass in grams × 96.06 ÷ 233.39
     × 1,000,000 ÷ the sample's volume in millilitres. (96.06 g/mol is sulfate's molar mass and 233.39 g/mol is
     barium sulfate's.) Enter it.";
   - what the student reads when right: "The sulfate concentration is within tolerance."

### The bench

The bench is the shipped hard-water bench, with the same 21 items:

- sample bottle;
- sample portion beaker;
- sample pipette;
- 25 mL graduated cylinder;
- 250 mL sample beaker;
- wash bottle of deionized water;
- reagent beaker, labelled "Barium chloride solution";
- stirring rod;
- dropping pipette;
- analytical balance;
- ring stand;
- funnel and funnel stand;
- filter paper;
- receiving flask;
- drying oven;
- heat-safe pad;
- sink;
- watch glass;
- crucible tongs;
- scoopula.

One item is added: a waste beaker labelled "Barium waste", for the filtrate. The waste beaker already exists with a
3D model, because paper chromatography uses it. It is not new glassware. The bench fills (120 mL in the sample
bottle, 500 mL in the wash bottle) are the shipped experiment's and carry over.

### The values a teacher can change, with defaults and limits

The values come from the shipped hard-water experiment, except where noted:

- **Sample volume:** 20 mL, limits 5 to 25 mL (the 25 mL cylinder).
- **The barium chloride solution's working portion:** 50 mL, limits 5 to 150 mL.
- **Barium chloride solution added:** 20 mL in three equal portions, limits 3 to 140 mL.
- **Barium sulfate mass (the model's value):** 0.0121 g, limits 0.0001 to 5 g. This one is new; the next section
  explains it.
- **Dry filter paper's mass:** 0.553 g, limits 0.1 to 2 g.
- **Empty watch glass's mass:** 30 g, limits 1 to 100 g.
- **First drying stage:** 12 minutes, limits 10 to 15.
- **Observation texts:** the observation after the transfer, the first portion and the drop test, each changeable.
- **Tolerance:** 0.5 mg/L (see the calculation section).

The two rules carry over unchanged:

- The sample, the reagent and the rinses (32.25 mL) must fit in the 250 mL receiving flask.
- The working portion must hold the reagent plus 1 mL for the dropping pipette.

**No concentration is given for the barium chloride solution.** The shipped experiment gives none for its sodium
carbonate either, and nothing in the run uses one. If Emil wants the label to state a concentration, he names it and
its source.

### Where the barium sulfate's mass comes from: "the model's value"

Nothing in the simulation works out how much solid forms from what is in the beaker. That is S17's job, and S17 has
not landed. As in hard water, the teacher sets the mass before class:

- the setting's label: "Barium sulfate mass (the model's value)";
- its help text: "The barium sulfate the sample gives. It is never shown to the student as a measurement."

The student never sees it directly. They see it only through the balance, as the difference between two weighings.

The proposed default is 0.0121 g. It is what a 20 mL sample holding 250 mg/L of sulfate gives:

- 250 mg/L × 0.020 L = 5.000 mg of sulfate;
- 5.000 mg × 233.39 ÷ 96.06 = 12.148 mg of barium sulfate;
- rounded to the balance's 0.0001 g, that is 0.0121 g.

250 mg/L is the US EPA's secondary drinking-water level for sulfate (40 CFR 143.3). That is a guideline for taste,
not an enforceable limit. With this default the student's answer lands just under it, so the class has a real number
to compare with. Keeping hard water's 0.0075 g instead would give 154.34 mg/L, which is fine but compares with
nothing.

What Emil approves knowingly: **the mass does not follow the sample volume.** If a teacher halves the sample to
10 mL and leaves the mass at 0.0121 g, the answer doubles to 498.02 mg/L. Hard water works the same way today. The
limits (0.0001 to 5 g) are the precipitation part's own and allow masses that no real sample of this size could
give. The setting's label is the only warning.

### The results and how they connect

The connections are the same as hard water's:

- The measuring records the sample's volume as the student reads it (mL).
- The filtering records the dry paper's mass (g).
- The drying records three things: the empty watch glass's mass, the combined mass of glass, paper and dry solid, and
  the solid's mass by difference (g).
- The calculating part needs two inputs. Its "volume" comes from the measuring's sample volume, and its "mass" from
  the drying's mass by difference. Both are connected in the Studio's Connections, by kind and unit.

Each part hands its equipment on to the next as in the shipped chain. The equipment is shared item by item in each
part's Equipment section.

### The calculation, as a formula

Typed in the calculating part's Formula section:

`mass × sulfateMolarMass ÷ bariumSulfateMolarMass × 1000000 ÷ volume`

- **sulfateMolarMass = 96.06**, labelled "Molar mass of sulfate, SO4²⁻ (g/mol)". Source: the CIAAW abridged standard
  atomic weights (ciaaw.org/abridged-atomic-weights.htm, from the "Atomic Weights 2021" report; the 2024 revisions
  touch only gadolinium, lutetium and zirconium). It uses S 32.06 ± 0.02 and O 15.999 ± 0.001: 32.06 + 4 × 15.999 =
  96.056, rounded to 96.06.
- **bariumSulfateMolarMass = 233.39**, labelled "Molar mass of barium sulfate, BaSO4 (g/mol)". Source: the same
  table, with Ba 137.33 ± 0.01: 137.33 + 96.056 = 233.386, rounded to 233.39.
- **1,000,000** is a plain number in the formula, as in hard water: 1,000 mg per g × 1,000 mL per L.
- **Unit:** mg/L. **Decimal places:** 2.
- **Tolerance:** 0.5 mg/L, the same as hard water's.

Why it works: each unit of barium sulfate holds one sulfate ion. So the sulfate's mass is the barium sulfate's mass
times the ratio of their molar masses, about 0.4116.

### The expected answer for the default values

The balance shows:

- the paper alone: 0.553 g;
- the glass alone: 30 g;
- the glass, paper and dry solid: 30.5651 g.

So the solid's mass by difference is 0.0121 g. The sample read is 20 mL.

**0.0121 × 96.06 ÷ 233.39 × 1,000,000 ÷ 20 = 249.01 mg/L** (249.0094 before rounding).

For the test's changed-volume case, the same mass gives 199.21 mg/L at 25 mL and 498.02 mg/L at 10 mL.

How the 0.5 mg/L tolerance treats the ways a student may round:

- A periodic table with S 32.07 and O 16.00 gives 249.02: right.
- Rounding the ratio to 0.412 gives 249.26: right.
- Rounding it to 0.41 gives 248.05: marked wrong.

One balance step (0.0001 g) moves the answer by about 2.06 mg/L at 20 mL. The tolerance is not meant to cover
that. With the default, the balance shows the model's mass exactly (0.0121 g), so there is no rounding gap between
what the student weighs and what the model holds.

### Safety notes: the students' text, for Emil to approve

1. Wear eye protection.
2. Barium chloride is toxic if swallowed and harmful if its dust is breathed in. Your teacher makes up the dilute
   solution; you never handle the solid. Do not eat or drink in the lab, and wash your hands when you finish.
3. Never pour anything that held barium chloride down the sink. The filtrate, any leftover barium chloride solution
   and the filter paper with its solid go into the container labelled "Barium waste". Your teacher disposes of it as
   hazardous waste.
4. Wipe up spills at once with damp paper towels and tell your teacher. The towels go into the barium waste, not the
   bin.
5. The oven and the hot watch glass burn: handle the glass with crucible tongs, and let it cool on the heat-safe pad.
   (This note is shipped hard water's, unchanged.)

What a class does about the barium, behind those notes:

- The teacher prepares the solution from the solid, so no student handles barium chloride dust.
- Every barium-containing liquid and solid is collected in one labelled container.
- That container leaves through the school's hazardous-waste route.

The source is the Loba Chemie safety data sheet for barium chloride dihydrate AR/ACS (product 01680, revised
2024-01-09). It gives:

- the signal word "Danger";
- H301, toxic if swallowed, and H332, harmful if inhaled;
- the precautions to avoid breathing dust (P261), wash after handling (P264), not eat, drink or smoke when using it
  (P270), and use it only with good ventilation (P271);
- in section 6, notify the authorities if it enters sewers;
- in section 13, dispose of it through a hazardous or special waste collection point under the official regulations.

A web search reported that some other suppliers' sheets also list serious eye irritation (H319). I did not read
those sheets. Note 1 covers it either way.

The barium sulfate on the paper goes to the barium waste too. I have no read source saying it may go in the bin, so
the notes take the cautious line.

### What the experiment leaves out, which approving it accepts

The standard method (US EPA Method 375.3, "Sulfate, gravimetric") does more than this experiment does:

- it adds the barium chloride in hydrochloric acid;
- it lets the precipitate digest before filtering;
- it washes the precipitate with hot water until it is free of chloride;
- it ignites the precipitate before weighing.

This experiment does none of that. It reuses the hard-water chain as it is, with the drying part's own oven step,
and it says nothing about acid or heating. In a real lab, fine barium sulfate filtered straight after mixing can run
through ordinary paper. The simulation does not model that.

The 20 mL sample gives about 12 mg of solid. That is small but within the balance's 0.1 mg, as hard water's 7.5 mg
is.

### Expected gaps: where I think the Studio will need code or data

The build will find the real list. These are the ones I expect from reading:

1. **The drying part can only pour the filtrate down the sink.** Its "Pour the filtrate down the sink" step names
   only the sink, and the part has no words to change. For barium, that is the one step the safety notes forbid.
   - The fix: the drying part offers a waste beaker as the filtrate's destination, with the step's words following
     that choice. Its default stays the sink, so every shipped experiment and technique file stays byte-identical.
     Only the generated parts library, `catalogue.json`, changes.
   - Layer: a part's sheet (`scripts/practice3d/parts/drying.mjs`). It is 3D-only code, unless the move needs a new
     entry in the shared role or action registries. In that case I stop and ask.
2. **The calculating part still speaks of hardness in places a teacher sees.**
   - Its result is labelled "the water's hardness" with the unit "mg/L as CaCO3".
   - Its tolerance setting reads "How far the student's hardness may be from the computed one".

   The Formula section's own unit may cover what the student sees. The setup labels probably need the part's sheet
   to word them generally. The layer is a part's sheet, which is 3D-only code.
3. **The same sample must be named "Water sample" three times:** in the measuring, the transfer and the
   precipitation. S11's friction item 12 says making several values follow one field needs a trick. This may be
   friction rather than a gap.
4. **Bench room.** The bench has 22 items. S03 found that nothing checks crowding; the playthrough will show it.

Three new materials, for B4 approval one by one:

- "Water sample", a clear, colourless liquid with the existing clear-liquid look;
- "Barium chloride solution", with the existing clear-solution look;
- "Barium sulfate", the precipitate.

A look follows the visual state, not the name (`resolveLiquidStyle`, `resolveSolidStyle`). The runtime gives any
precipitate's mixture the "cloudy-precipitate" state whatever the substance (`reducer.ts`). So barium sulfate looks
the way calcium carbonate looks today. I expect no new look data, and all three live only in this experiment's own
document.

No new glassware is planned, and no change to a shipped file. The experiment's document stays under
`planning/2026-09-23_lab-studio-3d/evidence/` until Emil says whether it ships.

## The build, in the Studio alone

A script drove the Studio's own controls in a browser, as S11's build did (`S12_browser_build.mjs`). It started
from an empty experiment, took the six parts from the parts library, and filled in the rest through the inspector:

- the materials' names;
- the values and their defaults;
- the formula and the result it reads;
- the safety notes.

It then saved the experiment with the Studio's "Save to file". Nothing in the saved experiment was written by hand
or by the script directly.

It ran three times, each at 1536 by 864:

- **Before any fix:** 223 actions in 110 seconds. The Studio said "Students can complete this: 59 steps", with no
  problems and one warning: the wet-paper rinse, decision C2, left for later. The script could not do two things.
  It could not name the precipitate "Barium sulfate", and it could not send the filtrate to a waste beaker.
- **After the first four fixes:** 225 actions in 117 seconds, with the same verdict and the same warning. The
  precipitate is named now. The filtrate still went down the sink (gap 2, then open).
- **After gap 2's fix (`4d7fce5`):** 231 actions in 177 seconds, with the same verdict and the same warning, and
  nothing the script could not do. For the filtrate it chose "Add a new waste beaker" and labelled the beaker
  "Barium waste". The drying step now reads "Pour the filtrate into the barium waste". Compared with the second
  pass, the saved experiment differs in one bench item only: the waste beaker stands where the sink was, and the
  bench has no sink. The design kept the sink beside the waste beaker, 22 items in all. But an experiment's bench
  holds only items some part uses, and once the waste beaker takes the filtrate nothing uses the sink. So the bench
  has 21 items. Nothing in the procedure needed the sink.

The second pass's experiment (`S12_browser_build_after`) stays in the folder as the record of gap 2. The first two
passes' files and screenshots are in commit `1e49f15`; the third pass's (`S12_browser_build_waste`) are in this
stage's last evidence commit. The script itself ran into gaps 1 and 2. I found the other three by reading what the
saved experiment shows a student or a teacher. `C3D_S12_GAPS.md` has each gap.

## The proof

`src/studio3d/__tests__/milestoneB.test.ts` loads the experiment the Studio saved and holds it to the design. It was
written in commit `8f14669` against the second pass; it now reads the third pass, the one with the waste beaker.
Its eight tests pass:

- The experiment is the approved design: its title, its six parts and its seven values' defaults.
- The check says students can complete it.
  - The brief asked for no findings. There is one warning, the wet-paper rinse. The shipped hard-water experiment
    has the same warning, because it belongs to the filtering part, not to this experiment. It is decision C2,
    which Emil left for later. Built 2026-11-26 as C63 (`5ab9233`; the flask goes under the funnel before the paper is wetted since `d6c521e`, C65): the water drains into the flask, so the warning is gone from both experiments (noted 2026-11-27 by the fidelity review of S00-S20).
- Nothing a student reads, and nothing the run records, names calcium, carbonate or hardness.
- The automatic player reaches the end. Its answer is the design's 249.01 mg/L, marked right.
- 248.05, from rounding the molar-mass ratio to 0.41, is marked wrong, and the step stays open. 249.26 and 249.02
  are marked right.
- A 25 mL sample gives 199.21 mg/L and a 10 mL sample gives 498.02 mg/L. Both are marked right.
- The filtrate goes into the waste beaker labelled "Barium waste", under the new shared action, and the step reads
  "Pour the filtrate into the barium waste". No sink is on the bench. Nothing a student reads in the steps, and
  nothing the run records, says "sink". Only the safety notes and one learning goal do, to say nothing goes down it.
  - One thing had to be set aside for that: the step keeps its parts-library id, "filtrate-to-sink" (friction 2),
    and its completion check is labelled "Action filtrate-to-sink was completed.". Every check of that kind in the
    3D content is labelled with its step's id. The label is kept only in the run's record of passed checks, which
    the 3D player never shows, so the test takes step ids out before it looks, as the parts' own tests do.

## The playthrough

The brief asks for one playthrough as a student, start to finish, at 1536 by 864. The experiment has not shipped,
so the only place to play it is the Studio's preview. The playthrough opened the saved experiment there, pressed
"Open full player", and played in guided mode, with the bench drawn by the graphics card.

A script did the playing (`S12_student_playthrough.mjs`), not a person. It used only what a student can use:

- the step card's controls: the source and target choices, Confirm, the step's own button and the value box;
- the Bench list: Place for a shelf item, Examine to read the balance, and Move… with the arrow keys and Enter to
  lift an item off.

It never dragged in 3D and never reached into the page's code. Every value it typed came from what the screen
showed, and it worked the answer out from those readings, as a student would on paper.

It ran twice, once on each build that could be played through:

- **On the second build, which pours down the sink:** all 59 steps in 207 seconds, with no console errors.
- **On the third build, with the waste beaker:** all 59 steps in 223 seconds, with no console errors.

Both results sheets read "Determine Sulfate in Water · complete" and "59 of 59 steps". The two runs did the same
thing at every step but one, step 39, where the filtrate goes (below). What follows holds for both.

What it typed, and where it read each value:

- **20 mL for the sample,** from the cylinder's contents in the Bench list.
- **The three balance readings,** each from the balance's display through Examine: 0.5530 g for the filter paper,
  30.0000 g for the watch glass, and 30.5651 g for the glass, paper and dry solid.
- **120 °C for the oven,** because the step says between 110 and 120 °C.
- **249.01 mg/L for the answer.** 30.5651 − 30.0000 − 0.5530 leaves 0.0121 g of barium sulfate, and
  0.0121 × 96.06 ÷ 233.39 × 1,000,000 ÷ 20 is 249.01. The step took the answer and closed, so it was marked right.
  A wrong answer leaves the step open, as the proof's fifth test shows.

**Nothing was recorded as an attempt.** There were six corrections, all the same one, at step 31 while the mixture
was poured through the filter: "The funnel is still full". The player does not count that one as an attempt. The
script waited each time and then poured the next portion. The notebook records seven portions, none above the
paper's rim.

A student has to make four moves that the step card does not make for them:

- **Lifting an item off the balance, twice:** the filter paper after weighing it (step 27), and the watch glass
  (step 38). The script used Move…, the arrow keys and Enter.
- **Fetching a tool that guided mode does not point to, twice:** the crucible tongs (step 45) and the metal scoop
  (step 47). The script took each one because the step names it. This is friction 7.

The preview has no Notebook button (friction 6), so the script opened the notebook with the N key. The notebook
lists the four readings as 20.0 mL, 0.553 g, 30.000 g and 30.565 g. It gives the mass by difference as "0.0121"
with no unit, and the answer as "249.01 mg/L". Those are frictions 4 and 8.

Step 39, where the two runs differ:

- **On the sink build,** it said "Pour the filtrate from the flask down the sink". This was gap 2 in play. The
  notebook recorded "Poured 72.0500000001 mL of filtrate + deionized water down the sink" (friction 5).
- **On the waste-beaker build,** it says "Pour the filtrate from the flask into the barium waste". The script chose
  the receiving flask and the waste beaker and pressed Confirm, and the step closed first time. The notebook has no
  entry for this step, because the runtime's ordinary pour writes none. So a student's notebook no longer says where
  the filtrate went. The step still has to be done, and the run records it as done.
  - The step card's Target list showed "Waste beaker", not "Barium waste". In guided mode, an empty Source or
    Target shows the kind of item the step expects, by its catalogue name, not the item's label on the bench. The
    Source likewise read "250 mL Erlenmeyer flask", where the Bench list says "Receiving flask". This is friction 9.

What the playthrough found that the build and the proof did not:

- friction 6, the missing Notebook in the preview;
- friction 7, the tongs and the scoop;
- friction 8, a balance reading shown to three decimals;
- friction 9, the step card naming the expected item by its kind, not its label;
- gap 2 in play, on the sink build.

Earlier runs stopped partway. Each stop was a move the script did not yet know: lifting an item off the balance,
waiting for the funnel to drain, or fetching the tongs. Fetching the tongs is how friction 7 was found. Those runs
are not kept.

The eight screenshots in `renders/` are the waste-beaker run's. The sink run's eight, under the same names, are in
commit `1edeb75`.

- `S12_play_01_start.jpg`: the bench at the first step;
- `S12_play_12_white_precipitate.jpg`: the first portion of barium chloride in, and the white solid forming in the
  sample beaker;
- `S12_play_31_filtering.jpg`: the mixture going through the filter;
- `S12_play_39_filtrate.jpg`: the filtrate step, "into the barium waste", with the receiving flask holding 72.1 mL
  of filtrate;
- `S12_play_43_oven.jpg`: the oven at 120 °C with its door open and the watch glass on its shelf;
- `S12_play_59_answer.jpg`: 249.01 typed into the answer;
- `S12_play_99_done.jpg`: the results sheet;
- `S12_play_99_notebook.jpg`: the notebook, opened with N, beside the results sheet.

`S12_student_playthrough_after.summary.json` (the sink run) and `S12_student_playthrough_waste.summary.json` (the
waste-beaker run) have every step, what the script did at it, each correction, and the results and notebook as read
from the screen.

What this playthrough does not show:

- **A script is not a student.** It knew which control to press because it reads the step card. It does not show
  whether a student would find the Bench list, think of Move… to clear the balance, or know the N key.
- **Only guided mode was played.** Assessment mode was not.

## Shipping

Emil said "Yes, ship it" on 2026-11-16 (decision C5). The experiment ships as the fourth 3D experiment, in
`bcabdc3`:

- The saved document, `S12_browser_build_waste.experiment.json`, is now
  `scripts/practice3d/experiments/determine-sulfate-in-water.json`. Its id is the only change. The Studio wrote
  "untitled-experiment", as it does for every new experiment, so the id became the name the Studio gave the file
  (friction 10).
- `npm run practice3d:build` wrote the composed file to `public/labs-3d/`, the document's shipped copy to
  `public/labs-3d/documents/`, and its entry in the experiments list, after the other three. The other three
  experiments' files did not change.
- Its notes are in `scripts/practice3d/experiments/README.md`, beside the other three's.

Shipping found gap 6. The student route could not open the experiment. Five of its six parts carry the teacher's
choices, so the composed file names them by ids that no file holds. The golden test, which opens every shipped
experiment as the route does, failed on it. It is closed in the same commit, with 3D-only code, and the other three
experiments compile exactly as before. The build, the proof and both playthroughs all built the experiment from its
document, as the Studio does, so none of them could have met it.

Then the student route was opened once at 1536 by 864, by a script. This was not a playthrough. The switcher lists
the experiment fourth under Experiments. Its intro reads "6 parts, 59 steps", and the setup page shows the design's
fields with their notes. After "Save setup and start", the player shows step 1 of 59 with the bench drawn and the
"Barium waste" among the step card's items. There were no page or console errors. The screenshot is
`renders/S12_shipped_player.jpg`.

## Checks

After the first four fixes (last code change `11795b6`), as the brief names them:

- the type-check: clean;
- `milestoneB.test.ts` alone: 7 of 7;
- `goldenLabs.test.ts`: 4 of 4. `npm run practice3d:check` exits 0. No shipped experiment changed;
- `npm run c3d:check`: exits 0, with the same warnings as before S12;
- the 3D tests, once: 53 files and 574 tests, all passing.

The content check was not run then, because no shared data file had changed.

After gap 2's fix (`4d7fce5`) and the rebuild:

- the type-check: clean;
- `milestoneB.test.ts`, now reading the waste-beaker build: 8 of 8. `goldenLabs.test.ts`: 4 of 4;
- `npm run practice3d:check`: exits 0. Every shipped technique and experiment file is byte-identical; the generated
  parts library changed, to list the waste container;
- `npm run c3d:check`: exits 0. Hard water completes in 59 steps with 1 warning, filtration in 33 with 1, and paper
  chromatography in 81 with 8, as before;
- `npm run content:check`, run this time because the shared action list changed: it counts 246 actions, says the
  action list's documentation page is up to date, and exits 1 on the same 22 findings it had before S12 (21 missing
  source traces and 1 label collision, none of them the new action);
- the 3D tests, once, after the code change and before the sulfate test gained its eighth test: 53 files and 578
  tests, all passing.

After shipping (`bcabdc3`):

- the type-check: clean;
- `goldenLabs.test.ts` added one entry, for the new experiment: 59 steps, 21 bench items, 59 completed by the
  automatic player. The other three entries did not change;
- the eight test files that read the shipped experiments (`milestoneB`, `goldenLabs`, `experimentDocument`,
  `experimentBuild`, `lab3d`, `shelfRoutes`, `connections` and `acceptance`): 94 tests, all passing.
  `experimentBuild` failed once, because it built each shipped experiment with the plain resolver. It passed once it
  used the experiment's own resolver, the one the player now uses. `milestoneB` has nine tests now; the ninth checks
  the shipped copy and plays it on the student route to 249.01 mg/L;
- `npm run practice3d:check`: exits 0;
- `npm run c3d:check`: exits 0. The sulfate experiment completes in 59 steps with 1 warning (the wet-paper rinse,
  C2; gone since C63, see the proof above), and the other three print as before;
- `npm run content:check`: exits 1 on the same 22 findings, with 246 actions.

The whole 3D test set was not run again.

That missed a ninth file that reads the shipped experiments. Its test "covers every technique the shipped experiments
compose", in `catalogue.test.ts`, failed on this experiment. The failure surfaced when S13 ran the 3D tests. The test
asked the parts library for every technique id a shipped experiment's composed file names. That file names five
specialised parts by ids the library does not hold. The test now checks each part against the experiment's document
instead: the library must list the part as composable, and must make the technique the composed file names, from the
document's choices. It passes, 10 of 10. That test is the only change; no shipped file changed.

Following the repository's rule, nothing else ran: no full suite, no browser matrix and no performance run.

## The count

**Six gaps.** A gap is something outside the Studio that had to change, or still has to, for the experiment to
be right. By layer:

- the editor: three (gaps 1, 3 and 4);
- the check and the editor together: one (gap 5);
- the shared action list and the drying part's sheet together: one (gap 2);
- the 3D player's loader and the shipped-content check together: one (gap 6), found at shipping.

**All six are closed.**

- Four were closed with code that only the 3D Studio uses, each in its own commit: `78d40fe`, `2976e6a`, `1988acb`
  and `11795b6`. For those four, no content, no shared code and no shipped file changed.
- Gap 2 was closed in `4d7fce5`, after Emil said yes to one new entry in the shared action list (decision C4). The
  rest of that fix is 3D-only code: a part's sheet can now offer another kind of item for a job, and the drying part
  offers a waste container for the filtrate. The sink stays the default, so no shipped technique or experiment file
  changed. The generated parts library did, to list the new choice.
- Gap 6 was closed in `bcabdc3`, the shipping commit, with 3D-only code. No other shipped experiment's file or
  fingerprint changed.

The target was zero. The honest count is six gaps, all closed: five in 3D-only code, and one that needed a shared
action as well.

None of the first five would have stopped a student from finishing. Each was a wrong word or a wrong destination:
the student would have read "Calcium carbonate", "Hard water sample" or "mg/L as CaCO3", or poured barium down the
sink. The check cannot see any of these. It answers whether students can finish, not whether what they read is true.
Gap 6 was the other kind: the shipped experiment would not have opened at all. The checks did see that one, as soon
as the experiment shipped.

**Ten frictions**, none changed. Each is something the Studio or the player could do, at a cost a teacher or a
student would notice. The fifth no longer happens in this experiment: it came from the sink step, which the waste
beaker replaced. They are listed in `C3D_S12_GAPS.md`:

1. the parts library's hard-water titles;
2. ids that keep the library's names;
3. the sample named three times;
4. a mass by difference with no unit in the notebook;
5. a poured volume written to ten decimal places;
6. no Notebook in the Studio's preview;
7. guided mode not pointing to the tongs or the scoop;
8. the notebook showing a balance reading to three decimals;
9. the step card naming the item a step expects by its kind, not by its label on the bench;
10. the id "untitled-experiment", set by hand at shipping.

Frictions 6 to 9 were found by the playthrough, and the tenth at shipping. The seventh, eighth and ninth are the player's and are not new with
this experiment: the shipped hard-water experiment has the same steps and the same notebook, and its step card
names the receiving flask "250 mL Erlenmeyer flask" in the same way.

### What I predicted, and what happened

The design predicted four gaps:

1. **The sink-only filtrate step.** This is gap 2, and it went deeper than predicted. I expected a change to the
   drying part's sheet. The step's action allows a sink only, so it needed a new shared action as well, which Emil
   said yes to (C4).
2. **Hardness words in the calculating part.** These are gaps 3 and 5. The fix was in the editor and the check,
   which read the part's words as they are, not in the part's sheet.
3. **The sample named three times.** This is friction 3, a cost, not a gap, as predicted.
4. **Bench room.** No gap. All 21 items fitted, on both builds. (I first wrote 22 here; the saved experiments have
   21 each.) Nothing was refused for want of space, and no correction mentioned
   space. The screenshots show the items in a row along the bench with room between them. Nothing checks crowding
   yet, so this was a playthrough finding, not a checked one.

Two gaps were not predicted:

- gap 1: the Studio showed the precipitate's name but offered no way to change it;
- gap 4: renaming a material did not rename the vessels labelled with its old name.

### What a second new experiment would still hit

- **Two of the parts library's eight parts cannot be changed in the Studio.** "Heat and Reweigh a Carbonate
  Mixture" and "Paper Chromatography" offer no jobs and no words to change. The Studio can use them only as they
  ship.
- **Some kinds of procedure have no part at all.** The library has none for dissolving a solid, evaporating to
  dryness, titrating, or reading a temperature over time. An experiment that needs one stops at once. That is new
  parts work, which no change to the Studio closes.
- **A job that takes only one kind of item.** The sink was one: the filtrate could go only to a sink. Gap 2's fix
  gave a part's sheet a way to offer another kind of item for a job, with the step's action and words following the
  choice, checked when the parts library is built. Only the drying part's filtrate job uses it so far. I did not
  look through the other parts' jobs for more like it.
- **Every precipitate looks the same.** The runtime gives every precipitate the same cloudy look, whatever the
  substance. A coloured precipitate would look wrong. Changing that is shared code.
- **The solid's mass is a value the teacher sets** ("the model's value"). It does not follow the sample volume or
  the reagent amounts until S17. A different volume changes the answer only through the formula.
- **The hard-water names stay where students never look:** the library's titles and the parts' ids (frictions 1
  and 2).
- **The notebook's formatting.** The notebook gives a mass by difference no unit, writes a poured volume to ten
  decimal places, and shows a four-place balance reading to three places (frictions 4, 5 and 8). All three are
  shared code. This experiment no longer meets the second one, but any experiment that pours down the sink does.
- **Guided mode leaves out tools.** Any experiment with a step handled with tongs, or a bench operation done with a
  tool, has the guidance gap of friction 7.
- **The preview has no Notebook (friction 6).** A teacher cannot see what students will have recorded without
  knowing a keyboard shortcut, or shipping the experiment.
- **Its id is set by hand to ship it (friction 10).** The Studio names every new experiment "untitled-experiment".
  Gap 6 will not come back: the student route now opens any shipped experiment whose parts carry choices.
