# Stage S12 gaps: what the Studio could not do for the sulfate experiment

This log lists what the Studio could not do while I built "Determine Sulfate in Water" through its controls only
(`S12_browser_build.mjs` drives them, as S11's build did). The design is in `C3D_S12_MILESTONE_B_EVIDENCE.md`.

Each gap says:

- what the experiment needed;
- which layer had to change: a part's sheet, a material's look, the catalogue, the document, the editor, the check,
  or shared code;
- whether the change is new content (decision B4), shared code (decision B3), or code that only the 3D Studio uses;
- the commit that closed it, or why it is still open.

After the gaps come the frictions. Those are things the Studio could do, at a cost a teacher would notice.

The first build pass, before any fix, already reached "Students can complete this: 59 steps". It had no problems
and one known warning (the wet-paper rinse, decision C2, left for later; built 2026-11-26 as C63 (`5ab9233`; the flask goes under the funnel before the paper is wetted since `d6c521e`, C65): the water drains into the flask, so the warning is gone from both experiments (noted 2026-11-27 by the fidelity review of S00-S20)). Every gap below was found by reading what
the saved experiment shows a student or a teacher. That means the compiled steps, the bench labels, the notebook
and the inspector's words. The check found none of them, because none of them stops a student finishing.

## Gaps

### 1. The precipitate could not be named. Closed in `78d40fe`.

The sulfate precipitation makes barium sulfate. The Studio showed the precipitation part's product as fixed text,
"The precipitate: Calcium carbonate". So the experiment still made calcium carbonate, and a student would have
read "Calcium carbonate" on the filter paper and in the beaker.

- Layer: the editor. The document format and the part already took a product choice; only the Materials section
  had no control for it. S10 had chosen to show the product and not offer it.
- Kind of change: 3D-only code.
- The fix: the Materials section has a Name field for each product. The substance id comes from the name, the way
  the shipped one does ("Barium sulfate" is "barium-sulfate"). The look stays the steps' own, since the runtime
  draws every precipitate the same way.

### 2. The filtrate could only go down the sink. Closed in `4d7fce5`, after Emil's yes (decision C4).

The drying part's step "Pour the filtrate down the sink" could only pour into a sink. The approved safety notes say
nothing that held barium chloride goes down the sink, and the design (approved 2026-11-15) asked for a waste beaker
labelled "Barium waste". As first built, the experiment's own step contradicted its own safety note.

What I found when I looked for the fix:

- The step's action, `atom.transfer.filtrate-to-drain` in the shared action list (`src/domain/atomRegistry.json`),
  needs the role "waste-drain". That role allows only a lab sink. So the Studio cannot offer the waste beaker for
  the job.
- The role "waste-receiver" already allows the waste beaker. The runtime's ordinary pour already empties a flask into
  a beaker when no volume is given. So neither the runtime nor the role list needs to change.
- No existing action fits the filtrate going to a waste container. The nearest ones are about treating waste, or
  about titration and chromatography waste.
- A part's sheet has no way to let the kind of item doing a job change the step itself.

So the fix has two halves:

- Shared code (decision B3, item 4, which is asked each time): one new action in the shared action list. It would
  read "Collect the filtrate in the designated waste container", with the receiving flask and the waste receiver as
  its roles.
- 3D-only code: the drying part offers the waste beaker for the filtrate's job. When it is chosen, the step pours
  into it under the new action, and the step's words follow. The sink stays the default, so every shipped
  technique and experiment stays byte-identical. Only the generated parts library changes.

Emil said yes to the new action on 2026-11-15 ("Yes, add it"), and `4d7fce5` made both halves:

- The shared action list has `atom.transfer.filtrate-to-waste-container`, "Collect the filtrate in the designated
  waste container". Its roles are the receiving flask and the waste receiver. Nothing else in shared code changed;
  the action list's documentation page was regenerated from it.
- A part's sheet can now say a job may be done another way. The drying part's job "where the filtrate goes" takes
  the sink, or a waste container in its place. Choosing the waste beaker turns the step into the new action: it
  pours into the beaker, keeps the filtrate there, and its words name the beaker by the label the teacher gives it.
  When the parts library is built, each such alternative is checked against the action it names: its roles, its
  verb and kind of interaction, and every check that judges the step. A sheet that gets one of these wrong is
  refused.
- The sink stays the default. Every shipped technique and experiment file is byte-identical; only the generated
  parts library changed, to list the alternative.

The rebuilt sulfate experiment (`S12_browser_build_waste`) picks "Add a new waste beaker" for the filtrate and
labels it "Barium waste". Its step reads "Pour the filtrate into the barium waste", and the bench has no sink. The
build reported nothing it could not do, and the Studio said "Students can complete this: 59 steps", with the one
known warning. The rerun playthrough finished all 59 steps on it.

One effect to know about: the sink step wrote a notebook entry, and the pour into the waste beaker writes none,
because the runtime's ordinary pour writes no entry. So a student's notebook no longer says where the filtrate went.

### 3. The calculation's tolerance spoke of hardness. Closed in `2976e6a`.

Once the formula replaced the calculating part's own hardness step, two sections still described the tolerance in
the part's old terms. The Values and Formula sections called it "How far the student's hardness may be from the
computed one", in "mg/L as CaCO3". The design expected this one.

- Layer: the editor, which showed the part's sheet's words as they are.
- Kind of change: 3D-only code.
- The fix: the tolerance a teacher's formula is marked with names no quantity and reads in the formula's unit.
  Without a formula, the part's own words stay.

### 4. The bench labels kept the hard-water names. Closed in `1988acb`.

Naming the materials changed what the vessels hold, but not the vessels' own labels. A student would have read:

- "Hard water sample" on the bottle of water sample;
- "Sodium carbonate solution" on the beaker of barium chloride.

The reagent beaker starts empty in a composed experiment. So its contents were rightly left alone, but its label
was left with them.

- Layer: the editor.
- Kind of change: 3D-only code.
- The fix: a vessel of the part's own whose label is the material's old name takes the new name, empty or not. A
  vessel the teacher named otherwise keeps its name.

### 5. The calculation's result kept the hardness name and unit. Closed in `11795b6`.

The calculating part's result was still listed as "the water's hardness" in "mg/L as CaCO3". Nothing in this
experiment reads the result after it. But the teacher saw that name in the part's connections, and a later part
reading the result would have been checked against the wrong unit.

- Layer: the check and the editor. Both read the parts library's declarations as they are.
- Kind of change: 3D-only code.
- The fix: a part's results are read through one place. There, the result of the step a teacher's formula replaces
  is "the answer to the formula", in the formula's unit.

### 6. The student route could not open a shipped experiment whose parts carry choices. Closed in `bcabdc3`.

Found at shipping, after Emil's yes (decision C5), not in the Studio. The Studio builds an experiment from its
document, with each part made from the parts library with the document's choices, so the build, the proof and both
playthroughs all worked. The student route (`#/3d/play/<id>`) builds a shipped experiment from its composed file
instead. That file names five of this experiment's six parts by ids made from the choices, such as
"measuring-volume-3d_7101ff53", and no file holds a technique by that id. So the route stopped on its first page
with "Bundled technique not found in public index". The three experiments shipped before this one choose nothing, so
none of them had shown it. The golden test, which opens every shipped experiment as the route does, found it.

- Layer: the 3D player's loader (`labs3d.ts`), the shipped-content check (`check/shipped.ts`) and one test's own
  loader (`shelfRoutes.test.ts`). Each had its own copy of the same resolver.
- Kind of change: 3D-only code.
- The fix: one function, `specialisedTechniques` in `compose.ts`, makes the parts a shipped document specialises, from
  the document, as the build composed them. All three use it, after the parts the library names; the player also
  checks each one against the bundled catalogue policy, as it does a part the library names. The other three
  experiments compile exactly as before: their golden fingerprints did not change.

## Frictions: the Studio could do it, at a cost

1. **The parts library lists the generic parts under their hard-water names.** They are "Hard-Water Calcium
   Carbonate Precipitation" and "Calculate Hardness". A teacher looking for a sulfate precipitation would not guess
   that the first one is the part to take.
   - What the student sees is not affected: the part's title is one of its words, and each part in an experiment
     has its own title.
   - Layer: the catalogue. Renaming the entries changes the shipped parts library's names, so it is content (B4).
     Not changed.
2. **The parts' ids in the document keep the library's names,** for example "hard-water-precipitation". Students
   never see an id. Layer: the editor. Not changed.
3. **The sample has to be named three times,** in the measuring, the transfer and the precipitation, as S11's
   friction 12 found. Layer: the editor. Not changed.
4. **The mass by difference has no unit in the notebook.** The notebook reads "0.0121 " with a trailing space, and
   the check's message reads "(0.0121 )". The drying part's sheet already says why: the runtime writes no unit for
   that template. The shipped hard-water experiment does the same. Layer: shared runtime code. Not changed.
5. **The sink step's notebook entry shows a long decimal.** The entry reads "Poured 72.0500000001 mL of filtrate +
   deionized water down the sink". The runtime rounds that volume to ten places, not to what a student could read.
   Layer: shared runtime code. Not changed. Gone from this experiment since gap 2 closed: the filtrate now goes
   into the waste beaker by the runtime's ordinary pour, which writes no notebook entry. The shipped hard-water
   experiment still pours down the sink, so it still shows the long decimal.
6. **The Studio's preview has no Notebook button, even in "Open full player".** The Studio's stylesheet hides the
   player's own top bar inside the preview (`studio3d-studio.css`, the preview block), and the preview's toolbar in
   its place has Restart, Guided, Assessment, the step arrows and "Open full player", but no Notebook and no
   controls help. A teacher trying the experiment as a student cannot see what the notebook records or read the
   recorded results without knowing the N key. Until the experiment ships, the preview is the only place it can be
   played, so the playthrough worked its answer out from the readings it took, as a student would on paper.
   - Found by the playthrough (step 4), not by the build.
   - Layer: the editor (the Studio's preview). 3D-only code. Not changed.
7. **Guided mode does not point to the tongs or the scoop.** At "Take it out with tongs", the crucible tongs are
   still on the shelf. At "Break up the solid", so is the metal scoop. The Bench list marks a shelf item "needed now"
   only if it is the step's source, its target, its station or a scooping transfer's tool
   (`currentStepEquipmentIds` in `stepRules.ts`). Two kinds of tool are left out:
   - the tool a step is handled with, which is how the tongs are declared;
   - the tool a bench operation is done with, which is how the scoop is declared.

   So the guidance says nothing until the student has tried. At the tongs step, that brings the correction "Use the
   crucible tongs … Put the crucible tongs on the bench", recorded as an attempt.
   - The steps' own words do name both tools. The playthrough fetched them because the steps name them.
   - The shipped hard-water experiment has the same steps from the same drying part, so this is not new with this
     experiment.
   - Found by the playthrough, which pressed the tongs step's button four times before stopping. That run was not
     kept.
   - Layer: the 3D player. 3D-only code. Not changed.
8. **The notebook shows a balance reading to three decimals.** The analytical balance reads to 0.1 mg, and the
   student types "30.5651". The notebook and the results show "30.565 g", while the results' own "Display showed"
   line says 30.5651 g. The paper reads "0.553 g", against a typed "0.5530".
   - The calculation keeps all four places: the mass by difference comes out 0.0121 g, and the answer 249.01 mg/L.
     Only what the student sees is rounded.
   - The rounding is the shared evidence formatter's (`src/player/evidenceFormatting.ts`). It gives any mass of
     0.1 g or more three decimals, and the 3D notebook calls it. So the shipped hard-water experiment shows the
     same.
   - Found by the playthrough.
   - Layer: shared code, or a 3D-only formatter in the notebook in its place. Not changed.
9. **The step card names the item a step expects by its kind, not by its label.** At step 39 on the waste-beaker
   build, the step says "Pour the filtrate from the flask into the barium waste", but the step card's Target list
   shows "Waste beaker", and its Source "250 mL Erlenmeyer flask". The Bench list calls the same two items "Barium
   waste" and "Receiving flask".
   - In guided mode, an empty Source or Target shows the kind of item the step expects, by its catalogue name
     (`endpoint` in `stepRules.ts`). Once the student picks an item, the list shows the item's own label.
   - It is not new with this experiment. Every guided step with a source or a target does it, in the shipped
     experiments too. Here it shows more, because the teacher gave the waste beaker a name a student is meant to
     look for.
   - Found by the rerun playthrough, on the waste-beaker build.
   - Layer: the 3D player. 3D-only code. Not changed.
10. **The Studio gives every new experiment the id "untitled-experiment", and has no control to change it.** To
    ship it, the id was set by hand to `determine-sulfate-in-water`, the name the Studio gave the saved file. Nothing
    else in the document was changed. Every new experiment shipped this way needs the same edit, because the build
    refuses a document whose id is not its file's name.
    - Found at shipping.
    - Layer: the editor. 3D-only code. Not changed.
