# Working out the precipitate's mass: a design for Emil

Stage S17 of the composable 3D plan, step 5, written 2026-11-20. Nothing here is built yet. Nothing a teacher or a
student sees has changed. This note asks for a yes before step 6 builds it.

## What I recommend

1. **Work the mass out at class time, not only in the Studio.** The brief says the Studio fills in the mass once,
   when it builds the experiment. That would not fix the problem the stage exists for. The "Before you start" page
   is filled in by the teacher in the player, just before class, and the player builds the lab again from those
   values. A mass worked out once in the Studio would stay put when the teacher changes the sample volume on that
   page, exactly as the typed mass does today. So the same small function should work the mass out in both places:
   in the Studio, and again when the teacher presses start. The chromatography experiment already does this for
   its solvent depth, so there is a pattern to follow.
2. **Three amounts on the precipitation part,** each with a label a teacher understands. They are: how much of the
   tested substance the sample holds, how strong the reagent is, and how much sample there is. The part already
   has the fourth amount, the volume of reagent added.
3. **A mass the teacher typed always wins.** The mass is worked out only when no mass is typed. Turning the working
   out on is a step the teacher takes on purpose, and the Studio's undo list names it.
4. **No shipped experiment changes.** Hard water keeps its typed 0.0075 g and sulfate keeps its typed 0.0121 g.
   One generated file does change: the parts library list (`public/techniques-3d/catalogue.json`) gains a line
   saying the precipitation part's mass can be worked out. Nothing a student plays changes, and every other
   shipped file stays byte-identical.
5. **When the reagent runs out first, refuse.** The amounts might give too little reagent to bring down all of the
   tested substance. Then the drop test would really show new cloudiness, but the step tells the student it shows
   none. The Studio and the "Before you start" page should both refuse, with a sentence saying what to change.

The questions at the end ask for a yes or a change on each.

## Why the Studio-only version is not enough

The milestone B evidence (`evidence/C3D_S12_MILESTONE_B_EVIDENCE.md`) already puts the problem in plain words: "the
mass does not follow the sample volume." If a teacher halves the sulfate sample to 10 mL and leaves the mass at
0.0121 g, the student's answer doubles to 498.02 mg/L.

The teacher who halves the sample does it on the "Before you start" page, in the player, at class time. The player
reads the experiment from its shipped file and puts the teacher's values in place. Then it builds the lab through the
same build step the Studio uses (`buildExperiment` in `src/studio3d/experiment/build.ts`). If the mass is worked out
in that shared step, after the teacher's values are in and before the lab is put together, it follows the page. If
it is worked out only when the Studio writes the file, it does not.

This keeps the brief's line in place: the runtime (`src/runtime/`) is not touched. The shared build step is 3D code,
and it runs before the runtime ever sees the lab. During play the mass is a fixed number, as it is now.

## The amounts

Each amount is set like any other value on the part. The teacher types it in the Studio, or puts it on the "Before
you start" page so it can be changed before class. The labels and defaults come from the reaction the part makes.
The part's precipitate already names the reaction: calcium carbonate for hard water, barium sulfate for sulfate.

**How much of the tested substance the sample holds,** in milligrams per litre.

- Hard water: "Hardness of the sample, as calcium carbonate", default 375 mg/L.
  - Source: it is the hardness the shipped 0.0075 g in 20 mL implies. Turning the working out on therefore gives the
    same mass as today.
  - Hardness is counted as if all the calcium were calcium carbonate. That is the convention the investigation and
    the runtime's hardness function use.
- Sulfate: "Sulfate in the sample", default 250 mg/L.
  - Source: the EPA's secondary drinking-water level for sulfate (40 CFR 143.3), the figure milestone B used.

**How strong the reagent is,** in moles per litre.

- Hard water: "Sodium carbonate concentration", default 0.50 mol/L.
  - Source: existing content. The 2D inquiry `public/techniques/hard-water-two-sample-inquiry.json` adds "the
    teacher-approved 12.0 mL portion of 0.50 M sodium carbonate".
- Sulfate: "Barium chloride concentration", no default.
  - I found no source. Milestone B recorded that "No concentration is given for the barium chloride solution". The
    EPA method's own page (EPA 375.3 on nemi.gov) refuses automated reading with an error, so I could not check its
    reagent list.
  - Until you name a figure, the Studio asks the teacher for one when they turn the working out on for a
    barium sulfate part.

**How much sample there is,** in millilitres.

- Played on its own, the part has its own sample volume (20 mL), and that is used.
- In an experiment the beaker gets its sample from the parts before it, so the part does not know the volume itself.
  The amount then names the "Before you start" field the sample comes from. For hard water that is "Sample volume".
  When the teacher turns the working out on, the Studio suggests the field the measuring part follows.
- The model takes it that the whole measured sample reaches the beaker. The transfer part rinses the cylinder into
  it, so that is the honest simplification.

**Limits.** Each amount must be more than zero. I have not given the amounts upper limits, because I have no source
for any. Instead, the worked-out mass must land inside the mass setting's existing limits, 0.0001 g to 5 g.
Otherwise the Studio and the "Before you start" page refuse with a sentence naming the amounts.

## How the mass is worked out

The steps, in words:

1. The amount in the sample becomes moles: milligrams per litre, times millilitres, divided by a million, divided by
   the molar mass of what it is counted as. Hardness is counted as calcium carbonate; sulfate as the sulfate ion.
2. Those moles are the reactant the sample supplies. The reaction table already says the model takes calcium as
   calcium chloride and sulfate as sodium sulfate, one for one.
3. The reagent becomes moles: moles per litre, times millilitres, divided by a thousand.
4. `settle` runs the reaction to the end.
5. The solid formed becomes grams.
6. The grams are rounded to 0.0001 g, the last digit the analytical balance shows (it reads to 0.1 mg;
   `evidence/C3D_S12_GAPS.md`, item 8).

On rounding: the computer's leftover digits are cleared first, so that 0.00375 g rounds to 0.0038 g. JavaScript's
`toFixed(4)` would give 0.0037 g. The runtime's own functions round a mass to five places, so a four-place mass
passes through them unchanged.

What it gives:

- Hard water with its defaults: 0.0075 g, the same as the typed value.
- A 10 mL sample: 0.0038 g.
- A 25 mL sample, the largest the page allows: 0.0094 g.
- The reagent never runs out at these values. Even 3 mL of 0.50 mol/L sodium carbonate (0.0015 mol) is sixteen
  times the calcium in a 25 mL sample at 375 mg/L (0.000094 mol).
- Sulfate at 250 mg/L in 20 mL: 0.0121 g, the same as milestone B's figure worked by hand.

## What the teacher sees

### In the Studio

Select the precipitation part. Its Values section gains a switch, "Work the mass out from amounts". It shows only on
a part whose precipitate is in the reaction table.

**When the switch is on:**

- The mass row stops being a box to type in. It shows the worked-out value, with the "Teacher setting" chip and the
  words "worked out from the amounts above".
- The three amounts appear under the switch, each like any other value. Each can be typed, or set on the "Before you
  start" page.
- The mass updates as the amounts change.

**When it is off:**

- The mass row is as it is today, with the same chip and the word "typed".

**When the teacher turns the switch on over a typed mass:**

- The typed value is removed. That is the teacher's own step, not a silent replacement.
- The undo list names it, for example "Work out the precipitate mass from amounts (it was 0.0075 g, typed)". One
  undo brings the typed value back.

**When the teacher turns it off:**

- The mass row gets the last worked-out value as its typed value, so nothing jumps.
- The amounts stay in the experiment, so turning the switch back on is one click.

The chip stays "Teacher setting" both ways, as the brief asks: both are settings on the teacher's page, and only the
words beside the value differ. This adds no kind of chip.

### On the "Before you start" page, at class time

**For an experiment that works the mass out:**

- The amounts the teacher put on the page are ordinary fields, for example "Hardness of the sample, as calcium
  carbonate: 375 mg/L".
- The "Precipitate mass (the model's value)" field is not there, because nobody types it.
- When the teacher presses start, the mass is worked out from what is on the page.
- A refusal (reagent runs out, mass outside its limits) shows as today's checks do, as a sentence under the form.

I do not propose a line on that page saying "this gives 0.0075 g of calcium carbonate". It would be a change to the
player's page, and it can come later if you want it.

**For the shipped experiments:** no change at all.

## An experiment with both a typed mass and amounts

This happens when a teacher turns the switch off. The typed mass wins everywhere: in the Studio, in the file the
Studio writes, and at class time. The amounts stay in the experiment but are not used to build it.

If the amounts would give a different mass after rounding, the Studio says so beside the mass:

> The amounts above work out to 0.0081 g; the typed 0.0075 g is used.

A button, "Use the worked-out mass", turns the switch back on. It goes in the undo list like any other change.

A "Before you start" field that only feeds the amounts of a typed mass sets nothing. The Studio does not refuse the
experiment for it. It warns: "Hardness of the sample is on the 'Before you start' page but sets nothing: the
precipitate mass is typed."

## What step 6 would change

**Files the brief lists:**

- New: `src/studio3d/chemistry/workedOut.ts`, the one function both places use. It turns the amounts into the mass
  and gives a reason when it refuses.
- `reactions.json` and `tables.ts`, with sources beside every figure. Each reaction gains three things:
  - which reactant the sample supplies, and what its amount is counted as;
  - which reactant the reagent supplies;
  - the reagent's default strength: sodium carbonate 0.50 mol/L, barium chloride none.
- `partSheet.ts`: a sheet may say which of its values can be worked out, and which values give the reagent volume
  and the part's own sample volume.
- `scripts/practice3d/parts/precipitation.mjs`: the precipitation part says so for its mass.
  - This changes `catalogue.json`.
  - The part played on its own keeps its typed 0.0075 g, so its technique file does not change.
- `build.ts`: the working out goes in the shared build step, after the teacher's values are put in and before the lab
  is put together.
- The Studio's part values (`partValues.ts`, `ExperimentInspector.tsx`): the switch, the amounts, the words beside the
  mass, the note and the button.

**Files the brief does not list, which this design needs:**

- `src/studio3d/experiment/document.ts`: an experiment part may hold the amounts.
  - It is a new field that experiments may leave out, so the format version stays 1.
  - An older Studio ignores the field. It then refuses the experiment for having no mass, which is safe.
- `src/studio3d/experiment/compose.ts`: it carries the amounts into the experiment's list entry. It accepts a part
  with no mass when the part holds the amounts. It counts a "Before you start" field that sets an amount as used.
- `src/studio3d/labs3dSetup.ts`: a "Before you start" field may set an amount.
  - The experiment's entry in `public/labs-3d/index.json` may say which mass is worked out, and from what.
  - The entry is written only when an experiment uses it. No shipped experiment does, so `index.json` stays
    byte-identical.

The stages that run beside this one are S13 (done), S18 and S19 (not started), so nobody else is editing these files.

**Proof that nothing shipped moved:**

- `npm run practice3d:check`, which also confirms that the only changed file is `catalogue.json`.
- `goldenLabs.test.ts`.
- The type-check and the brief's other named checks.

## Questions for Emil

1. **When the mass is worked out.** Recommended: the same function works the mass out in the Studio and again when
   the teacher starts the class, so it follows the "Before you start" page. The other choice is the brief's: Studio
   only, with the mass fixed once the file is written.
2. **The parts library file.** May `public/techniques-3d/catalogue.json` change by one added line on the
   precipitation part? Nothing a student plays changes.
3. **Reagent defaults.** Recommended: sodium carbonate 0.50 mol/L, from the 2D inquiry. No default for barium
   chloride, so the Studio asks the teacher, unless you name a figure and its source.
4. **When the reagent runs out first.** Recommended: refuse, in the Studio and on the "Before you start" page,
   because the drop test's text would then be untrue. The other choice is a warning that still lets the experiment
   build.
